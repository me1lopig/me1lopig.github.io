/* Ensayos de deformabilidad y expansividad · piezas comunes. Se carga después de lab.js.
   Para añadir un ensayo: crea su .html y añade una entrada a ENSAYOS. Aparece en el portal, en la tabla y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'edometrico', href: 'edometrico.html', menu: 'Edométrico', nombre: 'Edométrico',
    resumen: 'La probeta se carga por escalones y asienta a medida que expulsa agua. Dice cuánto asienta un suelo y a qué velocidad.',
    obtienes: 'C<sub>c</sub>, C<sub>s</sub>, σ′ₚ, E<sub>m</sub> y cᵥ',
    mide: 'El asiento en cada escalón', carga: 'Creciente, de 20 a 1000 kPa, y descarga', agua: 'Sale del suelo al cargar',
    probetas: '1', duracion: '24 horas por escalón, unos 10 días', norma: 'UNE-EN ISO 17892-5',
    simulador: 'Tres suelos, escalones configurables y construcciones de Casagrande y Taylor'
  }, {
    id: 'hinchamiento', href: 'hinchamiento-libre.html', menu: 'Hinchamiento libre', nombre: 'Hinchamiento libre',
    resumen: 'La probeta se inunda con una carga pequeña y se deja subir. Dice si un suelo es expansivo y cuánto.',
    obtienes: 'Hinchamiento libre en % y grado de expansividad',
    mide: 'La subida de la probeta', carga: 'Constante, 10 kPa', agua: 'Entra en el suelo al inundar',
    probetas: '2, y se hace la media', duracion: 'De 2 a 4 días', norma: 'UNE 103601',
    simulador: 'Tres suelos, efecto de la humedad y la densidad, y comparación con el PG-3'
  }, {
    id: 'presion', href: 'presion-hinchamiento.html', menu: 'Presión de hinchamiento', nombre: 'Presión de hinchamiento',
    resumen: 'La probeta se inunda y se añade carga para que no suba. Dice con qué fuerza empuja el suelo y cuánto subiría bajo una cimentación.',
    obtienes: 'Presión de hinchamiento y curva hinchamiento – presión',
    mide: 'La carga que impide subir', carga: 'Creciente hasta el equilibrio, y descarga a 10\u00a0kPa', agua: 'Entra en el suelo al inundar',
    probetas: '1 en el simulador', duracion: 'De 2 a 6 días, más un día por escalón de descarga', norma: 'UNE 103602',
    simulador: 'Los mismos suelos que el hinchamiento libre, efecto de la tolerancia y lectura bajo una cimentación'
  }, {
    id: 'colapso', href: 'colapso.html', menu: 'Colapso', nombre: 'Colapso',
    resumen: 'La probeta se carga en seco y después se inunda sin cambiar la carga. Dice si el suelo se hunde al mojarse.',
    obtienes: 'Índice de colapso, potencial porcentual de colapso y su grado',
    mide: 'La bajada al inundar', carga: 'Por escalones hasta 200\u00a0kPa, y constante', agua: 'Entra en el suelo al inundar',
    probetas: '1', duracion: '4 horas en seco y un día inundado', norma: 'NLT 254 y UNE 103406',
    simulador: 'Tres suelos, mapa de colapso según la compactación y comparación con el PG-3'
  }, {
    id: 'lambe', href: 'lambe.html', menu: 'Lambe', nombre: 'Lambe',
    resumen: 'El suelo se compacta, se inunda y empuja contra un anillo que mide la fuerza. En dos horas dice si merece ensayos más completos.',
    obtienes: 'Índice de hinchamiento y cambio potencial de volumen',
    mide: 'La fuerza a las 2 horas', carga: '40\u00a0N iniciales, y la que genere el suelo', agua: 'Entra en el suelo al inundar',
    probetas: '1, siempre compactada en laboratorio', duracion: '2 horas, tras 48 de preparación', norma: 'UNE 103600',
    simulador: 'Los mismos suelos en tres estados de humedad, ábaco de la norma y relación con la plasticidad'
  }
];
const {fmt} = LAB, menos = t => String(t).replace('-', '−');

function navegar(actual) {
  const nav = document.getElementById('labnav');
  nav.setAttribute('aria-label', 'Ensayos');
  nav.innerHTML = '<a class="casa" href="index.html"' + (actual ? '' : ' aria-current="page"') + '><svg viewBox="0 0 15 24" aria-hidden="true"><path d="M0 7.5h15M0 18.5h15" stroke="#a9b8be" stroke-width="3"/><rect x="2" y="9" width="11" height="8" fill="#d79a63"/><path d="M1 5v16M14 5v16" stroke="#a9b8be" stroke-width="2"/></svg>Deformabilidad y expansividad</a>' +
    ENSAYOS.map(e => '<a href="' + e.href + '"' + (e.id === actual ? ' aria-current="page"' : '') + '>' + e.menu + '</a>').join('') +
    '<a class="otro" href="../laboratorio-resistencia/">Laboratorio de resistencia</a>';
}

/* Ejes de 600 × 322. x e y son [mín, máx]; lx, abscisas logarítmicas; abajo, ordenadas hacia abajo */
function paso(r, n) { const p = 10 ** Math.floor(Math.log10(r / n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9); }
function ejes({x, y, lx = false, abajo = false, xt, yt}) {
  const g = lx ? Math.log10 : v => v, a = g(x[0]), b = g(x[1]);
  const px = v => 74 + 496 * (g(v) - a) / (b - a), py = v => { const k = (v - y[0]) / (y[1] - y[0]); return 24 + 248 * (abajo ? k : 1 - k); };
  const dec = s => (String(+s.toPrecision(3)).split('.')[1] || '').length;
  const V = (u, c) => '<path d="M' + u + ' 24V272" stroke="var(--' + c + ')"/>', X = (u, t) => '<text x="' + u + '" y="292" text-anchor="middle">' + t + '</text>';
  let s = '';
  if (lx) {
    for (let d = Math.floor(a); d <= b; d++) for (let m = 1; m < 10; m++) {
      const v = m * 10 ** d; if (v < x[0] * .999 || v > x[1] * 1.001) continue;
      s += '<g opacity="' + (m === 1 ? 1 : .55) + '">' + V(px(v), 'rejilla') + '</g>'; if (m === 1) s += X(px(v), fmt(v, Math.max(0, -d)));
    }
  } else { const q = paso(x[1] - x[0], 6); for (let k = Math.ceil(x[0] / q - 1e-9); k * q <= x[1] * (1 + 1e-9); k++) s += V(px(k * q), 'rejilla') + X(px(k * q), fmt(k * q, dec(q))); }
  const q = paso(y[1] - y[0], 5);
  for (let k = Math.ceil(y[0] / q - 1e-9); k * q <= y[1] + 1e-9; k++) { const v = py(k * q); s += '<path d="M74 ' + v + 'H570" stroke="var(--rejilla)"/><text x="67" y="' + (v + 5) + '" text-anchor="end">' + menos(fmt(k * q, dec(q))) + '</text>'; }
  s += '<path d="M74 24V272H570" fill="none" stroke="var(--gris)"/><text x="74" y="15">' + yt + '</text><text x="570" y="316" text-anchor="end">' + xt + '</text>';
  return {svg: s, px, py};
}

/* Célula edométrica en sección. Lienzo de 300 × 262, probeta a escala.
   collar: mm de anillo por encima de la probeta. agua: nivel, de 0 a 1. tinte: humedad que se pinta en la probeta.
   fase: 0 anillo y probeta, 1 montada en seco, 2 inundada. u: sobrepresión media relativa. sale: el agua sale o entra */
function celula({D, H, h = H, fase = 2, sigma = 0, u = 0, sale = true, dh = 0, rotulos = false, collar = 0, agua = 1, tinte = u}) {
  const k = Math.min(140 / D, 70 / H), w = D * k, L = 150 - w / 2, R = 150 + w / 2, yb = 206, yt = yb - h * k, yr = yb - (H + collar) * k;
  const rect = (x, y, w, h, f, e = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + e + '/>';
  let s = '<defs><linearGradient id="barro"><stop stop-color="#8a5231"/><stop offset=".4" stop-color="#e0ab74"/><stop offset="1" stop-color="#99613b"/></linearGradient><linearGradient id="metal"><stop stop-color="#4b606b"/><stop offset=".45" stop-color="#b9c6cb"/><stop offset="1" stop-color="#4b606b"/></linearGradient><pattern id="poros" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#dfe6e4"/><circle cx="2" cy="2" r="1" fill="#8fa1a9"/><circle cx="5" cy="5" r="1" fill="#8fa1a9"/></pattern></defs>';
  if (fase) {
    const cap = yt - 26, x0 = L - 34, x1 = R + 34;
    if (fase > 1 && agua > 0) { const z = (230 - yr) * agua; s += rect(x0, 220 - z, x1 - x0, z, 'var(--agua)'); }
    s += '<path d="M' + x0 + ' ' + (yr - 24) + 'V220H' + x1 + 'V' + (yr - 24) + '" fill="none" stroke="#8fa1a9" stroke-width="4"/>' + rect(x0 - 14, 221, x1 - x0 + 28, 13, '#2c4551');
    s += rect(L - 12, yb, w + 24, 13, 'url(#poros)', 'stroke="#8fa1a9"') + rect(L + 1.5, yt - 11, w - 3, 11, 'url(#poros)', 'stroke="#8fa1a9"') + rect(L + 5, cap, w - 10, 15, '#8fa1a9');
    s += rect(143, 36, 14, cap - 36, 'url(#metal)') + rect(112, 28, 76, 10, '#2c4551');
    const a = -Math.PI / 2 + dh * 1.1, cx = 244, cy = 62;      // comparador: una vuelta cada 5,7 mm
    s += '<path d="M157 62H' + (cx - 22) + '" stroke="var(--acero)" stroke-width="4"/><circle cx="' + cx + '" cy="' + cy + '" r="22" fill="#fff" stroke="var(--acero)" stroke-width="4"/>' + Array.from({length: 12}, (_, i) => { const t = i * Math.PI / 6; return '<path d="M' + (cx + 15 * Math.cos(t)) + ' ' + (cy + 15 * Math.sin(t)) + 'L' + (cx + 18.5 * Math.cos(t)) + ' ' + (cy + 18.5 * Math.sin(t)) + '" stroke="var(--gris)"/>'; }).join('') + '<path d="M' + cx + ' ' + cy + 'L' + (cx + 15 * Math.cos(a)) + ' ' + (cy + 15 * Math.sin(a)) + '" stroke="var(--carga)" stroke-width="2.6" stroke-linecap="round"/>';
    if (sigma) s += '<path d="M128 2v22m-5-7l5 8 5-8" fill="none" stroke="var(--tinta)" stroke-width="2.2"/><text x="118" y="18" text-anchor="end">σ = ' + fmt(sigma, sigma % 1 ? 1 : 0) + ' kPa</text>';
  }
  s += rect(L, yt, w, h * k, 'url(#barro)');
  if (tinte > .01) s += rect(L, yt, w, h * k, 'var(--celda)', 'opacity="' + .5 * tinte + '"');
  if (u > .01) {
    const m = (yt + yb) / 2, l = Math.max(6, h * k / 2 - 9);
    s += '<g opacity="' + Math.min(1, .15 + u) + '" fill="none" stroke="#fff" stroke-width="2.4">' + [.2, .5, .8].map(f => { const x = L + w * f, p = sale ? 1 : -1; return [-1, 1].map(c => { const a = m + c * 4, b = m + c * (l + 4), z = sale ? b : a; return '<path d="M' + x + ' ' + a + 'V' + b + 'M' + (x - 4) + ' ' + (z - c * p * 5) + 'L' + x + ' ' + z + 'L' + (x + 4) + ' ' + (z - c * p * 5) + '"/>'; }).join(''); }).join('') + '</g>';
  }
  s += [L - 13, R].map(x => rect(x, yr - 5, 13, yb - yr + 5, 'url(#metal)', 'stroke="#4b606b"')).join('');
  if (!fase) s += '<path d="M' + L + ' 226H' + R + 'M' + L + ' 220v12M' + R + ' 220v12M' + (R + 26) + ' ' + yt + 'V' + yb + 'M' + (R + 20) + ' ' + yt + 'h12M' + (R + 20) + ' ' + yb + 'h12" stroke="var(--tinta)" stroke-width="1.5"/><text x="150" y="246" text-anchor="middle">D = ' + fmt(D, D % 1 ? 1 : 0) + ' mm</text><text x="' + (R + 38) + '" y="' + ((yt + yb) / 2 + 5) + '">H₀</text><text x="150" y="' + (yr - 18) + '" text-anchor="middle">H₀ = ' + fmt(H, H % 1 ? 1 : 0) + ' mm</text>';
  if (rotulos) s += [['Anillo rígido', L - 6, yr + 8, 4, 108], ['Piedra porosa', L + 14, yt - 6, 4, 84]].map(([t, x, y, a, b]) => '<path d="M' + x + ' ' + y + 'V' + (b + 5) + '" stroke="var(--tinta)"/><circle cx="' + x + '" cy="' + y + '" r="2.5" fill="var(--tinta)"/><text x="' + a + '" y="' + b + '">' + t + '</text>').join('') + '<text x="' + 150 + '" y="254" text-anchor="middle">Célula en sección</text>';
  return '<g font-size="15" fill="var(--tinta)">' + s + '</g>';
}
/* Aparato Lambe en sección. Lienzo de 300 × 262. fase: 0 muestra en la cámara, 1 compactación, 2 montado, 3 inundado.
   capa, capas y alto: compactación. alto: separación de la maza, de 0 a 1. dh: acortamiento del anillo en mm */
function lambe({fase = 3, capa = 1, capas = 3, alto = 0, F = 0, dh = 0, agua = 1, tinte = 0, u = 0, texto = '', rotulos = false}) {
  const rect = (x, y, w, h, f, e = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + e + '/>', T = (x, y, t, a = 'middle') => '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + t + '</text>';
  let s = '<defs><linearGradient id="barro"><stop stop-color="#8a5231"/><stop offset=".4" stop-color="#e0ab74"/><stop offset="1" stop-color="#99613b"/></linearGradient><linearGradient id="metal"><stop stop-color="#4b606b"/><stop offset=".45" stop-color="#b9c6cb"/><stop offset="1" stop-color="#4b606b"/></linearGradient><pattern id="poros" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#dfe6e4"/><circle cx="2" cy="2" r="1" fill="#8fa1a9"/><circle cx="5" cy="5" r="1" fill="#8fa1a9"/></pattern></defs>';
  if (fase === 0) {
    s += rect(56, 70, 188, 136, '#f0f4f3', 'stroke="var(--acero)" stroke-width="4" rx="4"') + rect(76, 176, 148, 8, 'var(--acero)') + '<path d="M84 176q20-30 40-26 24-22 52-2 22-4 40 28z" fill="url(#barro)" stroke="#8a5231"/>';
    s += [[104, 166], [128, 160], [152, 154], [176, 162], [196, 169], [140, 168], [164, 170]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#8a5231" opacity=".55"/>').join('') + T(150, 232, texto);
  } else if (fase === 1) {
    const h = 26, b = 206, ht = 54, n = ht * capa / capas + 4, y = b - n;   // anillo portaprobeta y anillo guía
    s += rect(60, b, 180, 14, '#2c4551') + rect(100, y, 100, n, 'url(#barro)') + Array.from({length: capa - 1}, (_, i) => '<path d="M100 ' + (b - ht * (i + 1) / capas) + 'H200" stroke="#7a3f22" stroke-width="1.5" stroke-dasharray="4 3"/>').join('');
    s += [84, 200].map(x => rect(x, b - h, 16, h, 'url(#metal)', 'stroke="#4b606b"') + rect(x, b - 2 * h - 2, 16, h, '#a9b8be', 'stroke="#4b606b"')).join('');
    const m = y - 1 - 56 * alto; s += rect(130, m - 34, 40, 34, 'url(#metal)', 'stroke="#4b606b"') + rect(146, m - 80, 8, 46, 'var(--acero)') + T(150, 244, texto);
  } else {
    const b = 228, y1 = b - 12, y0 = y1 - 23, ax = 1 + Math.min(1, dh / .15) * .05;
    s += [38, 250].map(x => rect(x, 20, 12, b - 6, 'url(#metal)')).join('') + rect(28, 12, 244, 16, '#2c4551') + rect(24, b + 6, 252, 12, '#2c4551');
    if (fase > 2 && agua > 0) { const z = (b - y0 + 32) * agua; s += rect(76, b - z, 148, z, 'var(--agua)'); }
    s += '<path d="M76 158V' + (b + 3) + 'H224V158" fill="none" stroke="#8fa1a9" stroke-width="5"/>' + rect(100, y1, 100, 12, 'url(#poros)', 'stroke="#8fa1a9"') + rect(101.5, y0 - 10, 97, 10, 'url(#poros)', 'stroke="#8fa1a9"') + rect(104, y0 - 25, 92, 15, '#8fa1a9');
    s += rect(100, y0, 100, 23, 'url(#barro)') + (tinte > .01 ? rect(100, y0, 100, 23, 'var(--celda)', 'opacity="' + .5 * tinte + '"') : '');
    if (u > .01) s += '<g fill="none" stroke="#fff" stroke-width="2.4" opacity="' + Math.min(1, .2 + u) + '">' + [122, 150, 178].map(x => '<path d="M' + x + ' ' + (y1 - 4) + 'V' + (y0 + 5) + 'm-4 5l4-5 4 5"/>').join('') + '</g>';
    s += [86, 200].map(x => rect(x, y0, 14, 24, 'url(#metal)', 'stroke="#4b606b"') + rect(x, y0 - 25, 14, 25, '#a9b8be', 'stroke="#4b606b"')).join('');
    s += rect(144, 112, 12, y0 - 25 - 112, 'url(#metal)') + rect(138, 28, 24, 10, 'var(--acero)') + rect(138, 104, 24, 10, 'var(--acero)');
    s += '<ellipse cx="150" cy="71" rx="' + 36 * ax + '" ry="' + 35 / ax + '" fill="none" stroke="var(--acero)" stroke-width="7"/><circle cx="150" cy="71" r="23" fill="#fff" stroke="var(--gris)" stroke-width="2"/>';
    const a = -Math.PI / 2 + dh / .15 * 1.7 * Math.PI;                       // casi una vuelta con 0,15 mm
    s += Array.from({length: 12}, (_, i) => { const t = i * Math.PI / 6; return '<path d="M' + (150 + 17 * Math.cos(t)) + ' ' + (71 + 17 * Math.sin(t)) + 'L' + (150 + 20 * Math.cos(t)) + ' ' + (71 + 20 * Math.sin(t)) + '" stroke="var(--gris)"/>'; }).join('') + '<path d="M150 71L' + (150 + 16 * Math.cos(a)) + ' ' + (71 + 16 * Math.sin(a)) + '" stroke="var(--carga)" stroke-width="2.6" stroke-linecap="round"/>';
    if (rotulos) s += [['Anillo', 196, 62, 187, 66], ['Pistón', 172, 136, 157, 132]].map(([t, x, y, c, d]) => '<path d="M' + x + ' ' + (y - 5) + 'L' + c + ' ' + d + '" stroke="var(--tinta)"/>' + T(x + 2, y, t, 'start')).join('') + '<path d="M112 ' + (y0 + 12) + 'V244" stroke="var(--tinta)"/><circle cx="112" cy="' + (y0 + 12) + '" r="2.5" fill="var(--tinta)"/>' + T(150, 260, 'Probeta de 70 × 16 mm');
    else if (F) s += T(168, 142, fmt(F, 0) + ' N', 'start');
  }
  return '<g font-size="15" fill="var(--tinta)">' + s + '</g>';
}
/* Botones de selección, tablas y tiempos */
const botones = (id, a, k, fn, extra = () => '') => { document.getElementById(id).innerHTML = a.map((v, j) => '<button class="' + (k === j ? 'on' : '') + '" aria-pressed="' + (k === j) + '" ' + extra(j) + ' onclick="' + fn + '(' + j + ')">' + v + '</button>').join(''); };
const tabla = (cols, filas) => '<table><thead><tr>' + cols.map(t => '<th>' + t + '</th>').join('') + '</tr></thead><tbody>' + filas.map(f => '<tr>' + f.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
const reloj = m => m < 1 ? fmt(m * 60, 0) + ' s' : m < 60 ? fmt(m, m < 10 && m % 1 > .05 ? 1 : 0) + ' min' : Math.floor(m / 60 + 1e-9) + ' h' + (m % 60 < 1 ? '' : ' ' + Math.floor(m % 60) + ' min');
window.DEF = {ENSAYOS, navegar, ejes, celula, lambe, menos, botones, tabla, reloj};
})();
