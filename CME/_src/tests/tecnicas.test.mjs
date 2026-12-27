// Pruebas de las técnicas complementarias (tema 5) frente a soluciones independientes.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../ojs/tecnicas.js";
import * as M from "../ojs/matrices.js";
import { calcular, portico5, NUDOS5 } from "../ojs/estructuras.js";
import { calcularCargas, portico5q } from "../ojs/cargas.js";
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const iguales = (A, B, tol = 1e-9) => { const e = Math.max(...B.flat().map(Math.abs)); A.forEach((f, i) => f.forEach((x, j) => assert.ok(Math.abs(x - B[i][j]) <= tol * e, `[${i}][${j}] ${x} ≠ ${B[i][j]}`))); };
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, c0 = Array(6).fill(0);
test("sin rótulas ni muelles, coincide con el tema 3 y con las cargas del tema 4", () => {
  T.calcularT(T.portico5r()).u.forEach((x, i) => cerca(x, calcular(portico5()).u[i], 1e-9, 1e-4)); const a = T.calcularT(T.portico5r({ cargas: {}, qc: 20 })), b = calcularCargas(portico5q({ qc: 20 })); a.R.forEach((x, i) => cerca(x, b.R[i], 1e-8, 10));
});
test("libertades: rótulas del tema 2, cargas (4.3), biarticulada y deslizadera", () => {
  const EA = 3e5, EI = 9000, L = 4, K = M.rigida(EA, EI, L); iguales(T.liberar(K, c0, [2]).K, M.articuladaRigida(EA, EI, L)); iguales(T.liberar(K, c0, [5]).K, M.rigidaArticulada(EA, EI, L));
  const q = -10, P = [0, (-q * L) / 2, (-q * L * L) / 12, 0, (-q * L) / 2, (q * L * L) / 12], r = T.liberar(K, P, [5]).Pe; [0, 25, 20, 0, 15, 0].forEach((x, i) => cerca(r[i], x, 1e-9, 10));
  const b = T.liberar(K, c0, [2, 5]).K; cerca(b[1][1], 0, 1e-6); cerca(b[0][3], -EA / L); const d = T.liberar(K, c0, [4]).K; cerca(d[2][2], EI / L); cerca(d[2][5], -EI / L); cerca(d[5][5], EI / L); cerca(d[1][1], 0, 1e-6);
});
test("condensar y recuperar da la solución del sistema completo", () => { const g = azar(3), n = 7, A = Array.from({ length: n }, () => Array.from({ length: n }, () => g() - 0.5)), K = M.matmul(A, M.traspuesta(A)).map((f, i) => f.map((x, j) => x + (i === j ? 1 : 0))), F = A.map(() => g()), u = M.resolver(K, F), p = [0, 2, 5], c = [1, 3, 4, 6], r = T.condensar(K, F, p, c), up = M.resolver(r.K, r.F); up.forEach((x, i) => cerca(x, u[p[i]])); r.recuperar(up).forEach((x, i) => cerca(x, u[c[i]])); iguales(r.K, M.traspuesta(r.K)); });
test("apoyo inclinado: movimiento según el plano, reacción perpendicular y equilibrio; girar toda la estructura no cambia nada", () => {
  const e = T.pilarViga({ a: 35, H: 12, q: 20 }), r = T.calcularT(e), a = e.giro[3]; cerca(r.un[7], 0); cerca(r.u[7] / r.u[6], Math.tan(a)); cerca(r.R[6] * Math.cos(a) + r.R[7] * Math.sin(a), 0, 1e-8, 10); cerca(r.R[0] + r.R[6], -12, 1e-8, 10); cerca(r.R[1] + r.R[7], 100, 1e-8, 10); cerca(r.R[2] - 12 * 3 + 5 * r.R[7] - 3 * r.R[6] - 250, 0, 1e-6, 100);
  const c = Math.cos(-a), s = Math.sin(-a), g = ([x, y]) => [c * x - s * y, s * x + c * y], rec = { ...e, nudos: e.nudos.map(g), giro: {}, barras: e.barras, cargas: { 2: [...g([12, 0]), 0] } }, t = T.calcularT(rec); cerca(t.R[7], r.Rn[7], 1e-8, 10); cerca(t.B[0].MI, r.B[0].MI, 1e-8, 10);
  const h = T.calcularT(T.pilarViga({ a: 0 })), ref = calcularCargas({ nudos: e.nudos, barras: e.barras, apoyos: { 1: [1, 1, 1], 3: [0, 1, 0] } }); h.u.forEach((x, i) => cerca(x, ref.u[i], 1e-9, 1e-4));
});
test("ménsula sobre plano inclinado, frente al cálculo general", () => { const r = T.mensulaInclinada({ a: 4, h: 3, L: 5, A1: 10, A2: 10, P: 30, cp: 0.8, sp: 0.6 }); cerca(r.kn, 36892.8); cerca(r.tg, 0); cerca(-r.N1 * 0.8 - r.N2 - 0.6 * r.R, 0); cerca(r.N1 * 0.6 - 30 + 0.8 * r.R, 0); });
test("muelle de giro: límites articulado y empotrado, y valor intermedio por pendiente y flecha", () => {
  const inf = T.calcularT(T.portal()), g = T.calcularT(T.portal({ k: 1e12 })), z = T.calcularT(T.portal({ k: 0 })); cerca(g.u[3], inf.u[3], 1e-6); cerca(z.B[0].MI, 0, 1e-7); cerca(z.R[0], -15, 1e-3); assert.ok(z.u[3] > 3 * inf.u[3]);
  // Antisimetría sin alargamientos: medio pórtico con base elástica k, pilar h y media viga (rigidez 6EI/L)
  const k = 9000, h = 4, L = 6, EI = 12600, e = T.portal({ k }); e.barras.forEach((b) => (b.EA = 1e13)); const r = T.calcularT(e), A = [[4 * EI / h + k, 2 * EI / h, 6 * EI / h ** 2], [2 * EI / h, 4 * EI / h + 6 * EI / L, 6 * EI / h ** 2], [6 * EI / h ** 2, 6 * EI / h ** 2, 12 * EI / h ** 3]], x = M.resolver(A, [0, 0, 15]); cerca(r.u[3], x[2], 1e-5); cerca(r.R[2], -k * x[0], 1e-5);
});
test("rótulas: momento nulo donde se ponen, equilibrio y aviso cuando el nudo queda suelto", () => {
  const r = T.calcularT(T.portico5r({ rot: ["b2", "c5"], qc: 10 })); cerca(r.B[1].MI, 0, 1e-8, 1); cerca(r.B[2].MI, 0, 1e-8, 1); cerca(r.R[0] + r.R[9], -30, 1e-8, 10); cerca(r.R[1] + r.R[10], 100, 1e-8, 10);
  const m = T.calcularT(T.portico5r({ rot: ["b3", "d3"] })); assert.equal(m.nulos, 1); assert.deepEqual(m.nulas, [8]);
});
test("subestructuras: mismos movimientos que la estructura entera", () => { const s = T.subestructuras(), u = calcular(portico5()).u; s.uc.forEach((x, i) => cerca(x, u[[3, 4, 5, 12, 13, 14][i]], 1e-9, 1e-4)); s.u3.forEach((x, i) => cerca(x, u[6 + i], 1e-9, 1e-4)); });
test("ligaduras: igual que una barra infinitamente rígida, y fuerzas de ligadura en equilibrio", () => {
  const e = portico5(), c = calcular(e), l = c.l, K = l.map((i) => l.map((j) => c.K[i][j])), F = l.map((i) => c.F[i]), Tm = l.map((i) => l.filter((x) => x !== 12).map((j) => (i === 12 ? +(j === 3) : +(i === j)))), r = T.ligar(K, F, Tm);
  e.barras[2].EA = 1e13; const g = calcular(e); l.forEach((i, k) => cerca(r.u[k], g.u[i], 1e-5, 1e-4)); cerca(r.Q[l.indexOf(3)] + r.Q[l.indexOf(12)], 0, 1e-6, 1); cerca(Math.abs(r.Q[l.indexOf(12)]), Math.abs(g.B[2].N), 1e-4);
  const f = T.forjado([{ h: 3, EI: 1e4 }, { h: 5, EI: 1e4, art: true }], 90); cerca(f.V[0] + f.V[1], 90); cerca(f.V[0] / f.V[1], (12 / 27) / (3 / 125));
});
test("ejercicios: 300 variantes coherentes", () => { const g = azar(23); for (let i = 0; i < 300; i++) for (const f of [T.ejercicioInclinado, T.ejercicioMuelle, T.ejercicioForjado]) assert.ok(f(g).ok, f.name); });
