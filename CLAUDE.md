# GlicoApp

App web (PWA) de acompanhamento de glicemia para pacientes e cuidadores. **Projeto de estudo**, com dados fictícios.

- **Premissas, decisões e plano de etapas:** `PROJETO.md`. Leia antes de qualquer tarefa; o plano está na seção 9.1.
- **Código:** `web/` (Next.js 16, TypeScript, Tailwind v4, next-intl). Ver `web/README.md` e `web/AGENTS.md`.
- **Identidade visual:** `identidade-visual/` e `PROJETO.md` seção 10.
- **Exemplo de importação:** `exemplos/libreview-exemplo.csv` (fictício).

- **Banco de dados:** `supabase/migrations/` (scripts SQL do Supabase).

## Como trabalhar com o dono do projeto
- Responder em **português**.
- **Ele não é programador.** Explique tudo em linguagem simples, sem jargão técnico.
- **Um passo por vez:** antes de cada passo, explique e pergunte no texto da conversa; só execute o que ele aceitar.
- O conhecimento dele sobre diabetes é limitado: explique os conceitos de saúde envolvidos em cada decisão.
- Ao fechar uma decisão, registre-a em `PROJETO.md`.

## Estado atual (30/11/2026)
- Etapas 1 a 4 concluídas. O código das etapas 5 (cuidadores), 6 (importação) e 7 (alertas) também está pronto.
- O projeto no Supabase (`ykpsbcasaoqzrskgltue`, região us-east-1) tem a migração `0001_inicial.sql` aplicada. **A `0002_cuidadores_importacao_alertas.sql` ainda não foi aplicada:** sem ela, as telas de Cuidadores, Importar e Alertas dão erro.
- O `web/.env.local` (URL, chave anon e chaves VAPID) existe só na máquina do usuário.
- Próxima: **etapa 8 (publicação)**, que liga também o e-mail e a repetição dos alertas. O usuário pediu para parar antes dela.
- Ao mexer em telas ou cores, use a skill `/acessibilidade`.
- O trabalho está no branch `etapa-2-supabase` (ainda não juntado ao `main`).
