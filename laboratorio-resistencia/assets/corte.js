/* Corte directo consolidado y drenado (CD) en caja · motor de cálculo, sin interfaz.
   Unidades: mm, N, kPa, min. δᵥ positivo si la probeta dilata, negativo si asienta. */
(() => {
'use strict';
const tan = g => Math.tan(g * Math.PI / 180), ang = m => Math.atan(m) * 180 / Math.PI;

/* Suelos arcillosos o con alto contenido de finos. dp es el desplazamiento de pico o, sin pico, el
   necesario para movilizar el 95 % de la resistencia. E es el módulo edométrico en MPa. caida regula
   lo rápido que baja la resistencia tras el pico */
const SUELOS = {
  nc:   {nombre: 'Arcilla normalmente consolidada', corto: 'Arcilla NC', pico: false, c: 0, phi: 23, phicv: 23, phir: 23, dp: 6, E: 3, t100: 40, v: .01},
  limo: {nombre: 'Limo arcilloso', corto: 'Limo arcilloso', pico: true, caida: .8, c: 5, phi: 31, phicv: 29, phir: 27, dp: 3, E: 10, t100: 4, v: .05},
  sc:   {nombre: 'Arcilla sobreconsolidada', corto: 'Arcilla SC', pico: true, caida: 1.25, c: 13, phi: 28.6, phicv: 25, phir: 14, dp: 2, E: 8, t100: 15, v: .01}
};

/* Tensión tangencial movilizada con σ′ constante, referida al área inicial */
function tau(p, s, d) {
  const max = p.c + s * tan(p.phi);
  if (!p.pico) return max * (1 - Math.exp(-3 * d / p.dp)) / (1 - Math.exp(-3 * p.dfin / p.dp));
  const x = d / p.dp;
  if (x <= 1) return max * x * (2 - x);
  const fin = s * tan(p.phir), y = (d - p.dp) / (p.dp * p.caida);
  return fin + (max - fin) * (1 + y) * Math.exp(-y);
}

/* Regla de Taylor: dδᵥ/dδₕ = τ/σ′ − tan φ′cv. Hasta el pico se aplica a la parte plástica del
   desplazamiento, proporcional a la resistencia movilizada. El paso de φ′cv a φ′ᵣ no cambia el volumen */
function dilatancia(p, s, d) {
  const t = tau(p, s, d), r = t / s - tan(p.phicv);
  if (!p.pico || d <= p.dp) return r * Math.min(1, t / (p.c + s * tan(p.phi)));
  return Math.max(0, r);
}

/* Consolidación unidimensional de Terzaghi. t100 es el de la construcción de la raíz del tiempo: Tv = π/4 */
function grado(t, t100) {
  const Tv = Math.PI / 4 * t / t100;
  if (Tv <= 0) return 0;
  if (Tv < .2) return Math.sqrt(4 * Tv / Math.PI);
  let s = 0;
  for (let m = 0; m < 30; m++) { const M = Math.PI / 2 * (2 * m + 1); s += 2 / M ** 2 * Math.exp(-M * M * Tv); }
  return 1 - s;
}

/* Tiempo mínimo hasta la rotura y velocidad máxima para que el corte sea drenado */
function velocidad(t100, sf) { const tf = 12.7 * t100; return {tf, vmax: sf / tf}; }

/* Recta τ = c + σ′·tan φ por mínimos cuadrados. Si c sale negativa se repite con c = 0 */
function ajuste(pts) {
  const n = pts.length, X = pts.reduce((a, [x]) => a + x, 0) / n, Y = pts.reduce((a, [, y]) => a + y, 0) / n;
  let m = pts.reduce((a, [x, y]) => a + (x - X) * (y - Y), 0) / pts.reduce((a, [x]) => a + (x - X) ** 2, 0), c = Y - m * X, forzada = false;
  if (c < -1e-6) { m = pts.reduce((a, [x, y]) => a + x * y, 0) / pts.reduce((a, [x]) => a + x * x, 0); c = 0; forzada = true; }
  return {c: Math.max(0, c), m, phi: ang(m), forzada};
}

/* Círculo de Mohr en rotura: tangente a la recta en (σ′, τ), con el plano de rotura horizontal */
function mohr(s, t, phi) {
  const C = s + t * tan(phi), R = t / Math.cos(phi * Math.PI / 180);
  return {C, R, s1: C + R, s3: C - R};
}

function ensayo(p, n = 200) {
  const A0 = p.L ** 2, ds = [...new Set([...Array.from({length: n + 1}, (_, j) => p.dfin * j / n), p.dp])].sort((a, b) => a - b);
  return p.cargas.map(s0 => {
    const N = s0 * A0 / 1000, asiento = p.H * s0 / (p.E * 1000);
    let dv = 0, ant = 0;
    const filas = ds.map(d => {
      const pasos = Math.max(1, Math.ceil((d - ant) / .01)), h = (d - ant) / pasos;
      for (let j = 0; j < pasos; j++) dv += h * dilatancia(p, s0, ant + (j + .5) * h);
      ant = d;
      const T = tau(p, s0, d) * A0 / 1000, A = p.corregir ? p.L * (p.L - d) : A0;
      return {d, dv, T, N, A, s: 1000 * N / A, t: 1000 * T / A, h: p.H - asiento + dv, min: d / p.v};
    });
    // rotura en la fuerza tangencial máxima: no depende del área elegida para interpretar
    let rot = 0; filas.forEach((f, j) => { if (f.T > filas[rot].T + 1e-9) rot = j; });
    return {s0, N, asiento, filas, rot, pico: rot < filas.length - 1};
  });
}

const CORTE = {SUELOS, tau, dilatancia, grado, velocidad, ajuste, mohr, ensayo, tan};
if (typeof module !== 'undefined') module.exports = CORTE; else window.CORTE = CORTE;
})();
