import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/corte.js";
import * as P from "../ojs/compactacion.js";
import * as F from "../ojs/filtracion.js";
import { empuje, activa, pasiva } from "../ojs/empujes.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
test("T7: sin drenaje (φ = 0)", () => {
  cerca(C.sigma1Rotura(100, 50, 0), 200); cerca(C.aprovechamiento(200, 100, 50, 0), 1); cerca(activa(100, 30, 0), 40); cerca(pasiva(100, 30, 0), 160);
  const r = empuje({ H: 5, g: 20, c: 25, fi: 0 }); cerca(r.z0, 2.5); cerca(r.E, 0.5 * 50 * 2.5); cerca(r.y, 2.5 / 3);          // σh = γz − 2cu
  cerca(empuje({ H: 5, g: 20, c: 25, fi: 0 }, "pasivo").E, 0.5 * 20 * 25 + 2 * 25 * 5);
});
test("T7: empuje pasivo con agua", () => cerca(empuje({ H: 4, g: 18, gs: 20, fi: 30, zw: 0 }, "pasivo").T, 0.5 * 3 * 10.19 * 16 + 0.5 * 9.81 * 16));
test("T7: corte directo con datos propios", () => {
  const a = C.corteDirecto([[100, 68], [200, 121], [300, 177]]); cerca(a.c, 13); cerca(a.fi, 28.6, 1e-2); assert.ok(!a.forzada);
  const b = C.corteDirecto([[100, 50], [200, 110], [300, 175]]); assert.ok(b.forzada && b.c === 0 && b.cLibre < 0); cerca(b.m, (5000 + 22000 + 52500) / 140000);
});
test("T7: en el UU la presión de célula no cambia cu ni las tensiones efectivas", () => {
  const r = C.ensayoUU(100, 25, 0.7, [0, 100, 300]); for (const p of r.probetas) { cerca(p.s1 - p.s3, 2 * r.cu); cerca(p.s3 - p.u, r.s3e); cerca(p.s1 - p.u, r.s1e); }
  cerca(C.aprovechamiento(r.s1e, r.s3e, 0, 25), 1); cerca(r.probetas[2].u - r.probetas[1].u, 200); cerca(C.ensayoUU(200, 25, 0.7, [0]).cu, 2 * r.cu);
});
test("T3: Proctor con datos propios", () => {
  const f = [[12, 16.4], [14.5, 17.2], [17, 17.5], [19, 17.2], [21.5, 16.4]].map(([w, gd]) => ({ w, gd })), a = P.analizaProctor(f, 2.7); cerca(a.w, 16.8, 5e-3); cerca(a.gd, 17.46, 1e-3); assert.ok(a.dentro && a.imposibles === 0);
  assert.equal(P.analizaProctor([...f, { w: 25, gd: 17 }], 2.7).imposibles, 1); assert.ok(P.analizaProctor([1, 2, 3].map((w) => ({ w, gd: 15 + w * w })), 2.7).error); assert.ok(P.analizaProctor([f[0], f[0], f[1]], 2.7).error);
});
test("T3: el ejercicio de la arena nunca queda en el límite de redondeo", () => { for (let i = 0; i < 20000; i++) { const d = P.ejercicioArena(); assert.equal(d.ok, +d.gc.toFixed(1) >= d.exige); assert.notEqual(d.gc.toFixed(1), d.exige.toFixed(1)); } });
test("T6: línea de saturación de una presa", () => {
  for (const g of [{ H: 20, b: 6, m: 2.5, n: 2, h: 17 }, { H: 60, b: 3, m: 1.5, n: 1.8, h: 59.5 }, { H: 5, b: 15, m: 5, n: 5, h: 1 }]) {
    const p = F.presaSeccion(g); assert.ok(p.a > 0 && p.al < 30 && p.d < p.base); cerca(p.y(p.d), g.h, 1e-6); cerca(p.y(p.xa), p.ya); assert.ok(p.ya < g.h);
    const x = (p.xa + p.d) / 2, e = 1e-4; cerca(p.y(x) * (p.y(x + e) - p.y(x - e)) / (2 * e), p.f, 1e-5);                          // q = k·y·dy/dx en cualquier vertical
  }
});
