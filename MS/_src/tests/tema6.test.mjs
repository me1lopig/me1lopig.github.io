import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../ojs/filtracion.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
test("integral elíptica", () => { cerca(F.K(0), Math.PI / 2); cerca(F.K(Math.SQRT1_2), 1.8540746773013719); });
test("pantalla: casos conocidos", () => {
  cerca(F.pantalla(5, 10).f, 0.5);                                   // s = T/2: K = K′
  cerca(F.pantalla(1, 5000).salida, 1 / Math.PI, 1e-5);              // estrato muy profundo: i = H/(πs)
  assert.ok(F.pantalla(8, 10).f < F.pantalla(2, 10).f);
});
test("pantalla: la carga cumple Laplace y el contorno, y coincide con la red", () => {
  const p = F.pantalla(4, 10), h = 1e-2;
  for (const [x, y] of [[2, 3], [1, 6], [5, 8], [-3, 2], [0.5, 4.5]]) { const L = (p.carga(x + h, y) + p.carga(x - h, y) + p.carga(x, y + h) + p.carga(x, y - h) - 4 * p.carga(x, y)) / h / h; assert.ok(Math.abs(L) < 1e-4, "L " + L); }
  cerca(p.carga(3, 1e-9), 0, 1e-6); cerca(p.carga(-3, 1e-9), 1, 1e-6); cerca(p.carga(1e-9, 7), 0.5, 1e-6);
  cerca((p.carga(3, 10 - 1e-4) - p.carga(3, 10 - 2e-4)) / 1e-4, 0, 1e-3);
  for (const a of [-.8, -.3, .2, .7]) for (const b of [.2, .5, .9]) { const [x, y] = p.punto(a * p.Ka, b * p.Kb); assert.ok(y > 0 && y < 10 && x * a > 0); cerca(p.carga(x, y), .5 - a / 2, 1e-6); }
  cerca(p.carga(1e-4, 1e-3) / 1e-3, p.salida, 1e-3);                 // gradiente de salida junto a la pantalla
  let q = 0; const n = 4000; for (let i = 0; i < n; i++) { const y = 4 + 6 * ((i + .5) / n) ** 2, dy = 12 * (i + .5) / n / n; q += (p.carga(-1e-4, y) - p.carga(1e-4, y)) / 2e-4 * dy; } cerca(q, p.f, 5e-3);
});
test("red y bloque de Terzaghi", () => {
  const r = F.red(5, 12, 10, 4); assert.equal(r.eq.length, 9); assert.equal(r.co.length, 3); for (const l of [...r.eq, ...r.co]) { assert.ok(l.length > 60); for (const [, y] of l) assert.ok(y >= -1e-9 && y <= 12 + 1e-9); }
  const b = F.bloque(5, 12); assert.ok(b > .25 && b < .5, b);
});
test("estratos, columna y presa", () => {
  const e = F.equivalente([{ d: 1, k: 1e-4 }, { d: 1, k: 1e-6 }]); cerca(e.kh, 5.05e-5); cerca(e.kv, 2 / 1.01e6, 1e-12); assert.ok(e.kh > e.kv);
  const ic = F.gradienteCritico(20); cerca(F.columna(3, 20, 1, ic).se, 0, 1e-9); cerca(F.columna(3, 20, 1, 0).se, 3 * 10.19);
  const p = F.presa(10, 30, 25), r = 25 * Math.PI / 180; cerca(p.f, (100 - (p.a * Math.sin(r)) ** 2) / 2 / (30 - p.a * Math.cos(r)), 1e-9);      // Dupuit
});
test("ejercicios: 2000 casos", () => { const r = azar(4); for (let i = 0; i < 2000; i++) { const a = F.ejercicioPermeametro(r), b = F.ejercicioEstratos(r), c = F.ejercicioFondo(r), d = F.ejercicioRed(r); assert.ok(a.k > 1e-9 && a.k < 2e-3); assert.ok(b.kv <= b.kh * (1 + 1e-9)); assert.ok(c.ecte < c.emax && c.t >= 3); assert.equal(c.cte, c.e <= c.ecte + 1e-9); assert.ok(d.FS > .7 && d.h > 0); } });
