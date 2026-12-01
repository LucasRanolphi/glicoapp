-- =====================================================================
-- GlicoApp: etapas 5 (cuidadores), 6 (importação) e 7 (alertas)
-- Aplicar depois de 0001_inicial.sql, uma única vez.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Etapa 5: cuidadores
-- ---------------------------------------------------------------------

-- Convite por link. O dono do paciente gera o link e envia a quem quiser;
-- quem abrir o link, logado, aceita e vira cuidador.
create table public.caregiver_invites (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references public.patients (id) on delete cascade,
  token        uuid not null unique default gen_random_uuid(),
  criado_por   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  criado_em    timestamptz not null default now(),
  expira_em    timestamptz not null default now() + interval '7 days',
  aceito_por   uuid references public.profiles (id) on delete set null,
  aceito_em    timestamptz
);

create index caregiver_invites_paciente_idx on public.caregiver_invites (patient_id);

alter table public.caregiver_invites enable row level security;
revoke all on public.caregiver_invites from anon;
grant select, insert, delete on public.caregiver_invites to authenticated;

-- Só o dono do paciente vê, cria e cancela convites.
create policy "convite: ler (dono)" on public.caregiver_invites
  for select to authenticated using (public.is_patient_owner(patient_id));
create policy "convite: criar (dono)" on public.caregiver_invites
  for insert to authenticated
  with check (public.is_patient_owner(patient_id) and criado_por = (select auth.uid()));
create policy "convite: cancelar (dono)" on public.caregiver_invites
  for delete to authenticated using (public.is_patient_owner(patient_id));

-- Dados que quem recebeu o link pode ver antes de aceitar.
-- Só funciona com o token (que só existe no link) e se o convite ainda valer.
create function public.invite_info(p_token uuid)
returns table (patient_name text, inviter_name text, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nome_exibicao, pr.nome, i.expira_em
  from public.caregiver_invites i
  join public.patients p on p.id = i.patient_id
  join public.profiles pr on pr.id = i.criado_por
  where i.token = p_token and i.aceito_em is null and i.expira_em > now();
$$;

-- Aceitar o convite: cria (ou reativa) o vínculo como "ativo".
create function public.accept_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.caregiver_invites;
  v_user   uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'login necessário' using errcode = '42501';
  end if;

  select * into v_invite from public.caregiver_invites
  where token = p_token and aceito_em is null and expira_em > now()
  for update;
  if not found then
    raise exception 'convite inválido ou expirado' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.patients where id = v_invite.patient_id and profile_id_dono = v_user) then
    raise exception 'o dono não pode ser cuidador do próprio paciente' using errcode = '22023';
  end if;

  insert into public.caregiver_links (patient_id, caregiver_profile_id, status)
  values (v_invite.patient_id, v_user, 'ativo')
  on conflict (patient_id, caregiver_profile_id) do update set status = 'ativo';

  update public.caregiver_invites set aceito_por = v_user, aceito_em = now() where id = v_invite.id;
  return v_invite.patient_id;
end;
$$;

revoke execute on function public.invite_info(uuid) from public, anon;
revoke execute on function public.accept_invite(uuid) from public, anon;
grant execute on function public.invite_info(uuid) to authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;

-- Quem acompanha o mesmo paciente pode ver o nome um do outro
-- (para mostrar "Registrado por Carlos" e a lista de cuidadores).
create function public.shares_patient_with(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.patients p
    where public.can_access_patient(p.id)
      and (
        p.profile_id_dono = p_profile_id
        or exists (
          select 1 from public.caregiver_links l
          where l.patient_id = p.id and l.caregiver_profile_id = p_profile_id and l.status = 'ativo'
        )
      )
  );
$$;

revoke execute on function public.shares_patient_with(uuid) from public, anon;
grant execute on function public.shares_patient_with(uuid) to authenticated;

create policy "perfil: ler quem acompanha o mesmo paciente" on public.profiles
  for select to authenticated using (public.shares_patient_with(id));


-- ---------------------------------------------------------------------
-- Etapa 6: importação de arquivos
-- ---------------------------------------------------------------------

