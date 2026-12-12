// Los ejercicios aleatorios se resuelven con fórmulas cerradas y se contrastan con el
// motor numérico: se prueban muchas semillas.
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../ojs/ejercicios.js";

function rngSemilla(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }

for (const [nombre, gen] of Object.entries({
  tresBarras: E.ejercicioTresBarras, T: E.ejercicioT, flexionSimple: E.ejercicioFlexionSimple,
  compuesta: E.ejercicioCompuesta, viga: E.ejercicioViga,
})) {
  test(`ejercicio ${nombre}: 300 semillas comprobadas`, () => {
    for (let s = 1; s <= 300; s++) {
      const e = gen(rngSemilla(s));
      assert.ok(e.ok, `${nombre}, semilla ${s}: ${JSON.stringify(e, (k, v) => (typeof v === "function" ? undefined : v)).slice(0, 300)}`);
    }
  });
}

test("tres barras con α = 45°: Pf = 1,707 σf A y Pp = 2,414 σf A", () => {
  const r = E.tresBarras(45, 1, 1000, { E: 210000, fy: 1 }, 0);
  assert.ok(Math.abs(r.Pf - 1.7071) < 1e-4 && Math.abs(r.Pp - 2.4142) < 1e-4);
});
