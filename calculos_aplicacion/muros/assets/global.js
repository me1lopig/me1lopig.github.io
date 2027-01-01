/* Estabilidad global del muro: círculos que pasan por debajo de toda la zapata, con el motor de taludes.
   Guía de cimentaciones en obras de carretera, 4.4 (equilibrio límite) y tablas 6.9 y 6.10 (coeficientes).
   Ejes de motor.js: x desde la arista de la puntera hacia el trasdós, y desde el plano de apoyo hacia arriba. */
(raiz => {
'use strict';
const T = typeof module !== 'undefined' && module.exports ? require('../../taludes/assets/motor.js') : raiz.TALUDES;
const {max, min, abs, tan, cos, sqrt, hypot, PI} = Math, rad = g => g * PI / 180, EPS = 1e-4;     // EPS: separación en x de una cara vertical
const EXIGIDOS = {normales: [1.5, 1.3, 1.1], reducidos: [1.3, 1.2, 1.05]}, exige = (c, t) => { if (!c) throw new Error(t); };

/* Datos propios. Todo es opcional:
   baja, sube   desnivel de los taludes de delante y del trasdós (m); si no se da, dos veces la altura del muro
   capas        capas por debajo del terreno de apoyo: {nombre, prof, gamma, gamma_sat, phi, c, su}; prof, bajo el plano de apoyo
   fondo        profundidad bajo el plano de apoyo que no atraviesa ningún círculo, por ejemplo la roca */
function crearDatos(d, m) {
  const g = {baja: null, sube: null, capas: [], fondo: null, ...d}, H = m.H;
  exige((g.baja ?? 1) > 0 && (g.sube ?? 1) > 0, 'Estabilidad global: el desnivel de los taludes debe ser positivo');
  g.capas = g.capas.map((e, i) => { const c = {nombre: 'Capa profunda ' + (i + 1), c: 0, su: null, ...e}; exige(c.prof > m.tacon, c.nombre + ': debe empezar por debajo de la zapata'); exige(c.gamma > 0 && c.gamma <= c.gamma_sat, c.nombre + ': debe cumplirse 0 < γ ≤ γ saturado'); exige(c.phi >= 0 && c.phi <= 50 && c.c >= 0 && (c.phi > 0 || c.c > 0) && (c.su === null || c.su > 0), c.nombre + ': φ entre 0 y 50 grados, y hace falta rozamiento o cohesión'); return c; }).sort((a, b) => a.prof - b.prof);
  exige(new Set(g.capas.map(c => c.prof)).size === g.capas.length, 'Hay dos capas profundas con la misma profundidad');
  exige(g.fondo === null || g.fondo > m.tacon, 'Estabilidad global: la base del modelo debe quedar por debajo de la zapata');
  g.baja ??= 2 * H; g.sube ??= 2 * H; return g;
}
const creciente = v => { const o = []; for (const [x, y] of v) { const u = o.at(-1); if (u && x <= u[0] + EPS / 2) { if (abs(y - u[1]) < 1e-9) continue; o.push([u[0] + EPS, y]); } else o.push([x, y]); } return o; };

/* Perfil del terreno, con el muro como un material más, para una combinación de motor.js. `desde` es la x en que empieza la sobrecarga */
function modelo(r, combi, datos, desde) {
  const {muro: m, cimiento: cim, acciones: a} = r, g = crearDatos(datos, m), {H, B} = m, tb = tan(rad(a.talud)), tw = tan(rad(cim.talud));
  exige(cim.D < H, 'Estabilidad global: las tierras de delante llegan a la coronación y no hay desnivel que comprobar');
  const pie = cim.talud ? -cim.resguardo - g.baja / tw : 0, cima = a.talud ? m.x_coronacion + g.sube / tb : m.x_coronacion, bajo = cim.talud ? cim.D - g.baja : cim.D, alto = H + (a.talud ? g.sube : 0), desnivel = alto - bajo;
  const ultima = g.capas.length ? g.capas.at(-1).prof + .5 * H : 0, fondo = -(g.fondo ?? max(1.5 * desnivel - min(0, bajo), ultima));
  const L = 2.5 * desnivel - 1.6 * fondo, x0 = min(pie, 0) - L, x1 = max(cima, B) + L;
  // Cara de delante del hormigón, zapata incluida, y terreno
  const frente = cim.D > m.canto ? [[m.puntera + m.desplome * (cim.D - m.canto) / m.altura, cim.D]] : [[0, cim.D], [0, m.canto], [m.puntera, m.canto]];
  const llega = cim.talud ? [[x0, bajo], [pie, bajo], [-cim.resguardo, cim.D]] : [[x0, cim.D]];
  const terreno = creciente([...llega, ...frente, [m.puntera + m.desplome, H], [m.x_coronacion, H], ...(a.talud ? [[cima, alto]] : []), [x1, alto]]);
  const sup = x => T.altura(terreno, min(max(x, x0), x1)), cara = z => m.x_coronacion + m.trasera * z / m.altura + EPS;       // trasdós del muro a la profundidad z
  const suelo = (c, corto) => corto && c.su ? {nombre: c.nombre, gamma: c.gamma, gamma_sat: c.gamma_sat, c: c.su, phi: 0, drenada: false} : {nombre: c.nombre, gamma: c.gamma, gamma_sat: c.gamma_sat, c: c.c, phi: c.phi};
  const apoyo = {...cim, nombre: 'Terreno de apoyo'}, capas = [suelo(apoyo, combi.corto)];
  r.capas.forEach((c, i) => {
    if (c.techo >= H) return; const y = H - c.techo, x = c.techo < m.altura ? cara(c.techo) : B;
    capas.push({...suelo(c), techo: i ? [[x, y], [x1, y]] : terreno.filter(p => p[0] >= m.x_coronacion - 1e-9)});
  });
  capas.push({nombre: 'Muro', gamma: m.gamma, c: 1e4, phi: 45, poros: false, techo: creciente([[0, m.canto], [m.puntera, m.canto], [m.puntera + m.desplome, H], [m.x_coronacion, H], [m.x_coronacion + m.trasera, m.canto], [B, m.canto]])});
  capas.push({...suelo(apoyo, combi.corto), techo: creciente(m.tacon > 0 ? [[0, 0], [B - m.tacon_ancho, 0], [B - m.tacon_ancho, -m.tacon], [B, -m.tacon], [B, 0], [x1, 0]].filter((p, i, v) => !i || p[0] !== v[i - 1][0] || p[1] !== v[i - 1][1]) : [[0, 0], [x1, 0]])});
  for (const c of g.capas) capas.push({...suelo(c, combi.corto), techo: [[x0, -c.prof], [x1, -c.prof]]});
  // Agua: la del trasdós baja en línea recta bajo la zapata, como la subpresión, hasta la del lado de la puntera
  const tras = combi.agua === null ? null : H - combi.agua; let agua = null;
  if (tras !== null || cim.agua !== null) {
    const del = tras > 0 ? 0 : cim.agua !== null ? -cim.agua : tras, det = tras === null ? del : max(tras, del), xs = [x0, 0, B, x1, ...terreno.map(p => p[0])], nivel = x => x <= 0 ? del : x >= B ? det : del + (det - del) * x / B;
    for (let i = 0; i + 1 < terreno.length; i++) for (const n of [del, det]) { const [p, q] = [terreno[i], terreno[i + 1]]; if ((p[1] - n) * (q[1] - n) < 0) xs.push(p[0] + (q[0] - p[0]) * (n - p[1]) / (q[1] - p[1])); }
    agua = [...new Set(xs)].sort((a, b) => a - b).filter((x, i, v) => !i || x - v[i - 1] > 1e-7).map(x => [x, min(nivel(x), sup(x))]);
  }
  const q = (combi.psi_global ?? combi.psi) * a.sobrecarga, cargas = q > 0 ? (a.talud ? [[desde, cima, q / cos(rad(a.talud))], [cima, x1, q]] : [[desde, x1, q]]).filter(([p, s]) => s > p).map(([p, s, v]) => ({x1: p, x2: s, q: v})) : [];
  const M = T.crearModelo({terreno, capas, agua, sobrecargas: cargas, kh: combi.kh, kv: combi.kh ? a.kv : 0, fondo, rebanadas: 40, gamma_agua: 9.81});
  M.esquinas = [[0, 0], [B, 0], ...(m.tacon > 0 ? [[B - m.tacon_ancho, -m.tacon], [B, -m.tacon]] : [])]; M.B = B; M.quiebra = [pie, -cim.resguardo * (cim.talud > 0), cima]; M.cotas = [fondo, ...g.capas.map(c => -c.prof).filter(y => y > fondo)]; M.ancho = L; M.pendiente = desnivel;
  return M;
}

/* ---------- Búsqueda ---------- */
function tresPuntos([x1, y1], [x2, y2], [x3, y3]) {
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)); if (abs(d) < 1e-9) return null;
  const a = x1 * x1 + y1 * y1, b = x2 * x2 + y2 * y2, c = x3 * x3 + y3 * y3, xc = (a * (y2 - y3) + b * (y3 - y1) + c * (y1 - y2)) / d, yc = (a * (x3 - x2) + b * (x1 - x3) + c * (x2 - x1)) / d; return [xc, yc, hypot(x1 - xc, y1 - yc)];
}
function tangente([xa, ya], [xb, yb], y0) {        // círculo por dos puntos, tangente a la cota y0 entre los dos
  const h = ya - y0, k = yb - y0; if (h <= 0 || k <= 0) return null; const A = k - h, b = -2 * (k * xa - h * xb), C = k * xa * xa - h * xb * xb + h * k * (h - k);
  const xs = abs(A) < 1e-9 ? [-C / b] : [-1, 1].map(s => (-b + s * sqrt(max(0, b * b - 4 * A * C))) / (2 * A)), xc = xs.find(x => x > xa && x < xb); if (xc === undefined) return null;
  const R = ((xa - xc) ** 2 + h * h) / (2 * h); return [xc, y0 + R, R];
}
/* El círculo engloba el cimiento si todas las esquinas de la zapata quedan dentro */
const engloba = (M, [xc, yc, R]) => M.esquinas.every(([x, y]) => y <= yc && hypot(x - xc, y - yc) <= R * (1 + 1e-9) + 1e-9);
const VEC = {2: [], 3: []}; for (const n of [2, 3]) { const f = v => { if (v.length === n) { if (v.some(Boolean)) VEC[n].push(v); return; } for (const s of [-1, 0, 1]) f([...v, s]); }; f([]); }
function patron(valor, p, F, d, tol) { let g = 0; while (max(...d) > tol && g++ < 200) { let q = p, G = F; for (const v of VEC[p.length]) { const t = p.map((x, i) => x + v[i] * d[i]), f = valor(t); if (f < G - 1e-9) { G = f; q = t; } } if (q === p) d = d.map(x => x / 2); else { p = q; F = G; } } return [F, p]; }

