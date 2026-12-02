# GlicoApp (nome provisório): definição do projeto

> Documento de premissas criado em 28/11/2026 a partir de uma entrevista de descoberta.
> Serve de referência para as decisões de produto e desenvolvimento. Atualize-o sempre que alguma premissa mudar.

---

## 1. Visão geral

**O que é:** um aplicativo web (PWA) para **registrar e acompanhar a glicemia** (o nível de açúcar no sangue). Ele permite que **cuidadores** (pais, cônjuges, familiares) acompanhem os dados do paciente e recebam **alertas imediatos** quando um valor está em faixa perigosa.

**Problema que resolve:** quem tem diabetes, ou cuida de alguém com diabetes, precisa registrar medições com frequência, interpretá-las no contexto certo e reagir rápido a valores perigosos. Hoje isso costuma ser feito em cadernos, planilhas ou apps fechados que não compartilham os dados com a família.

**Natureza do projeto:** **projeto de estudo**, para aprendizado e portfólio. Não há previsão de lançamento público nem de uso com pacientes reais. Os testes usam **dados fictícios**.

**Aviso fundamental:** o app é uma ferramenta de **registro e acompanhamento**. Ele **não substitui orientação médica**, não sugere doses e não é um dispositivo médico de alarme. Esse aviso deve aparecer no cadastro e nas configurações.

---

## 2. Público e perfis de usuário

| Perfil | Descrição | Permissões |
|---|---|---|
| **Paciente** | A pessoa com diabetes, dona dos dados. | Registra, edita e exclui medições; configura metas; convida e remove cuidadores; exclui a conta. |
| **Cuidador** | Familiar ou responsável convidado pelo paciente. | **Visualiza e registra** medições do paciente e recebe alertas. Cada registro mostra quem o lançou. |

- Um paciente pode ter **vários cuidadores**, e um cuidador pode acompanhar **vários pacientes** (ex.: pais com dois filhos diabéticos).
- Paciente menor de idade: a conta pode ser criada e administrada pelo responsável. *(Detalhar o fluxo na fase de design.)*
- O convite é feito por link ou e-mail, e o cuidador precisa aceitar.

**Tipos de diabetes atendidos:** todos (tipo 1, tipo 2, gestacional e outros). O app é genérico e se adapta pelas **metas configuráveis** (ver seção 4).

---

## 3. Escopo funcional: MVP (fase 1)

### 3.1 Registro de glicemia
- **Entrada manual** do valor medido no glicosímetro (aparelho de ponta de dedo).
- **Importação de arquivo CSV**, exportado de glicosímetros ou do app de sensores (ex.: LibreView, do FreeStyle Libre).
  - MVP: um importador específico para o **LibreView** e um formato CSV genérico com tela de mapeamento de colunas (data/hora, valor, unidade).
  - Detectar e ignorar registros duplicados na importação.
- Campos de cada registro:
  - **Valor da glicemia** (obrigatório)
  - **Data e hora** (obrigatório; padrão = agora)
  - **Momento da medição** (obrigatório), um destes: Jejum · Antes do café · Depois do café · Antes do almoço · Depois do almoço · Antes do jantar · Depois do jantar · Ao deitar · Madrugada · Outro
  - **Registrado por** (automático: paciente ou nome do cuidador)

> **Por que o "momento" importa:** o mesmo número muda de significado conforme o contexto. Por exemplo, 160 mg/dL é alto em jejum, mas aceitável 2h depois de uma refeição.

### 3.2 Unidades
- Suporte a **mg/dL** (padrão no Brasil) e **mmol/L** (Europa e Canadá), escolhidos nas configurações do usuário.
- **Armazenar sempre em mg/dL** internamente e converter só na exibição e na entrada.
- Conversão: `mmol/L = mg/dL ÷ 18,016` (exibir mmol/L com 1 casa decimal e mg/dL sem casas).
- Validação de valores plausíveis: 20 a 600 mg/dL (de 1,1 a 33,3 mmol/L). Fora disso, pedir confirmação. Muitos glicosímetros mostram "LO" ou "HI" fora dessa faixa.

### 3.3 Faixas de referência (metas)
O app vem com faixas **padrão** e cada paciente pode **editá-las** conforme a orientação do seu médico.

Padrão inicial (baseado no Consenso Internacional de Tempo no Alvo e nas diretrizes da ADA/SBD para adultos):

