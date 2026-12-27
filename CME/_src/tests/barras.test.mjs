// Pruebas del motor de cálculo del tema 1.  node --test CME/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../ojs/barras.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("ejemplo del tema: k = 210 y 140 kN/mm, F = 35 y 70 kN", () => {
  const k = [B.rigidezAxil(210, 2000, 2000), B.rigidezAxil(210, 1000, 1500)]; assert.deepEqual(k, [210, 140]);
  assert.deepEqual(B.rigidezSerie(k), [[350, -140], [-140, 140]]);
  const r = B.serie(k, [35, 70]); cerca(r.u[0], 0.5); cerca(r.u[1], 1); cerca(r.N[0], 105); cerca(r.N[1], 70); cerca(r.R, -105);
});
test("K y A son inversas, simétricas y con diagonal positiva", () => {
  const g = azar(7);
  for (let i = 0; i < 200; i++) {
    const k = Array.from({ length: 1 + Math.floor(g() * 6) }, () => 1 + 300 * g()), K = B.rigidezSerie(k), A = B.flexibilidadSerie(k), I = B.matmul(K, A);
    K.forEach((f, a) => f.forEach((x, b) => { cerca(x, K[b][a]); cerca(A[a][b], A[b][a]); cerca(I[a][b], a === b ? 1 : 0, 1e-8); }));
    K.forEach((f, a) => assert.ok(f[a] > 0 && A[a][a] > 0));
  }
});
test("la matriz completa es singular: un movimiento de conjunto no produce fuerzas", () => {
  const K = B.rigidezCompleta([210, 140]); assert.deepEqual(B.matvec(K, [1, 1, 1]), [0, 0, 0]); assert.equal(B.resolver(K, [1, 2, 3]), null);
});
test("barra biempotrada: los dos métodos coinciden y hay equilibrio", () => {
  const r = B.biempotrada(210, 140, 35); cerca(r.rig.u, 0.1); cerca(r.rig.N1, 21); cerca(r.flex.X, -14);
  const g = azar(3);
  for (let i = 0; i < 200; i++) { const k1 = 1 + 300 * g(), k2 = 1 + 300 * g(), F = 200 * g() - 100, s = B.biempotrada(k1, k2, F);
    cerca(s.rig.N1, s.flex.N1); cerca(s.rig.N2, s.flex.N2); cerca(s.rig.u, s.flex.u); cerca(s.rig.N1 - s.rig.N2, F); }
});
test("pórticos: recuentos conocidos y relación GH = 3b − gdl − c", () => {
  assert.equal(B.portico(1, 1).GH, 3); assert.equal(B.portico(1, 1, false).GH, 1); assert.equal(B.portico(1, 1).gdl, 6); assert.equal(B.portico(1, 1).inext, 3); assert.equal(B.portico(1, 1, false).inext, 5);
  for (let v = 1; v < 6; v++) for (let p = 1; p < 6; p++) for (const e of [true, false]) { const r = B.portico(v, p, e, 1); assert.equal(r.GH, 3 * v * p - (e ? 0 : v + 1) - 1); assert.equal(r.GH, 3 * r.b - r.gdl - 1); }
});
test("ejercicios aleatorios: la comprobación independiente siempre se cumple", () => {
  const g = azar(11); for (let i = 0; i < 500; i++) for (const f of [B.ejercicioPortico, B.ejercicioSerie, B.ejercicioBiempotrada]) assert.ok(f(g).ok, f.name);
});
test("formato", () => { assert.equal(B.fmt(-1234.5, 1), "−1234,5"); assert.equal(B.fmt(-0.001), "0,00"); assert.equal(B.tx(-0.5, 1), "-0{,}5"); assert.equal(B.signo(-3, 0), "- 3"); });
