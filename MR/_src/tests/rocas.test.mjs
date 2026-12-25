// Pruebas del motor de cálculo del tema 1 con valores conocidos.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../ojs/rocas.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("ejemplo del tema: D = 54, H = 135, 803 g, 812 g, 252 kN", () => {
  const p = R.probeta(54, 135, 803, 812);
  cerca(p.V, 309.18, 1e-4); cerca(p.rhod, 2.597, 1e-3); cerca(p.n, 0.0291, 1e-3);
  cerca(R.compresion(252, 54), 110.03, 1e-4); assert.equal(R.claseRCS(110).grado, "R5");
});
test("esbeltez: neutra con H/D = 2 y reductora por debajo", () => {
  cerca(R.corrigeEsbeltez(100, 50, 100), 100); cerca(R.corrigeEsbeltez(100, 50, 50), 100 / 1.12);
});
test("carga puntual: F = 1 con 50 mm; el bloque equivale en área al testigo", () => {
  const c = R.cargaPuntual(10, 50); cerca(c.F, 1); cerca(c.Is50, 4);
  const D = 40, W = (Math.PI * 60 * 60) / (4 * D); cerca(R.cargaPuntual(10, D, W).De, 60);
  // ASTM D5731 admite F ≈ √(De/50) cerca de 50 mm
  cerca(R.cargaPuntual(10, 54).F, Math.sqrt(54 / 50), 5e-3);
});
test("esclerómetro: R = 40 y 26 kN/m³ dan 84 MPa", () => cerca(R.esclerometro(40, 26), 10 ** 1.9252));
test("brasileño: en el centro la compresión es 3 veces la tracción", () => {
  const b = R.brasileno(18, 54, 27); cerca(b.st, 7.8595, 1e-4); cerca(b.vertical(0), 3 * b.st); cerca(b.sc, b.vertical(0)); assert.ok(b.vertical(20) > b.vertical(0));
});
test("dinámico: las dos expresiones de E coinciden y se recuperan Vp y Vs", () => {
  for (const [rho, Vp, Vs] of [[2.65, 5000, 2900], [2.3, 2500, 1300], [2.9, 6800, 3700]]) {
    const d = R.dinamico(rho, Vp, Vs); cerca(d.E, R.moduloDinamico(rho, Vp, Vs));
    const lam = (d.E * d.nu) / ((1 + d.nu) * (1 - 2 * d.nu)); cerca(Math.sqrt((1e6 * (lam + 2 * d.G)) / rho), Vp); cerca(d.K, d.E / (3 * (1 - 2 * d.nu)));
  }
  cerca(R.dinamico(2.65, 3000 * Math.sqrt(3), 3000).nu, 0.25);
});
test("clases en los límites", () => {
  for (const [s, g] of [[0.5, "R0"], [1, "R1"], [5, "R2"], [25, "R3"], [50, "R4"], [100, "R5"], [249, "R5"], [250, "R6"]]) assert.equal(R.claseRCS(s).grado, g);
  for (const [i, c] of [[0.1, "muy baja"], [0.3, "baja"], [0.6, "media"], [0.85, "media-alta"], [0.95, "alta"], [0.985, "muy alta"], [1, "muy alta"]]) assert.equal(R.claseId2(i), c);
  assert.deepEqual([600, 500, 200, 150].map(R.claseModulo), ["alto", "medio", "medio", "bajo"]);
});
test("ejercicios: 3000 casos coherentes", () => {
  const r = azar(11);
  for (let i = 0; i < 3000; i++) { const a = R.ejercicioProbeta(r), b = R.ejercicioIndices(r), c = R.ejercicioOndas(r);
    assert.ok(a.ok, JSON.stringify(a)); assert.ok(b.ok && b.R > 15 && b.R < 62, JSON.stringify(b)); assert.ok(c.ok, JSON.stringify(c)); }
});
