/* Ensayos de identificación · piezas comunes. Se carga después de lab.js.
   Para añadir un ensayo: crea su .html y añade una entrada a ENSAYOS. Aparece en el portal y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'granulometria', href: 'granulometria.html', menu: 'Granulometría', nombre: 'Granulometría',
    resumen: 'El suelo se lava, se hace pasar por tamices cada vez más finos y lo que queda se deja caer en agua. Dice qué parte hay de cada tamaño.',
    obtienes: 'Curva granulométrica, C<sub>u</sub>, C<sub>c</sub>, finos y símbolo SUCS', norma: 'UNE-EN ISO 17892-4'
  }, {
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

const {fmt} = LAB, mm = d => fmt(d, d >= 5 || d === 2 ? 0 : 2).replace(/0$/, m => d >= 5 || d === 2 ? m : '');

/* Porción de suelo en la bandeja, sobre la balanza. granos: tamaños en mm, de mayor a menor. limpio: ya lavada. pantalla: lectura */
function muestra({granos, limpio = false, pantalla = '', texto = ''}) {
  let s = '<defs><clipPath id="bandeja"><rect x="22" y="18" width="256" height="150" rx="4"/></clipPath></defs>' + rect(14, 10, 272, 166, 'url(#metal2)', 'rx="8"') + '<defs><linearGradient id="metal2"><stop stop-color="#7f929b"/><stop offset=".5" stop-color="#c9d3d6"/><stop offset="1" stop-color="#7f929b"/></linearGradient></defs>' + rect(22, 18, 256, 150, limpio ? '#e9eef0' : '#d9b98d', 'rx="4"');
  const C = ['#8d7a66', '#b59a78', '#a3714a', '#c9a878', '#7b6a5c', '#d8bd92'];
  s += '<g clip-path="url(#bandeja)">' + granos.map((d, i) => { const a = Math.min(26, Math.max(1.1, d * .75)), u = (i * .7548776662 + .5) % 1, v = (i * .5698402910 + .5) % 1; return '<ellipse cx="' + (24 + 252 * u) + '" cy="' + (20 + 146 * v) + '" rx="' + a + '" ry="' + a * (.72 + .2 * (i * .37 % 1)) + '" transform="rotate(' + i * 47 % 180 + ' ' + (24 + 252 * u) + ' ' + (20 + 146 * v) + ')" fill="' + C[i % 6] + '"' + (a > 4 ? ' stroke="#5c4632" stroke-width=".8"' : '') + '/>'; }).join('') + '</g>';
  s += rect(60, 184, 180, 8, '#8fa1a9') + '<path d="M44 194H256L270 244H30Z" fill="#2c4551"/>' + rect(98, 204, 104, 28, '#d5e6d8', 'rx="3"') + '<text x="150" y="225" text-anchor="middle" font-size="18" font-weight="600">' + pantalla + '</text>';
  return grupo(s + txt(150, 262, texto));
}

/* Torre de tamices. D: mallas en mm. parte: fracción retenida en cada uno y en el fondo. masas: lo ya pesado. mueve: vaivén */
function torre({D, parte, masas = [], mueve = 0, texto = ''}) {
  const n = D.length + 1, h = 205 / n, x = 92 + mueve, w = 108;
  let s = DEFS + '<defs><linearGradient id="aro"><stop stop-color="#5d717b"/><stop offset=".4" stop-color="#d5dee1"/><stop offset="1" stop-color="#5d717b"/></linearGradient></defs>' + rect(x - 3, 14, w + 6, 8, 'url(#aro)', 'rx="2"');
  for (let i = 0; i < n; i++) {
    const y = 22 + i * h, a = parte[i] > .0005 ? Math.max(1.2, Math.min(h - 5, (h - 5) * Math.sqrt(parte[i] / .45))) : 0, hecho = masas[i] != null;
    s += rect(x, y, w, h - 1, hecho ? '#eef2f3' : '#fff', 'stroke="#5d717b"') + (hecho ? '' : rect(x + 5, y + h - 3 - a, w - 10, a, 'url(#rollo)')) + (i < n - 1 ? '<path d="M' + (x + 2) + ' ' + (y + h - 2) + 'h' + (w - 4) + '" stroke="#2c4551" stroke-width="2" stroke-dasharray="' + Math.min(9, 2 + D[i] / 5) + ' 1.6"/>' : '') + rect(x - 3, y, 5, h - 1, 'url(#aro)') + rect(x + w - 2, y, 5, h - 1, 'url(#aro)');
    s += txt(214, y + h - 4, i < n - 1 ? mm(D[i]) + ' mm' : 'Fondo', 'start') + (hecho ? txt(82, y + h - 4, masas[i], 'end') : '');
  }
  return grupo(s + rect(72, 229, 148, 12, '#2c4551', 'rx="2"') + txt(150, 262, texto));
}

/* Probeta de sedimentación con densímetro. turbio: de 0 a 1. poso: de 0 a 1. L: profundidad efectiva en cm, o null sin densímetro */
function probeta({turbio = 1, poso = 0, L = null, R = '', texto = ''}) {
  const x = 104, w = 72, y0 = 46, y1 = 238, e = 8.6;      // e: px por cm
  let s = DEFS + '<defs><linearGradient id="susp" x2="0" y2="1"><stop stop-color="#a3714a" stop-opacity="' + .75 * turbio + '"/><stop offset="1" stop-color="#8a5231" stop-opacity="' + Math.min(1, .25 + .75 * turbio) + '"/></linearGradient></defs>';
  s += rect(x, y0, w, y1 - y0, '#dcecf1') + rect(x, y0, w, y1 - y0, 'url(#susp)') + (poso > 0 ? rect(x, y1 - 26 * poso, w, 26 * poso, '#8a5231') : '');
  if (L != null) {                                         // el bulbo baja a medida que la suspensión se aclara
    const c = y0 + L * e;
    s += rect(x + w / 2 - 3.5, 8, 7, c - 28, '#fff', 'stroke="#4b606b" rx="2"') + [0, 1, 2, 3].map(i => '<path d="M' + (x + w / 2 - 3) + ' ' + (18 + 8 * i) + 'h4" stroke="#4b606b"/>').join('') + '<ellipse cx="' + (x + w / 2) + '" cy="' + c + '" rx="12" ry="24" fill="#fff" fill-opacity=".9" stroke="#4b606b" stroke-width="1.5"/>' + rect(x + w / 2 - 7, c + 9, 14, 9, '#4b606b', 'rx="4"');
    s += '<path d="M' + (x + w + 6) + ' ' + y0 + 'h22M' + (x + w + 6) + ' ' + c + 'h22M' + (x + w + 20) + ' ' + y0 + 'V' + c + '" stroke="var(--tinta)" stroke-width="1.6" fill="none"/>' + txt(x + w + 28, (y0 + c) / 2 + 5, 'L = ' + fmt(L, 1) + ' cm', 'start') + (R ? txt(x - 10, y0 + 5, R, 'end') : '');
  }
  s += '<path d="M' + x + ' 26V' + y1 + 'H' + (x + w) + 'V26" fill="none" stroke="#6b7f88" stroke-width="3"/>' + rect(x - 16, y1, w + 32, 7, '#6b7f88', 'rx="2"');
  return grupo(s + txt(150, 262, texto));
}

window.IDE = {mm, muestra, torre, probeta, ENSAYOS, navegar, cuchara, rollito, rect, txt, grupo};
})();
