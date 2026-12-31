// node --test calculos_aplicacion/taludes_roca/tests/*.test.cjs
// Medidas y familias, SMR, macizo de Hoek-Brown y caída de rocas
const test = require('node:test'), assert = require('node:assert/strict'), {MEDIDAS: M, SMR: S} = require('../assets/familias.js'), Z = require('../assets/macizo.js'), C = require('../assets/caida.js'), T = require('../../taludes/assets/motor.js');
const G = Math.PI / 180, g = 9.81, {sin, cos, tan, atan, sqrt, abs} = Math, cerca = (a, b, tol, que) => assert.ok(abs(a - b) <= tol * Math.max(1e-9, abs(b)), `${que}: ${a} y ${b}`), dentro = (a, b, d, que) => assert.ok(abs(a - b) <= d, `${que}: ${a} y ${b}`);

/* ---------- Medidas ---------- */
/* USGS, Open-File Report 81-158, localidad Va_2a: rumbo (el buzamiento queda 90° a su derecha) y buzamiento, declinación de 3,5° oeste */
const USGS = [['173/83 169/87 170/87 178/81 174/78 170/83 172/86 177/79 185/87 173/83 180/83 179/85 175/80 175/92 175/81 175/78 176/86 177/87', 171.7, 83.7, 2.32],
  ['289/73 290/75 290/73 293/72 288/72 288/93 300/87 295/73 284/73 288/76 285/81 284/77 298/81 288/75 289/80 293/76', 286.6, 77.3, 3.39], ['235/76 245/70 237/72 252/74 246/75 235/96 216/67 246/85 229/71 260/88 246/70', 237.3, 76.4, 8.35]];
const planos = s => s.split(' ').map(p => { let [r, b] = p.split('/').map(Number), d = r + 90; if (b > 90) { b = 180 - b; d += 180; } return [b, (d - 3.5 + 360) % 360]; });
test('Familias: medias y margen del 95 % del ejemplo del USGS', () => { for (const [s, rumbo, buz, margen] of USGS) { const m = M.media(planos(s)); dentro((m.dir + 270) % 360, rumbo, .06, 'rumbo'); dentro(m.buz, buz, .06, 'buzamiento'); dentro(m.cono, margen, .006, 'margen'); } });
test('Familias: la agrupación separa los tres grupos del USGS', () => { const a = M.agrupar(USGS.flatMap(u => planos(u[0]))); assert.equal(a.familias.length, 3); assert.deepEqual(a.familias.map(f => f.N).slice(0, 2), [18, 16]); dentro(a.familias[2].buz, 76.4, 3, 'tercera'); assert.ok(a.sueltas <= 1); });
test('Familias: recupera orientaciones conocidas, también a los dos lados de la vertical', () => {
  const r = C.azar(5), n = () => sqrt(-2 * Math.log(1 - r())) * cos(2 * Math.PI * r()), v = []; for (const [k, b, d] of [[60, 40, 100], [40, 88, 10], [30, 70, 230]]) for (let i = 0; i < k; i++) { let x = b + 5 * n(), y = d + 5 * n(); if (x > 90) { x = 180 - x; y += 180; } v.push([Math.max(0, x), (y + 360) % 360]); }
  const f = M.agrupar(v).familias; assert.equal(f.length, 3); for (const [i, b, d] of [[0, 40, 100], [1, 88, 10], [2, 70, 230]]) { const c = abs(M.normal([f[i].buz, f[i].dir]).reduce((s, x, k) => s + x * M.normal([b, d])[k], 0)); assert.ok(Math.acos(Math.min(1, c)) / G < 3, `familia ${i}`); }
});
test('Medidas: formatos, cabecera, coma decimal, orden y líneas malas', () => {
  const a = M.leer('Buz;Dir\n45,5;120,3\n45/120\n45,120\n45, 120\n45\t120\n\nxx\n95 20\n80 400'); assert.equal(a.planos.length, 5); dentro(a.planos[0][0], 45.5, 1e-9, 'decimal'); assert.deepEqual(a.malas, [8, 9, 10]);
  const b = M.leer('120/45\n300 80\n20 30'); assert.ok(b.inverso); assert.deepEqual(b.planos, [[45, 120], [80, 300], [30, 20]]); assert.equal(M.leer('').planos.length, 0);
});
test('Densidad de polos: la media en la esfera es 1', () => { const f = M.densidad([[30, 40], [80, 200], [55, 310]]); let s = 0, n = 0; for (let i = 0; i < 90; i++) for (let j = 0; j < 180; j++) { const z = (i + .5) / 90, t = 2 * j * G; s += f([sqrt(1 - z * z) * cos(t), sqrt(1 - z * z) * sin(t), z]); n++; } cerca(s / n, 1, .01, 'media'); });

