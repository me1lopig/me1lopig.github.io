// Pruebas del motor de cálculo del tema 4.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as J from "../ojs/juntas.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
const t = (a) => Math.tan(a * Math.PI / 180);

test("corte directo: recupera c, φp y φr", () => {
  const a = J.ajusteCorte([0.5, 1, 2, 3].map((sn) => ({ sn, tp: 0.3 + sn * t(38), tr: sn * t(29) }))); cerca(a.c, 0.3); cerca(a.fp, 38); cerca(a.fr, 29);
});
test("Patton: continuo en la transición y equilibrio en la cara del diente", () => {
  const d = { fb: 30, i: 15, c: 1, fr: 28 }, m = J.patton(d); cerca(m.sT * t(45), 1 + m.sT * t(28)); assert.ok(m.sube(m.sT * 0.9) && !m.sube(m.sT * 1.1));
  const s = 0.5, T = m.tau(s), k = 15 * Math.PI / 180, N = s * Math.cos(k) + T * Math.sin(k), Q = T * Math.cos(k) - s * Math.sin(k); cerca(Q / N, t(30));
});
test("Barton: valor a mano, tope de 70° y σn mayor que JCS", () => {
  const b = J.barton({ jrc: 10, jcs: 100, fr: 30 }); cerca(b.ang(1), 50); cerca(b.tau(1), t(50)); cerca(b.ang(10), 40); cerca(b.sMin, 0.01); assert.equal(b.ang(1e-4), 70); assert.equal(b.ang(200), 30); cerca(b.dil(1), 10);
});
test("Barton: la tangente coincide con la derivada numérica", () => {
  const b = J.barton({ jrc: 16.9, jcs: 96, fr: 29 });
  for (const s of [0.4, 1, 5]) { const e = 1e-6, q = b.tangente(s); cerca((b.tau(s + e) - b.tau(s - e)) / (2 * e), t(q.fi), 1e-6); cerca(q.c + s * t(q.fi), b.tau(s)); assert.ok(q.c > 0 && q.fi < b.ang(s)); }
});
test("escala, residual y mesa inclinada", () => {
  const n = J.escala({ jrc: 10, jcs: 100 }, 1); cerca(n.jrc, 10 * 10 ** -0.2); cerca(n.jcs, 100 * 10 ** -0.3); assert.deepEqual(J.escala({ jrc: 10, jcs: 100 }, 0.1), { jrc: 10, jcs: 100 });
  cerca(J.residual(32, 36, 45), 28); cerca(J.residual(32, 45, 45), 32);
  const sn = J.snMesa(26, 0.1, 60); cerca(sn, 0.0013); const jrc = J.jrcMesa(60, 28, 68, sn); cerca(J.barton({ jrc, jcs: 68, fr: 28 }).ang(sn), 60);
});
test("losa: FS = tan φ/tan β en seco y presión de agua crítica", () => {
  const d = { gamma: 26, t: 8, b: 35 }, b = J.barton({ jrc: 4.66, jcs: 35.8, fr: 28 }), l = J.losa(d, b); cerca(l.FS, t(b.ang(l.s)) / t(35)); const u = J.uCritica(d, b); cerca(J.losa({ ...d, u }, b).FS, 1, 1e-6); assert.equal(J.uCritica(d, J.barton({ jrc: 0, jcs: 30, fr: 28 })), 0);
});
test("perfil sintético: su Z2 da el JRC pedido", () => {
  for (const jrc of [1, 9, 19]) { const p = J.perfil(jrc); let q = 0; for (let j = 1; j < p.length; j++) q += ((p[j][1] - p[j - 1][1]) / 0.5) ** 2; cerca(32.2 + 32.47 * Math.log10(Math.sqrt(q / 200)), jrc); assert.equal(p.at(-1)[0], 100); }
});
test("ejercicios aleatorios coherentes", () => {
  const r = azar(11); let sube = 0, corta = 0;
  for (let k = 0; k < 400; k++) { const a = J.ejercicioPatton(r); a.sube ? sube++ : corta++; const b = J.ejercicioBarton(r); assert.ok(b.an < b.a0 && b.an > b.fr && b.tn < b.t0); const c = J.ejercicioCampo(r); cerca(J.barton({ jrc: c.jrc, jcs: c.jcs, fr: c.fr }).ang(c.sn), Math.min(70, c.alfa)); }
  assert.ok(sube > 40 && corta > 40);
});
