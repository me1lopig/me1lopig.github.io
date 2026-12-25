// Pruebas del motor de cálculo del tema 6.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as I from "../ojs/indices.js";
import { rmr } from "../ojs/clasificaciones.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("Q: ejemplo publicado por Hoek (cámara de machaqueo), Q = 4,5", () => { const r = I.q({ rqd: 90, jn: 4, jr: 3, ja: 1, jw: 1, srf: 15 }); cerca(r.q, 4.5); assert.equal(I.claseQ(r.q).calidad, "media"); cerca(I.dimEq(15, 1.6), 9.375); });
test("Q: RQD mínimo de 10, cocientes y ángulo", () => { cerca(I.q({ rqd: 0, jn: 20, jr: 1, ja: 1 }).q, 0.5); const r = I.q({ rqd: 70, jn: 9, jr: 1.5, ja: 2, jw: 0.66, srf: 1 }); cerca(r.q, r.bloque * r.corte * r.activa); cerca(I.q({ rqd: 50, jn: 9, jr: 1, ja: 1 }).fi, 45); });
test("clases de Q en los límites", () => { assert.deepEqual([0.0005, 0.01, 0.99, 1, 4, 10, 40, 500].map((v) => I.claseQ(v).n), ["G", "F", "E", "D", "C", "B", "A", "A"]); });
test("vano sin sostenimiento e inversa", () => { cerca(I.vanoMax(1, 1.6), 3.2); cerca(I.vanoMax(I.qMin(10, 1.3), 1.3), 10); });
test("relaciones: RMR–Q e inversa, y GSI del ejemplo", () => {
  cerca(I.rmrDeQ(1), 44); cerca(I.qDeRmr(I.rmrDeQ(7.3)), 7.3); cerca(I.gsiCarta(70, 22), 68); assert.equal(I.gsiRmr(20), null);
  const m = rmr({ sc: 120, rqd: 70, s: 0.25, agua: "seco", persistencia: "3 – 10 m", abertura: "0,1 – 1 mm", rugosidad: "rugosa", relleno: "sin relleno", alteracion: "algo alterada" });
  assert.equal(m.estado, 22); assert.equal(m.basico, 72); assert.equal(I.gsiRmr(m.basico), 67); cerca(I.gsiQ(70 / 9 * 0.75), 59.87, 1e-3);
});
test("casillas de la carta", () => { assert.deepEqual(I.casilla(70, 22), { estructura: "en bloques", superficie: "buena" }); assert.deepEqual(I.casilla(0, 0), { estructura: "desintegrada", superficie: "muy mala" }); assert.equal(I.casilla(95, 30).estructura, "casi masiva"); });
test("ejercicios aleatorios coherentes", () => {
  const r = azar(9); let e = 0; for (let k = 0; k < 400; k++) { const a = I.ejercicioQ(r); assert.ok(a.q > 0 && a.clase.calidad); const b = I.ejercicioVano(r); e += b.estable; assert.equal(b.estable, b.Q >= b.qmin - 1e-9); const c = I.ejercicioGSI(r); assert.ok(c.g.every((x) => x > 15 && x < 100)); } assert.ok(e > 60 && e < 340);
});