/* Tres familias, según lo que limita el círculo: libre, apoyado en una esquina de la zapata y tangente a una capa o a la base */
function buscar(M, {metodo = 'bishop', n = 16, malla = 14, semillas = []} = {}) {
  const [x0, x1] = M.xs, {B} = M, en = x => [x, T.altura(M.terreno, x)]; let total = 0;
  const valor = (c, k = n) => { if (!c || !(c[2] > 0) || !engloba(M, c)) return Infinity; total++; const x = T.evalua(M, c, metodo, k), r = x.rebanadas; return x.F === null || r.a > 1e-6 || r.b < B - 1e-6 ? Infinity : x.F; };
  const dentro = p => p[0] > x0 && p[0] < 0 && p[1] > B && p[1] < x1, libre = p => dentro(p) && p[2] < 0 ? tresPuntos(en(p[0]), [B / 2, p[2]], en(p[1])) : null;
  const familias = [[libre, true], ...M.esquinas.map(e => [p => dentro(p) ? tresPuntos(en(p[0]), e, en(p[1])) : null]), ...M.cotas.map(y => [p => dentro(p) ? tangente(en(p[0]), en(p[1]), y + 1e-7) : null])];
  const reparte = (a, b, extra) => { const v = extra.filter(x => x > min(a, b) + 1e-6 && x < max(a, b) - 1e-6); for (let i = 0; i <= malla; i++) v.push(a + (b - a) * (.003 + .99 * (i / malla) ** 1.8)); return v; };
  const A = reparte(0, x0, M.quiebra), Z = reparte(B, x1, M.quiebra), Y = []; for (let i = 0; i < 9; i++) Y.push(M.fondo * (.01 + .985 * (i / 8) ** 1.5));
  const paso = M.pendiente / 5, finales = semillas.map(c => [valor(c), c]);
  for (const [f, tres] of familias) {
    const v = []; for (const p of A) for (const q of Z) for (const y of tres ? Y : [0]) { const s = tres ? [p, q, y] : [p, q], F = valor(f(s)); if (F < Infinity) v.push([F, s]); }
    v.sort((a, b) => a[0] - b[0]); const sale = []; for (const x of v) { if (sale.length >= (tres ? 6 : 3)) break; if (!sale.some(y => abs(y[1][0] - x[1][0]) < 1.5 * paso && abs(y[1][1] - x[1][1]) < 1.5 * paso)) sale.push(x); }
    for (const [F, s] of sale) { const [G, p] = patron(p => valor(f(p)), s, F, tres ? [paso / 3, paso / 3, -M.fondo / 12] : [paso / 3, paso / 3], 2e-3 * M.H); finales.push([G, f(p), f, p]); }
  }
  // Los mejores se afinan con todas las rebanadas
  finales.sort((a, b) => a[0] - b[0]); let mejor = null;
  for (const [F, c, f, p] of finales.slice(0, 4)) {
    if (F === Infinity) break; let d = c; if (f) d = f(patron(q => valor(f(q), M.n), p, valor(c, M.n), p.map(() => .02 * M.H), 2e-3 * M.H)[1]);
    const x = T.evalua(M, d, metodo); if (x.F !== null && valor(d, M.n) < Infinity && (!mejor || x.F < mejor.F)) mejor = {...x, circulo: d};
  }
  exige(mejor, 'No hay ningún círculo válido que pase por debajo de la zapata'); return {...mejor, total, minimos: finales.filter(x => x[0] < Infinity).map(x => x[1])};
}

