// Gera os ícones PNG do app a partir do desenho do símbolo.
// Uso: npm run icones
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const AZUL = "#2456C9";
const GOTA = "M256 78C256 78 128 226 128 314a128 128 0 0 0 256 0C384 226 256 78 256 78Z";
const TRACO = "172,326 214,326 238,278 270,372 294,306 336,306";

/** rx: cantos arredondados; escala: tamanho do símbolo (maskable precisa de margem). */
function svg({ rx, escala }) {
  const t = 256 * (1 - escala);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rx}" fill="${AZUL}"/>
  <g transform="translate(${t} ${t}) scale(${escala})">
    <path d="${GOTA}" fill="#FFFFFF"/>
    <polyline points="${TRACO}" fill="none" stroke="${AZUL}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
}

const SAIDAS = [
  { arquivo: "public/icons/icon-192.png", tamanho: 192, rx: 112, escala: 1 },
  { arquivo: "public/icons/icon-512.png", tamanho: 512, rx: 112, escala: 1 },
  // Maskable: fundo cheio e símbolo dentro da zona segura (80% central).
  { arquivo: "public/icons/icon-maskable-512.png", tamanho: 512, rx: 0, escala: 0.8 },
  // iOS arredonda os cantos sozinho.
  { arquivo: "src/app/apple-icon.png", tamanho: 180, rx: 0, escala: 0.9 },
  { arquivo: "src/app/icon.png", tamanho: 64, rx: 112, escala: 1 },
];

await mkdir("public/icons", { recursive: true });
for (const s of SAIDAS) {
  await sharp(Buffer.from(svg(s))).resize(s.tamanho, s.tamanho).png().toFile(s.arquivo);
  console.log("gerado:", s.arquivo);
}
