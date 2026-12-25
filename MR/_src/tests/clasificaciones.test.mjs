// Pruebas del motor de cálculo del tema 5.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/clasificaciones.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
const mejor = { sc: 300, rqd: 95, s: 3, agua: "seco", persistencia: "menos de 1 m", abertura: "cerrada", rugosidad: "muy rugosa", relleno: "sin relleno", alteracion: "sana" };
const peor = { sc: 0.5, rqd: 10, s: 0.03, agua: "flujo", persistencia: "más de 20 m", abertura: "más de 5 mm", rugosidad: "pulida", relleno: "blando, más de 5 mm", alteracion: "descompuesta" };

test("RQD: solo cuentan las piezas de 10 cm o más", () => {
  const r = C.rqd([35, 3, 20], 122); cerca(r.rqd, 5500 / 122); assert.equal(C.calidadRQD(r.rqd), "mala"); assert.equal(C.calidadRQD(75), "buena"); cerca(C.rqd([10, 9.9], 100).rqd, 10);
  cerca(C.rqdJv(12), 80); assert.equal(C.rqdJv(2), 100); assert.equal(C.rqdJv(60), 0); cerca(C.rqdJvAntigua(10), 82);
});
test("carga: Terzaghi, Protodyakonov y Unal", () => {
  const [a, b] = C.terzaghi(5, 10, 8); cerca(a, 3.6); cerca(b, 10.8);
  const p = C.protodyakonov(4, 10, 26); cerca(p.h, 1.25); cerca(p.Q, 26 * (2 / 3) * 10 * p.h); cerca(p.p, p.Q / 10); cerca(C.unal(45, 10, 26), 143);
});
test("RMR: máximo 100, mínimo 8 y ajustes", () => {
  assert.equal(C.rmr(mejor).rmr, 100); assert.equal(C.rmr(peor).rmr, 8);
  assert.equal(C.rmr({ ...mejor, obra: "túnel", orient: "muy desfavorable" }).rmr, 88); assert.equal(C.rmr({ ...mejor, obra: "cimentación", orient: "media" }).rmr, 93);
  assert.equal(C.rmr({ ...mejor, rqd: 40 }).rqd, 8); assert.equal(C.rmr({ ...mejor, abertura: "0,1 – 1 mm" }).estado, 28);
});
test("clases: 0-20, 21-40, 41-60, 61-80 y 81-100", () => { assert.deepEqual([0, 20, 21, 40, 41, 60, 61, 80, 81, 100].map((v) => C.clase(v).n), ["V", "V", "IV", "IV", "III", "III", "II", "II", "I", "I"]); });
test("SMR: ejemplo del tema", () => {
  const d = { rmrb: 64, as: 120, aj: 112, bj: 40, F4: 8 }; cerca(C.smr({ ...d, bs: 65 }).smr, 64 - 0.85 * 0.85 * 60 + 8); cerca(C.smr({ ...d, bs: 40 }).smr, 72 - 0.7225 * 25); cerca(C.smr({ ...d, bs: 35 }).smr, 72 - 0.7225 * 6);
});
test("SMR: vuelco, vuelta completa de rumbos y fórmulas", () => {
  assert.equal(C.dif(355, 5), 10); const v = C.factores({ as: 90, bs: 70, aj: 272, bj: 80, vuelco: true }); assert.deepEqual([v.A, v.C, v.F1, v.F2, v.F3], [2, 150, 1, 1, -25]);
  assert.equal(C.factores({ as: 0, bs: 60, aj: 0, bj: 75 }).F3, 0); cerca(C.f1Formula(0), 1); cerca(C.f1Formula(30), 0.25); cerca(C.f2Formula(45), 1); assert.equal(C.f2Formula(60), 1);
});
test("ejercicios aleatorios coherentes", () => {
  const r = azar(5); let v = 0;
  for (let k = 0; k < 400; k++) { const a = C.ejercicioRQD(r); assert.ok(a.rqd <= a.rec && a.rec <= 100); const b = C.ejercicioRMR(r); assert.ok(b.rmr >= 0 && b.rmr <= 100 && b.pE.reduce((x, y) => x + y) === b.estado); const c = C.ejercicioSMR(r); cerca(c.smr, c.rmrb + c.F1 * c.F2 * c.F3 + c.F4); v += c.vuelco; }
  assert.ok(v > 80 && v < 220);
});
