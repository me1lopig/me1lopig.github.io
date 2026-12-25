// Pruebas del motor de cálculo del tema 7.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../ojs/macizo.js";
import { hoek, equivalente } from "../ojs/rotura.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("GSI = 100 y D = 0: se recupera el criterio de la matriz", () => {
  const m = M.macizo({ sci: 120, mi: 28, gsi: 100 }), h = hoek(120, 28); cerca(m.mb, 28); cerca(m.s, 1); cerca(m.a, 0.5); for (const s of [0, 5, 30]) cerca(m.s1(s), h.s1(s)); cerca(m.sc, 120);
  const e = M.coulombEq(m, 30), f = equivalente(120, 28, 30); cerca(e.c, f.c); cerca(e.fi, f.fi);
});
test("ejemplo de Hoek, Carranza-Torres y Corkum (2002): túnel de 100 m sin alterar y talud de 100 m alterado", () => {
  const f = (D, obra) => { const m = M.macizo({ sci: 50, mi: 10, gsi: 45, D }); return M.coulombEq(m, M.s3max(obra, m.cm, 2.7)); };
  const t = f(0, "túnel"), u = f(1, "talud"); assert.ok(Math.abs(t.fi - 47.16) < 0.01 && Math.abs(t.c - 0.58) < 0.005, `${t.fi} ${t.c}`); assert.ok(Math.abs(u.fi - 27.61) < 0.02 && Math.abs(u.c - 0.35) < 0.005, `${u.fi} ${u.c}`);
});
test("constantes publicadas por Hoek: gneis de Río Grande y esquisto de Nathpa Jhakri", () => {
  const a = M.constantes({ mi: 28, gsi: 75 }); cerca(a.mb, 11.46, 2e-3); cerca(a.s, 0.062, 5e-3); cerca(a.a, 0.501, 1e-3);
  const b = M.constantes({ mi: 15, gsi: 65 }); cerca(b.mb, 4.3, 2e-3); cerca(b.s, 0.02, 0.03);
});
test("tracción y compresión simple del macizo", () => { const m = M.macizo({ sci: 80, mi: 12, gsi: 50, D: 0.5 }); cerca(m.s1(0), m.sc); cerca(m.s1(-m.st), -m.st, 1e-6); });
test("resistencia global: es la compresión simple de la recta equivalente hasta σci/4", () => {
  for (const d of [{ sci: 100, mi: 20, gsi: 60 }, { sci: 50, mi: 10, gsi: 35, D: 0.7 }]) { const m = M.macizo(d); cerca(M.coulombEq(m, d.sci / 4).sc, m.cm, 1e-9); }
});
test("recta equivalente: iguala las áreas", () => {
  const m = M.macizo({ sci: 100, mi: 20, gsi: 60 }), s = M.s3max("túnel", m.cm, 5.4), e = M.coulombEq(m, s), n = 40000, a = -m.st; let A = 0, B = 0;
  for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * (s - a)) / n; A += m.s1(x) - x; B += e.s1(x) - x; } cerca(B / A, 1, 0.02);
});
test("σ3max: crece con la profundidad", () => { assert.ok(M.s3max("túnel", 20, 8) > M.s3max("túnel", 20, 2)); cerca(M.s3max("talud", 10, 10), 7.2); });
test("módulo: límites, efecto de D y ejemplos", () => {
  cerca(M.eHD(50, 60), 26); assert.ok(M.eHD(50, 100) > 48 && M.eHD(50, 100) < 51 && M.eHD(50, 0) < 1.5); assert.ok(M.eHD(50, 60, 1) < M.eHD(50, 60, 0) / 2);
  cerca(M.eSimple(75), 50); cerca(M.e2002(100, 50), 10); cerca(M.e2002(25, 50), 5); cerca(M.e2002(200, 50), 10);
});
test("ejercicios aleatorios coherentes", () => {
  const r = azar(3); for (let k = 0; k < 400; k++) { const a = M.ejercicioMacizo(r); assert.ok(a.r > a.s3 && a.r < a.sci * 6); const b = M.ejercicioEquivalente(r); assert.ok(b.fi > 10 && b.fi < 75 && b.c > 0 && b.s3m > 0); const c = M.ejercicioModulo(r); assert.ok(c.E > 0 && c.E < c.Ei * 1.02); }
});
