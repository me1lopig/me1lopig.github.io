// Pruebas del motor de cálculo del tema 3.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../ojs/rotura.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("Mohr-Coulomb: c = 20, φ = 45", () => {
  const m = R.coulomb(20, 45); cerca(m.N, 3 + 2 * Math.SQRT2); cerca(m.sc, 40 * (1 + Math.SQRT2)); cerca(m.st, 40 * (Math.SQRT2 - 1)); cerca(m.theta, 67.5);
  cerca(m.s1(-m.st), 0, 1e-9);                                    // con σ1 = 0 rompe a tracción
  const p = R.enPlano(m.s1(10), 10, m.theta); cerca(p.tau, m.tau(p.sn));
  for (const s3 of [0, 5, 30]) cerca(R.s1Theta(20, 45, s3, 67.5), m.s1(s3));
  // cualquier otro plano aguanta más
  for (const b of [40, 55, 80]) { const q = R.enPlano(m.s1(10), 10, b); assert.ok(q.tau < m.tau(q.sn)); }
});
test("Hoek-Brown: compresión simple, tracción y forma adimensional", () => {
  const h = R.hoek(100, 20); cerca(h.s1(0), 100); cerca(h.s1(-h.st), 0, 1e-9); cerca(h.st, 100 / 20, 0.01); cerca(R.hoek(1, 20).s1(0.3) * 100, h.s1(30));
});
test("envolvente: tangente a los círculos y continua", () => {
  const h = R.hoek(120, 25);
  for (const s3 of [0, 5, 20, 50]) { const { sn, tau } = h.envolvente(s3), c = (h.s1(s3) + s3) / 2, r = (h.s1(s3) - s3) / 2; cerca(Math.hypot(sn - c, tau), r);
    const e = 1e-4, a = h.envolvente(s3 - e), b = h.envolvente(s3 + e); cerca((b.tau - a.tau) / (b.sn - a.sn), Math.tan(h.tangente(s3).fi * Math.PI / 180), 1e-5); }
  assert.ok(h.tangente(0).fi > h.tangente(40).fi && h.tangente(0).c < h.tangente(40).c);
});
test("límite de Mogi: σ1 = 3,4 σ3", () => { const s = R.s3Mogi(15, 90); cerca(R.hoek(90, 15).s1(s), 3.4 * s); });
test("c y φ equivalentes: igualan el área bajo las dos curvas", () => {
  for (const [sci, mi, k] of [[100, 10, 0.25], [150, 30, 0.1], [50, 7, 0.4]]) {
    const h = R.hoek(sci, mi), e = R.equivalente(sci, mi, k * sci), m = R.coulomb(e.c, e.fi), a = -sci / mi, b = k * sci, n = 20000; let A = 0, B = 0;
    for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * (b - a)) / n; A += h.s1(x); B += m.s1(x); }
    cerca(B / A, 1, 5e-3);
  }
});
test("ajustes: recuperan los parámetros con datos exactos", () => {
  const h = R.hoek(120, 28), s = [0, 5, 10, 20, 40], a = R.ajusteHoek(s.map((s3) => ({ s3, s1: h.s1(s3) }))); cerca(a.sci, 120); cerca(a.mi, 28); cerca(a.r2, 1);
  const m = R.coulomb(25, 40), b = R.ajusteCoulomb(s.map((s3) => ({ s3, s1: m.s1(s3) }))); cerca(b.c, 25); cerca(b.fi, 40);
});
test("plano débil: mínimo en 45 + φ/2 y coherente con el criterio en el plano", () => {
  const f = (b) => R.s1Debil(5, 30, 10, b); assert.ok(f(60) < f(58) && f(60) < f(62)); cerca(f(60), R.coulomb(5, 30).s1(10));
  for (const b of [40, 60, 75]) { const p = R.enPlano(f(b), 10, b); cerca(p.tau, 5 + p.sn * Math.tan(Math.PI / 6)); }
  assert.equal(f(20), Infinity); assert.equal(R.anisotropa({ c: 30, fi: 40, cj: 5, fj: 30 }, 10, 5).porPlano, false);
});
test("ejercicios: 3000 casos coherentes", () => { const r = azar(9); for (let i = 0; i < 3000; i++) assert.ok(R.ejercicioEstado(r).ok && R.ejercicioDos(r).ok && R.ejercicioHoek(r).ok); });
