# GlicoApp (web)

Aplicativo web (PWA) de registro e acompanhamento de glicemia. As premissas do projeto estão em [`../PROJETO.md`](../PROJETO.md).

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:3000
```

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
src/app/             páginas (App Router) e manifest do PWA
src/components/      componentes de interface
src/i18n/            configuração de idioma (next-intl, sem rota por idioma)
src/lib/glucose.ts   regras de glicemia: unidades, faixas, alertas
src/lib/sample-data.ts  dados fictícios usados até existir o banco
```

## Convenções

- Glicemia é sempre guardada em **mg/dL inteiro**. mmol/L só na entrada e na exibição.
- Cores de faixa (`text-range-*`) só em valores de glicemia, sempre com símbolo e texto (`RangeBadge`).
- Nenhum texto fixo no código: tudo em `messages/`.
- Esta versão do Next.js (16) tem mudanças de API. Consulte `node_modules/next/dist/docs/` antes de usar recursos novos.
