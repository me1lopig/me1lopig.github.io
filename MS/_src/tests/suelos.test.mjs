// Pruebas del motor de cálculo con valores conocidos.  node --test MS/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../ojs/suelos.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("ejemplo a mano: V = 250 cm³, M = 480 g, Md = 400 g, G = 2,70", () => {
  const r = S.desdeMuestra(480, 400, 250, 2.7);
  cerca(r.w, 0.2); cerca(r.g, 1.92 * 9.81); cerca(r.gd, 1.6 * 9.81);
  cerca(r.e, 0.6875); cerca(r.Sr, 80 / (250 - 400 / 2.7));
});
test("identidades entre parámetros", () => {
  for (const G of [2.6, 2.75]) for (const e of [0.2, 0.7, 2.5]) for (const Sr of [0, 0.4, 1]) {
    const s = S.estado(G, e, Sr);
    cerca(s.g, s.gd * (1 + s.w)); cerca(s.g, (s.Ws + s.Ww) / s.V);
    cerca(s.gsum, ((G - 1) * 9.81) / (1 + e)); cerca(s.e, s.n / (1 - s.n)); cerca(s.Sr, (s.w * s.gd) / (s.n * 9.81));
  }
});
test("densidad relativa: extremos y las dos expresiones", () => {
  cerca(S.densidadRelativa(0.9, 0.4, 0.9), 0); cerca(S.densidadRelativa(0.4, 0.4, 0.9), 1);
  const g = (e) => 1 / (1 + e);
  cerca(S.densidadRelativaGd(g(0.6), g(0.9), g(0.4)), S.densidadRelativa(0.6, 0.4, 0.9));
  assert.equal(S.compacidad(0.5), "media"); assert.equal(S.compacidad(0.9), "muy compacta");
});
test("esferas iguales: n = 47,64 % y 25,95 %", () => {
  cerca(S.E_CUBICO / (1 + S.E_CUBICO), 0.4764, 1e-4); cerca(S.E_DENSO / (1 + S.E_DENSO), 0.2595, 1e-4);
});
test("forma: círculo S = R = 1; cuadrado vivo S = 1/√2 y R = 0", () => {
  const c = S.forma(2, 2, 1), q = S.forma(2, 2, 0);
  cerca(c.S, 1); cerca(c.R, 1); cerca(q.S, Math.SQRT1_2); cerca(q.R, 0);
});
test("muestra imposible (Sr > 1) detectada", () => assert.equal(S.desdeMuestra(600, 400, 250, 2.7).posible, false));
test("ejercicios: 3000 casos con solución física y comprobación correcta", () => {
  const r = azar(7);
  for (let i = 0; i < 3000; i++) {
    const a = S.ejercicioMuestra(r), b = S.ejercicioArena(r), c = S.ejercicioTerraplen(r);
    assert.ok(a.ok && a.posible && a.Sr > 0.2 && a.Sr < 1);
    assert.ok(b.ok && b.Dr > 0 && b.Dr < 1 && b.e > b.emin && b.e < b.emax);
    assert.ok(c.ok && c.SrT < 1 && c.VP > c.VT && c.Wag > 0);
  }
});
test("formato", () => { assert.equal(S.fmt(1234567.891, 1), "1.234.567,9"); assert.equal(S.tx(12345.6, 1), "12\\,345{,}6"); });