/* ---------- SMR ---------- */
test('SMR: ejemplo de los apuntes de Mecánica de Rocas, tema 5', () => { for (const [beta, F3, v] of [[65, -60, 29], [45, -50, 36], [40, -25, 54], [35, -6, 68]]) { const r = S.smr({beta, alfa: 120, buz: 40, dir: 112, rmr: 64, excavacion: 'suave'}); assert.equal(r.F3, F3); assert.equal(Math.round(r.smr), v); } });
test('SMR: funciones continuas, valores publicados, tipo de rotura y clases', () => {
  const r = S.smr({beta: 89, alfa: 0, buz: 73, dir: 12, rmr: 63}).continua; dentro(r.F1, .80, .005, 'F1'); dentro(r.F2, .98, .005, 'F2');
  assert.equal(S.smr({beta: 60, alfa: 0, buz: 70, dir: 185, rmr: 60}).tipo, 'vuelco'); assert.equal(S.smr({beta: 60, alfa: 0, buz: 70, dir: 185, rmr: 60}).F2, 1); assert.equal(S.smr({beta: 60, alfa: 0, buz: 30, dir: 185, rmr: 60, cuna: true}), null);
  for (const [v, n, s] of [[0, 'V', 'Vb'], [20, 'V', 'Va'], [21, 'IV', 'IVb'], [45, 'III', 'IIIb'], [61, 'II', 'IIb'], [100, 'I', 'Ia']]) { const c = S.clase(v); assert.equal(c.n, n); assert.equal(c.sub, s); }
});

/* ---------- Macizo ---------- */
test('Hoek-Brown: constantes y talud de Hammah y otros (2005)', () => {
  const d = {H: 10, beta: 45, gamma: 25, sci: 30, gsi: 5, mi: 2, D: 0}, k = Z.constantes(d), r = Z.circular(d); dentro(k.mb, .067, 5e-4, 'mb'); dentro(k.a, .619, 5e-4, 'a'); cerca(k.s, 2.5e-5, .05, 's'); cerca(r.F, 1.153, .004, 'Bishop'); cerca(r.spencer, 1.152, .003, 'Spencer');
});
test('Hoek-Brown: taludes al límite de Li y otros (2008), comparados con Slide2', () => { for (const [beta, s, F] of [[15, .598e-3, 1.011], [30, 1.61e-3, .992], [45, 4.37e-3, 1.035]]) cerca(Z.circular({H: 1, beta, gamma: 23, sci: s, gsi: 70, mi: 15}).spencer, F, .004, beta + '°'); });
test('Hoek-Brown: la envolvente toca los círculos de rotura y es tangente a sí misma', () => {
  const k = Z.constantes({sci: 50, gsi: 40, mi: 12, D: .5}), f = Z.envolvente(k); for (const s3 of [5, 50, 400, 3000]) { const [sn, t, m] = Z.punto(k, s3), s1 = s3 + k.q * (k.mb * s3 / k.q + k.s) ** k.a, [c, q] = f(sn); cerca(Math.hypot(sn - (s1 + s3) / 2, t), (s1 - s3) / 2, 1e-9, 'círculo'); cerca(c + sn * q, t, 1e-3, 'τ'); cerca(q, m, 1e-3, 'tangente'); const h = sn * 1e-3, u = x => { const [a, b] = f(x); return a + x * b; }; cerca((u(sn + h) - u(sn - h)) / (2 * h), q, .01, 'derivada'); }
});
test('Hoek-Brown: recta equivalente ajustada en el intervalo de tensiones', () => {
  const k = Z.constantes({sci: 50, gsi: 45, mi: 10}), e = Z.equivalente(k, 26 * 40), N = (1 + sin(e.phi * G)) / (1 - sin(e.phi * G)); let s = 0; for (let i = 0; i <= 400; i++) { const x = -k.st + (e.s3 + k.st) * i / 400; s += (x + k.q * Math.max(0, k.mb * x / k.q + k.s) ** k.a - 2 * e.c * sqrt(N) - N * x) * (i && i < 400 ? 1 : .5); } assert.ok(abs(s / 400) < .03 * k.cm, `áreas compensadas: ${s / 400}`);
});
test('Motor de taludes: una envolvente recta da lo mismo que Mohr-Coulomb, y F cumple con las tangentes finales', () => {
  const t = [[-15, 0], [0, 0], [10, 10], [35, 10]], a = T.crearModelo({terreno: t, capas: [{gamma: 20, c: 12, phi: 25}]}), b = T.crearModelo({terreno: t, capas: [{gamma: 20, envolvente: () => [12, tan(25 * G)]}]}), c = [2, 16, 16.2]; for (const m of ['fellenius', 'bishop', 'janbu', 'spencer', 'mp']) cerca(T.evalua(b, c, m).F, T.evalua(a, c, m).F, 1e-9, m);
});
test('Macizo: más agua, sismo o daño baja el coeficiente; más GSI lo sube; el círculo llega a la parte alta', () => {
  const d = {H: 30, beta: 55, sup: 6, gamma: 24, agua: .4, sci: 30, gsi: 28, mi: 9, D: .7}, r = Z.circular(d); for (const x of [{agua: .9}, {kh: .1}, {D: 1}, {H: 45}, {q: 200}]) assert.ok(Z.circular({...d, ...x}).F < r.F, JSON.stringify(x)); for (const x of [{gsi: 40}, {beta: 45}, {agua: 0}]) assert.ok(Z.circular({...d, ...x}).F > r.F, JSON.stringify(x));
  assert.ok(r.b >= 30 / tan(55 * G) - 1e-6); const m = Z.modelo(d); for (let i = 0; i < 400; i++) { const w = T.evalua(m, [-60 + (i * 37 % 90), 30 + (i * 53 % 60), 35 + (i * 71 % 70)], 'bishop'); if (w.F !== null && w.rebanadas.b >= m.xc && w.rebanadas.espesor >= m.espesor) assert.ok(w.F >= r.F * .995, `círculo menor: ${w.F}`); }
});

