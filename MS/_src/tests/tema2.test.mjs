import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/clasificacion.js";
import * as R from "../ojs/corte.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test("interpolación logarítmica y coeficientes", () => {
  cerca(C.tamano([[0.1, 0], [10, 100]], 50), 1); assert.equal(C.tamano([[0.1, 20], [10, 100]], 10), null);
  const k = C.coeficientes(0.1, 0.4, 1.6); cerca(k.Cu, 16); cerca(k.Cc, 1);
});
test("pasa es la inversa de tamano", () => { const c = C.SUELOS["B · Grava arenosa bien graduada"].curva; for (const q of [10, 30, 60]) cerca(C.pasa(c, C.tamano(c, q)), q); });
test("carta de Casagrande", () => {
  for (const [LL, IP, s] of [[40, 20, "CL"], [40, 10, "ML"], [60, 35, "CH"], [60, 20, "MH"], [22, 5, "CL-ML"], [20, 2, "ML"], [50, 21.9, "CH"], [25, 7, "CL-ML"]]) assert.equal(C.carta(LL, IP), s);
});
test("SUCS: casos de cada rama", () => {
  const b = { Cu: 8, Cc: 1.5, LL: 30, IP: 12 };
  assert.equal(C.sucs({ ...b, p4: 40, p200: 3 }), "GW"); assert.equal(C.sucs({ ...b, p4: 40, p200: 3, Cc: 4 }), "GP");
  assert.equal(C.sucs({ ...b, p4: 90, p200: 3 }), "SW"); assert.equal(C.sucs({ ...b, p4: 90, p200: 3, Cu: 5 }), "SP");
  assert.equal(C.sucs({ ...b, p4: 40, p200: 20 }), "GC"); assert.equal(C.sucs({ ...b, p4: 90, p200: 20, IP: 2 }), "SM");
  assert.equal(C.sucs({ ...b, p4: 90, p200: 20, LL: 22, IP: 5 }), "SC-SM"); assert.equal(C.sucs({ ...b, p4: 90, p200: 8 }), "SW-SC");
  assert.equal(C.sucs({ ...b, p4: 40, p200: 8, Cu: 2, IP: 2 }), "GP-GM"); assert.equal(C.sucs({ ...b, p4: 99, p200: 80 }), "CL");
});
test("AASHTO: un caso de cada grupo e índice de grupo", () => {
  const f = (p10, p40, p200, LL, IP, np) => C.aashto({ p10, p40, p200, LL, IP, np }).grupo;
  assert.deepEqual([f(40, 25, 10, 20, 4), f(80, 45, 20, 20, 4), f(100, 80, 5, 0, 0, true), f(80, 60, 30, 35, 8), f(80, 60, 30, 45, 8), f(80, 60, 30, 35, 15), f(80, 60, 30, 45, 15),
    f(95, 90, 60, 35, 8), f(95, 90, 60, 45, 8), f(95, 90, 60, 38, 18), f(95, 90, 60, 60, 25), f(95, 90, 60, 50, 30)],
    ["A-1-a", "A-1-b", "A-3", "A-2-4", "A-2-5", "A-2-6", "A-2-7", "A-4", "A-5", "A-6", "A-7-5", "A-7-6"]);
  assert.equal(C.indiceGrupo(80, 55, 30), 25);   // 45·0,275 + 0,65·20 = 12,375 + 13
  assert.equal(C.indiceGrupo(20, 30, 5), 0);
});
test("índices: IC + IF = 1", () => { const i = C.indices(30, 50, 20); cerca(i.IC + i.IF, 1); cerca(i.IF, 1 / 3); });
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
    const a = C.ejercicioSucs(r), b = R.ejercicioCorte(r), c = R.ejercicioTriaxial(r);
    assert.ok(a.simbolo && a.D10 < a.D30 && a.D30 < a.D60 && a.p200 <= a.p40 && a.p40 <= a.p10 && a.p10 <= a.p4);
    if (a.tipo === 0) assert.ok(/^[CM]/.test(a.simbolo)); if (a.tipo === 1) assert.ok(/^[GS][WP]$/.test(a.simbolo));
    assert.ok(b.c >= 0 && b.fi > 18 && b.fi < 42 && b.r2 > 0.98); assert.ok(c.ok && c.c > 0);
  }
});