| Faixa | Valor (mg/dL) | Cor sugerida | Significado |
|---|---|---|---|
| Hipoglicemia grave (nível 2) | < 54 | Vermelho escuro | Perigo, requer ação imediata |
| Hipoglicemia (nível 1) | 54 a 69 | Vermelho | Baixo, requer ação |
| **No alvo** | **70 a 180** | **Verde** | Meta geral |
| Alto | 181 a 250 | Amarelo/laranja | Acima da meta |
| Muito alto | > 250 | Laranja escuro/roxo | Bem acima da meta |

- Opcional para o paciente: metas específicas por momento (ex.: jejum e antes das refeições de 80 a 130; 2h depois da refeição < 180).
- Gestantes, crianças e idosos costumam ter metas diferentes. Por isso a edição é essencial.
- As cores **nunca** podem ser o único indicador: incluir também texto ou ícone (acessibilidade para daltônicos).

### 3.4 Alertas para cuidadores (push imediato)
- Ao salvar um registro fora das **faixas críticas**, o sistema envia uma **notificação push** a todos os cuidadores do paciente.
  - Padrão: alertar em **< 70 mg/dL** (hipoglicemia) e **> 250 mg/dL** (muito alto). Os limites são configuráveis.
- Conteúdo da notificação: nome do paciente, valor, faixa, horário e quem registrou.
- **Canais de alerta:**
  1. **Notificação no navegador (web push):** canal principal. Funciona direto no Android e no computador. No iPhone, só funciona com o site adicionado à tela inicial.
  2. **E-mail:** canal alternativo, que funciona em qualquer aparelho sem instalar nada. Cada cuidador escolhe nas configurações se quer receber os alertas por push, por e-mail ou pelos dois. Para quem usa iPhone sem o atalho na tela inicial, o e-mail vem ativado por padrão.
- **Repetição:** em hipoglicemia, se nenhum cuidador abrir o alerta em 15 minutos, ele é reenviado uma única vez.
- Cada cuidador pode silenciar os alertas por paciente.
- **Limitação a comunicar ao usuário:** a notificação web push depende do navegador e do sistema operacional e **não é garantida em tempo real**. No iPhone, ela só funciona com o app **instalado na tela inicial** (iOS 16.4+). O app não deve ser vendido como alarme médico.

### 3.5 Visualização
- **Gráfico de glicemia ao longo do tempo**, com períodos de dia, semana, mês e intervalo personalizado.
- Faixa-alvo desenhada como uma banda de fundo e pontos coloridos conforme a faixa.
- Lista/histórico de registros com filtro por período e momento.
- Tela inicial: última medição em destaque e um resumo do dia.

### 3.6 Conta e acesso
- Cadastro e login por e-mail e senha (com recuperação de senha). Login com Google é opcional.
- Configurações: unidade, idioma, metas, limites de alerta, cuidadores e notificações.
- Exclusão da conta e de todos os dados pelo próprio usuário.

---

## 4. Fora do MVP: fases futuras

Registradas para guiar a arquitetura, mas **não** desenvolvidas na fase 1:

**Fase 2: contexto clínico**
- Registro de **insulina**: tipo (rápida/ultrarrápida para refeições; basal/lenta de longa duração) e dose em unidades (UI).
- Registro de **carboidratos/refeições** (gramas ou descrição).
- **Medicamentos orais**, **atividade física**, sintomas e **notas livres**.

**Fase 3: análise e compartilhamento**
- Estatísticas: média, desvio, **Tempo no Alvo (TIR)**, número de hipoglicemias e **HbA1c estimada** (GMI).
- **Relatório em PDF** para levar à consulta médica.
- **Exportação CSV** dos dados.
- Perfil de **profissional de saúde** com acesso somente leitura.

**Outras evoluções**
- **Lembretes** para o paciente ("hora de medir", "hora da insulina").
- **Modo offline-first** (registrar sem internet e sincronizar depois).
- Importadores específicos por fabricante e integração direta com sensores contínuos (CGM), como Libre e Dexcom.
- Apps nativos nas lojas, se o PWA se mostrar insuficiente.

---

## 5. Premissas não funcionais

