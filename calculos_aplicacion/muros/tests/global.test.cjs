// Estabilidad global. node --test calculos_aplicacion/muros/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../assets/motor.js'), G = require('../assets/global.js'), T = require('../../taludes/assets/motor.js');
const cerca = (a, b, tol, que = '') => assert.ok(Math.abs(a / b - 1) <= tol, `${que}: ${a} y ${b}`), rad = g => g * Math.PI / 180;

const REL = {nombre: 'Relleno', techo: 0, gamma: 19, gamma_sat: 21, phi: 32, c: 0}, APOYO = {gamma: 19.5, gamma_sat: 21, phi: 34, c: 0, D: .8};
const BLANDA = {nombre: 'Arcilla blanda', prof: 3, gamma: 18, gamma_sat: 19, phi: 22, c: 5, su: 35};
const MENSULA = {muro: {altura: 5.4, coronacion: .35, base: .55, canto: .6, puntera: 1, talon: 2.3}, rellenos: [REL], cimiento: APOYO, acciones: {sobrecarga: 10, agua_fallo: 4}};
const CASOS = {
  'ménsula': [MENSULA, {}],
  'gravedad': [{muro: {altura: 3, coronacion: .6, base: 1.35, canto: .5, puntera: .3, talon: 0, desplome: .15, gamma: 23}, rellenos: [{...REL, phi: 34}], cimiento: {...APOYO, phi: 36}, acciones: {sobrecarga: 5, agua_fallo: 2.5}}, {}],
  'talud, dos capas y sismo': [{muro: {altura: 6, coronacion: .35, base: .7, canto: .8, puntera: 1.3, talon: 3.3, desplome: .1}, rellenos: [{...REL, phi: 34}, {nombre: 'Natural', techo: 4, gamma: 20, gamma_sat: 21.5, phi: 36, c: 0}], cimiento: {...APOYO, phi: 36, D: 1}, acciones: {talud: 15, agua_fallo: 4.5, kh: .08}}, {}],
  'tacón, media ladera y capa blanda': [{muro: {altura: 5, coronacion: .35, base: .5, canto: .6, puntera: .9, talon: 2.6, tacon: .6, tacon_ancho: .4}, rellenos: [REL], cimiento: {...APOYO, su: 60, talud: 25, resguardo: 1.5}, acciones: {sobrecarga: 10, agua: 4, agua_fallo: 1}}, {capas: [BLANDA]}],
  'agua bajo la zapata': [{...MENSULA, cimiento: {...APOYO, agua: 1, phi: 28, c: 5}, acciones: {agua_fallo: null}}, {}]
};

