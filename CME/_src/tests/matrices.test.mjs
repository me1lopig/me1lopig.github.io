// Pruebas de las matrices elementales (tema 2) frente a deducciones independientes.
import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../ojs/matrices.js";
const { matvec, matmul, resolver, traspuesta } = M;
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const iguales = (A, B, tol = 1e-9) => { const e = Math.max(...B.flat().map(Math.abs)); A.forEach((f, i) => f.forEach((x, j) => assert.ok(Math.abs(x - B[i][j]) <= tol * e, `[${i}][${j}] ${x} ≠ ${B[i][j]}`))); };
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// Energía de deformación integrada numéricamente con las funciones de forma: K_ij = ∫ EI N_i'' N_j'' dx
function porEnergia(EA, EI, L) {
  const K = M.ceros(6), g = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]];
  for (const [p, w] of g) { const s = (1 + p) / 2, B = [0, (12 * s - 6) / L ** 2, (6 * s - 4) / L, 0, (6 - 12 * s) / L ** 2, (6 * s - 2) / L], A = [-1 / L, 0, 0, 1 / L, 0, 0];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) K[i][j] += (w * L / 2) * (EI * B[i] * B[j] + EA * A[i] * A[j]); }
  return K;
}
const condensa = (K, c) => K.map((f, i) => f.map((x, j) => x - (K[i][c] * K[c][j]) / K[c][c]));

