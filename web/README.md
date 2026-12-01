# GlicoApp (web)

Aplicativo web (PWA) de registro e acompanhamento de glicemia. As premissas do projeto estão em [`../PROJETO.md`](../PROJETO.md).

## Como rodar

1. **Banco de dados (uma vez por projeto Supabase):** no painel do Supabase, abra o SQL Editor e rode, **em ordem**, cada arquivo de [`../supabase/migrations/`](../supabase/migrations/) (`0001_inicial.sql`, depois `0002_cuidadores_importacao_alertas.sql`).
2. **Endereços de login:** em Authentication → URL Configuration, use Site URL `http://localhost:3000` e Redirect URL `http://localhost:3000/**`.
3. **Configuração local:** copie `.env.example` para `.env.local` e preencha a Project URL e a chave **anon** (nunca a `service_role`). Gere as chaves dos alertas com `npx web-push generate-vapid-keys`. Sem esse arquivo, o app abre a tela de login com um aviso.
4. **Alertas por e-mail e repetição do alerta de hipoglicemia (opcional, na publicação):** preencha `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ALERT_EMAIL_FROM` e `CRON_SECRET`, e agende uma chamada a `/api/alertas/repetir` a cada 5 minutos, com o cabeçalho `Authorization: Bearer <CRON_SECRET>`.
5. Instale e rode:

```bash
npm install
npm run dev      # abre em http://localhost:3000
```

> Se `npm test` falhar em todos os arquivos com `Cannot read properties of undefined (reading 'config')`, o terminal está na pasta com a letra do disco minúscula (`c:\PROJETO\web`). O Vitest carrega o próprio módulo duas vezes. Entre na pasta com a letra maiúscula (`cd C:\PROJETO\web`; no Git Bash, `cd /c && cd /c/PROJETO/web`) e rode de novo.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm test` | Testes (Vitest) |
| `npm run lint` | Verificação de código (ESLint) |
| `npm run icones` | Gera os ícones PNG a partir do símbolo |

## Estrutura

```
messages/            textos da interface (pt-BR.json, en.json)
scripts/             utilitários (geração de ícones)
src/app/(app)/       telas do app (exigem login, com navegação)
src/app/(auth)/      entrar, cadastrar, recuperar senha, nova senha
src/app/auth/confirm/  destino dos links enviados por e-mail
src/app/actions/     Server Actions (login, cadastro, paciente, idioma)
src/components/      componentes de interface (form.tsx: campos de formulário)
src/i18n/            configuração de idioma (next-intl, sem rota por idioma)
src/lib/glucose.ts   regras de glicemia: unidades, faixas, alertas
src/lib/session.ts   usuário logado, perfil e paciente atual
src/lib/supabase/    clientes do Supabase (servidor e navegador)
src/lib/readings.ts  ler medições e metas do banco
src/lib/datetime.ts  hora local do usuário ↔ UTC
src/lib/stats.ts     resumo do período (% no alvo, média)
src/lib/csv.ts       leitura de CSV (LibreView e genérico)
src/lib/alerts.ts    envio dos alertas (Web Push; e-mail opcional)
public/sw.js         service worker: mostra as notificações
src/proxy.ts         renova a sessão e manda para /entrar quem não está logado
../supabase/migrations/  tabelas, gatilhos e regras de segurança (RLS)
```

## Convenções

- Glicemia é sempre guardada em **mg/dL inteiro**. mmol/L só na entrada e na exibição.
- Cores de faixa (`text-range-*`) só em valores de glicemia, sempre com símbolo e texto (`RangeBadge`).
- Nenhum texto fixo no código: tudo em `messages/`.
- O acesso aos dados é garantido pelas regras do banco (RLS), não só pelas telas. Toda tabela nova precisa de RLS e de políticas no script de migração.
- Mensagens de erro de formulário usam ícone + texto em cor neutra (o vermelho é só das faixas).
- Esta versão do Next.js (16) tem mudanças de API. Consulte `node_modules/next/dist/docs/` antes de usar recursos novos.
