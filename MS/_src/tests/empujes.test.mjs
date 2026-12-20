import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../ojs/empujes.js";
import { sigma1Rotura } from "../ojs/corte.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
test("Rankine: φ = 30° y estados en rotura", () => {
  const k = P.rankine(30); cerca(k.Ka, 1 / 3); cerca(k.Kp, 3);
  for (const [c, fi] of [[0, 30], [10, 25]]) { cerca(sigma1Rotura(P.activa(200, c, fi), c, fi), 200); cerca(P.pasiva(200, c, fi), sigma1Rotura(200, c, fi)); }
});
test("muro de 5 m seco e inundado", () => {
  const a = P.empuje({ H: 5, g: 18, fi: 30 }); cerca(a.E, 75); cerca(a.y, 5 / 3); cerca(a.W, 0);
  const b = P.empuje({ H: 5, g: 18, gs: 20, fi: 30, zw: 0 }); cerca(b.E, 10.19 * 25 / 6); cerca(b.W, 9.81 * 12.5); cerca(b.y, 5 / 3);
});
test("cohesión: profundidad de tracción y empuje del resto", () => {
  const { Ka } = P.rankine(28), r = P.empuje({ H: 6, g: 19, c: 8, fi: 28 }); cerca(r.z0, 16 / (19 * Math.sqrt(Ka)));
  cerca(r.E, Ka * 19 * (6 - r.z0) ** 2 / 2); cerca(r.y, (6 - r.z0) / 3);
  const d = P.empuje({ H: 2, g: 18, c: 50, fi: 25 }); assert.equal(d.E, 0); assert.equal(d.z0, 2);
});
test("la integral coincide con una suma numérica", () => {
  const d = { H: 7, g: 18, gs: 20, c: 6, fi: 27, q: 5, zw: 3 }, r = P.empuje(d), n = 20000; let E = 0, M = 0;
  for (let i = 0; i < n; i++) { const z = (i + .5) * 7 / n, sv = 5 + 18 * Math.min(z, 3) + Math.max(0, z - 3) * 10.19, s = Math.max(0, P.activa(sv, 6, 27)) + 9.81 * Math.max(0, z - 3); E += s * 7 / n; M += s * (7 - z) * 7 / n; }
  cerca(r.T, E, 1e-5); cerca(r.y, M / E, 1e-5);
});
test("ejercicio del muro: 1000 casos", () => { const r = azar(5); for (let i = 0; i < 1000; i++) { const d = P.ejercicioMuro(r); cerca(d.Eq + d.Eg, d.E); cerca((d.Eq * d.H / 2 + d.Eg * d.H / 3) / d.E, d.y); assert.ok(d.y > d.H / 3 && d.y < d.H / 2); } });
test("presión mínima del CTE", () => {
  const d = { H: 6, g: 19, c: 10, fi: 28, q: 5 }, r = P.empuje({ ...d, kmin: 0.25 }); let E = 0; const n = 20000;
  for (let i = 0; i < n; i++) { const sv = 5 + 19 * (i + .5) * 6 / n; E += Math.max(P.activa(sv, 10, 28), .25 * sv) * 6 / n; }
  cerca(r.E, E, 1e-5); assert.ok(r.E > P.empuje(d).E); cerca(P.empuje({ H: 5, g: 18, fi: 30, kmin: 0.25 }).E, 75);
});
