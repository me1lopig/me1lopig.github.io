/* Ensayos de compactación · piezas comunes. Se carga después de lab.js.
   Para añadir un ensayo: crea su .html y añade una entrada a ENSAYOS. Aparece en el portal y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'proctor', href: 'proctor.html', menu: 'Proctor', nombre: 'Proctor normal y modificado',
    resumen: 'El suelo se compacta por capas en un molde, siempre con la misma energía y cada vez con más agua. Dice con qué humedad queda más denso.',
    obtienes: 'Densidad seca máxima y humedad óptima', norma: 'UNE 103500 y UNE 103501'
  }
];
const {fmt} = LAB;

function navegar(actual) {
  const nav = document.getElementById('labnav');
  nav.setAttribute('aria-label', 'Ensayos');
  nav.innerHTML = '<a class="casa" href="index.html"' + (actual ? '' : ' aria-current="page"') + '><svg viewBox="0 0 15 24" aria-hidden="true"><path d="M7.5 1v7M4 8h7v4H4z" stroke="#a9b8be" stroke-width="2" fill="#a9b8be"/><path d="M1.500 11v11h12V11" fill="none" stroke="#a9b8be" stroke-width="2"/><rect x="3" y="14" width="9" height="7" fill="#d79a63"/></svg>Compactación</a>' +
    ENSAYOS.map(e => '<a href="' + e.href + '"' + (e.id === actual ? ' aria-current="page"' : '') + '>' + e.menu + '</a>').join('') +
    '<a class="otro" href="../">Laboratorio Virtual</a>';
}

/* Dibujos. Lienzo de 300 × 268 */
const rect = (x, y, w, h, f, e = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + e + '/>';
const txt = (x, y, t, a = 'middle') => '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + t + '</text>';
const grupo = s => '<g font-size="15" fill="var(--tinta)">' + s + '</g>';
const az = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };   // granos repartidos siempre igual
const DEFS = '<defs><linearGradient id="acerom"><stop stop-color="#4b606b"/><stop offset=".45" stop-color="#c4d0d4"/><stop offset="1" stop-color="#4b606b"/></linearGradient></defs>';
/* Color del suelo según lo mojado que está, de 0 a 1 */
function color(t) { const a = [217, 185, 141], b = [120, 74, 42], k = Math.min(1, Math.max(0, t)); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join() + ')'; }

/* Molde en sección. D y H en mm. alturas: espesor de cada capa ya compactada. suelta: espesor de la capa que se está golpeando.
   maza: altura de 0 a 1, o null. lado: posición del golpe, de -1 a 1. collar: puesto o quitado. mojado: de 0 a 1 */