### 5.1 Plataforma e responsividade
- **PWA responsivo:** um único código web que funciona em desktop, tablet e celular, de qualquer tamanho de tela.
- Design **mobile-first** (o uso principal será no celular, na hora da medição).
- **Não exige instalação:** o app é um site, usado direto pelo navegador e sem publicação nas lojas. Adicionar à tela inicial (manifest + service worker) é **opcional** e só é necessário para receber push no iPhone.
- Navegadores-alvo: Chrome, Edge, Firefox e Safari nas duas últimas versões, incluindo Safari iOS 16.4+.
- **Registrar uma medição deve levar no máximo 3 toques ou 10 segundos.**

### 5.2 Conectividade
- O MVP **requer internet** para registrar. Mostrar uma mensagem clara quando estiver offline.
- O service worker serve para instalação e push. Cache de dados offline fica para o futuro.

### 5.3 Idiomas
- **Português (pt-BR) e inglês (en)** desde o início.
- Todos os textos em arquivos de tradução (nada fixo no código).
- Formatos de data, hora e número conforme o idioma (ex.: `28/11/2026` vs `11/28/2026`; vírgula vs ponto decimal).
- Fuso horário: gravar em UTC e exibir no fuso do usuário.

### 5.4 Privacidade e segurança (LGPD)
- **Alcance: projeto de estudo**, com dados fictícios. Não há formalidades legais.
- Mesmo assim, como exercício, aplicar as boas práticas que um app real de dados de saúde (**dados sensíveis** pela LGPD) exigiria:
  - Comunicação apenas via HTTPS; dados criptografados em repouso (padrão do provedor).
  - **Isolamento por usuário** no banco (Row Level Security): cada pessoa só vê os próprios dados ou os de quem a convidou.
  - Senhas nunca armazenadas em texto puro (fica a cargo do provedor de autenticação).
  - Consentimento simples no cadastro + aviso de que o app não substitui o médico.
  - Exclusão de conta e dados disponível.
  - Log de quem registrou ou alterou cada medição.
- *Fora do escopo (só se um dia virar produto real):* termos de uso, política de privacidade, consentimento explícito para dados de saúde, canal do encarregado (DPO) e revisão jurídica.

### 5.5 Acessibilidade
- Contraste adequado (WCAG AA), fontes legíveis e alvos de toque ≥ 44px.
- Informação de faixa sempre com texto/ícone além da cor.
- Pensar em usuários idosos e com baixa visão (a retinopatia é uma complicação comum do diabetes).

---

## 6. Stack técnica proposta

Escolhida pelo baixo custo (os planos gratuitos bastam para um projeto de estudo) e pela produtividade:

| Camada | Tecnologia | Motivo |
|---|---|---|
| Front-end | **Next.js (React) + TypeScript** | Padrão de mercado, bom suporte a PWA e i18n. |
| Estilo | **Tailwind CSS** | Facilita o layout responsivo mobile-first. |
| Back-end / BD | **Supabase** (PostgreSQL + Auth + RLS + Edge Functions) | Autenticação pronta, segurança por linha e plano gratuito. |
| Push | **Web Push (VAPID)** disparado por Edge Function / trigger do banco | Padrão aberto e sem custo. |
| E-mail | **Resend** (ou outro serviço com plano gratuito), chamado pela mesma Edge Function | Alerta alternativo, sem instalação. |
| Gráficos | **Recharts** (ou similar) | Simples e responsivo. |
| i18n | **next-intl** | Tradução pt-BR/en. |
| Hospedagem | **Vercel** (front) + Supabase (dados) | Planos gratuitos e deploy automático. |

> A stack pode ser revista antes do início do desenvolvimento.

---

## 7. Modelo de dados

Criado na etapa 2. O script completo está em `supabase/migrations/0001_inicial.sql`.

```
profiles          (id = auth.users.id, nome, idioma, unidade_preferida, fuso_horario,
                   consentimento_em, criado_em)
patients          (id, profile_id_dono, para_si_mesmo, nome_exibicao, data_nascimento?,
                   tipo_diabetes?[tipo1|tipo2|gestacional|outro], criado_em)
caregiver_links   (patient_id, caregiver_profile_id, status[pendente|ativo], alertas_ativos,
                   alerta_push, alerta_email, criado_em)
targets           (patient_id, muito_baixo_abaixo_de 54, baixo_abaixo_de 70, alto_acima_de 180,
                   muito_alto_acima_de 250, alerta_abaixo_de 70, alerta_acima_de 250,
                   metas_por_momento?, atualizado_em)
glucose_readings  (id, patient_id, valor_mgdl [20–600], medido_em (UTC), momento,
                   origem[manual|importacao], registrado_por, atualizado_por,
                   criado_em, atualizado_em)
```

