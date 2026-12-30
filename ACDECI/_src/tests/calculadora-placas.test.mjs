// Pruebas de las calculadoras del prontuario de placas.
import test from "node:test";
import assert from "node:assert/strict";
import { placaRectangular, coeficientes, losaRotura } from "../ojs/calculadora-placas.js";
import { rigidez } from "../ojs/placas.js";

const rel = (a, b, t, m = "") => assert.ok(Math.abs(a / b - 1) <= t, `${m}: ${a} ≠ ${b}`);
const B = (x0, xa, y0, yb) => ({ x0, xa, y0, yb }), ap = "apoyado", em = "empotrado", li = "libre";

test("coeficientes frente a las tablas de Timoshenko (ν = 0,3)", () => {
  const casos = [[B(ap, ap, ap, ap), 1, [0.00406, 0.0479, 0.0479]], [B(ap, ap, ap, ap), 1.5, [0.00772, 0.0812, 0.0498]], [B(ap, ap, ap, ap), 2, [0.01013, 0.1017]],
    [B(em, em, em, em), 1, [0.00126, 0.0231, 0.0231, -0.0513, -0.0513]], [B(em, em, em, em), 1.5, [0.0022, 0.0368, 0.0203, -0.0757, -0.057]], [B(em, em, ap, ap), 1, [0.00192, 0.0332, null, -0.0697]], [B(ap, ap, ap, li), 1, [0.01286, 0.112]]];
  for (const [b, r, v] of casos) { const c = coeficientes(b, r, 0.3); v.forEach((x, i) => { if (x !== null && x !== undefined) rel(c[i], x, 0.012, `b/a = ${r}, ${i}`); }); }
});

test("giro de ejes: b/a y a/b dan la misma placa", () => {
  const u = coeficientes(B(ap, em, ap, ap), 2, 0.2), v = coeficientes(B(ap, ap, ap, em), 0.5, 0.2);
  rel(v[0] * 16, u[0], 0.012); rel(v[1] * 4, u[2], 0.012); rel(v[4] * 4, u[3], 0.012);
});

test("placa rectangular: unidades, tensiones y fuerzas de esquina", () => {
  const r = placaRectangular({ a: 2, b: 2, h: 0.02, E: 210, nu: 0.3, q: 5, bordes: B(ap, ap, ap, ap) }), D = rigidez(210e6, 0.02, 0.3);
  rel(r.wmax, (0.004062 * 5 * 16) / D, 3e-3); rel(r.Mx.max.v, 0.0479 * 20, 3e-3); rel(r.s1, (6 * 0.0479 * 20) / 0.02 ** 2 / 1000, 3e-3); rel(r.vm, (6 * Math.sqrt(3) * 0.0325 * 20) / 0.02 ** 2 / 1000, 0.01, "Von Mises, en la esquina"); r.R.forEach((v) => rel(v, 0.065 * 20, 0.01, "esquina")); assert.ok(r.error < 0.005);
  assert.equal(placaRectangular({ a: 2, b: 2, h: 0.02, E: 210, nu: 0.3, q: 5, bordes: B(ap, li, li, li) }), null);
  const s = placaRectangular({ a: 6, b: 4, h: 0.4, E: 30, nu: 0.2, P: 800, c: 0.4, k: 3e4, bordes: B(li, li, li, li) }); rel(s.terreno, 800, 1e-9);
});

test("losa de hormigón: isótropa apoyada y con bordes continuos", () => {
  const o = { a: 5, b: 5, Asx: 5.65, Asy: 5.65, Asn: 5.65, d: 0.17, fck: 25, fyk: 500 }, u = losaRotura({ ...o, bordes: B(ap, ap, ap, ap) }), v = losaRotura({ ...o, bordes: B(em, em, em, em) });
  rel(u.X.m, 39.95, 2e-3); rel(u.q, (24 * u.X.m) / 25, 1e-9); rel(v.q, 2 * u.q, 1e-9); rel(u.qd, u.q / 1.1, 1e-12);
});
