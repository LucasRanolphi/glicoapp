-- =====================================================================
-- GlicoApp: migração inicial (etapa 2)
--
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo
-- inteiro → Run. Rodar uma única vez num projeto novo.
--
-- Convenções
-- - Glicemia sempre em mg/dL inteiro (valor_mgdl). mmol/L só na tela.
-- - Datas em timestamptz (o Postgres guarda em UTC).
-- - Row Level Security (RLS) ligada em todas as tabelas: cada pessoa só
--   enxerga os próprios dados ou os dos pacientes que acompanha.
-- - push_subscriptions (etapa 7) e imports (etapa 6) ficam para depois.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------

-- Perfil de cada conta. O id é o mesmo do usuário em auth.users.
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  nome              text not null check (char_length(nome) between 1 and 80),
  idioma            text not null default 'pt-BR' check (idioma in ('pt-BR', 'en')),
  unidade_preferida text not null default 'mg/dL' check (unidade_preferida in ('mg/dL', 'mmol/L')),
  fuso_horario      text not null default 'America/Sao_Paulo',
  -- Momento em que a pessoa aceitou o aviso no cadastro (LGPD, seção 5.4).
  consentimento_em  timestamptz,
  criado_em         timestamptz not null default now()
);

-- Pessoa acompanhada. O dono é quem criou o registro: o próprio paciente
-- ou o responsável (no caso de uma criança).
create table public.patients (
  id               uuid primary key default gen_random_uuid(),
  profile_id_dono  uuid not null default auth.uid()
                   references public.profiles (id) on delete cascade,
  -- true quando o dono da conta é o próprio paciente.
  para_si_mesmo    boolean not null default true,
  nome_exibicao    text not null check (char_length(nome_exibicao) between 1 and 80),
  data_nascimento  date check (data_nascimento between '1900-01-01' and current_date),
  -- Só informativo: não altera nenhuma regra do app.
  tipo_diabetes    text check (tipo_diabetes in ('tipo1', 'tipo2', 'gestacional', 'outro')),
  criado_em        timestamptz not null default now()
);

create index patients_dono_idx on public.patients (profile_id_dono);
-- Cada conta pode ser "o próprio paciente" uma única vez.
create unique index patients_um_proprio_por_dono
  on public.patients (profile_id_dono) where para_si_mesmo;

-- Vínculo entre paciente e cuidador (o convite e o aceite chegam na etapa 5).
create table public.caregiver_links (
  patient_id            uuid not null references public.patients (id) on delete cascade,
  caregiver_profile_id  uuid not null references public.profiles (id) on delete cascade,
  status                text not null default 'pendente' check (status in ('pendente', 'ativo')),
  alertas_ativos        boolean not null default true,
  alerta_push           boolean not null default true,
  alerta_email          boolean not null default false,
  criado_em             timestamptz not null default now(),
  primary key (patient_id, caregiver_profile_id)
);

create index caregiver_links_cuidador_idx on public.caregiver_links (caregiver_profile_id);

-- Metas e limites de alerta de cada paciente (um registro por paciente).
-- Espelha o tipo Targets de web/src/lib/glucose.ts.
create table public.targets (
  patient_id             uuid primary key references public.patients (id) on delete cascade,
  muito_baixo_abaixo_de  integer not null default 54,   -- hipoglicemia grave (nível 2)
  baixo_abaixo_de        integer not null default 70,   -- hipoglicemia (nível 1) e início do alvo
  alto_acima_de          integer not null default 180,  -- fim do alvo
  muito_alto_acima_de    integer not null default 250,
  alerta_abaixo_de       integer not null default 70,
  alerta_acima_de        integer not null default 250,
  metas_por_momento      jsonb,
  atualizado_em          timestamptz not null default now(),
  constraint targets_ordem check (
    muito_baixo_abaixo_de between 20 and 600
    and muito_alto_acima_de between 20 and 600
    and muito_baixo_abaixo_de < baixo_abaixo_de
    and baixo_abaixo_de < alto_acima_de
    and alto_acima_de < muito_alto_acima_de
  ),
  constraint targets_alertas check (
    alerta_abaixo_de between 20 and 600
    and alerta_acima_de between 20 and 600
    and alerta_abaixo_de < alerta_acima_de
  )
);