function molde({D, H, alturas = [], suelta = 0, maza = null, lado = 0, collar = true, mojado = .4, texto = ''}) {
  const e = .86, w = D * e, x0 = 150 - w / 2, yb = 232, yt = yb - H * e, hc = 60 * e, c = color(mojado);
  let s = DEFS, y = yb;
  alturas.forEach((h, i) => { let a = h * e; if (!collar && y - a < yt) a = Math.max(0, y - yt); y -= a; s += rect(x0, y, w, a, c) + (i || a ? '<path d="M' + x0 + ' ' + y + 'h' + w + '" stroke="#5c3a20" stroke-width="1.2" stroke-dasharray="5 4"/>' : ''); });
  if (suelta > 0) { const a = suelta * e; y -= a; s += rect(x0, y, w, a, c, 'opacity=".72"') + Array.from({length: 26}, (_, i) => '<circle cx="' + (x0 + 4 + (w - 8) * az(i, 1)) + '" cy="' + (y + 2 + Math.max(0, a - 4) * az(i, 2)) + '" r="1.7" fill="#5c3a20" opacity=".55"/>').join(''); }
  s += [x0 - 9, x0 + w].map(x => rect(x, yt, 9, H * e, 'url(#acerom)', 'stroke="#4b606b"') + (collar ? rect(x, yt - hc, 9, hc - 2, '#a9b8be', 'stroke="#4b606b"') : '')).join('') + rect(x0 - 26, yb, w + 52, 11, '#2c4551', 'rx="2"');
  if (maza != null) { const m = 24, X = 150 + lado * (w / 2 - m - 2), ym = y - 1 - 62 * maza; s += rect(X - m, ym - 22, 2 * m, 22, 'url(#acerom)', 'stroke="#4b606b" rx="2"') + rect(X - 3, Math.min(4, ym - 90), 6, Math.max(0, ym - 22 - Math.min(4, ym - 90)), 'var(--acero)'); }
  if (collar && !alturas.length && !suelta) s += txt(x0 + w + 16, yt - hc / 2 + 5, 'Collar', 'start') + txt(x0 + w + 16, yt + H * e / 2 + 5, 'Molde', 'start');
  return grupo(s + txt(150, 262, texto));
}
/* Amasado: suelo en la bandeja y probeta con el agua añadida. agua: g. mojado: de 0 a 1 */
function amasado({agua = 0, tope = 600, mojado = 0, texto = ''}) {
  const c = color(mojado), h = 120 * Math.min(1, agua / tope);
  let s = DEFS + '<path d="M22 176H198L186 232H34Z" fill="url(#acerom)" stroke="#4b606b"/><path d="M34 178q18-52 48-58 26-26 58-2 34 10 48 60z" fill="' + c + '" stroke="#5c3a20"/>' + Array.from({length: 40}, (_, i) => { const u = az(i, 1), v = az(i, 2); return '<circle cx="' + (52 + 116 * u) + '" cy="' + (174 - 44 * v * (1 - Math.abs(u - .5) * 1.4)) + '" r="' + (1.4 + 1.8 * ((i * .27) % 1)) + '" fill="#5c3a20" opacity=".5"/>'; }).join('');
  s += rect(228, 76, 36, 152, '#f4f8f9') + rect(228, 228 - h, 36, h, '#9ccfe2') + '<path d="M228 70V228H264V70" fill="none" stroke="#6b7f88" stroke-width="3"/>' + rect(218, 228, 56, 7, '#6b7f88', 'rx="2"') + txt(246, 60, fmt(agua, 0) + ' g');
  return grupo(s + txt(150, 262, texto));
}
/* Molde enrasado sobre la balanza */
function balanza({D, H, mojado = .4, pantalla = '', texto = ''}) {
  const e = .8, w = D * e, h = H * e, x = 150 - w / 2, y = 176 - h;
  let s = DEFS + rect(x, y, w, h, color(mojado)) + '<path d="M' + x + ' ' + y + 'h' + w + '" stroke="#5c3a20" stroke-width="2"/>' + rect(x, y + 5, w, h - 5, 'url(#acerom)', 'stroke="#4b606b"') + rect(x - 18, 174, w + 36, 9, '#2c4551', 'rx="2"');
  s += rect(60, 184, 180, 8, '#8fa1a9') + '<path d="M44 193H256L268 242H32Z" fill="#2c4551"/>' + rect(96, 202, 108, 28, '#d5e6d8', 'rx="3"') + '<text x="150" y="223" text-anchor="middle" font-size="18" font-weight="600">' + pantalla + '</text>';
  return grupo(s + txt(150, 262, texto));
}
/* Rodillo sobre la tongada. avance: de 0 a 1. grado: % de compactación, para el espesor. mojado: de 0 a 1 */
function rodillo({avance = .5, grado = 95, mojado = .4, texto = ''}) {
  const y = 176 + Math.max(0, Math.min(1, (grado - 80) / 20)) * 12, x = 62 + 150 * avance, c = color(mojado);
  let s = DEFS + rect(0, 212, 300, 34, '#a98a62') + rect(0, y, 300, 212 - y, c) + '<path d="M0 ' + y + 'H300" stroke="#5c3a20" stroke-width="1.5"/>' + Array.from({length: 46}, (_, i) => '<circle cx="' + (300 * az(i, 1)) + '" cy="' + (y + 4 + (206 - y) * az(i, 2)) + '" r="1.8" fill="#5c3a20" opacity=".45"/>').join('');
  s += '<circle cx="' + x + '" cy="' + (y - 32) + '" r="32" fill="url(#acerom)" stroke="#2c4551" stroke-width="2"/><circle cx="' + x + '" cy="' + (y - 32) + '" r="5" fill="#2c4551"/><path d="M' + x + ' ' + (y - 32) + 'h54v-30h38v46h-12" fill="none" stroke="#c98a1c" stroke-width="9" stroke-linejoin="round"/>' + rect(x + 46, y - 92, 46, 34, '#eab54a', 'rx="4" stroke="#8a5a00"') + '<circle cx="' + (x + 80) + '" cy="' + (y - 19) + '" r="19" fill="#33424a"/><circle cx="' + (x + 80) + '" cy="' + (y - 19) + '" r="8" fill="#a9b8be"/>';
  return '<g font-size="15" fill="var(--tinta)"><svg x="0" y="0" width="300" height="246" viewBox="0 0 300 246">' + s + '</svg>' + txt(150, 262, texto) + '</g>';
}

window.COM = {ENSAYOS, navegar, rect, txt, grupo, color, molde, amasado, balanza, rodillo};
})();
