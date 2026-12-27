// Pruebas de las cargas en barras, asientos y temperatura (tema 4) frente a soluciones independientes.
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/cargas.js";
import { calcular } from "../ojs/estructuras.js";
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const EA = 1.68e6, EI = 12600;
// Equivalentes por trabajos virtuales: P* = −∫ Nᵀ·q dx, con las funciones de forma
const forma = (s, L) => [1 - s, 1 - 3 * s * s + 2 * s ** 3, L * (s - 2 * s * s + s ** 3), s, 3 * s * s - 2 * s ** 3, L * (s ** 3 - s * s)];
test("carga repartida y puntual: coinciden con los trabajos virtuales", () => {
  const L = 5.3, n = 2000, W = Array(6).fill(0); for (let i = 0; i < n; i++) forma((i + 0.5) / n, L).forEach((f, k) => (W[k] -= f * (k % 3 ? -18 : 7) * (L / n)));
  C.empotramiento({ EA, EI, L, acc: [{ t: "q", qx: 7, qy: -18 }] }).forEach((x, k) => cerca(x, W[k], 1e-5)); const x = 1.9;
  C.empotramiento({ EA, EI, L, acc: [{ t: "P", Px: 4, Py: -30, x }] }).forEach((p, k) => cerca(p, -forma(x / L, L)[k] * (k % 3 ? -30 : 4), 1e-9));
});
test("con un extremo articulado: valores de prontuario qL²/8, 3PL/16 y 3EIαTg/2", () => {
  const L = 6, j = C.rigidaArticulada, i = C.articuladaRigida; const a = C.empotramiento({ EA, EI, L, tipo: j, acc: [{ t: "q", qy: -10 }] }); cerca(a[2], 45); cerca(a[5], 0); cerca(a[1], (5 * 60) / 8); cerca(a[4], (3 * 60) / 8);
  cerca(C.empotramiento({ EA, EI, L, tipo: i, acc: [{ t: "P", Py: -10, x: 3 }] })[5], (-3 * 60) / 16); const t = C.empotramiento({ EA, EI, L, tipo: j, acc: [{ t: "T", Tm: 10, Tg: 80 }] }); cerca(t[2], -1.5 * EI * C.ALFA * 80); cerca(t[1], (-1.5 * EI * C.ALFA * 80) / L); cerca(t[0], EA * C.ALFA * 10);
});
test("una carga puntual en la barra da lo mismo que un nudo intermedio", () => {
  const ap = { 1: [1, 1, 1], 3: [1, 1, 0] }, b = (i, j, acc) => ({ i, j, EA, EI, acc }), r = C.calcularCargas({ nudos: [[0, 0], [1, 4], [6, 4]], barras: [b(1, 2), b(2, 3, [{ t: "P", Px: 5, Py: -40, x: 2 }])], apoyos: ap });
  const s = calcular({ nudos: [[0, 0], [1, 4], [6, 4], [3, 4]], barras: [b(1, 2), b(2, 4), b(4, 3)], apoyos: ap, cargas: { 4: [5, -40, 0] } });
  for (let k = 0; k < 9; k++) { cerca(r.u[k], s.u[k], 1e-9, 1e-4); cerca(r.R[k], s.R[k], 1e-8, 10); } const l = C.leyes(r.B[1]).find((p) => p.x === 2); cerca(l.M, s.B[1].MJ, 1e-8, 1); cerca(l.v, s.u[10], 1e-8, 1e-4); cerca(l.u, s.u[9], 1e-8, 1e-4);
});
test("una carga repartida da lo mismo que muchas barras cortas con cargas en los nudos equivalentes", () => {
  const m = 8, L = 6, q = -20, nudos = Array.from({ length: m + 1 }, (_, k) => [(L * k) / m, 0]), h = L / m, cargas = Object.fromEntries(nudos.map((_, k) => [k + 1, [0, (q * h) / (k % m ? 1 : 2), k === 0 ? (q * h * h) / 12 : k === m ? (-q * h * h) / 12 : 0]]));
  const s = calcular({ nudos, barras: nudos.slice(1).map((_, k) => ({ i: k + 1, j: k + 2, EA, EI })), apoyos: { 1: [1, 1, 1], [m + 1]: [0, 1, 0] }, cargas }), r = C.calcularCargas({ nudos: [[0, 0], [L, 0]], barras: [{ i: 1, j: 2, EA, EI, acc: [{ t: "q", qy: q }] }], apoyos: { 1: [1, 1, 1], 2: [0, 1, 0] } });
  const l = C.leyes(r.B[0], 80); for (let k = 1; k < m; k++) cerca(l[10 * k].v, s.u[3 * k + 1], 1e-8, 1e-3); cerca(r.R[2], 90); cerca(C.extremo(l.filter((p) => p.x > 2)).M, (9 * 20 * 36) / 128, 1e-3);
});
test("isostática: ni asientos ni temperatura producen esfuerzos, pero sí movimientos", () => {
  const e = { nudos: [[0, 0], [0, 4], [5, 4]], barras: [{ i: 1, j: 2, EA, EI, acc: [{ t: "T", Tm: 20, Tg: 50 }] }, { i: 2, j: 3, EA, EI, acc: [{ t: "T", Tm: 20, Tg: -90 }] }], apoyos: { 1: [1, 1, 0], 3: [0, 1, 0] }, asientos: { 3: [0, -0.02, 0] } }, r = C.calcularCargas(e);
  r.B.forEach((b) => b.Pl.forEach((x) => cerca(x, 0, 1e-7, 1))); r.R.forEach((x) => cerca(x, 0, 1e-7, 1)); assert.ok(Math.abs(r.u[6]) > 1e-4);
  const v = C.leyes(C.calcularCargas({ nudos: [[0, 0], [6, 0]], barras: [{ i: 1, j: 2, EA, EI, acc: [{ t: "T", Tg: 100 }] }], apoyos: { 1: [1, 1, 0], 2: [0, 1, 0] } }).B[0]); cerca(v[30].v, (C.ALFA * 100 * 36) / 8, 1e-9);
});
test("biempotrada con asiento y con temperatura: 6EIs/L² y σ = −EαT en cada cara", () => {
  const r = C.calcularCargas({ nudos: [[0, 0], [5, 0]], barras: [{ i: 1, j: 2, EA, EI }], apoyos: { 1: [1, 1, 1], 2: [1, 1, 1] }, asientos: { 2: [0, -0.01, 0] } }); cerca(r.R[2], (6 * EI * 0.01) / 25); cerca(r.R[5], (6 * EI * 0.01) / 25);
  const t = C.termica({ h: 30, A: 53.8, I: 8356, Ts: 40, Ti: 10 }); cerca(t.ss, -210000 * C.ALFA * 40); cerca(t.si, -210000 * C.ALFA * 10);
});
test("pórtico: equilibrio, superposición y movimientos continuos a lo largo de cada barra", () => {
  const c = { qc: 20, H: 15, dx: 3, dy: 10, Tb: 30, dT: 25 }, tot = C.calcularCargas(C.portico5q(c)), S = Array(15).fill(0);
  for (const k of Object.keys(c)) C.calcularCargas(C.portico5q({ [k]: c[k] })).R.forEach((x, i) => (S[i] += x)); S.forEach((x, i) => cerca(tot.R[i], x, 1e-7, 10));
  cerca(tot.R[0] + tot.R[9], -15, 1e-8, 10); cerca(tot.R[1] + tot.R[10], 80, 1e-8, 10); cerca(tot.R[2] + tot.R[11] + 4 * tot.R[10] - 80 * 2 - 15 * 3, 0, 1e-6, 100);
  const q = Array(15).fill(0); tot.B.forEach((b) => b.gdl.forEach((g, k) => (q[g] += b.P[k]))); q.forEach((x, i) => cerca(x, tot.F[i] + tot.R[i], 1e-7, 100));
  for (const b of tot.B) { const l = C.leyes(b), f = l.at(-1), h = l[1].x; cerca(f.M, b.MJ, 1e-8, 10); cerca(f.u, b.dl[3], 1e-8, 1e-3); cerca((l[1].v - l[0].v) / h, b.dl[2], 2e-3, 0.5); cerca((f.v - l.at(-2).v) / h, b.dl[5], 2e-3, 0.5); }
});
test("ejercicios: 300 variantes coherentes", () => { const g = azar(17); for (let i = 0; i < 300; i++) for (const f of [C.ejercicioRepartida, C.ejercicioAsiento, C.ejercicioTermica]) assert.ok(f(g).ok, f.name); });
