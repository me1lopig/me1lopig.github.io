// node --test calculos_aplicacion/zapatas/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), Z = require('../assets/motor.js'), M = require('../../muros/assets/motor.js');
const G = Math.PI / 180, {sqrt, abs, tan} = Math, cerca = (a, b, tol, que) => assert.ok(abs(a - b) <= tol * Math.max(1e-9, abs(b)), `${que}: ${a} y ${b}`), nada = {h: .5, N: 1, gamma_h: 0, tierras: false};
const mec = (d, x = {}) => { const o = Z.crear({...nada, ...d}); return Z.mecanismos(o, {H: 0, ...x}, {b: x.b ?? o.B, l: o.corrida ? o.L ?? Infinity : o.L}); }, ras = {h: 1e-6, D: 1e-6};

/* ---------- Hundimiento con el CTE: ejercicios publicados ---------- */
test('CTE: Navarro (UPCT), problema 29, con y sin drenaje y con profundidad', () => {
  const v = mec({B: 3, L: 3, D: 2, profundidad: true, capas: [{gamma: 16.8, gamma_sat: 19.4, phi: 32, c: 5, su: 50}]}), l = v.find(m => !m.corto), c = v.find(m => m.corto);
  cerca(l.qh, 2387.07, .002, 'qh con drenaje'); cerca(l.adm, 795.69, .002, 'admisible'); cerca(c.qh, 403.68, .001, 'qh sin drenaje'); cerca(c.adm, 156.96, .001, 'admisible sin drenaje'); assert.equal(v[0], c); cerca(l.detalle.N.g, 20.786, 1e-3, 'Nγ'); cerca(l.detalle.d.q, 1.17, .003, 'dq'); cerca(l.detalle.d.c, 1.2, .001, 'dc');
});
test('CTE: Navarro (UPCT), problema 30, corrida con momento', () => {
  const r = Z.comprobar({corrida: true, B: 4, D: 2, h: 1.2, N: 430, MB: 55, tierras: false, agua: 0, profundidad: true, capas: [{gamma: 18, gamma_sat: 9 + Z.GW, c: 15, phi: 24}]}); cerca(r.V + r.U, 550, 1e-9, 'V total'); const m = mec({corrida: true, B: 4, D: 2, agua: 0, profundidad: true, capas: [{gamma: 18, gamma_sat: 9 + Z.GW, c: 15, phi: 24}]}, {b: 3.8})[0]; cerca(m.qh, 638.02, .003, 'qh');
});
test('CTE: Navarro (UPCT), problema 31, cuadrada en superficie', () => { for (const [B, q] of [[2, 200.43], [4, 400.86], [3.6, 360.78]]) cerca(mec({...ras, B, L: B, capas: [{gamma: 19, phi: 30}]})[0].qh, q, .001, `B = ${B}`); });
test('CTE: Navarro (UPCT), problema 32, con carga horizontal', () => { const m = mec({B: 4, L: 6, D: 2, profundidad: true, capas: [{gamma: 20, phi: 25, c: 20}]}, {tB: 1000 / 8700, H: 1000})[0]; cerca(m.qh, 1123.58, .006, 'qh'); cerca(m.adm, 374.53, .006, 'admisible'); cerca(m.detalle.i.q, .778, .002, 'iq'); cerca(m.detalle.i.c, .754, .002, 'ic'); cerca(m.detalle.i.g, .693, .002, 'iγ'); });
test('CTE: Universidad del País Vasco, tema 7, ejercicios 2, 3 y 5', () => {
  const s = {gamma: 18.5, gamma_sat: 20, phi: 32}; cerca(mec({...ras, B: 18, L: 18, agua: 5, capas: [s]})[0].adm, 545.74, .001, 'losa con el agua a 5 m'); cerca(mec({...ras, B: 3, L: 3, agua: 5, capas: [s]})[0].adm, 134.62, .001, 'zapata');
  for (const [B, L, D, gamma, su, q] of [[3, 3, 2, 18.5, 30, 61.68], [3, 3.5, 1.5, 17.5, 25, 50.11]]) { const m = mec({B, L, D, capas: [{gamma, su}]})[0]; cerca(m.adm - m.s0, q, .002, `neta con su = ${su}`); }
});
test('CTE: Universidad de Sevilla, zapata corrida de un muro, inclinada, excéntrica y con agua', () => { const m = mec({corrida: true, B: 2.2, D: 1, agua: 2.3, capas: [{gamma: 18, gamma_sat: 20, phi: 31}]}, {b: 2, tB: .22, H: 25.31})[0]; cerca(m.qh, 353, .001, 'qh'); cerca(m.detalle.gamma, 15.27, .001, 'γ'); cerca(m.qh / 57.5, 6.14, .001, 'F'); });
test('CTE: por debajo del 10 % la inclinación no cuenta; con talud, factores del anejo F', () => {
  const d = {B: 2, L: 3, capas: [{gamma: 18, phi: 30, c: 5, su: 40}]}; assert.equal(mec(d, {tB: .099, H: 5})[1].qh, mec(d)[1].qh); assert.ok(mec(d, {tB: .101, H: 5})[1].qh < mec(d)[1].qh);
  const p = mec({...d, talud: 15}), l = p.find(m => !m.corto).detalle, c = p.find(m => m.corto), b = 15 * G; cerca(l.t.q, 1 - Math.sin(2 * b), 1e-12, 'tq'); cerca(l.t.c, Math.exp(-2 * b * tan(30 * G)), 1e-12, 'tc'); cerca(mec(d).find(m => m.corto).qh - c.qh, 2 * b * 40, 1e-9, 'resta sin drenaje'); assert.equal(mec({...d, talud: 5})[0].qh, mec(d)[0].qh);
  assert.equal(mec({...d, D: 1.9, profundidad: true})[0].detalle.usaD, false); assert.equal(mec({...d, D: 2, profundidad: true})[0].detalle.usaD, true);
});

