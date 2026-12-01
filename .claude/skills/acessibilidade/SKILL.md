---
name: acessibilidade
description: Revisa a acessibilidade do GlicoApp (contraste de cores WCAG AA, tamanho de toque, cor nunca sozinha, rótulos, teclado, leitor de tela, movimento, idioma). Use quando o usuário pedir uma revisão de acessibilidade ou contraste, e sempre que criar ou alterar telas, componentes ou cores em web/src.
---

# Revisão de acessibilidade do GlicoApp

O público inclui idosos e pessoas com baixa visão (a retinopatia diabética é comum), daltônicos e usuários de leitor de tela. A meta é **WCAG 2.2 nível AA** (ver PROJETO.md, seção 5.5).

O dono do projeto **não é programador**. Ele precisa de um relatório em linguagem simples, e cada problema vem com uma explicação de por que importa para quem usa o app.

## Como fazer a revisão

Se o pedido citar telas ou arquivos específicos, revise só esses. Senão, revise `web/src/` inteiro.

### 1. Contraste (automático)
Rode na raiz do projeto:
```bash
node .claude/skills/acessibilidade/contraste.mjs
```
O script lê as cores de `web/src/app/globals.css` e mede cada combinação de texto e fundo nos temas claro e escuro. As notas mínimas são: **4,5** para texto (WCAG 1.4.3) e **3** para bordas de campos, ícones e contorno de foco (1.4.11).
- Ao criar uma cor nova ou um par novo de texto e fundo, acrescente o par em `PAIRS` no script.
- Ao corrigir uma cor, mantenha o tom (o amarelo continua amarelo) e atualize também `identidade-visual/tokens.css`.

### 2. Itens para conferir no código
Procure nos arquivos `.tsx` com Grep e leia os trechos encontrados:

| # | Item | O que procurar | Regra |
|---|---|---|---|
| 1 | **Tamanho de toque** | `<button`, `<Link`, `<a `, `<select`, `<input` | Altura/largura ≥ 44 px: `min-h-11` (44 px) ou maior (WCAG 2.5.8, e a meta do projeto é 44 px). |
| 2 | **Cor nunca sozinha** | `text-range-`, `bg-range-` | As cores de faixa só aparecem com símbolo e texto (use `RangeBadge`). A interface usa só azul e neutros: vermelho, amarelo e verde são exclusivos das faixas, inclusive em mensagens de erro (1.4.1). |
| 3 | **Rótulos** | `<input`, `<select`, `<textarea` | Todo campo tem `<label htmlFor>` ou `aria-label`. Dicas e erros ligados por `aria-describedby`, e `aria-invalid` quando houver erro (1.3.1, 3.3.1, 3.3.2). Prefira os componentes de `web/src/components/form.tsx`. |
| 4 | **Teclado e foco** | `onClick` em `div`/`span`, `tabIndex`, `outline-none` | Ações só em `<button>`/`<a>`. Não remover o contorno de foco (`:focus-visible` em globals.css) (2.1.1, 2.4.7). |
| 5 | **Ícones e imagens** | `<svg`, `<img`, `next/image` | Ícone decorativo: `aria-hidden="true"`. Ícone sozinho num botão: `aria-label` no botão. Imagem com `alt` (1.1.1). |
| 6 | **Avisos para leitor de tela** | erros de formulário, mensagens de sucesso | Erro geral com `role="alert"`, confirmação com `role="status"` (4.1.3). |
| 7 | **Estrutura** | `<h1`, `<main`, `<nav` | Uma `h1` por página, títulos em ordem e `<nav>` com `aria-label` (1.3.1, 2.4.6). |
| 8 | **Movimento** | `animate-`, `transition` | Respeitar `prefers-reduced-motion`. A regra global já existe em globals.css: não sobrescrever (2.3.3). |
| 9 | **Idioma e textos** | `<html lang`, textos fixos em JSX | `lang` vem do next-intl. Nenhum texto fixo no código: tudo em `web/messages/` (3.1.1). |
| 10 | **Valores de glicemia** | `formatGlucose`, unidades | Número sempre com a unidade (mg/dL ou mmol/L) e a faixa em texto. Usar `font-num tabular-nums`. |

### 3. Relatório para o usuário
Responda em português simples:

1. **Resumo:** "X de Y itens passam".
2. **Tabela** com as colunas **Item · Passa/Falha · Onde · Por que importa**. Na coluna "Por que importa", diga quem é afetado (ex.: "quem usa leitor de tela não sabe o que digitar nesta caixa").
3. **Sugestão de correção** para cada falha, explicada sem jargão.
4. **Não corrija nada sem perguntar.** O usuário trabalha um passo por vez: pergunte "Posso corrigir? sim ou não". Depois de corrigir, rode o script de novo, junto com `npm test`, `npm run lint` e `npm run build` em `web/`.

## Limites
A revisão automática não substitui o teste real. Quando fizer sentido, sugira testar com o leitor de tela do Windows (Narrador: Ctrl + Win + Enter) e navegar só com a tecla Tab.
