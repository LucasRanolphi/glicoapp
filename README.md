<p align="center">
  <img src="identidade-visual/logo.svg" alt="GlicoApp" width="280">
</p>

<p align="center">
  <strong>Registro e acompanhamento de glicemia para pacientes com diabetes e seus cuidadores.</strong><br>
  Aplicativo web (PWA) responsivo, em português e inglês.
</p>

<p align="center">
  👉 <strong><a href="https://glicoapp-kappa.vercel.app">Experimente o app: glicoapp-kappa.vercel.app</a></strong>
</p>

> ⚠️ **Projeto de estudo**, feito para aprendizado e portfólio, com dados fictícios. O GlicoApp **não substitui orientação médica**, não sugere doses e não é um dispositivo médico de alarme.

---

## O problema

Quem tem diabetes, ou cuida de alguém com diabetes, precisa medir a glicemia várias vezes por dia, entender o que cada número significa e agir rápido quando o valor está perigoso. Isso costuma ser anotado em cadernos, planilhas ou aplicativos fechados, que não compartilham as informações com a família.

O GlicoApp junta tudo num só lugar. O paciente registra as medições, e os familiares que ele convidar acompanham os dados e recebem um aviso quando um valor sai da faixa segura.

## Funcionalidades

- **Registro rápido de medições**, pensado para levar poucos segundos no celular. O app sugere o momento da medição (jejum, depois do almoço, ao deitar…) conforme a hora do dia.
- **mg/dL ou mmol/L**, à escolha de cada pessoa, com conversão automática.
- **Faixas de glicemia** (muito baixo, baixo, no alvo, alto, muito alto) baseadas no Consenso Internacional de Tempo no Alvo e editáveis conforme a orientação do médico de cada paciente.
- **Gráfico ao longo do tempo** (24 h, 7, 30 e 90 dias ou datas escolhidas), com a faixa-alvo destacada, o percentual de medições no alvo e a média do período.
- **Cuidadores:** o paciente convida familiares por um link, que pode ser enviado por WhatsApp ou e-mail. Os cuidadores veem e registram medições, e cada registro mostra quem o lançou.
- **Alertas no navegador** para os cuidadores quando uma medição está muito baixa (hipoglicemia) ou muito alta.
- **Importação de arquivos** do LibreView (sensor FreeStyle Libre) e de outros aparelhos (CSV), sem duplicar medições.
- **Português e inglês**, com datas e números no formato de cada idioma.

## Destaques

- **Acessibilidade:** contraste WCAG AA, áreas de toque grandes e fontes criadas para leitores com baixa visão ([Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/)). Isso importa porque problemas de visão são uma complicação comum do diabetes. As cores das faixas **sempre** vêm acompanhadas de símbolo e texto (▼ baixo, ● no alvo, ▲ alto), para quem não distingue cores. O gráfico também pode ser navegado pelo teclado e lido por leitor de tela.
- **Privacidade por padrão:** as regras de acesso ficam no próprio banco de dados (Row Level Security). Cada pessoa só vê os próprios dados ou os dos pacientes que a convidaram, mesmo que alguém tente burlar as telas.
- **Testes automáticos** para as regras de glicemia, a leitura de CSV e as estatísticas.
- **Instalável (PWA):** funciona direto no navegador e pode ser adicionado à tela inicial do celular.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Interface | [Next.js 16](https://nextjs.org/) (React) + TypeScript |
| Estilo | [Tailwind CSS v4](https://tailwindcss.com/) |
| Banco, login e segurança | [Supabase](https://supabase.com/) (PostgreSQL + Auth + RLS) |
| Alertas | Web Push (VAPID) |
| Idiomas | [next-intl](https://next-intl.dev/) |
| Gráfico | SVG próprio, sem biblioteca |
| Testes | [Vitest](https://vitest.dev/) |

## Estrutura do repositório

| Pasta / arquivo | Conteúdo |
|---|---|
| [`web/`](web/) | Código do aplicativo. O [README técnico](web/README.md) explica como rodar no computador. |
| [`supabase/migrations/`](supabase/migrations/) | Scripts que criam as tabelas e as regras de segurança do banco. |
| [`identidade-visual/`](identidade-visual/) | Logo, ícone e paleta de cores. |
| [`exemplos/`](exemplos/) | Arquivo fictício do LibreView para testar a importação. |
| [`PROJETO.md`](PROJETO.md) | Documento do produto: premissas, decisões e plano de desenvolvimento. |

## Como rodar

Veja o passo a passo em [`web/README.md`](web/README.md). Em resumo: crie um projeto gratuito no Supabase, rode os scripts de `supabase/migrations/`, preencha o `web/.env.local` a partir do `web/.env.example` e rode `npm install` e `npm run dev` dentro de `web/`.

---

## English summary

**Live demo:** https://glicoapp-kappa.vercel.app

**GlicoApp** is a study project: a responsive web app (PWA) for people with diabetes and their caregivers to log blood glucose readings (mg/dL or mmol/L), view trends on a chart with configurable target ranges, invite family members to follow along, import LibreView/CSV files, and send browser push alerts when a reading is dangerously low or high. Built with Next.js 16, TypeScript, Tailwind CSS and Supabase (with Row Level Security), with a strong focus on accessibility (WCAG AA, color-blind-safe range indicators, low-vision-friendly fonts). Available in Portuguese and English. *Not a medical device; for learning purposes only, using fictional data.*