/* ---------- Hundimiento con la Guía ---------- */
test('Guía: factores de carga de la tabla 4.6 y doble de Nγ frente a 1,5', () => { for (const [phi, q, c] of [[20, 6.4, 14.83], [30, 18.4, 30.14], [40, 64.2, 75.31]]) { const N = Z.factoresN(phi, 'guia'); cerca(N.q, q, .002, 'Nq'); cerca(N.c, c, .002, 'Nc'); cerca(N.g / Z.factoresN(phi, 'cte').g, 4 / 3, 1e-9, 'Nγ'); } });
test('Guía: lo mismo que la app de muros en 2.000 casos al azar, con talud, agua e inclinación', () => {
  let k = 1; const u = (a, b) => { k = (k * 16807) % 2147483647; return a + (b - a) * k / 2147483647; };
  for (let i = 0; i < 2000; i++) {
    const D = u(.6, 3), phi = i % 5 ? u(5, 45) : 0, corto = i % 5 === 0, B = u(.5, 4), L = i % 4 ? null : B * u(1, 6), tB = u(0, .4), H = u(1, 30), c = {gamma: u(16, 20), phi, c: u(1, 40), su: u(20, 100)}, talud = i % 2 ? u(0, phi ? Math.min(phi, 30) : 20) : 0, resguardo = i % 7 ? u(0, 2) : 0, hw = i % 3 ? null : u(0, 3); c.gamma_sat = c.gamma + 1;
    const a = M.presionHundimiento({...c, D, talud, resguardo, agua: hw, prefabricado: false}, B, tB, H, L, corto, hw).p, o = Z.crear({...nada, norma: 'guia', corrida: L === null, B, L, D, talud, resguardo, agua: hw === null ? null : D + hw, capas: [c]}); cerca(Z.hundimiento(o, o.capas[0], B, L ?? Infinity, D, {tB, H: L ? H * L : H, corto}).q, a, 1e-9, `caso ${i}`);
  }
});