create table public.imports (
  id            uuid primary key default gen_random_uuid(),
  patient_id    uuid not null references public.patients (id) on delete cascade,
  arquivo_nome  text not null check (char_length(arquivo_nome) between 1 and 200),
  formato       text not null check (formato in ('libreview', 'generico')),
  total         integer not null check (total >= 0),
  importados    integer not null check (importados >= 0),
  duplicados    integer not null check (duplicados >= 0),
  criado_por    uuid default auth.uid() references public.profiles (id) on delete set null,
  criado_em     timestamptz not null default now()
);

create index imports_paciente_idx on public.imports (patient_id, criado_em desc);

alter table public.imports enable row level security;
revoke all on public.imports from anon;
grant select, insert on public.imports to authenticated;

create policy "importação: ler" on public.imports
  for select to authenticated using (public.can_access_patient(patient_id));
create policy "importação: registrar" on public.imports
  for insert to authenticated
  with check (public.can_access_patient(patient_id) and criado_por = (select auth.uid()));

-- Ligação de cada medição importada com a importação de origem.
alter table public.glucose_readings
  add column import_id uuid references public.imports (id) on delete set null;


-- ---------------------------------------------------------------------
-- Etapa 7: alertas
-- ---------------------------------------------------------------------

-- Aparelhos (navegadores) que aceitaram receber notificações.
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  dispositivo text,
  criado_em   timestamptz not null default now()
);

create index push_subscriptions_perfil_idx on public.push_subscriptions (profile_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

create policy "aparelho: só o próprio" on public.push_subscriptions
  for all to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- Cada alerta disparado (para saber se alguém abriu e para a repetição).
create table public.alert_events (
  id           uuid primary key default gen_random_uuid(),
  reading_id   uuid not null references public.glucose_readings (id) on delete cascade,
  patient_id   uuid not null references public.patients (id) on delete cascade,
  tipo         text not null check (tipo in ('hypo', 'hyper')),
  criado_por   uuid default auth.uid() references public.profiles (id) on delete set null,
  criado_em    timestamptz not null default now(),
  aberto_em    timestamptz,
  aberto_por   uuid references public.profiles (id) on delete set null,
  reenviado_em timestamptz,
  unique (reading_id)
);

create index alert_events_repeticao_idx on public.alert_events (criado_em)
  where tipo = 'hypo' and aberto_em is null and reenviado_em is null;

alter table public.alert_events enable row level security;
revoke all on public.alert_events from anon;
grant select, insert, update on public.alert_events to authenticated;

create policy "alerta: ler" on public.alert_events
  for select to authenticated using (public.can_access_patient(patient_id));
create policy "alerta: criar" on public.alert_events
  for insert to authenticated
  with check (public.can_access_patient(patient_id) and criado_por = (select auth.uid()));

-- Marcar como aberto: só pela função abaixo (que preenche quem e quando).
create function public.open_alert(p_alert_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_patient uuid;
begin
  select patient_id into v_patient from public.alert_events where id = p_alert_id;
  if v_patient is null or not public.can_access_patient(v_patient) then
    return null;
  end if;
  update public.alert_events
     set aberto_em = coalesce(aberto_em, now()),
         aberto_por = coalesce(aberto_por, auth.uid())
   where id = p_alert_id;
  return (select reading_id from public.alert_events where id = p_alert_id);
end;
$$;

-- Destinatários de um alerta: todos que acompanham o paciente (dono e
-- cuidadores ativos com alertas ligados), menos quem registrou.
-- Só quem registrou a medição pode pedir a lista, e só para o próprio alerta.
create function public.alert_push_targets(p_alert_id uuid)
returns table (endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = ''
as $$
  with alerta as (
    select a.patient_id, a.criado_por
    from public.alert_events a
    where a.id = p_alert_id and a.criado_por = auth.uid()
  ),
  pessoas as (
    select p.profile_id_dono as profile_id
    from public.patients p join alerta a on a.patient_id = p.id
    union
    select l.caregiver_profile_id
    from public.caregiver_links l join alerta a on a.patient_id = l.patient_id
    where l.status = 'ativo' and l.alertas_ativos and l.alerta_push
  )
  select s.endpoint, s.p256dh, s.auth
  from public.push_subscriptions s
  join pessoas pe on pe.profile_id = s.profile_id
  where s.profile_id <> (select criado_por from alerta);
$$;

revoke execute on function public.open_alert(uuid) from public, anon;
revoke execute on function public.alert_push_targets(uuid) from public, anon;
grant execute on function public.open_alert(uuid) to authenticated;
grant execute on function public.alert_push_targets(uuid) to authenticated;
