/* Ensayos con agua · piezas comunes. Se carga después de lab.js.
   Para añadir un ensayo: crea su .html y añade una entrada a ENSAYOS. Aparece en el portal y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'permeabilidad', href: 'permeabilidad.html', menu: 'Permeabilidad', nombre: 'Permeabilidad',
    resumen: 'El agua atraviesa una probeta saturada. Se mide cuánta pasa, si el suelo es permeable, o cómo baja el nivel en un tubo fino, si no lo es. En arcillas conviene la pared flexible.',
    obtienes: 'Coeficiente de permeabilidad k, con carga constante, variable y pared flexible', norma: 'UNE-EN ISO 17892-11'
  }
];
const {fmt} = LAB;

function navegar(actual) {
  const nav = document.getElementById('labnav');
  nav.setAttribute('aria-label', 'Ensayos');
  nav.innerHTML = '<a class="casa" href="index.html"' + (actual ? '' : ' aria-current="page"') + '><svg viewBox="0 0 15 24" aria-hidden="true"><path d="M7.500 2Q2 10 2 15a5.500 5.500 0 0 0 11 0Q13 10 7.500 2z" fill="#9ccfe2" stroke="#a9b8be" stroke-width="1.500"/></svg>Agua en el suelo</a>' +
    ENSAYOS.map(e => '<a href="' + e.href + '"' + (e.id === actual ? ' aria-current="page"' : '') + '>' + e.menu + '</a>').join('') +
    '<a class="otro" href="../">Laboratorio Virtual</a>';
}

/* Dibujos. Lienzo de 300 × 268 */
const AGUA = '#9ccfe2', rect = (x, y, w, h, f, e = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(0, h) + '" fill="' + f + '" ' + e + '/>';
const txt = (x, y, t, a = 'middle') => '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + t + '</text>', linea = (d, c = '#4b606b', w = 3, e = '') => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" ' + e + '/>';
const grupo = s => '<g font-size="15" fill="var(--tinta)">' + s + '</g>', az = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const alto = L => 26 + (L - 20) * .5;                                                              // de 20 a 120 mm, entre 26 y 76 px
/* Suelo entre dos discos porosos. aire: burbujas atrapadas, de 0 a 1 */
function suelo(x, y, w, h, tono, aire, grano = 2) {
  return rect(x, y, w, h, tono) + Array.from({length: 70}, (_, i) => '<circle cx="' + (x + 3 + (w - 6) * az(i, 1)) + '" cy="' + (y + 3 + (h - 6) * az(i, 2)) + '" r="' + grano * (.6 + .6 * az(i, 3)) + '" fill="#5c3a20" opacity=".38"/>').join('') +
    Array.from({length: Math.round(26 * aire)}, (_, i) => '<circle cx="' + (x + 4 + (w - 8) * az(i, 4)) + '" cy="' + (y + 4 + (h - 8) * az(i, 5)) + '" r="2.600" fill="#fff" stroke="#6b7f88"/>').join('') + rect(x, y - 5, w, 5, '#8fa1a9') + rect(x, y + h, w, 5, '#8fa1a9');
}
const flecha = (x, a, b, t) => linea('M' + x + ' ' + a + 'V' + b, 'var(--tinta)', 1.5) + linea('M' + (x - 4) + ' ' + (a + 7) + 'l4 -7l4 7M' + (x - 4) + ' ' + (b - 7) + 'l4 7l4 -7', 'var(--tinta)', 1.5) + txt(x + 7, (a + b) / 2 + 5, t, 'start');

/* Carga constante. dh en cm. vaso: volumen recogido, de 0 a 1 de la probeta. t: fase del goteo, o null si no pasa agua */
function constante({L = 120, dh = 6, vaso = 0, t = null, tono = '#dcb987', aire = 0, grano = 2, marca = '', texto = ''}) {
  const h = alto(L), x = 58, w = 72, yb = 214, ys = yb - h, yd = ys - 14, yu = yd - 14 - 30 * Math.log2(1 + dh / 4) * .72, yt = 18;
  let s = rect(x, yu, w, ys - yu, AGUA) + rect(x, yb + 5, w, 13, AGUA) + suelo(x, ys, w, h, tono, aire, grano);
  s += rect(x + w, yb + 7, 40, 9, AGUA) + rect(x + w + 31, yd, 9, yb + 16 - yd, AGUA) + linea('M' + x + ' ' + yt + 'V' + (yb + 19) + 'H' + (x + w + 42) + 'V' + yd) + linea('M' + (x + w) + ' ' + yt + 'V' + (yb + 5) + 'H' + (x + w + 29) + 'V' + (yd - 4));
  s += linea('M' + (x - 1) + ' ' + yu + 'h-20v16', '#4b606b', 3) + linea('M' + (x + 22) + ' 4v12', '#4b606b', 7);                                   // rebosadero y grifo
  const px = 226, pw = 40, py = yd + 34, ph = 228 - py, hv = ph * Math.min(1, vaso), xs = x + w + 42;
  s += linea('M' + xs + ' ' + yd + 'Q' + (px + pw / 2) + ' ' + (yd - 4) + ' ' + (px + pw / 2) + ' ' + (yd + 14), '#4b606b', 3) + rect(px, 228 - hv, pw, hv, AGUA) + linea('M' + px + ' ' + py + 'V228H' + (px + pw) + 'V' + py, '#6b7f88', 3) + [1, 2, 3].map(i => linea('M' + px + ' ' + (228 - ph * i / 4) + 'h9', '#6b7f88', 1.5)).join('') + rect(px - 9, 228, pw + 18, 6, '#6b7f88', 'rx="2"');
  if (t != null) { const y0 = yd + 18, y1 = 228 - hv; s += [0, .33, .66].map(f => { const u = (t + f) % 1; return '<circle cx="' + (px + pw / 2) + '" cy="' + (y0 + (y1 - y0) * u) + '" r="3.200" fill="#0b6fa4"/>'; }).join('') + linea('M' + (x + 22) + ' 18V' + yu, AGUA, 4) + linea('M' + (x - 21) + ' ' + (yu + 18) + 'v' + 14, AGUA, 3, 'stroke-dasharray="4 4" stroke-dashoffset="' + -24 * t + '"'); }
  s += linea('M' + (x + w + 4) + ' ' + yu + 'H' + (x + w + 28), 'var(--tinta)', 1.2, 'stroke-dasharray="4 3"') + flecha(x + w + 14, yu, yd, 'Δh = ' + fmt(dh, 0) + ' cm') + txt(px + pw / 2, 250, marca) + txt(x + w / 2, 250, texto);
  return grupo(s);
}
/* Carga variable. h en cm, de 100 a 0. d: diámetro del tubo, mm */
function variable({L = 120, h = 100, d = 10, h1 = 100, tono = '#a5643f', aire = 0, grano = 1.2, fuga = false, texto = ''}) {
  const H = alto(L), x = 108, w = 84, yb = 220, ys = yb - H, yd = ys - 12, y0 = 20, Y = v => yd - (yd - y0) * v / 100, r = {4: 3, 10: 6, 25: 12}[d] || 6;
  let s = rect(44, yd, 212, yb + 12 - yd, AGUA, 'opacity=".65"') + linea('M42 ' + (yd - 16) + 'V' + (yb + 13) + 'H258V' + (yd - 16), '#6b7f88', 4);
  s += suelo(x, ys, w, H, tono, aire, grano) + rect(x - 8, ys - 16, w + 16, 11, '#4b606b', 'rx="2"') + rect(x - 8, yb + 5, w + 16, 5, '#4b606b') + [x - 7, x + w].map(v => rect(v, ys - 6, 7, H + 12, '#a9b8be', 'stroke="#4b606b"')).join('');
  if (fuga) s += [x + 2, x + w - 2].map(v => linea('M' + v + ' ' + (ys - 4) + 'V' + (yb + 4), '#0b6fa4', 3, 'stroke-dasharray="7 4"')).join('');   // agua que se cuela por el borde
  s += rect(150 - r, y0 - 8, 2 * r, ys - 16 - y0 + 8, '#fff') + rect(150 - r, Y(h), 2 * r, ys - 16 - Y(h), '#4aa3c7') + linea('M' + (150 - r) + ' ' + (y0 - 10) + 'V' + (ys - 16) + 'M' + (150 + r) + ' ' + (y0 - 10) + 'V' + (ys - 16), '#4b606b', 2);
  s += [0, 20, 40, 60, 80, 100].map(v => linea('M' + (112 + (v % 100 ? 6 : 0)) + ' ' + Y(v) + 'H124', '#6b7f88', 1.5)).join('') + linea('M124 ' + Y(100) + 'V' + Y(0), '#6b7f88', 1.5) + txt(106, Y(100) + 5, '100 cm', 'end') + txt(106, Y(0) + 1, '0', 'end');
  s += linea('M' + (150 + r) + ' ' + Y(h) + 'h24', 'var(--tinta)', 1.2, 'stroke-dasharray="4 3"') + txt(150 + r + 28, Y(h) + 5, 'h = ' + fmt(h, 1) + ' cm', 'start') + (h < h1 - 3 ? linea('M' + (150 + r) + ' ' + Y(h1) + 'h10', 'var(--carga)', 2) : '');
  return grupo(s + txt(150, 258, texto));
}

/* Pared flexible: probeta con membrana en una célula con agua a presión, entre dos buretas. sale y entra: volúmenes, cm³. aprieta: de 0 a 1 */
function flexible({L = 60, tono = '#a5643f', aire = 0, grano = 1.2, celula = '', abajo = '', arriba = '', entra = 0, sale = 0, tope = 10, aprieta = 0, montada = true, texto = ''}) {
  const h = alto(L), w = 74, x = 150 - w / 2, yb = 196, ys = yb - h, cx = 96, cw = 108, yt = 62, a = Math.min(1, aprieta) * 3;
  let s = rect(cx, yt, cw, yb + 18 - yt, montada ? '#d3e8f0' : '#f4f8f9') + suelo(x, ys, w, h, tono, aire, grano) + rect(x, ys - 15, w, 10, '#4b606b', 'rx="2"') + rect(x, yb + 5, w, 13, '#4b606b');
  if (montada) s += [1, -1].map(q => { const X = 150 + q * (w / 2 + 1.5); return linea('M' + X + ' ' + (ys - 14) + 'Q' + (X - q * a) + ' ' + (ys + h / 2) + ' ' + X + ' ' + (yb + 14), '#c0392b', 3); }).join('');
  s += rect(cx - 7, yt, 7, yb + 18 - yt, '#a9b8be', 'stroke="#4b606b"') + rect(cx + cw, yt, 7, yb + 18 - yt, '#a9b8be', 'stroke="#4b606b"') + rect(cx - 12, yt - 11, cw + 24, 11, '#2c4551', 'rx="2"') + rect(cx - 12, yb + 18, cw + 24, 11, '#2c4551', 'rx="2"');
  s += linea('M56 206V' + (yb + 11) + 'H' + x, '#4aa3c7', 3) + linea('M244 206V' + (yb + 24) + 'H222V' + (yt - 22) + 'H150V' + (ys - 15), '#4aa3c7', 3);
  const bur = (X, v, baja, t, p) => { const y0 = 84, y1 = 206, k = Math.min(1, v / tope), y = baja ? y0 + 8 + (y1 - y0 - 20) * k : y1 - 12 - (y1 - y0 - 20) * k; return rect(X - 9, y, 18, y1 - y, AGUA) + linea('M' + (X - 9) + ' ' + y0 + 'V' + y1 + 'H' + (X + 9) + 'V' + y0, '#6b7f88', 2.5) + [1, 2, 3, 4].map(i => linea('M' + (X - 9) + ' ' + (y0 + 8 + (y1 - y0 - 20) * i / 5) + 'h6', '#6b7f88', 1.2)).join('') + txt(X, 60, t) + txt(X, 77, p); };
  s += bur(46, entra, true, 'Entra', abajo) + bur(254, sale, false, 'Sale', arriba);
  return grupo(s + txt(150, 18, celula) + txt(150, 256, texto));
}

window.AGU = {ENSAYOS, navegar, constante, variable, flexible, rect, txt, linea, grupo};
})();