/* ---------- Caída de rocas ---------- */
test('Caída: rebotes y parada, contra la solución exacta', () => {
  const P = {p: [[-10, 20], [0, 20], [0, 0], [500, 0]], s: []}, m = {rn: .5, rt: .8, phi: 20, rug: 0}, r = C.trayectoria(P, [m, m, m], [1e-4, 20, 3, 0], {escala: false}); let v = sqrt(2 * g * 20), vx = 3, x = 3 * v / g; for (;;) { vx *= .8; v *= .5; if (v <= .3) break; x += 2 * vx * v / g; } cerca(r.x, x + vx * vx / (2 * g * tan(20 * G)), 1e-4, 'distancia');
});
test('Caída: desliza por un plano, choca en el pie y se frena', () => { const h = 30 * tan(.6), s = {rn: 0, rt: 1, phi: 20, rug: 0}, r = C.trayectoria({p: [[0, h], [30, 0], [400, 0]], s: []}, [s, s], [0, h + 1e-6, 0, 0], {escala: false}), mu = tan(20 * G); cerca(r.x, 30 + (h - 30 * mu) * cos(.6) ** 2 / mu, 1e-3, 'distancia'); });
test('Caída: el coeficiente normal baja con la velocidad', () => { const s = {rn: .4, rt: .9, phi: 89, rug: 0}, P = {p: [[-5, 0], [900, 0]], s: []}, h = 9.144 ** 2 / (2 * g), r = C.trayectoria(P, [s], [0, h, 1, 0], {guarda: true}); const alto = Math.max(...r.T.slice(13, 26).map(p => p[1])); cerca(alto, (.2 * 9.144) ** 2 / (2 * g), .02, 'altura del rebote'); });
const {roca, volada} = C.SUELOS, b4 = atan(4) / G, campo = (H, caida) => { const L = [], I = []; for (const [diametro, n] of [[.3, 1200], [.6, 900], [.9, 900]]) { const z = C.simula({H, beta: b4, ancho: 100, caida, desde: 'cresta', diametro, n, estaciones: 1, dibuja: 0, suelos: {cara: roca, cuneta: volada, plataforma: volada}}); assert.equal(z.perdidos, 0); L.push(...z.lejos); I.push(...z.impactos); } L.sort((a, b) => a - b); return {q90: L[Math.floor(.9 * L.length)], retiene: w => L.filter(x => x <= w).length / L.length, impacto: I.reduce((s, x) => s + x, 0) / I.length}; };
test('Caída: ensayos de Oregón usados en el ajuste, cara 4V:1H de 24,4 m', () => { for (const [c, v] of [[0, 15.5], [9.46, 9.4], [14.04, 6.7]]) cerca(campo(24.4, c).q90, v, .12, `90 % con ${c}°`); });
test('Caída: ensayos de Oregón no usados en el ajuste', () => { dentro(campo(24.4, 9.46).retiene(7.6), .80, .05, '1:6 con 7,6 m'); dentro(campo(24.4, 14.04).retiene(7.6), .95, .05, '1:4 con 7,6 m'); dentro(campo(12.2, 0).impacto, 1.1, .3, 'impacto, 12,2 m'); dentro(campo(18.3, 0).impacto, 1.7, .3, 'impacto, 18,3 m'); });
test('Caída: resultados repetibles, coherentes y sin bloques perdidos', () => {
  const s = {cara: roca, cuneta: volada, plataforma: C.SUELOS.pavimento}, d = {H: 20, beta: 70, sup: 8, ancho: 4, caida: 10, suelos: s}, a = C.simula(d), b = C.simula(d); assert.deepEqual(a.lejos, b.lejos); const w = C.cuneta(d); cerca(1 - a.fuera, w.lejos.filter(x => x <= 4 + 1e-6).length / a.n, 1e-9, 'misma retención en las dos cuentas');
  assert.ok(C.simula({...d, pantalla: 2}).fuera < a.fuera); assert.ok(C.simula({...d, ancho: 8}).fuera < a.fuera); assert.ok(a.borde.Emax <= a.masa * (g * 21 + 1.6 ** 2 / 2)); for (const x of [{beta: 90}, {beta: 25}, {bermas: 2, berma: 4}, {ancho: 0}, {H: 150}, {diametro: 3}, {diametro: .05}, {caida: 35}, {vel: 0}]) assert.equal(C.simula({...d, ...x}).perdidos, 0, JSON.stringify(x));
});
