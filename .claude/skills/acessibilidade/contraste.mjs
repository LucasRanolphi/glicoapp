#!/usr/bin/env node
/**
 * Mede o contraste das cores do GlicoApp pela régua WCAG 2.2 (nível AA).
 * Lê as cores direto de web/src/app/globals.css, então sempre mede as cores atuais.
 *
 * Uso (na raiz do projeto):  node .claude/skills/acessibilidade/contraste.mjs
 * Sai com código 1 se alguma combinação falhar.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = resolve(here, "../../../web/src/app/globals.css");
const css = readFileSync(cssPath, "utf8");

/** Lê as variáveis --nome: #hex de um bloco que começa logo depois de `opener`. */
function readBlock(opener) {
  const start = css.indexOf(opener);
  if (start === -1) throw new Error(`Bloco não encontrado em globals.css: ${opener}`);
  const open = css.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (; end < css.length; end++) {
    if (css[end] === "{") depth++;
    if (css[end] === "}" && --depth === 0) break;
  }
  const vars = {};
  for (const m of css.slice(open, end).matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) {
    vars[m[1]] = m[2].toLowerCase();
  }
  return vars;
}

const themes = {
  claro: readBlock(":root {"),
  escuro: readBlock(':root[data-theme="dark"]'),
};
const darkMedia = readBlock(':root:not([data-theme="light"])');

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [descrição, cor do texto/elemento, cor do fundo, nota mínima]
// 4.5 = texto normal (WCAG 1.4.3) · 3 = bordas de campos e ícones (WCAG 1.4.11)
const PAIRS = [
  ["Texto principal no fundo", "ink", "bg", 4.5],
  ["Texto principal nos cartões", "ink", "surface", 4.5],
  ["Texto secundário (cinza) no fundo", "muted", "bg", 4.5],
  ["Texto secundário nos cartões", "muted", "surface", 4.5],
  ["Links azuis nos cartões", "primary", "surface", 4.5],
  ["Links azuis no fundo", "primary", "bg", 4.5],
  ["Texto do botão azul", "on-primary", "primary", 4.5],
  ["Texto do botão azul (mouse em cima)", "on-primary", "primary-hover", 4.5],
  ["Texto nos avisos azuis", "ink", "primary-soft", 4.5],
  ["Menu ativo (azul no azul-claro)", "primary", "primary-soft", 4.5],
  ["Borda dos campos de formulário", "field", "surface", 3],
  ["Contorno de foco (teclado) no fundo", "primary", "bg", 3],
  ...[
    ["very-low", "Muito baixo"],
    ["low", "Baixo"],
    ["in", "No alvo"],
    ["high", "Alto"],
    ["very-high", "Muito alto"],
  ].flatMap(([key, label]) => [
    [`Faixa ${label} nos cartões`, `range-${key}`, "surface", 4.5],
    [`Faixa ${label} no fundo`, `range-${key}`, "bg", 4.5],
  ]),
];

let failures = 0;
for (const [theme, vars] of Object.entries(themes)) {
  console.log(`\n=== Tema ${theme}`);
  for (const [label, fg, bg, min] of PAIRS) {
    if (!vars[fg] || !vars[bg]) {
      console.log(`AUSENTE  ${label}: falta --${!vars[fg] ? fg : bg}`);
      failures++;
      continue;
    }
    const r = ratio(vars[fg], vars[bg]);
    const ok = r >= min;
    if (!ok) failures++;
    console.log(`${ok ? "PASSA" : "FALHA"}  ${r.toFixed(2).padStart(5)} (mín ${min})  ${label}`);
  }
}

// Os dois blocos do tema escuro (automático e forçado) precisam ser iguais.
const diff = Object.keys({ ...darkMedia, ...themes.escuro }).filter(
  (k) => darkMedia[k] !== themes.escuro[k],
);
if (diff.length) {
  failures++;
  console.log(`\nFALHA  Os dois blocos do tema escuro diferem em: ${diff.map((k) => `--${k}`).join(", ")}`);
}

console.log(failures ? `\n${failures} problema(s) de contraste.` : "\nTodas as combinações passam.");
process.exit(failures ? 1 : 0);