/* Una combinación. Con sobrecarga y talón se da el peor de los dos casos: solo detrás del muro o también encima del talón */
function comprobar(r, combi, datos = {}, exigidos = 'normales') {
  const m = r.muro, q = combi.psi * r.acciones.sobrecarga > 0 && m.talon > 0, casos = q ? [[m.B, 'sobrecarga solo detrás del muro'], [m.x_coronacion, 'sobrecarga también sobre el talón']] : [[m.x_coronacion, '']]; let peor = null;
  for (const [desde, hipotesis] of casos) { const M = modelo(r, combi, datos, desde), x = buscar(M); if (!peor || x.F < peor.F) peor = {...x, hipotesis, modelo: M}; }
  const exigido = combi.exigido_global ?? EXIGIDOS[exigidos][combi.grupo], mp = T.evalua(peor.modelo, peor.circulo, 'mp').F, {a, b} = peor.rebanadas, [x0, x1] = peor.modelo.xs;
  return {...peor, modo: 'global', exigido, cumple: peor.F >= exigido - 1e-9, mp, borde: a < x0 + .02 * (x1 - x0) || b > x1 - .02 * (x1 - x0), toca: peor.rebanadas.hondo < peor.modelo.fondo + .01 * m.H};
}
const API = {EXIGIDOS, modelo, buscar, comprobar, engloba, tresPuntos, tangente};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.GLOBAL = API;
})(typeof window === 'undefined' ? globalThis : window);
