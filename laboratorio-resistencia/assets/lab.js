/* Laboratorio de resistencia · piezas comunes a todos los ensayos.
   Para añadir un ensayo nuevo: crea su .html enlazando lab.css y lab.js, y añade
   una entrada a ENSAYOS. Aparecerá en el portal, en la tabla y en la navegación. */
(() => {
'use strict';
const ENSAYOS = [
  {
    id: 'simple', href: 'compresion-simple.html', nombre: 'Compresión simple', menu: 'Simple',
    resumen: 'La probeta se carga sin presión lateral. Es el ensayo más rápido y pide un suelo que se sostenga solo.',
    obtienes: 'qᵤ y, en arcilla saturada, sᵤ = qᵤ/2',
    lateral: 'Ninguna, σ₃ = 0', drenaje: 'Sin control. Se carga rápido para suponerlo no drenado',
    probetas: '1', poros: 'No se mide', norma: 'UNE-EN ISO 17892-7',
    simulador: 'Tres perfiles de rotura: frágil, intermedio y dúctil'
  }, {
    id: 'confinada', href: 'compresion-confinada.html', nombre: 'Compresión confinada', menu: 'Confinada',
    resumen: 'La misma carga rápida, ahora dentro de la célula y con una presión lateral como la que tenía la muestra en el terreno.',
    obtienes: 'qf y sᵤ a esa presión lateral',
    lateral: 'Una, estimada con el perfil del terreno o manual', drenaje: 'Cerrado, sin consolidar',
    probetas: '1, equivale a una probeta UU', poros: 'No se mide', norma: 'UNE-EN ISO 17892-8',
    simulador: 'Compara la probeta confinada con la misma sin confinar'
  }, {
    id: 'triaxial', href: 'triaxial.html', nombre: 'Triaxial UU, CU y CD', menu: 'Triaxial',
    resumen: 'Tres probetas a presiones distintas, con o sin consolidación y drenaje. Es el que separa cohesión y rozamiento.',
    obtienes: 'c′ y φ′ en CU y CD, sᵤ en UU',
    lateral: 'Tres, una por probeta', drenaje: 'UU cerrado. CU consolida y cierra. CD abierto',
    probetas: '3', poros: 'Se mide en CU', norma: 'UNE-EN ISO 17892-8 y 17892-9',
    simulador: 'También interpreta lecturas propias en CSV y ocho casos publicados'
  }
];

const fmt = (x, n = 2) => Number.isFinite(x) ? x.toFixed(n).replace('.', ',') : '—';
const enVisor = () => !!window.claude?.use;   // página publicada como artefacto

/* Navegación */
function navegar(actual) {
  const nav = document.getElementById('labnav');
  nav.setAttribute('aria-label', 'Ensayos');
  nav.innerHTML = '<a class="casa" href="index.html"' + (actual ? '' : ' aria-current="page"') + '><svg viewBox="0 0 15 24" aria-hidden="true"><path d="M0 1.5h15M0 22.5h15" stroke="#a9b8be" stroke-width="3"/><rect x="2.5" y="4" width="10" height="16" fill="#d79a63"/></svg>Laboratorio de resistencia</a>' +
    ENSAYOS.map(e => '<a href="' + e.href + '"' + (e.id === actual ? ' aria-current="page"' : '') + '>' + e.menu + '</a>').join('');
}

/* Descarga de archivos, dentro y fuera del visor de artefactos */
async function descargar(nombre, texto, tipo = 'text/csv;charset=utf-8') {
  if (enVisor()) {
    try {
      const d = await window.claude.use('downloads');
      if (d) { await d.save({filename: nombre, data: new Blob([texto], {type: tipo})}); return; }
    } catch (e) { return; }
    return avisar('La descarga no está disponible en esta vista. Abre el laboratorio desde sus archivos para exportar.');
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

/* Diálogos propios: sustituyen a confirm() y alert() */
function dialogo(texto, botones) {
  return new Promise(ok => {
    const d = document.createElement('dialog'), p = document.createElement('p');
    p.textContent = texto; d.append(p);
    botones.forEach(([t, v], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'on'; b.onclick = () => d.close(v); d.append(b); });
    d.onclose = () => { ok(d.returnValue === 'si'); d.remove(); };
    document.body.append(d); d.showModal();
  });
}
const confirmar = (texto, accion = 'Continuar') => dialogo(texto, [[accion, 'si'], ['Cancelar', 'no']]);
const avisar = texto => dialogo(texto, [['Cerrar', 'si']]);

/* Ejes con divisiones redondas. Lienzo de 600 × 322 */
function paso(r, n = 6) {
  const p = 10 ** Math.floor(Math.log10(r / n));
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9);
}
function ejes({X, Y, y0 = 0, x, y}) {
  const px = a => 74 + 496 * a / X, py = b => 272 - 248 * (b - y0) / (Y - y0);
  const dec = s => (String(+s.toPrecision(3)).split('.')[1] || '').length;
  const sx = paso(X), sy = paso(Y - y0);
  let s = '';
  for (let k = Math.ceil(y0 / sy - 1e-9); k * sy <= Y * (1 + 1e-9); k++) { const v = py(k * sy); s += '<path d="M74 ' + v + 'H570" stroke="var(--' + (k ? 'rejilla' : 'gris') + ')"/><text x="67" y="' + (v + 5) + '" text-anchor="end">' + fmt(k * sy, dec(sy)) + '</text>'; }
  for (let k = 0; k * sx <= X * (1 + 1e-9); k++) { const u = px(k * sx); s += '<path d="M' + u + ' 24V272" stroke="var(--' + (k ? 'rejilla' : 'gris') + ')"/><text x="' + u + '" y="292" text-anchor="middle">' + fmt(k * sx, dec(sx)) + '</text>'; }
  s += '<text x="74" y="15">' + y + '</text><text x="570" y="315" text-anchor="end">' + x + '</text>';
  return {svg: s, px, py};
}

/* Prensa y probeta. Lienzo de 300 × 310. Medidas en mm y mm² */
function prensa({D, H, h = H, A = Math.PI * D * D / 4, montada = false, celda = false, S = 0, drenaje = null, plano = false, panza = 0, cota = ''}) {
  const k = Math.min(150 / H, 110 / D), w = Math.min(160, 2 * k * Math.sqrt(A / Math.PI)), alto = h * k, y = 246 - alto, L = 150 - w / 2, R = 150 + w / 2;
  const rect = (x, y, w, h, f, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + extra + '/>';
  let s = '<defs><linearGradient id="barro"><stop stop-color="#8a5231"/><stop offset=".4" stop-color="#e0ab74"/><stop offset="1" stop-color="#99613b"/></linearGradient><linearGradient id="metal"><stop stop-color="#4b606b"/><stop offset=".45" stop-color="#b9c6cb"/><stop offset="1" stop-color="#4b606b"/></linearGradient></defs>';
  if (montada) {
    s += rect(48, 44, 204, 226, celda ? 'var(--agua)' : '#fff');
    s += rect(48, 44, 9, 226, 'url(#metal)') + rect(243, 44, 9, 226, 'url(#metal)');
    s += rect(34, 34, 232, 16, '#2c4551') + rect(26, 262, 248, 16, '#2c4551');
    s += rect(142, 12, 16, Math.max(0, y - 20), 'url(#metal)');
    s += rect(L - 7, y - 11, w + 14, 11, '#8fa1a9') + rect(L - 7, 246, w + 14, 16, '#8fa1a9');
    s += '<path d="M178 6v20m-5-7l5 8 5-8" fill="none" stroke="var(--tinta)" stroke-width="2"/><text x="190" y="22">σ₁</text>';
  }
  s += '<path d="M' + L + ' ' + y + 'H' + R + 'Q' + (R + panza * 2) + ' ' + (y + alto / 2) + ' ' + R + ' 246H' + L + 'Q' + (L - panza * 2) + ' ' + (y + alto / 2) + ' ' + L + ' ' + y + 'Z" fill="url(#barro)" stroke="' + (celda && montada ? '#f7fbfb' : '#6f4124') + '" stroke-width="' + (celda && montada ? 4 : 1.5) + '"/>';
  if (plano) s += '<path d="M' + L + ' ' + (y + alto * .76) + 'L' + R + ' ' + (y + alto * .24) + '" stroke="#40200f" stroke-width="3"/>';
  if (S > 0) s += [y + alto * .2, y + alto * .5, y + alto * .8].map(v => '<path d="M62 ' + v + 'H' + (L - 7) + 'm-7 -5l7 5-7 5M238 ' + v + 'H' + (R + 7) + 'm7 -5l-7 5 7 5" fill="none" stroke="var(--celda)" stroke-width="2.2"/>').join('') + '<text x="20" y="' + (y + alto / 2 + 5) + '" text-anchor="middle">σ₃</text><text x="282" y="' + (y + alto / 2 + 5) + '" text-anchor="middle">σ₃</text>';
  if (montada && drenaje) {      // la maneta cruzada indica válvula cerrada, como en el laboratorio
    const ab = drenaje === 'abierto';
    s += '<path d="M150 262V291H226" fill="none" stroke="var(--acero)" stroke-width="4"/><circle cx="204" cy="291" r="7" fill="' + (ab ? 'var(--accion)' : 'var(--libre)') + '"/><path d="M' + (ab ? '193 291h22' : '204 280v22') + '" stroke="var(--tinta)" stroke-width="4"/><text x="138" y="297" text-anchor="end">Drenaje ' + drenaje + '</text>';
  }
  if (cota) s += '<text x="150" y="' + (montada ? 303 : 276) + '" text-anchor="middle">' + cota + '</text>';
  return '<g font-size="15" fill="var(--tinta)">' + s + '</g>';
}

/* Pregunta de repaso con dos respuestas */
function pregunta([q, bien, mal, nota], k, alPulsar = () => {}) {
  const $ = id => document.getElementById(id);
  $('question').textContent = q; $('answers').replaceChildren(); $('feedback').textContent = '';
  for (const v of (k % 2 ? [bien, mal] : [mal, bien])) {
    const b = document.createElement('button'); b.textContent = v;
    b.onclick = () => { alPulsar(); $('feedback').textContent = (v === bien ? 'Correcto. ' : 'Vuelve a pensarlo. ') + nota; };
    $('answers').append(b);
  }
}

/* Deja a la vista la fase activa cuando la tira no cabe en pantalla */
function centrar(id) {
  const tira = document.getElementById(id), b = tira.querySelector('.on');
  if (b) tira.scrollLeft = b.offsetLeft - tira.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2;
}

window.LAB = {centrar, ENSAYOS, fmt, navegar, descargar, confirmar, avisar, ejes, prensa, pregunta, enVisor};
// En el visor de artefactos no se puede imprimir: se oculta el botón
addEventListener('DOMContentLoaded', () => { if (enVisor()) document.querySelectorAll('.imprimir').forEach(b => b.hidden = true); });
})();