/* Bishop escrito aparte: integra en vertical el material de cada punto, sin las capas ni las rebanadas del motor */
function aparte({muro, rellenos, cimiento: cm, acciones}, combi, [xc, yc, R], desde, {capas = []}) {
  const m = {desplome: 0, tacon: 0, tacon_ancho: 0, gamma: 25, ...muro}, a = {talud: 0, sobrecarga: 0, ...acciones}, B = m.puntera + m.base + m.talon, H = m.altura + m.canto, xc0 = m.puntera + m.desplome + m.coronacion, tb = Math.tan(rad(a.talud)), tw = Math.tan(rad(cm.talud || 0));
  const delante = x => cm.D - Math.min(2 * H, Math.max(0, -x - (cm.resguardo || 0)) * tw), detras = x => H + Math.min(2 * H, Math.max(0, x - xc0) * tb), HORMIGON = {gamma: m.gamma, gamma_sat: m.gamma};
  const material = (x, y) => {
    if (x >= 0 && x <= B && y >= 0 && y <= m.canto || y < 0 && y > -m.tacon && x <= B && x >= B - m.tacon_ancho) return HORMIGON;
    if (x < 0 && y > delante(x)) return null;
    if (y >= m.canto && y <= H) { const z = (H - y) / m.altura, xi = m.puntera + m.desplome * (1 - z); if (x < xi) return y <= cm.D ? cm : null; if (x <= xc0 + Math.max(0, m.base - m.coronacion - m.desplome) * z) return HORMIGON; }
    if (y < 0 || x < 0) return capas.filter(c => y < -c.prof).at(-1) ?? cm;
    return y > detras(x) ? null : rellenos.filter(c => c.techo <= Math.max(0, H - y)).at(-1);
  };
  const tras = combi.agua === null ? null : H - combi.agua, del = tras > 0 ? 0 : cm.agua != null ? -cm.agua : tras, det = tras === null ? del : Math.max(tras, del), nivel = x => del === null ? -Infinity : x <= 0 ? Math.min(del, delante(x)) : x >= B ? det : del + (det - del) * x / B;
  const N = 1500, dx = 2 * R / N, v = []; let Mo = 0;
  for (let i = 0; i < N; i++) {
    const x = xc - R + (i + .5) * dx, yb = yc - Math.sqrt(R * R - (x - xc) ** 2), alto = x < 0 ? cm.D : detras(x); if (yb >= alto) continue;
    const ny = 500, dy = (alto - yb) / ny; let W = 0, My = 0; for (let j = 0; j < ny; j++) { const y = yb + (j + .5) * dy, k = material(x, y); if (k) { const w = (y < nivel(x) ? k.gamma_sat : k.gamma) * dy * dx; W += w; My += w * y; } } if (!W) continue;
    const k = material(x, yb) ?? cm, sin = combi.corto && k.su, cuesta = x > xc0 && (x - xc0) * tb < 2 * H ? Math.cos(rad(a.talud)) : 1, V = W + (x > desde ? combi.psi * a.sobrecarga * dx / cuesta : 0), sa = (x - xc) / R;
    Mo += V * (x - xc) + combi.kh * (W * yc - My); v.push([V, sa, Math.sqrt(1 - sa * sa), sin ? 0 : 9.81 * Math.max(0, nivel(x) - yb), sin ? k.su : k.c ?? 0, sin ? 0 : Math.tan(rad(k.phi))]);
  }
  let F = 1.5; for (let i = 0; i < 100; i++) F = v.reduce((s, [V, sa, ca, u, c, t]) => s + (c * dx + (V - u * dx) * t) / (ca + sa * t / F), 0) * R / Mo; return F;
}
for (const [nombre, [d, g]] of Object.entries(CASOS)) test('igual que un Bishop escrito aparte: ' + nombre, () => {
  const r = P.comprobar(d); for (const c of r.combinaciones) { const x = G.comprobar(r, c, g), desde = x.hipotesis.includes('solo') ? r.muro.B : r.muro.x_coronacion; cerca(x.F, aparte(d, c, x.circulo, desde, g), .004, c.nombre); assert.ok(G.engloba(x.modelo, x.circulo)); }
});