/* ---------- Hundimiento con el Eurocódigo 7 ---------- */
test('Eurocódigo 7: ejemplo 4 de la guía del Ministerio, ocho combinaciones', () => {
  const o = Z.crear({norma: 'ec7', situacion: 'otras', B: 3, L: 8.5, h: 1, D: 2.5, agua: 4, capas: [{gamma: 19.6, gamma_sat: 21, phi: 35}]});
  for (const [n, V, HB, HL, b, l, Rd, iq, ig, sq, sg] of [['1a', 12157, 90, 0, 2.88, 7.60, 32600, .987, .980, 1.218, .886], ['1b', 12157, 0, 224, 3, 7.28, 32577, .976, .958, 1.236, .876], ['2a', 6670, 688, 0, 1.23, 8.29, 9857, .816, .732, 1.085, .956], ['2b', 6670, 598, 224, 1.44, 7.71, 11451, .838, .758, 1.107, .944],
    ['3a', 10283, 688, 0, 1.74, 7.96, 15688, .882, .823, 1.125, .935], ['3b', 7675, 688, 0, 1.31, 7.77, 10329, .840, .765, 1.097, .950], ['4a', 11362, 0, 224, 2.91, 6.87, 29652, .974, .955, 1.243, .873], ['4b', 8753, 0, 224, 2.89, 6.38, 27166, .967, .942, 1.260, .864]]) {
    const h = Z.hundimiento(o, o.capas[0], b, l, 2.5, {tB: HB / V, tL: HL / V, H: Math.hypot(HB, HL), V}); cerca(h.q * b * l / Z.GR.otras[0], Rd, .005, n + ', Rd'); for (const [x, y] of [[h.i.q, iq], [h.i.g, ig], [h.s.q, sq], [h.s.g, sg]]) assert.ok(abs(x - y) < .0012, `${n}: ${x} y ${y}`);
  }
});
test('Eurocódigo 7: ejemplo de Orr (2008), sin drenaje y con los valores europeos', () => { const r = Z.comprobar({norma: 'ec7', situacion: 'europa', B: 1.57, L: 1.57, h: .8, D: .8, gamma_h: 24, N: 1500, qN: 40, capas: [{gamma: 22, su: 200, phi: 0}]}); cerca(r.peor.V, 2178.9, 1e-4, 'Vd'); cerca(r.peor.Rd, 2203.6, 1e-4, 'Rd'); assert.ok(r.v.hundimiento); });
test('Eurocódigo 7: combinaciones, deslizamiento y coeficiente global, a mano', () => {
  const d = {norma: 'ec7', B: 2, L: 3, h: .5, D: 1.5, N: 600, qN: 25, qH: 100, MB: 60, HB: 90, agua: 1, capas: [{gamma: 18, gamma_sat: 20, phi: 30, E: 40}]}, r = Z.comprobar(d), [a, b] = r.combinaciones, P = 25 * .5 * 6 + 18 * 6, U = 9.81 * .5 * 6;
  cerca(a.V, 1.35 * (450 + P) + 1.5 * 150 - U, 1e-12, 'desfavorable'); cerca(b.V, 450 + P - U, 1e-12, 'favorable'); cerca(a.eB, 1.5 * 105 / a.V, 1e-12, 'e'); cerca(r.F.deslizamiento, b.V * .8 * tan(30 * G) / 1.1 / 135, 1e-12, 'deslizamiento'); assert.equal(r.desliza.nombre, 'Vertical favorable');
  assert.deepEqual(r.exigido, {hundimiento: 1, deslizamiento: 1}); cerca(2.15 * Z.media(30), 3, .001, 'en edificación, con un 30 % variable, equivale a 3');
  const t = {norma: 'ec7', B: 3, L: 3, h: .5, D: .5, N: 60, HB: 150, capas: [{gamma: 19, su: 100, phi: 0}]}; cerca(Z.comprobar(t).desliza.Rh, .4 * Z.comprobar(t).desliza.V, 1e-12, 'sin drenaje, como mucho 0,4 V');
  assert.equal(Z.comprobar({...d, N: 100, MB: 150}).F.hundimiento, 0); assert.ok(Z.comprobar({...d, qN: 0, qH: 0}).F.hundimiento > Z.comprobar({...d, qN: 100, qH: 100}).F.hundimiento);
});
test('Eurocódigo 7: con la fuerza según B, la corrida usa m = 2, y según L reduce menos', () => { const o = Z.crear({norma: 'ec7', corrida: true, B: 2, D: 1, capas: [{gamma: 18, phi: 30, c: 5}]}), f = x => Z.hundimiento(o, o.capas[0], 2, Infinity, 1, {H: 50, V: 400, ...x}).i, k = 1 - 50 / (400 + 2 * 5 / tan(30 * G)); cerca(f({tB: .125}).q, k ** 2, 1e-12, 'mB'); cerca(f({tB: .125}).g, k ** 3, 1e-12, 'iγ'); cerca(f({tL: .125}).q, k, 1e-12, 'mL'); });

