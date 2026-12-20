import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../ojs/corte.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test("Mohr-Coulomb: el plano de rotura a 45 + φ/2 cumple Coulomb", () => {
  for (const c of [0, 15]) for (const fi of [0, 20, 35]) for (const s3 of [50, 200]) {
    if (c === 0 && fi === 0) continue;   // sin resistencia no hay círculo
    const s1 = R.sigma1Rotura(s3, c, fi), p = R.enPlano(s1, s3, 45 + fi / 2);
    cerca(p.t, R.coulomb(p.s, c, fi)); cerca(R.aprovechamiento(s1, s3, c, fi), 1);
  }
});
test("ajustes: recuperan c y φ exactos", () => {
  const a = R.ajusteCorte([100, 200, 300].map((s) => [s, R.coulomb(s, 12, 28)])); cerca(a.c, 12); cerca(a.fi, 28); cerca(a.r2, 1);
  const d = R.dosCirculos([50, R.sigma1Rotura(50, 10, 25)], [200, R.sigma1Rotura(200, 10, 25)]); cerca(d.c, 10); cerca(d.fi, 25);
});
test("triaxial CU: círculo efectivo en rotura y mismo radio", () => {
  for (const A of [-0.2, 0, 0.5, 1]) { const t = R.triaxialCU(200, 5, 25, A); cerca(t.s1e, R.sigma1Rotura(t.s3e, 5, 25)); cerca(t.s1 - 200, t.s1e - t.s3e); }
});
test("ejercicios: 3000 casos coherentes", () => {
  const r = azar(11);
  for (let i = 0; i < 3000; i++) {
    const b = R.ejercicioCorte(r), c = R.ejercicioTriaxial(r), d = R.ejercicioCU(r);
    assert.ok(b.c >= 0 && b.fi > 18 && b.fi < 42 && b.r2 > 0.98); assert.ok(c.ok && c.c > 0);
    assert.ok(d.s3e > 0 && d.fi > 19 && d.fi < 33 && d.A > 0.55 && d.A < 1.05); cerca(R.aprovechamiento(d.s1e, d.s3e, 0, d.fi), 1);
  }
});