test("barra rígida: coincide con la integral de la energía", () => { const g = azar(5); for (let i = 0; i < 50; i++) { const EA = 1e5 + 1e6 * g(), EI = 1e3 + 5e4 * g(), L = 1 + 9 * g(); iguales(M.rigida(EA, EI, L), porEnergia(EA, EI, L)); } });
test("barra rígida: el bloque JJ es la inversa de la flexibilidad del voladizo, con y sin cortante", () => {
  const EA = 2e5, EI = 12600, L = 5;
  for (const fi of [0, 0.3, 2]) { const A = [[L / EA, 0, 0], [0, L ** 3 / (3 * EI) + (fi * L ** 3) / (12 * EI), L ** 2 / (2 * EI)], [0, L ** 2 / (2 * EI), L / EI]], K = M.rigida(EA, EI, L, fi), I = matmul(A, K.slice(3).map((f) => f.slice(3)));
    I.forEach((f, i) => f.forEach((x, j) => cerca(x, i === j ? 1 : 0))); }
});
test("con articulaciones: coinciden con anular el momento en la matriz rígida", () => {
  iguales(M.articuladaRigida(3e5, 9000, 4), condensa(M.rigida(3e5, 9000, 4), 2)); iguales(M.rigidaArticulada(3e5, 9000, 4), condensa(M.rigida(3e5, 9000, 4), 5));
  iguales(condensa(M.articuladaRigida(3e5, 9000, 4), 5).map((f) => [f[0], f[1], f[3], f[4]]).filter((_, i) => i % 3 < 2), M.biarticulada(3e5, 4));
});
test("simetría, y un movimiento de sólido rígido no produce fuerzas", () => {
  const L = 3.7, r3 = [[1, 0, 0, 1, 0, 0], [0, 1, 0, 0, 1, 0], [0, 0, 1, 0, L, 1]];
  for (const f of [M.rigida, M.articuladaRigida, M.rigidaArticulada]) { const K = f(4e5, 8000, L); iguales(K, traspuesta(K)); for (const u of r3) matvec(K, u).forEach((x) => cerca(x, 0, 1e-9, 1e4)); }
  const Ke = M.emparrillado(700, 8000, L); iguales(Ke, traspuesta(Ke)); for (const u of [[1, 0, 0, 1, 0, 0], [0, 0, 1, 0, 0, 1], [0, 1, 0, 0, 1, -L]]) matvec(Ke, u).forEach((x) => cerca(x, 0, 1e-9, 1e4));
  const Ks = M.espacial(4e5, 700, 8000, 5000, L), w = (i, j) => { const v = Array(12).fill(0); v[i] = 1; v[i + 6] = 1; if (j) v[j[0]] = j[1]; return v; };
  iguales(Ks, traspuesta(Ks)); for (const u of [w(0), w(1), w(2), w(3), w(4, [8, -L]), w(5, [7, L])]) matvec(Ks, u).forEach((x) => cerca(x, 0, 1e-9, 1e4));
});
test("la barra espacial contiene a la plana y a la de emparrillado", () => {
  const K = M.espacial(4e5, 700, 8000, 5000, 4), sub = (q) => q.map((i) => q.map((j) => K[i][j]));
  iguales(sub([0, 1, 5, 6, 7, 11]), M.rigida(4e5, 5000, 4)); iguales(sub([3, 4, 2, 9, 10, 8]), M.emparrillado(700, 8000, 4));
});
test("ejes globales: biarticulada y rígida frente a sus fórmulas; pilar vertical frente a la diapositiva 21", () => {
  for (const g of [0, 25, 90, 143, 200, 310]) { const a = M.rad(g), c = Math.cos(a), s = Math.sin(a), k = 5e4, q = [[c * c, c * s], [c * s, s * s]];
    iguales(M.aGlobales(M.biarticulada(2e5, 4), M.bloques(M.giro2(a))), [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i < 2 === j < 2 ? 1 : -1) * k * q[i % 2][j % 2]))); }
  const EA = 3e5, EI = 9000, L = 3, a = 12 * EI / L ** 3, b = 6 * EI / L ** 2, n = EA / L, c = 4 * EI / L, d = 2 * EI / L;
  iguales(M.aGlobales(M.rigida(EA, EI, L), M.bloques(M.giro3(Math.PI / 2))), [[a, 0, -b, -a, 0, -b], [0, n, 0, 0, -n, 0], [-b, 0, c, b, 0, d], [-a, 0, b, a, 0, b], [0, -n, 0, 0, n, 0], [-b, 0, d, b, 0, c]]);
});
test("giro espacial: ortogonal, a derechas, y coincide con el plano para barras en el plano XY", () => {
  const g = azar(9); for (let i = 0; i < 100; i++) { const d = [g() - 0.5, g() - 0.5, g() - 0.5], T = M.giroEspacial(d), I = matmul(traspuesta(T), T); I.forEach((f, a) => f.forEach((x, b) => cerca(x, a === b ? 1 : 0)));
    const det = T[0][0] * (T[1][1] * T[2][2] - T[1][2] * T[2][1]) - T[0][1] * (T[1][0] * T[2][2] - T[1][2] * T[2][0]) + T[0][2] * (T[1][0] * T[2][1] - T[1][1] * T[2][0]); cerca(det, 1); }
  iguales(M.giroEspacial([4, 3, 0]), M.giro3(Math.atan2(3, 4))); iguales(M.giroEspacial([0, 2, 0]), M.giro3(Math.PI / 2));
  const n = [2, -1, 2].map((x) => x / 3), K = M.aGlobales(M.biarticulada(300, 3, 3), M.bloques(M.giroEspacial([2, -1, 2]))); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cerca(K[i][j], 100 * n[i] * n[j]);
});
test("ejemplo del tema: barra 2-3 del pórtico", () => {
  const r = M.barraPlana({ EA: 1.68e6, EI: 12600, L: 5, a: Math.atan2(3, 4) }, [0, 0, 0, 0.002, -0.001, 0.001]);
  [0, 0, 0, 0.001, -0.002, 0.001].forEach((x, i) => cerca(r.dl[i], x)); [-336, 5.4432, 11.088, 336, -5.4432, 16.128].forEach((x, i) => cerca(r.Pl[i], x));
  cerca(r.K[3][3], 215475.456); cerca(r.K[3][4], 160699.392); cerca(r.K[4][4], 121734.144); cerca(r.K[3][5], 1814.4); cerca(r.K[4][5], -2419.2);
});
test("deformada: cumple las condiciones de los extremos y anula la curvatura en la articulación", () => {
  const L = 4, d = [0, 0.3, 0.2, 0, -0.1, 0.4], h = 1e-4;
  for (const t of Object.values(M.TIPOS)) { const w = (s) => M.flecha(d, L, t, s); cerca(w(0), 0.3); cerca(w(1), -0.1); const c0 = (w(0) - 2 * w(h) + w(2 * h)) / h ** 2, c1 = (w(1) - 2 * w(1 - h) + w(1 - 2 * h)) / h ** 2;
    if (t === M.articuladaRigida) cerca(c0, 0, 2e-3); if (t === M.rigidaArticulada) cerca(c1, 0, 2e-3);
    const P = matvec(t(1, 1, L), d); cerca(-c0 / L ** 2, P[2], 2e-3); cerca(c1 / L ** 2, P[5], 2e-3); }
});
test("cortante: sección rectangular y límites", () => { cerca(M.phiRectangular(0.1), 0.0288); iguales(M.rigida(1, 1, 1, 0), M.rigida(1, 1, 1)); });
test("ejercicios aleatorios: la comprobación siempre se cumple", () => { const g = azar(21); for (let i = 0; i < 500; i++) for (const f of [M.ejercicioCelosia, M.ejercicioPilar, M.ejercicioGiro]) assert.ok(f(g).ok, f.name); });