Previstas para as próximas etapas:
```
push_subscriptions(id, profile_id, endpoint, chaves, dispositivo, criado_em)   -- etapa 7
imports           (id, patient_id, arquivo_nome, total, importados, duplicados, criado_em)  -- etapa 6
```

- **Gatilhos automáticos:** o perfil é criado no cadastro; as metas padrão são criadas junto com o paciente; e "quem registrou" e "quem alterou" são preenchidos pelo próprio banco, sem confiar no navegador.
- **Segurança (RLS):** cada pessoa só lê os próprios dados ou os dos pacientes em que é cuidadora com vínculo **ativo**. Só o dono altera as metas e os vínculos. Uma medição pode ser alterada pelo dono do paciente ou por quem a registrou.
- `targets` tem os mesmos 4 limites do código (`Targets` em `web/src/lib/glucose.ts`), em vez dos 6 do rascunho original.
- `tipo_diabetes` é opcional e informativo (não altera a lógica do MVP).
- Fase 2 adicionará tabelas `insulin_doses`, `meals`, `medications`, `notes`.

---

## 8. Critérios de sucesso do MVP

- O paciente registra uma medição em ≤ 10 segundos pelo celular.
- Um cuidador convidado vê a medição em tempo real e recebe o push de um valor crítico em menos de 1 minuto (em condições normais).
- O app funciona bem em telas de 320px até monitores grandes.
- Importar um CSV de 3 meses de dados funciona sem duplicar registros.
- O app está em pt-BR e en, com mg/dL e mmol/L corretos.

---

## 9. Decisões tomadas e pendências

Decisões registradas em 28/11/2026:

- **Nome do app:** **GlicoApp** é o nome adotado. Existe um app chamado "GlicAPP" na App Store, mas isso não é problema para um projeto de estudo.
- **Paciente menor de idade:** o **responsável cria e administra a conta** da criança e é o dono dos dados. A criança pode ganhar acesso próprio no futuro.
- **Formato CSV:** o primeiro importador específico será o do **LibreView** (FreeStyle Libre, o mais usado no Brasil). Os outros formatos usam a tela genérica de mapeamento de colunas.
- **Repetição de alertas:** **só para hipoglicemia** (< 70 mg/dL). Se nenhum cuidador abrir o alerta em **15 minutos**, ele é reenviado **uma única vez**. O alerta por "ausência de medição" fica para a fase 2.
- **Identidade visual:** criada (ver seção 10). Interface em azul e neutros. Vermelho, amarelo, verde e laranja ficam **reservados para as faixas de glicemia**.
- **Faixas padrão:** usar os valores das diretrizes publicadas (Consenso Internacional de Tempo no Alvo, ADA/SBD), sem validação clínica, já que é um projeto de estudo. Elas continuam editáveis.
- **Sem app de loja:** o GlicoApp é um site que funciona sem instalação. Os alertas saem por **notificação no navegador + e-mail**, para que quem usa iPhone sem o atalho na tela inicial também seja avisado.
- **Arquivo LibreView:** usar o **exemplo fictício** em `exemplos/libreview-exemplo.csv`, montado com o layout conhecido das exportações.

Decisões registradas em 30/11/2026 (etapa 2):

- **Região do Supabase:** o projeto ficou em **us-east-1 (Estados Unidos)**, e não em São Paulo como planejado. O dono do projeto preferiu manter assim: num projeto de estudo, a diferença é só um pequeno atraso.
- **Como o banco é criado:** pelo script `supabase/migrations/0001_inicial.sql`, colado no SQL Editor do Supabase (ou rodado por conexão direta). Não é preciso instalar a CLI do Supabase nem o Docker.
- **Telas de conta separadas do app:** as telas de entrar, cadastrar e senha ficam sem a navegação do app (grupos de rotas `(auth)` e `(app)` no Next.js).
- **Perfil do paciente no primeiro acesso:** "Eu mesmo" ou "Outra pessoa" (ex.: um filho). Cada conta pode ser "o próprio paciente" uma única vez.
- **Consentimento:** o cadastro exige marcar o aviso de dados de saúde e "não substitui o médico". A data do aceite fica guardada no perfil.
- **Contraste e acessibilidade:** as cores das faixas no tema claro foram escurecidas e a borda dos campos de formulário ganhou mais contraste, para cumprir a WCAG AA. A skill `/acessibilidade` (`.claude/skills/acessibilidade/`) revisa contraste, toque, rótulos, teclado e leitor de tela sempre que uma tela muda.
- **Fora da etapa 2:** exclusão de conta (entra com as Configurações, porque exige uma chave secreta no servidor), login com Google (opcional) e as tabelas `push_subscriptions` e `imports` (etapas 7 e 6).