/* ---------- Asientos ---------- */
const terreno = (E, nu, x = {}) => ({...nada, B: 1, L: 1, capas: [{gamma: 1e-9, phi: 30, E, nu}], ...x});
test('Asientos: arcilla de la Universidad del País Vasco, ejercicio 2, y Boussinesq en la esquina', () => { cerca(Z.asiento(Z.crear(terreno(15, .5)), 3, 3, 150).centro, 25.2, .006, 'centro'); cerca(Z.enEsquina(1, 1, 1), .1752, .0005, 'm = n = 1'); cerca(Z.enEsquina(2, 3, 1), .2378, .0005, 'm = 2, n = 3'); });
test('Asientos: el centro es el doble que la esquina y la fórmula rígida de la Guía queda a menos del 8 %', () => { for (const r of [1, 1.5, 2, 3, 5]) { const s = Z.asiento(Z.crear(terreno(20, .3)), 2, 2 * r, 100); cerca(s.centro / s.esquina, 2, .02, 'centro y esquina'); cerca(s.rigida, 1000 * 100 * sqrt(4 * r) * .91 / (1.25 * 20000), .08, `rígida, L/B = ${r}`); } });
test('Asientos: igual que integrar las deformaciones de Boussinesq bajo el centro, por capas', () => {
  const capas = [{gamma: 18, phi: 30, E: 10, nu: .5}, {techo: 3, gamma: 18, phi: 30, E: 25, nu: .5}, {techo: 6, gamma: 18, phi: 30, E: 50, nu: .5}], o = Z.crear({...nada, B: 2, L: 3, D: 1, firme: 9, capas}), q = 120, s = Z.asiento({...o}, 2, 3, q), n = 160;
  // Con ν = 0,5 la deformación vertical bajo una carga puntual es 3Q(3z³/R⁵ − z/R³)/(4πE), que se integra en la zapata
  let t = 0; const eps = z => { let e = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = 2 * ((i + .5) / n - .5), y = 3 * ((j + .5) / n - .5), R2 = x * x + y * y + z * z, R = sqrt(R2); e += 3 * (3 * z ** 3 / (R2 * R2 * R) - z / (R2 * R)) / (4 * Math.PI); } return e * 6 / (n * n) * q; }, fin = s.zona, m = 60;
  for (const [c, a, b] of [[capas[0], 0, 2], [capas[1], 2, 5], [capas[2], 5, fin]]) for (let i = 0; i < m; i++) t += eps(a + (b - a) * (i + .5) / m) * (b - a) / m / (1000 * c.E) * 1000; cerca(s.centro, t, .01, 'suma de capas'); assert.equal(s.capas.length, 3);
});
test('Asientos: con el 10 % de la presión, la zona ronda 2B en una zapata cuadrada, y la base rígida la corta', () => { const o = Z.crear({...nada, B: 2, L: 2, D: 1, criterio: 'diez', capas: [{gamma: 18, phi: 30}]}); cerca(Z.limite(o, 2, 2, 100) / 2, 2.09, .01, 'zona'); assert.equal(Z.limite({...o, firme: 3}, 2, 2, 100), 2); const q = Z.presionAsiento(o, 2, 2); cerca(Z.asiento(o, 2, 2, q).rigida, 25, 1e-6, 'inversa'); });