/* Arcilla sin drenaje y muro sin peso propio distinto: el momento volcador y el resistente tienen fórmula cerrada */
test('corte vertical en arcilla, contra la solución exacta', () => {
  const H = 6, gamma = 18, c = 20, r = P.comprobar({muro: {altura: H, coronacion: .02, base: .02, canto: 0, gamma}, rellenos: [{nombre: 'Arcilla', techo: 0, gamma, gamma_sat: gamma, phi: 1e-6, c}], cimiento: {gamma, gamma_sat: gamma, phi: 0, c}, acciones: {}}), M = G.modelo(r, r.combinaciones[0], {fondo: 30}, 0);
  for (const [xc, yc, R] of [[0, 7, 8], [1, 9, 12], [-1, 12, 14], [2, 20, 28]]) {
    const I = y => (R * R * y - (y - yc) ** 3 / 3) / 2 - xc * xc * y / 2, xa = Math.sqrt(R * R - yc * yc), xb = Math.sqrt(R * R - (yc - H) ** 2);
    cerca(T.evalua(M, [xc, yc, R], 'bishop', 200).F, c * R * R * (Math.asin(xa / R) + Math.asin(xb / R)) / (gamma * (I(H) - I(0))), 2e-4, [xc, yc, R].join());
  }
});
test('ningún círculo al azar baja del mínimo encontrado', () => {
  let s = 7; const azar = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const [nombre, [d, g]] of Object.entries({...CASOS, 'capa blanda delgada': [MENSULA, {capas: [{...BLANDA, prof: 1.5, phi: 12, c: 0}, {...BLANDA, prof: 2, phi: 38, c: 0}]}]})) {
    const r = P.comprobar(d), x = G.comprobar(r, r.combinaciones[0], g), M = x.modelo, en = x => [x, T.altura(M.terreno, x)]; let probados = 0;
    for (let i = 0; i < 6000; i++) {
      const c = G.tresPuntos(en(M.xs[0] * azar() ** 3), [M.B * azar(), M.fondo * azar() ** 1.5], en(M.B + (M.xs[1] - M.B) * azar() ** 3)); if (!c || !G.engloba(M, c)) continue;
      const y = T.evalua(M, c, 'bishop'); if (y.F !== null && y.rebanadas.a <= 0 && y.rebanadas.b >= M.B) { probados++; assert.ok(y.F > x.F * .999, `${nombre}: ${y.F} por debajo de ${x.F}`); }
    }
    assert.ok(probados > 300, nombre + ': ' + probados);
  }
});
test('Eurocódigo 7: enfoque 3, minorar el terreno es lo mismo que exigir ese coeficiente', () => {
  const d = {...MENSULA, norma: 'ec7', acciones: {sobrecarga: 10, agua_fallo: 4}}, r = P.comprobar(d), c = r.combinaciones[0], x = G.comprobar(r, c); assert.equal(x.exigido, 1.5); assert.equal(G.comprobar(r, r.combinaciones[1]).exigido, 1.15); assert.equal(G.comprobar({...r}, P.comprobar({...d, obra: 'edificacion'}).combinaciones[0]).exigido, 1.8);
  // Mismo círculo con la sobrecarga por 1,3 y la resistencia de todo el terreno entre 1,5
  const k = P.comprobar({...d, norma: 'guia', acciones: {sobrecarga: 13, agua_fallo: null}}), M = G.modelo(k, k.combinaciones[1], {}, x.hipotesis.includes('también') ? r.muro.x_coronacion : r.muro.B); cerca(T.evalua(M, x.circulo, 'bishop').F, x.F, 1e-9);
  for (const e of M.capas) { e.c /= 1.5; e.tan /= 1.5; } cerca(T.evalua(M, x.circulo, 'bishop').F, x.F / 1.5, 1e-6);
});
test('efecto de cada dato y coeficientes exigidos', () => {
  const F = (d, g = {}, i = 0) => { const r = P.comprobar({...MENSULA, ...d}); return G.comprobar(r, r.combinaciones.at(i), g).F; }, base = F({});
  assert.ok(F({acciones: {sobrecarga: 40}}) < base); assert.ok(F({acciones: {sobrecarga: 10, talud: 20}}) < base); assert.ok(F({cimiento: {...APOYO, talud: 25, resguardo: 1}}) < base); assert.ok(F({}, {capas: [{...BLANDA, prof: 1}]}) < base);
  assert.ok(F({acciones: {sobrecarga: 10, kh: .1}}, {}, -1) < base); assert.ok(F({}, {}, -1) < base); cerca(F({}, {fondo: 6}), base, 2e-3);
  const ladera = {cimiento: {...APOYO, talud: 22, resguardo: 1}}, libre = F(ladera), roca = F(ladera, {fondo: 2}); assert.ok(roca > libre && roca < 3 * libre);      // la roca aflora en el talud
  const r = P.comprobar(MENSULA), e = t => r.combinaciones.map(c => G.comprobar(r, c, {}, t).exigido); assert.deepEqual(e('normales'), [1.5, 1.3, 1.1]); assert.deepEqual(e('reducidos'), [1.3, 1.2, 1.05]);
});
test('los datos no válidos se rechazan con un mensaje', () => {
  const r = P.comprobar(MENSULA), con = g => () => G.comprobar(r, r.combinaciones[0], g), enterrado = P.comprobar({...MENSULA, cimiento: {...APOYO, D: 6}});
  for (const mal of [con({fondo: 0}), con({baja: 0}), con({sube: -1}), con({capas: [{...BLANDA, prof: 0}]}), con({capas: [{...BLANDA, gamma: 25}]}), con({capas: [{...BLANDA, phi: 0, c: 0}]}), con({capas: [BLANDA, BLANDA]}), () => G.comprobar(enterrado, enterrado.combinaciones[0])]) assert.throws(mal, Error);
});