Decisões registradas em 30/11/2026 (etapa 3):

- **Valores fora de 20–600 mg/dL ("LO"/"HI" no glicosímetro):** **não são salvos.** O app mostra um alerta de emergência, que orienta a seguir o plano do médico e procurar atendimento (SAMU 192). Isso substitui o "pedir confirmação" da seção 3.2.
- **Momento sugerido pela hora do dia** (ex.: 7h → Jejum, 22h → Ao deitar). A pessoa pode trocar.
- **Data e hora** vêm preenchidas com "agora", no fuso do perfil. Não se aceita medição no futuro (tolerância de 5 minutos).
- **Aviso depois de salvar:** abaixo do limite de alerta (padrão 70), lembrar o plano de hipoglicemia; acima do limite (padrão 250), lembrar a orientação médica. Não é alarme médico.
- **Corrigir e apagar:** pelo histórico. Apagar pede confirmação. O banco só permite alterar ao dono do paciente ou a quem registrou.
- **"Registrado por":** por enquanto mostra só o nome do próprio usuário. Os nomes dos cuidadores chegam na etapa 5, que precisa de uma regra no banco para ler o nome de quem compartilha o paciente.
- Os dados de exemplo (`sample-data.ts`) foram removidos.

Decisões registradas em 30/11/2026 (etapas 4 a 7):