-- Medições de glicemia.
create table public.glucose_readings (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references public.patients (id) on delete cascade,
  -- 20 a 600 mg/dL: mesma faixa de PLAUSIBLE_* em web/src/lib/glucose.ts.
  valor_mgdl      integer not null check (valor_mgdl between 20 and 600),
  medido_em       timestamptz not null,
  momento         text not null default 'other' check (momento in (
                    'fasting', 'beforeBreakfast', 'afterBreakfast', 'beforeLunch',
                    'afterLunch', 'beforeDinner', 'afterDinner', 'bedtime',
                    'overnight', 'other')),
  origem          text not null default 'manual' check (origem in ('manual', 'importacao')),
  -- Log de quem registrou e de quem alterou por último (seção 5.4).
  registrado_por  uuid default auth.uid() references public.profiles (id) on delete set null,
  atualizado_por  uuid default auth.uid() references public.profiles (id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index glucose_readings_paciente_data_idx
  on public.glucose_readings (patient_id, medido_em desc);


-- ---------------------------------------------------------------------
-- 2. Funções de acesso
-- ---------------------------------------------------------------------
-- "security definer" faz a função rodar com as permissões de quem a criou,
-- sem passar pela RLS. Isso evita recursão infinita entre as políticas de
-- patients e caregiver_links. O search_path vazio impede que alguém
-- substitua tabelas por outras com o mesmo nome.

-- O usuário logado é o dono do paciente?
create function public.is_patient_owner(p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.patients
    where id = p_patient_id and profile_id_dono = (select auth.uid())
  );
$$;

-- O usuário logado pode ver o paciente? (dono ou cuidador com vínculo ativo)
create function public.can_access_patient(p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_patient_owner(p_patient_id)
      or exists (
        select 1 from public.caregiver_links
        where patient_id = p_patient_id
          and caregiver_profile_id = (select auth.uid())
          and status = 'ativo'
      );
$$;

revoke execute on function public.is_patient_owner(uuid) from public, anon;
revoke execute on function public.can_access_patient(uuid) from public, anon;
grant execute on function public.is_patient_owner(uuid) to authenticated;
grant execute on function public.can_access_patient(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 3. Gatilhos (triggers)
-- ---------------------------------------------------------------------

-- Cria o perfil quando alguém se cadastra. Os dados vêm do formulário
-- de cadastro (options.data no supabase.auth.signUp).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome   text := left(trim(coalesce(new.raw_user_meta_data ->> 'nome', '')), 80);
  v_idioma text := new.raw_user_meta_data ->> 'idioma';
begin
  insert into public.profiles (id, nome, idioma, consentimento_em)
  values (
    new.id,
    case when v_nome = '' then split_part(new.email, '@', 1) else v_nome end,
    case when v_idioma in ('pt-BR', 'en') then v_idioma else 'pt-BR' end,
    case when (new.raw_user_meta_data ->> 'consentimento') = 'true' then now() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Todo paciente novo nasce com as metas padrão (Consenso de Tempo no Alvo).
create function public.handle_new_patient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.targets (patient_id) values (new.id);
  return new;
end;
$$;

create trigger on_patient_created
  after insert on public.patients
  for each row execute function public.handle_new_patient();

-- Ao inserir uma medição, quem registra é sempre o usuário logado.
-- Ao alterar, "registrado_por" e "criado_em" não mudam, e "atualizado_*"
-- passa a apontar para quem alterou.
create function public.stamp_glucose_reading()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.registrado_por := coalesce((select auth.uid()), new.registrado_por);
    new.criado_em := now();
  else
    new.registrado_por := old.registrado_por;
    new.criado_em := old.criado_em;
    new.patient_id := old.patient_id;
  end if;
  new.atualizado_por := coalesce((select auth.uid()), new.atualizado_por);
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger glucose_readings_stamp
  before insert or update on public.glucose_readings
  for each row execute function public.stamp_glucose_reading();

-- Um vínculo nunca muda de paciente nem de cuidador depois de criado.
-- Sem isso, um cuidador poderia "mover" o próprio vínculo para outro
-- paciente e ganhar acesso a dados que não são dele.
create function public.freeze_caregiver_link_keys()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.patient_id is distinct from old.patient_id
     or new.caregiver_profile_id is distinct from old.caregiver_profile_id then
    raise exception 'Não é permitido alterar o paciente ou o cuidador de um vínculo.';
  end if;
  return new;
end;
$$;

create trigger caregiver_links_freeze_keys
  before update on public.caregiver_links
  for each row execute function public.freeze_caregiver_link_keys();

create function public.touch_targets()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger targets_touch
  before update on public.targets
  for each row execute function public.touch_targets();


-- ---------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles         enable row level security;
alter table public.patients         enable row level security;
alter table public.caregiver_links  enable row level security;
alter table public.targets          enable row level security;
alter table public.glucose_readings enable row level security;

-- Visitantes sem login (papel anon) não acessam nenhuma tabela.
revoke all on public.profiles, public.patients, public.caregiver_links,
              public.targets, public.glucose_readings from anon;
grant select, insert, update, delete on public.profiles, public.patients,
      public.caregiver_links, public.targets, public.glucose_readings to authenticated;

-- profiles: cada um vê e edita só o próprio perfil.
-- (A inserção é feita pelo gatilho handle_new_user.)
create policy "perfil: ler o próprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfil: editar o próprio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- patients: dono e cuidadores ativos veem; só o dono cria, edita e exclui.
-- A comparação direta com o dono vem primeiro: no "insert ... returning",
-- a linha recém-criada ainda não aparece para can_access_patient.
create policy "paciente: ler" on public.patients
  for select to authenticated
  using (profile_id_dono = (select auth.uid()) or public.can_access_patient(id));
create policy "paciente: criar" on public.patients
  for insert to authenticated with check (profile_id_dono = (select auth.uid()));
create policy "paciente: editar" on public.patients
  for update to authenticated
  using (profile_id_dono = (select auth.uid()))
  with check (profile_id_dono = (select auth.uid()));
create policy "paciente: excluir" on public.patients
  for delete to authenticated using (profile_id_dono = (select auth.uid()));

-- caregiver_links: o dono do paciente gerencia; o cuidador vê o próprio
-- vínculo e pode aceitá-lo ou ajustar os próprios alertas.
create policy "vínculo: ler" on public.caregiver_links
  for select to authenticated
  using (caregiver_profile_id = (select auth.uid()) or public.is_patient_owner(patient_id));
create policy "vínculo: criar (dono)" on public.caregiver_links
  for insert to authenticated with check (public.is_patient_owner(patient_id));
create policy "vínculo: editar" on public.caregiver_links
  for update to authenticated
  using (caregiver_profile_id = (select auth.uid()) or public.is_patient_owner(patient_id))
  with check (caregiver_profile_id = (select auth.uid()) or public.is_patient_owner(patient_id));
create policy "vínculo: excluir" on public.caregiver_links
  for delete to authenticated
  using (caregiver_profile_id = (select auth.uid()) or public.is_patient_owner(patient_id));

-- targets: quem acompanha vê; só o dono altera.
-- (A inserção é feita pelo gatilho handle_new_patient.)
create policy "metas: ler" on public.targets
  for select to authenticated using (public.can_access_patient(patient_id));
create policy "metas: editar (dono)" on public.targets
  for update to authenticated
  using (public.is_patient_owner(patient_id))
  with check (public.is_patient_owner(patient_id));

-- glucose_readings: quem acompanha vê e registra. Alterar ou excluir:
-- o dono do paciente, ou quem fez aquele registro.
create policy "medição: ler" on public.glucose_readings
  for select to authenticated using (public.can_access_patient(patient_id));
create policy "medição: registrar" on public.glucose_readings
  for insert to authenticated with check (public.can_access_patient(patient_id));
create policy "medição: editar" on public.glucose_readings
  for update to authenticated
  using (
    public.can_access_patient(patient_id)
    and (public.is_patient_owner(patient_id) or registrado_por = (select auth.uid()))
  )
  with check (public.can_access_patient(patient_id));
create policy "medição: excluir" on public.glucose_readings
  for delete to authenticated
  using (
    public.can_access_patient(patient_id)
    and (public.is_patient_owner(patient_id) or registrado_por = (select auth.uid()))
  );