/* ---------- Presiones, deslizamiento, vuelco y capas ---------- */
test('Presiones: equilibrio con una y dos excentricidades', () => {
  for (const [eB, eL] of [[.1, .1], [.3, .2], [.6, .5], [.8, .9], [0, .9], [.9, 0], [-.6, .5]]) { const p = Z.presiones(1000, 2.5, 3, eB, eL), n = 400; let V = 0, X = 0, Y = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = 2.5 * ((i + .5) / n - .5), y = 3 * ((j + .5) / n - .5), q = Math.max(0, p.plano[0] + p.plano[1] * x + p.plano[2] * y) * 7.5 / n / n; V += q; X += q * x; Y += q * y; } cerca(V, 1000, .002, 'V'); assert.ok(abs(X / V - eB) < .003 && abs(Y / V - eL) < .003, `${eB}, ${eL}`); }
});
test('Cuentas a mano: cargas, deslizamiento y vuelco en las dos normas', () => {
  const d = {B: 2, L: 3, h: .5, D: 1.5, N: 600, MB: 60, HB: 90, agua: 1, capas: [{gamma: 18, gamma_sat: 20, phi: 30, E: 40}]}, a = Z.comprobar(d), g = Z.comprobar({...d, norma: 'guia'}), V = 600 + 25 * .5 * 6 + 18 * 6 - 9.81 * .5 * 6; cerca(a.V, V, 1e-12, 'V'); cerca(a.eB, (60 + 45) / V, 1e-12, 'e'); cerca(a.p, V / ((2 - 2 * a.eB) * 3), 1e-12, 'p');
  cerca(a.F.deslizamiento, V * tan(22.5 * G) / 90, 1e-12, 'δ = 3/4 φ'); cerca(g.F.deslizamiento, V * .8 * tan(30 * G) / 90, 1e-12, 'Guía'); cerca(a.F.vuelco, V * 1 / 105, 1e-12, 'vuelco'); assert.ok(g.F.plastico < g.F.vuelco); assert.equal(a.F.plastico, undefined);
});
test('Capa blanda debajo: manda si es débil, a cualquier profundidad', () => {
  const c = su => [{nombre: 'Arena', gamma: 19, phi: 36}, {nombre: 'Arcilla', techo: 2.5, gamma: 18, su}], r = su => mec({B: 2, L: 2, D: 1, capas: c(su)})[0]; assert.equal(r(20).capa, 'Arcilla'); assert.equal(r(400).capa, 'Arena');
  cerca(r(20).qh, 19 + (20 * (Math.PI + 2) * 1.2) * 3.5 ** 2 / 4, 1e-9, 'reparto 2V:1H');
  // Al bajar la capa el coeficiente sube poco a poco, sin saltos, hasta que manda la de apoyo
  const F = techo => Z.comprobar({B: 2, L: 2, h: .5, D: 1, N: 1200, capas: [{nombre: 'Grava', gamma: 20, phi: 38, E: 60}, {nombre: 'Arcilla', techo, gamma: 17, su: 15}]}); cerca(F(4).F.hundimiento, 1.912, .001, 'a 1,5 B'); cerca(F(4.01).F.hundimiento, 1.920, .001, 'algo más abajo'); assert.equal(F(4.01).v.hundimiento, false); assert.equal(F(30).mecanismos[0].capa, 'Grava');
  for (let t = 1.5, a = F(1.45).F.hundimiento; t < 12; t += .05) { const b = F(t).F.hundimiento; assert.ok(b >= a - 1e-9 && b < 1.08 * a, `salto a ${t} m: ${a} y ${b}`); a = b; }
  assert.equal(mec({B: 2, L: 2, D: 1, firme: 4, capas: [{gamma: 19, phi: 36}, {techo: 5, gamma: 18, su: 5}]}).length, 1);      // por debajo de la base rígida no cuenta
});
test('Búsquedas: la carga admisible agota una comprobación y el ancho es el justo', () => {
  for (const norma of ['cte', 'guia', 'ec7']) for (const x of [{}, {corrida: true, L: null, N: 120, MB: 10, HB: 8}, {MB: 150, HB: 60, ML: 50}]) {
    const d = {norma, B: 1.8, L: 2.2, h: .5, D: 1.2, N: 700, agua: 2, capas: [{gamma: 19, gamma_sat: 20.5, phi: 31, E: 25}, {techo: 3, gamma: 19, gamma_sat: 20, su: 80, c: 8, phi: 25, E: 12}], ...x}, N = Z.cargaAdmisible(d), k = N / d.N, con = f => Z.comprobar({...d, N: f * d.N, MB: f * (d.MB ?? 0), ML: f * (d.ML ?? 0), HB: f * (d.HB ?? 0)}), bien = r => r.v.hundimiento && r.v.asiento;
    assert.ok(bien(con(k * .999)) && !bien(con(k * 1.001)), `carga ${norma}`); const B = Z.anchoNecesario(d), e = B => ({...d, B, L: d.corrida ? null : B * d.L / d.B}); assert.ok(Z.comprobar(e(B)).cumple && !Z.comprobar(e(B * .998)).cumple, `ancho ${norma}`);
  }
});
test('Ábaco: coincide con la comprobación directa', () => { for (const norma of ['cte', 'guia', 'ec7']) for (const agua of [null, .5]) { const d = {norma, agua, B: 2, L: 3, D: 1, N: 500, capas: [{gamma: 18, phi: 32, E: 20}]}; for (const p of Z.abaco(d, {de: 1, a: 3, n: 4})) { const N = p.N, r = Z.comprobar({...d, B: p.B, L: p.L, N}); cerca(r.p, r.q_adm, 1e-6, `B = ${p.B}, ${norma}`); } } });
test('Datos imposibles', () => { const d = {B: 2, L: 2, N: 100, capas: [{gamma: 18, phi: 30}]}; for (const x of [{B: 0}, {D: .3, h: .5}, {capas: []}, {capas: [{gamma: 18}]}, {capas: [{gamma: 18, phi: 30}, {techo: 0, gamma: 18, phi: 30}]}, {situacion: 'otra'}, {firme: .5}]) assert.throws(() => Z.comprobar({...d, ...x})); assert.equal(Z.comprobar({...d, MB: 200}).vuelca, true); assert.equal(Z.comprobar({...d, N: -500}).flota, true); });