- **Gráfico:** feito em SVG próprio, sem biblioteca. Mostra a faixa-alvo como banda verde-clara e cada ponto com **cor e formato** da faixa (▼ baixo, ● no alvo, ▲ alto; um traço extra marca "muito"). Tem dica ao passar o mouse ou o dedo, navegação pelas setas do teclado com anúncio para leitor de tela, e a mesma informação em tabela.
- **Períodos do gráfico:** 24 h, 7, 30 e 90 dias, ou datas escolhidas. O resumo mostra **% de medições no alvo** (meta comum: mais de 70%), média e distribuição por faixa. Com medições de ponta de dedo, o "% no alvo" é uma aproximação do "tempo no alvo" do consenso, que usa sensor contínuo.
- **Ajustes:** unidade (mg/dL ou mmol/L) por pessoa; metas e limites de aviso por paciente, editáveis só pelo dono, com botão para voltar ao padrão; edição dos dados do paciente. As metas por momento do dia ficam para depois.
- **Cuidadores (etapa 5):** convite por **link** (vale 7 dias e serve para uma pessoa), que pode ser enviado por WhatsApp, e-mail ou mensagem. Quem abre o link, logado, vê de quem é o convite e aceita. Quem não tem conta cria uma e volta direto ao convite. O dono remove cuidadores, e o cuidador pode deixar de acompanhar. Quem acompanha mais de um paciente troca na página Cuidadores. Quem acompanha o mesmo paciente vê o nome um do outro ("Registrado por Carlos").
- **Importação (etapa 6):** o arquivo é lido **no navegador** (com prévia) e o servidor confere tudo de novo. LibreView em inglês ou português, reconhecido automaticamente: entram as leituras automáticas (tipo 0) e de escaneamento (tipo 1). Outros formatos usam a escolha manual das colunas. Medições repetidas (mesmo minuto e valor, de qualquer origem) são ignoradas. O limite é de 30 000 medições por arquivo, e as importadas entram com momento "Outro".
- **Alertas (etapa 7):** notificação no navegador (Web Push, com chaves VAPID) para **todos que acompanham o paciente, menos quem registrou**: o dono e os cuidadores ativos com alertas ligados. O alerta de hipoglicemia fica na tela até alguém tocar, e tocar marca o alerta como aberto. Cada cuidador pode silenciar os alertas por paciente.
- **E-mail e repetição em 15 minutos:** o código está pronto, mas precisa de chaves secretas no servidor (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CRON_SECRET`) e de um agendador (Vercel Cron). **Ligar na etapa 8.**

Decisões registradas em 01/12/2026 (etapa 8, publicação):

- **Código no GitHub:** repositório **público** em https://github.com/LucasRanolphi/glicoapp, para servir de portfólio (gratuito). As chaves secretas (`web/.env.local`) nunca vão para o GitHub. Antes de publicar, todo o histórico foi conferido e não tem nenhuma chave.
- **E-mail escondido:** os salvamentos (commits) usam o e-mail privado do GitHub (`213232121+LucasRanolphi@users.noreply.github.com`), e não o e-mail pessoal. O histórico anterior foi corrigido antes do primeiro envio.
- **Versão oficial:** o trabalho do branch `etapa-2-supabase` foi juntado ao `main`, que é a versão que a Vercel publica.
- **App no ar:** https://glicoapp-kappa.vercel.app (Vercel, plano gratuito Hobby, pasta raiz `web`). Cada envio ao `main` no GitHub publica uma versão nova sozinho. O link também está no README.
- **Chaves na Vercel:** as 3 que começam com `NEXT_PUBLIC_` são do tipo **Config**, porque são públicas de propósito e a Vercel não aceita que sejam "Secret". `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` são **Secret**. Lição aprendida: gravar os valores pelo Git Bash (`vercel env update`), porque o PowerShell coloca um caractere invisível (BOM) no começo do valor.
- **Supabase (Authentication → URL Configuration):** Site URL = `https://glicoapp-kappa.vercel.app`. Redirect URLs = o mesmo endereço com `/**` e também `http://localhost:3000/**`, para continuar rodando no computador. Testado: login e link de "esqueci a senha" funcionam no site publicado.
- **Ainda não ligado (etapa 8b):** alerta por e-mail e repetição do alerta de hipoglicemia. Faltam `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ALERT_EMAIL_FROM`, `CRON_SECRET` e o agendador.

### Formato LibreView (conhecido por fontes da comunidade, sem documentação oficial)
- Linha 1: metadados ("Glucose Data", data de geração, nome do paciente). Deve ser ignorada.
- Linha 2: cabeçalho. As colunas relevantes para o MVP são:
  - `Device Timestamp`: data e hora, no formato **MM-DD-AAAA HH:MM** (mês primeiro).
  - `Record Type`: `0` = leitura automática a cada 15 min; `1` = leitura por escaneamento. Os outros tipos (insulina, comida, notas) são ignorados no MVP.
  - `Historic Glucose mg/dL` (tipo 0) e `Scan Glucose mg/dL` (tipo 1): o valor.
- A unidade vem no nome da coluna (`mg/dL` ou `mmol/L`), conforme a configuração da conta.
- Contas em português podem exportar o cabeçalho traduzido e datas em outro formato. O importador deve detectar as colunas por nome em pt e en.
- Leituras de sensor (tipo 0) chegam a cerca de 96 por dia. O gráfico e o histórico precisam lidar com esse volume.
Pendências:

- [x] Exportar o ícone em PNG 192 e 512 px para o manifest do PWA.

*Só se o projeto um dia deixar de ser de estudo:* validar as faixas com um profissional de saúde, testar com um arquivo LibreView real, verificar a marca no INPI e cumprir as exigências da LGPD (seção 5.4).

---

## 9.1 Plano de desenvolvimento

O código fica em `web/` (ver `web/README.md`).

| Etapa | Conteúdo | Situação |
|---|---|---|
| 1. Base | Next.js 16 + TypeScript + Tailwind, identidade visual, idiomas pt-BR/en, layout responsivo (navegação inferior no celular, lateral no computador), manifest e ícones do PWA, regras de glicemia com testes, telas de Início e Histórico com dados fictícios | ✅ Concluída em 28/11/2026 |
| 2. Contas e banco | Projeto no Supabase, tabelas com RLS, cadastro, login e perfil do paciente | ✅ Concluída em 30/11/2026 |
| 3. Registro | Formulário de medição (valor, unidade, momento, horário), edição, exclusão e histórico real | ✅ Concluída em 30/11/2026 |
| 4. Metas e gráfico | Configuração de faixas e unidade, gráfico ao longo do tempo | ✅ Concluída em 30/11/2026 |
| 5. Cuidadores | Convite, aceite, permissões e "registrado por" | ✅ Código pronto em 30/11/2026 (migração 0002 aplicada no Supabase) |
| 6. Importação | CSV do LibreView e CSV genérico com mapeamento de colunas | ✅ Código pronto em 30/11/2026 (idem) |
| 7. Alertas | Push no navegador + e-mail, com repetição em hipoglicemia | ✅ Push pronto em 30/11/2026 (idem). E-mail e repetição ficam prontos, mas só ligam na publicação |
| 8. Publicação | Deploy na Vercel | ✅ No ar em 01/12/2026 (https://glicoapp-kappa.vercel.app). Falta ligar o e-mail e a repetição dos alertas (8b) |

---

## 10. Identidade visual

Arquivos-fonte em `identidade-visual/`: `logo.svg`, `icone.svg` (ícone do PWA) e `tokens.css` (referência de cores e fontes). No código, os tokens ficam em `web/src/app/globals.css`, e os ícones PNG são gerados por `npm run icones`.
Visualização: https://claude.ai/artifact/JcEsbT28CmcJQMaAxHmv9V

- **Símbolo:** uma gota de sangue com o traçado de um gráfico dentro (medição + acompanhamento).
- **Cor da marca:** azul `#2456C9` (tema escuro: `#7FA2F0`), sobre neutros levemente azulados.
- **Cores das faixas** (padrão do relatório AGP, que os médicos já conhecem):

| Faixa | mg/dL | Claro | Escuro | Símbolo |
|---|---|---|---|---|
| Muito baixo | < 54 | `#9B1C1C` | `#F07A7A` | ▼▼ |
| Baixo | 54–69 | `#D93F36` | `#F2958F` | ▼ |
| No alvo | 70–180 | `#23854B` | `#5CC98A` | ● |
| Alto | 181–250 | `#C98A00` | `#E8B84A` | ▲ |
| Muito alto | > 250 | `#C2540A` | `#F08A4B` | ▲▲ |

- **Tipografia** (Google Fonts, gratuitas): **Lexend** para títulos, **Atkinson Hyperlegible** para texto e **Atkinson Hyperlegible Mono** para números. As fontes Atkinson foram criadas para leitores com baixa visão, um ponto relevante porque problemas de visão são complicação comum do diabetes.
- **Regras:** cores de faixa só em valores de glicemia e sempre com símbolo e texto; números de glicemia em fonte grande; tema claro e escuro; toque mínimo de 44 px; contraste WCAG AA.

---

## 11. Glossário

| Termo | Significado |
|---|---|
| **Glicemia** | Concentração de glicose (açúcar) no sangue. |
| **mg/dL / mmol/L** | Unidades de medida da glicemia (1 mmol/L ≈ 18 mg/dL). |
| **Glicosímetro** | Aparelho que mede a glicemia com uma gota de sangue da ponta do dedo. |
| **CGM / sensor contínuo** | Sensor colado na pele (ex.: FreeStyle Libre, Dexcom) que mede a glicose a cada poucos minutos. |
| **Hipoglicemia** | Glicemia baixa (< 70 mg/dL). Pode causar tremor, suor, confusão e desmaio. É uma **emergência** quando grave. |
| **Hiperglicemia** | Glicemia alta (> 180 mg/dL). Quando persistente, causa complicações a longo prazo. |
| **Jejum** | Medição após ≥ 8 horas sem comer, geralmente ao acordar. |
| **Pós-prandial** | Medição feita depois de uma refeição (normalmente 2h depois). |
| **Diabetes tipo 1** | O corpo não produz insulina. O tratamento exige insulina diária e medições frequentes. |
| **Diabetes tipo 2** | O corpo usa mal a insulina. É tratado com dieta, exercício, remédios e, às vezes, insulina. |
| **Diabetes gestacional** | Surge na gravidez e tem metas mais rígidas. |
| **Insulina basal / rápida** | Basal: ação longa, mantém o nível ao longo do dia. Rápida: aplicada nas refeições. |
| **UI** | Unidades internacionais (medida da dose de insulina). |
| **Tempo no Alvo (TIR)** | Percentual do tempo ou das medições dentro da faixa-alvo (70 a 180). A meta comum é > 70%. |
| **HbA1c** | Exame de sangue que reflete a média da glicemia dos últimos ~3 meses. |
| **GMI** | HbA1c estimada a partir das medições registradas. |
| **PWA** | Progressive Web App: site instalável que se comporta como um app. |
| **LGPD** | Lei Geral de Proteção de Dados (Brasil). Dados de saúde são "sensíveis". |
| **RLS** | Row Level Security: regra no banco que garante que cada usuário só acessa os próprios dados. |
