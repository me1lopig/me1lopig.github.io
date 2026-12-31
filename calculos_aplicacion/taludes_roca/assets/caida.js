/* Caída de rocas en una sección: el bloque es un punto que vuela, rebota y desliza o rueda.
   Rebote de Pfeiffer y Bowen (1989) tal como lo usan los programas de masa puntual: la velocidad normal se multiplica por Rn,
   reducido con la velocidad del choque, y la tangencial por Rt. El azar está en los coeficientes, la rugosidad y la salida.

   Unidades: m, s y grados; energías en kJ. x crece hacia la carretera, con el pie del talud en x = 0; y hacia arriba. */
(raiz => {
'use strict';
const {sin, cos, tan, atan, atan2, sqrt, abs, max, min, hypot, log, floor, PI} = Math, G = PI / 180, g = 9.81, V0 = 9.144, exige = (c, t) => { if (!c) throw new Error(t); };
/* Rn y Rt: centro de los intervalos de Pfeiffer y Bowen. rug: resalte medio de la superficie, en m; el de la roca, el de la
   roca volada y el rozamiento por defecto están ajustados con los ensayos de Oregón (Pierson y otros, 2001) */
const ROZAMIENTO = 23, SUELOS = {
  roca: {nombre: 'Roca, con poco suelo o vegetación', rn: .35, rt: .85, rug: .25}, volada: {nombre: 'Roca volada o escollera', rn: .35, rt: .85, rug: .35}, pavimento: {nombre: 'Pavimento o roca lisa', rn: .395, rt: .895, rug: .02}, derrubio: {nombre: 'Derrubios con poca vegetación', rn: .315, rt: .85, rug: .25},
  derrubio_v: {nombre: 'Derrubios con algo de vegetación', rn: .315, rt: .815, rug: .25}, suelo: {nombre: 'Suelo blando con poca vegetación', rn: .3, rt: .815, rug: .1}, suelo_v: {nombre: 'Suelo con vegetación', rn: .3, rt: .8, rug: .1}
};
function azar(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());

/* Perfil con bermas iguales, cuneta que baja hacia el talud y plataforma. Devuelve puntos y el suelo de cada tramo */
function perfil(d) {
  const {H, beta, sup = 0, bermas = 0, berma = 0, ancho, caida = 0, largo = 60} = d; exige(H > 0 && beta >= 20 && beta <= 90, 'Caída: la cara debe tener entre 20 y 90°'); exige(ancho >= 0, 'Caída: la cuneta no puede ser negativa');
  const p = [[0, 0]], s = [], h = H / (bermas + 1), dx = h / tan(min(beta, 89) * G); for (let i = 0; i <= bermas; i++) { const [x, y] = p[0]; p.unshift([x - dx, y + h]); s.unshift('cara'); if (i < bermas && berma > 0) { p.unshift([x - dx - berma, y + h]); s.unshift('berma'); } }
  const [x, y] = p[0], L = .5 * H; p.unshift([x - L, y + L * tan(sup * G)]); s.unshift('alta'); const cresta = 1;
  if (ancho > 0) { p.push([ancho, ancho * tan(caida * G)]); s.push('cuneta'); } const e = p.at(-1); p.push([e[0] + largo, e[1]]); s.push('plataforma'); return {p, s, cresta, ancho};
}
const cota = (p, x) => { let y = -Infinity; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]]; if (x >= a[0] && x <= b[0]) y = max(y, b[0] - a[0] < 1e-9 ? max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return y; };

/* Una trayectoria. suelos: por tramo, {rn, rt, phi, rug}. salida: [x, y, vx, vy]. Con r = null no hay azar */
function trayectoria(P, suelos, salida, {r = null, radio = .3, desvio = .04, escala = true, estaciones = [], pantalla = null, guarda = false} = {}) {
  const p = P.p, n = p.length - 1; let [x, y, vx, vy] = salida, golpes = 0, lejos = x, para = null, en = -1, perdido = false, impacto = null; const T = guarda ? [[x, y]] : null, m = new Array(estaciones.length).fill(null), nota = (k, h, v2) => { const q = m[k]; if (!q) m[k] = [h, v2]; else { q[0] = max(q[0], h); q[1] = max(q[1], v2); } };
  const tramo = i => { const a = p[i], b = p[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
  const pasa = (x0, x1, f) => { for (let k = 0; k < estaciones.length; k++) { const e = estaciones[k]; if (e > min(x0, x1) && e <= max(x0, x1)) { const [h, v2] = f(e); nota(k, h, v2); } } };
  const rebota = i => {        // cambia la velocidad con el choque en el tramo i
    const s = suelos[i], [tx, ty] = tramo(i), al = r && s.rug > 0 ? (2 * r() - 1) * atan(s.rug / radio) : 0, ca = cos(al), sa = sin(al), ux = tx * ca - ty * sa, uy = ty * ca + tx * sa, vt = vx * ux + vy * uy, vn = -vx * uy + vy * ux;
    const az = r ? gauss(r) : 0, az2 = r ? gauss(r) : 0, rn = r ? min(.95, max(0, s.rn + desvio * az)) : s.rn, rt = r ? min(.99, max(0, s.rt + desvio * az2)) : s.rt, wn = vn < 0 ? -vn * rn / (escala ? 1 + (vn / V0) ** 2 : 1) : vn, wt = vt * rt; vx = wt * ux - wn * uy; vy = wt * uy + wn * ux;
    const q = -vx * ty + vy * tx; if (q < 0) { vx += q * ty; vy -= q * tx; } golpes++; return max(0, q);
  };
  for (let paso = 0; paso < 4000 && para === null; paso++) {
    // Vuelo hasta el primer tramo que corta la parábola
    let t = Infinity, i1 = -1; for (let i = 0; i < n; i++) { const [tx, ty, l] = tramo(i), a = -g / 2 * tx, b = -vx * ty + vy * tx, c = -(x - p[i][0]) * ty + (y - p[i][1]) * tx, D = b * b - 4 * a * c; if (D < 0) continue;
      for (const q of abs(a) < 1e-9 ? [-c / b] : [(-b - sqrt(D)) / (2 * a), (-b + sqrt(D)) / (2 * a)]) { if (!(q > 1e-7) || q >= t) continue; const X = x + vx * q, Y = y + vy * q - g * q * q / 2, s = (X - p[i][0]) * tx + (Y - p[i][1]) * ty; if (s < -1e-7 || s > l + 1e-7 || -vx * ty + (vy - g * q) * tx > 1e-9) continue; t = q; i1 = i; } }
    if (i1 < 0) { if (x < p[n][0] - 1e-6) { para = x; perdido = abs(y - cota(p, x)) > 1e-3; } else lejos = Infinity; break; } const X = x + vx * t;
    if (pantalla && vx > 0 && x < pantalla.x && X >= pantalla.x) { const q = (pantalla.x - x) / vx, h = y + vy * q - g * q * q / 2 - cota(p, pantalla.x); if (h <= pantalla.h) { pasa(x, pantalla.x, e => { const u = (e - x) / vx, w = vy - g * u; return [y + vy * u - g * u * u / 2 - cota(p, e), vx * vx + w * w]; }); if (T) T.push([pantalla.x, h + cota(p, pantalla.x)]); lejos = max(lejos, pantalla.x); para = pantalla.x; break; } }
    if (abs(vx) > 1e-9) pasa(x, X, e => { const u = (e - x) / vx, w = vy - g * u; return [max(0, y + vy * u - g * u * u / 2 - cota(p, e)), vx * vx + w * w]; });
    if (T) for (let k = 1; k <= 12; k++) { const u = t * k / 12; T.push([x + vx * u, y + vy * u - g * u * u / 2]); }
    y += vy * t - g * t * t / 2; vy -= g * t; x = X; lejos = max(lejos, x); if (impacto === null && x > -1e-6) impacto = max(0, x); en = i1; let sube = rebota(en); if (sube > .3) continue;
    // Contacto continuo: desliza o rueda con rozamiento hasta parar, saltar en un quiebro o chocar con el tramo siguiente
    for (let k = 0, quieto = 0; k < 200; k++) {
      const [tx, ty, l] = tramo(en), mu = tan(suelos[en].phi * G); let v = vx * tx + vy * ty; const s = (x - p[en][0]) * tx + (y - p[en][1]) * ty, baja = -g * ty; let sg = abs(v) > 1e-6 ? Math.sign(v) : Math.sign(baja);
      if (abs(v) <= 1e-6 && abs(baja) <= mu * g * tx) { para = x; break; } const a = baja - sg * mu * g * tx, resta = sg > 0 ? l - s : s; if (resta < 1e-9 && ++quieto > 8) { para = x; break; } const v2 = v * v + 2 * a * sg * resta;
      if (v2 <= 0) { const q = min(resta, max(0, -v * v / (2 * a * sg))), x0 = x; x += sg * q * tx; y += sg * q * ty; pasa(x0, x, e => [0, max(0, v * v + 2 * a * sg * abs(e - x0) / max(tx, 1e-9))]); vx = vy = 0; if (T) T.push([x, y]); lejos = max(lejos, x); if (pantalla && x0 < pantalla.x && x >= pantalla.x) { para = pantalla.x; break; } continue; }
      const x0 = x, fin = sg > 0 ? p[en + 1] : p[en]; [x, y] = fin; pasa(x0, x, e => [0, max(0, v * v + 2 * a * sg * abs(e - x0) / max(tx, 1e-9))]); if (T) T.push([x, y]); lejos = max(lejos, x); if (pantalla && x0 < pantalla.x && x >= pantalla.x - 1e-9 && sg > 0) { para = pantalla.x; break; }
      const w = sqrt(v2) * sg; vx = w * tx; vy = w * ty; const sig = en + sg; if (sig < 0 || sig >= n) { lejos = sg > 0 ? Infinity : lejos; para = x; break; }
      const [ux, uy] = tramo(sig), vn = -vx * uy + vy * ux; if (vn > 1e-9) break;       // el terreno se aleja: vuela
      en = sig; sube = rebota(en); if (sube > .3) break;
    }
  }
  return {x: para ?? x, lejos, golpes, T, m, perdido, impacto};
}

/* n bloques al azar, siempre los mismos para los mismos datos. suelos: {cara, cuneta, plataforma, alta?, berma?} */
function simula(d) {
  const o = {n: 600, semilla: 7, diametro: .6, gamma: 26, vel: 1.5, rozamiento: ROZAMIENTO, desde: 'cara', desvio: .04, escala: true, pantalla: 0, dibuja: 40, estaciones: 60, ...d}; exige(o.diametro > 0 && o.vel >= 0 && o.n > 0, 'Caída: revisa el tamaño del bloque y la velocidad de salida');
  const P = perfil(o), S = P.s.map(k => { const m = o.suelos[k] ?? (k === 'alta' ? o.suelos.cara : o.suelos.cuneta); return {phi: o.rozamiento, rug: 0, ...m}; }), masa = o.gamma / g * PI * o.diametro ** 3 / 6;      // t
  const xs = P.p, x0 = xs[P.cresta][0], fin = max(o.ancho * 1.6, .7 * o.H, 5), est = []; for (let i = 0; i <= o.estaciones; i++) est.push(x0 + (fin - x0) * i / o.estaciones); est.push(max(o.ancho, 1e-6));
  const pantalla = o.pantalla > 0 ? {x: o.ancho, h: max(0, o.pantalla - o.diametro / 2)} : null, caras = P.s.map((k, i) => k === 'cara' ? i : -1).filter(i => i >= 0), R = [];
  for (let i = 0; i < o.n; i++) {      // cada bloque lleva su propia serie al azar: al cambiar la cuneta, hasta el borde hace lo mismo
    const r = azar(o.semilla + 7919 * i); let sal; if (o.desde === 'cresta') sal = [...xs[P.cresta]]; else { const u = r() * caras.length, k = caras[min(caras.length - 1, floor(u))], f = u - floor(u); sal = [xs[k][0] + f * (xs[k + 1][0] - xs[k][0]), xs[k][1] + f * (xs[k + 1][1] - xs[k][1])]; }
    R.push(trayectoria(P, S, [sal[0] + 1e-6, sal[1] + 1e-6, o.vel * (r() + .02), 0], {r, radio: o.diametro / 2, desvio: o.desvio, escala: o.escala, estaciones: est, pantalla, guarda: i < o.dibuja}));
  }
  const lejos = R.map(q => q.lejos).sort((a, b) => a - b), pct = (v, q) => v.length ? v[min(v.length - 1, max(0, Math.ceil(q * v.length) - 1))] : null, borde = est.length - 1;
  const linea = est.slice(0, borde).map((x, k) => { const v = R.map(q => q.m[k]).filter(Boolean); return {x, pasan: v.length / o.n, h95: pct(v.map(q => q[0]).sort((a, b) => a - b), .95), E95: pct(v.map(q => masa * q[1] / 2).sort((a, b) => a - b), .95)}; });
  const cruzan = R.map(q => q.m[borde]).filter(Boolean), hs = cruzan.map(q => q[0]).sort((a, b) => a - b), Es = cruzan.map(q => masa * q[1] / 2).sort((a, b) => a - b);
  return {P, n: o.n, impactos: R.map(q => q.impacto).filter(q => q !== null).sort((a, b) => a - b), perdidos: R.filter(q => q.perdido).length, masa, lejos, fuera: lejos.filter(x => x > o.ancho + 1e-6).length / o.n, cruzan: cruzan.length, borde: {h95: pct(hs, .95), hmax: hs.at(-1) ?? null, E95: pct(Es, .95), Emax: Es.at(-1) ?? null, v95: Es.length ? sqrt(2 * pct(Es, .95) / masa) : null}, linea, pinta: R.filter(q => q.T).map(q => q.T), llega: q => pct(lejos, q), media: lejos.filter(Number.isFinite).reduce((s, x) => s + x, 0) / o.n};
}
/* Bloques retenidos según la anchura de la cuneta, con la misma inclinación, el mismo suelo y sin pantalla */
function cuneta(d, tantos = [.9, .95, .99]) { const r = simula({...d, ancho: max(60, 3 * d.H), pantalla: 0, dibuja: 0, estaciones: 1}); return {lejos: r.lejos, anchos: tantos.map(q => ({q, ancho: max(0, r.llega(q))}))}; }

const API = {azar, SUELOS, ROZAMIENTO, perfil, cota, trayectoria, simula, cuneta};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CAIDA = API;
})(typeof window === 'undefined' ? globalThis : window);
