// Pruebas del método directo de la rigidez (tema 3) frente a soluciones independientes.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../ojs/estructuras.js";
import { articuladaRigida, rigidaArticulada } from "../ojs/matrices.js";
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// Equilibrio global, equilibrio de cada nudo y energía: ½F·u = Σ∫(M²/2EI + N²/2EA)
function comprueba(e) {
  const r = S.calcular(e), n = e.nudos.length, T = r.F.map((x, i) => x + r.R[i]); let sx = 0, sy = 0, m = 0;
  for (let k = 0; k < n; k++) { const [x, y] = e.nudos[k]; sx += T[3 * k]; sy += T[3 * k + 1]; m += T[3 * k + 2] + x * T[3 * k + 1] - y * T[3 * k]; }
  [sx, sy, m].forEach((v) => cerca(v, 0, 1e-7, 100));
  const q = Array(3 * n).fill(0); r.B.forEach((b) => b.gdl.forEach((i, k) => (q[i] += b.P[k]))); q.forEach((v, i) => cerca(v, T[i], 1e-7, 100));
  const W = r.F.reduce((s, f, i) => s + (f * r.u[i]) / 2, 0), U = r.B.reduce((s, b, k) => s + (b.N ** 2 * b.L) / (2 * e.barras[k].EA) + (b.L * (b.MI ** 2 + b.MI * b.MJ + b.MJ ** 2)) / (6 * e.barras[k].EI), 0);
  cerca(U, W, 1e-7, 1e-3); r.B.forEach((b) => cerca(b.V * b.L, b.MJ - b.MI, 1e-7, 100)); return r;
}
test("pórtico de cinco nudos: equilibrio, energía y simetría", () => { const r = comprueba(S.portico5()); r.K.forEach((f, i) => f.forEach((x, j) => cerca(x, r.K[j][i], 1e-9, 1e5)));
  for (const a of ["Empotrado", "Articulado"]) for (const b of ["Empotrado", "Articulado", "Rodillo"]) comprueba(S.portico5({ ap1: a, ap4: b, cargas: { 2: [30, 0, 5], 3: [-7, -60, 0], 5: [0, -20, 11] } })); });
test("pórtico simple empotrado con carga horizontal: fórmulas clásicas sin alargamientos", () => {
  const h = 4, l = 6, P = 50, EIc = 12600, EIv = 25200, EA = 1e12, r = S.calcular({ nudos: [[0, 0], [0, h], [l, h], [l, 0]], barras: [{ i: 1, j: 2, EA, EI: EIc }, { i: 2, j: 3, EA, EI: EIv }, { i: 3, j: 4, EA, EI: EIc }], apoyos: { 1: [1, 1, 1], 4: [1, 1, 1] }, cargas: { 2: [P, 0, 0] } });
  const k = (EIv / EIc) * (h / l); cerca(Math.abs(r.R[2]), ((P * h) / 2) * ((3 * k + 1) / (6 * k + 1)), 1e-5); cerca(Math.abs(r.B[1].MI), ((P * h) / 2) * ((3 * k) / (6 * k + 1)), 1e-5); cerca(r.R[0], -P / 2, 1e-5);
});
test("viga biapoyada con carga en el centro: PL³/48EI y PL/4", () => { const r = S.calcular({ nudos: [[0, 0], [3, 0], [6, 0]], barras: [1, 2].map((i) => ({ i, j: i + 1, EA: 1e6, EI: 9000 })), apoyos: { 1: [1, 1, 0], 3: [0, 1, 0] }, cargas: { 2: [0, -40, 0] } }); cerca(r.u[4], (-40 * 216) / (48 * 9000)); cerca(r.B[0].MJ, 60); cerca(r.R[1], 20); });
test("barra articulada en un extremo: igual que con el tipo contrario y el sentido cambiado", () => {
  const e = (b) => S.calcular({ nudos: [[0, 0], [4, 0], [4, -3]], barras: [{ i: 1, j: 2, EA: 1e6, EI: 9000 }, b], apoyos: { 1: [1, 1, 1], 3: [1, 1, 1] }, cargas: { 2: [5, -20, 8] } }).u;
  const a = e({ i: 2, j: 3, EA: 1e6, EI: 9000, tipo: rigidaArticulada }), b = e({ i: 3, j: 2, EA: 1e6, EI: 9000, tipo: articuladaRigida }); a.forEach((x, i) => cerca(x, b[i], 1e-9, 1e-6));
});
test("los mecanismos se detectan y se cuentan", () => {
  const f = (ap1, ap4) => S.calcular(S.portico5({ ap1, ap4 })).nulos; assert.equal(f("Libre", "Libre"), 3); assert.equal(f("Rodillo", "Libre"), 2); assert.equal(f("Rodillo", "Rodillo"), 1); assert.equal(f("Articulado", "Libre"), 1); assert.equal(f("Empotrado", "Libre"), 0); assert.equal(f("Articulado", "Rodillo"), 0);
  assert.equal(S.calcular(S.portico5({ A: 200, I: 500, ap1: "Rodillo", ap4: "Rodillo" })).nulos, 1); assert.equal(S.calcular(S.portico5({ A: 200, I: 500 })).nulos, 0);
});
test("ejemplo de la ménsula de dos barras", () => { const r = S.calcular({ g: 2, nudos: [[0, 3], [0, 0], [4, 0]], barras: [{ i: 1, j: 3, EA: 210000 }, { i: 2, j: 3, EA: 210000 }], apoyos: { 1: [1, 1], 2: [1, 1] }, cargas: { 3: [0, -30] } }); cerca(r.u[5], -0.003); cerca(r.u[4], (-40 * 4) / 210000); cerca(r.B[0].N, 50); cerca(r.B[1].N, -40); [-40, 30, 40, 0].forEach((x, i) => cerca(r.R[i], x, 1e-9, 10)); });
test("numeración: diferencia máxima según el criterio", () => {
  for (const [v, p] of [[1, 2], [3, 5], [6, 2]]) { const a = S.numerar(v, p, "Por plantas"), b = S.numerar(v, p, "Por pilares"), c = S.numerar(v, p, "Salteada"); assert.equal(S.diferencia(a.barras), v + 1); assert.equal(S.diferencia(b.barras), p + 1); assert.ok(S.diferencia(c.barras) >= Math.min(v, p) + 1); assert.equal(a.barras.length, p * (2 * v + 1)); for (const q of [a, b, c]) assert.equal(new Set(Object.values(q.num)).size, q.n); }
  assert.equal(S.semiancho(S.BARRAS5), 12);
});
test("ejercicios: 300 variantes coherentes", () => { const g = azar(11); for (let i = 0; i < 300; i++) for (const f of [S.ejercicioMensula, S.ejercicioViga, S.ejercicioBanda]) assert.ok(f(g).ok, f.name); });
