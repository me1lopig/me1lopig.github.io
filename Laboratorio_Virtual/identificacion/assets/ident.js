/* Ensayos de identificación · piezas comunes. Se carga después de lab.js.
   Para añadir un ensayo: crea su .html y añade una entrada a ENSAYOS. Aparece en el portal y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'atterberg', href: 'limites-atterberg.html', menu: 'Límites de Atterberg', nombre: 'Límites de Atterberg',
    resumen: 'La pasta se golpea en la cuchara y se rueda en cilindros de 3 mm. Dice con qué humedad el suelo fluye y con cuál deja de ser plástico.',
    obtienes: 'LL, LP, IP y símbolo en la carta de plasticidad', norma: 'UNE-EN ISO 17892-12'
  }
];

function navegar(actual) {
  const nav = document.getElementById('labnav');
  nav.setAttribute('aria-label', 'Ensayos');
  nav.innerHTML = '<a class="casa" href="index.html"' + (actual ? '' : ' aria-current="page"') + '><svg viewBox="0 0 15 24" aria-hidden="true"><path d="M1 9a6.5 6.5 0 0 0 13 0z" fill="#d79a63"/><path d="M0 9h15M7.5 16v5M2 22h11" stroke="#a9b8be" stroke-width="2.4"/></svg>Identificación</a>' +
    ENSAYOS.map(e => '<a href="' + e.href + '"' + (e.id === actual ? ' aria-current="page"' : '') + '>' + e.menu + '</a>').join('') +
    '<a class="otro" href="../">Laboratorio Virtual</a>';
}

/* Dibujos. Lienzo de 300 × 268 */
const rect = (x, y, w, h, f, e = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + e + '/>';
const txt = (x, y, t, a = 'middle') => '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + t + '</text>';
const grupo = s => '<g font-size="15" fill="var(--tinta)">' + s + '</g>';
const DEFS = '<defs><linearGradient id="rollo" x2="0" y2="1"><stop stop-color="#99613b"/><stop offset=".35" stop-color="#e0ab74"/><stop offset="1" stop-color="#8a5231"/></linearGradient><linearGradient id="varilla" x2="0" y2="1"><stop stop-color="#4b606b"/><stop offset=".35" stop-color="#d5dee1"/><stop offset="1" stop-color="#4b606b"/></linearGradient><linearGradient id="laton"><stop stop-color="#9a7421"/><stop offset=".45" stop-color="#ecd08a"/><stop offset="1" stop-color="#9a7421"/></linearGradient><clipPath id="boca"><circle cx="128" cy="82" r="63"/></clipPath></defs>';

/* Cuchara de Casagrande. cierre: mm de ranura cerrada. avance: golpes dados entre los necesarios. giro: vuelta de la manivela, de 0 a 1 */
function cuchara({cierre = 0, avance = 0, giro = 0, texto = ''}) {
  const c = cierre, e = 1.7, cy = 82, cx = 128, g0 = 9 - 3.5 * Math.min(1, avance), pts = [];
  for (let y = -64; y <= 64; y += 2) pts.push([y, g0 * Math.min(1, Math.max(0, c ? (Math.abs(y) - c * e / 2) / (1 + 8 * Math.min(1, c / 6)) : 1))]);
  let s = DEFS + '<circle cx="' + cx + '" cy="' + cy + '" r="75" fill="url(#laton)" stroke="#7a5a14"/><circle cx="' + cx + '" cy="' + cy + '" r="63" fill="#c68a58"/>';
  s += '<g clip-path="url(#boca)"><path d="M' + pts.map(([y, g]) => (cx - g) + ' ' + (cy + y)).join('L') + 'L' + pts.slice().reverse().map(([y, g]) => (cx + g) + ' ' + (cy + y)).join('L') + 'Z" fill="#ecd08a" stroke="#6f4124" stroke-width="1.5"/>' + (c > 0 ? '<path d="M' + cx + ' ' + (cy - c * e / 2) + 'v' + c * e + '" stroke="#6f4124" stroke-width="1.5" stroke-dasharray="3 3"/>' : '') + '</g>';
  const m = 13 * e / 2; s += '<path d="M' + (cx + 18) + ' ' + (cy - m) + 'H218M' + (cx + 18) + ' ' + (cy + m) + 'H218" stroke="var(--tinta)" stroke-dasharray="4 3"/><path d="M212 ' + (cy - m) + 'v' + 2 * m + '" stroke="var(--tinta)" stroke-width="2"/>' + txt(224, cy + 5, '13 mm', 'start');
  const h = giro < .8 ? giro / .8 * 20 : 0, y = 222 - h;        // la leva la sube y la deja caer
  s += rect(40, 226, 220, 18, '#2c4551', 'rx="2"') + rect(226, 170, 12, 56, 'var(--acero)') + '<circle cx="232" cy="182" r="9" fill="#8fa1a9" stroke="var(--acero)" stroke-width="2"/><path d="M232 182l' + 16 * Math.cos(giro * 6.283) + ' ' + 16 * Math.sin(giro * 6.283) + '" stroke="var(--tinta)" stroke-width="4" stroke-linecap="round"/>';
  s += '<path d="M78 ' + (y - 38) + 'H178Q172 ' + y + ' 128 ' + y + 'T78 ' + (y - 38) + 'Z" fill="url(#laton)" stroke="#7a5a14"/><path d="M178 ' + (y - 37) + 'L228 182" stroke="#7a5a14" stroke-width="5"/>';
  return grupo(s + txt(150, 262, texto));
}

/* Rollito sobre la placa. d: diámetro en mm. grieta: de 0 a 1. roto: en trozos. mueve: desplazamiento sobre la placa */
function rollito({d = 8, grieta = 0, roto = false, mueve = 0, texto = 'Arriba, ampliado. Abajo, en la placa'}) {
  const k = 9, e = 1.85, gr = roto ? 1 : grieta, h = d * k, yc = 48;
  let s = DEFS + rect(14, 8, 272, 140, '#f7faf9', 'stroke="var(--linea)" rx="4"');
  if (roto) s += [[16, 62, -3], [86, 48, 4], [142, 58, -5], [208, 40, 6], [256, 28, -4]].map(([x, w, g]) => '<rect x="' + x + '" y="' + (yc - h / 2) + '" width="' + w + '" height="' + h + '" rx="5" fill="url(#rollo)" stroke="#6f4124" transform="rotate(' + g + ' ' + (x + w / 2) + ' ' + yc + ')"/>').join('');
  else s += rect(14.5, yc - h / 2, 271, h, 'url(#rollo)', 'stroke="#6f4124"');
  if (gr > 0) s += '<g stroke="#40200f" stroke-width="' + (1 + gr) + '" opacity="' + Math.min(1, .3 + gr) + '" fill="none">' + [34, 60, 102, 126, 168, 196, 232, 268].slice(0, Math.ceil(gr * 8)).map((x, i) => '<path d="M' + x + ' ' + (yc - h / 2 + 1) + 'l' + (i % 2 ? 3 : -3) + ' ' + h * .28 * gr + 'l' + (i % 2 ? -2 : 4) + ' ' + h * .3 * gr + '"/>').join('') + '</g>';
  s += rect(14.5, 108, 271, 27, 'url(#varilla)') + txt(150, 104, 'Varilla de 3 mm') + rect(8, 160, 284, 84, '#e3f0f3', 'stroke="#9fb8bf" rx="3"');
  const L = Math.min(272, 1000 / (Math.PI * d * d / 4) * e), y = 202 + mueve, a = Math.max(4, d * e);   // 1 cm³ de suelo
  if (roto) { const n = Math.max(4, Math.round(L / 24)); s += Array.from({length: n}, (_, i) => '<rect x="' + (150 - L / 2 + i * L / n) + '" y="' + (y - a / 2 + (i % 2 ? 3 : -3)) + '" width="' + (L / n - 3) + '" height="' + a + '" rx="2" fill="#b77b4b" stroke="#6f4124" stroke-width=".8"/>').join(''); }
  else s += rect(150 - L / 2, y - a / 2, L, a, '#c68a58', 'rx="' + Math.min(5, a / 2) + '" stroke="#6f4124"');
  return grupo(s + txt(150, 262, texto));
}

window.IDE = {ENSAYOS, navegar, cuchara, rollito, rect, txt, grupo};
})();
