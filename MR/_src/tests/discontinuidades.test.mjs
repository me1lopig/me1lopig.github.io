// Pruebas del motor de cálculo del tema 2.  node --test MR/_src/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as D from "../ojs/discontinuidades.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
function azar(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

test("notación: 120/45 es N30E/45SE, como en las diapositivas", () => {
  const n = D.notacion({ db: 120, b: 45 }); assert.equal(n.clasica, "N30E/45SE"); assert.equal(n.vector, "120/45"); cerca(n.direccion, 30);
  assert.equal(D.notacion({ db: 60, b: 70 }).clasica, "N30W/70NE"); assert.equal(D.notacion({ db: 5, b: 5 }).vector, "005/05");
});
test("polo: perpendicular al plano y reversible", () => {
  for (const p of [{ db: 120, b: 45 }, { db: 300, b: 80 }, { db: 10, b: 15 }]) {
    const q = D.recta(D.polo(p)), n = D.normal(p); cerca(D.escalar(q, n), -1); cerca(D.dePolo(D.polo(p)).db, p.db); cerca(D.dePolo(D.polo(p)).b, p.b);
    cerca(D.escalar(n, D.recta({ t: p.db, p: p.b })), 0);
  }
});
test("proyección: centro, borde y conservación del área y del ángulo", () => {
  for (const a of [true, false]) { cerca(Math.hypot(...D.proyecta({ t: 30, p: 90 }, a)), 0); cerca(Math.hypot(...D.proyecta({ t: 30, p: 0 }, a)), 1); }
  // equiareal: el disco interior a la inmersión p ocupa la misma fracción que el casquete, 1 − sen p
  cerca(Math.hypot(...D.proyecta({ t: 0, p: 30 }, true)) ** 2, 0.5);
  // conforme: las ciclográficas son arcos de circunferencia de radio 1/cos β
  const c = D.ciclografica({ db: 90, b: 40 }, false), R = 1 / Math.cos((40 * Math.PI) / 180), x0 = Math.tan((40 * Math.PI) / 180);
  for (const [x, y] of c) cerca(Math.hypot(x + x0, y), R, 1e-9);
});
test("intersección: contenida en los dos planos; caso conocido", () => {
  const r = D.interseccion({ db: 135, b: 45 }, { db: 225, b: 45 }); cerca(r.t, 180); cerca(r.p, Math.atan(Math.SQRT1_2) * 180 / Math.PI);
  cerca(D.angulo({ db: 0, b: 90 }, { db: 90, b: 90 }), 90);
});
test("buzamiento aparente: real en la dirección de buzamiento y nulo en la dirección del plano", () => {
  cerca(D.buzamientoAparente({ db: 120, b: 45 }, 120), 45); cerca(D.buzamientoAparente({ db: 120, b: 45 }, 30), 0, 1e-9);
});
test("espaciado, Jv y volumen de bloque", () => {
  cerca(D.anguloLinea({ db: 90, b: 90 }, { t: 90, p: 0 }), 90); cerca(D.anguloLinea({ db: 90, b: 60 }, { t: 90, p: 0 }), 60);
  cerca(D.jv([0.5, 1, 2], 5), 4.5);
  const o = [{ db: 0, b: 90, s: 1 }, { db: 90, b: 90, s: 2 }, { db: 0, b: 0, s: 0.5 }]; cerca(D.volumenBloque(o), 1);
  // volumen exacto con las aristas: a_i = s_i (n_j × n_k) / det
  const f = [{ db: 135, b: 30, s: 0.5 }, { db: 300, b: 70, s: 0.8 }, { db: 215, b: 85, s: 1.2 }], n = f.map(D.normal), det = D.escalar(n[0], D.vectorial(n[1], n[2]));
  const ar = [0, 1, 2].map((i) => D.vectorial(n[(i + 1) % 3], n[(i + 2) % 3]).map((c) => (c * f[i].s) / det));
  cerca(Math.abs(D.escalar(ar[0], D.vectorial(ar[1], ar[2]))), D.volumenBloque(f));
  assert.equal(D.claseEspaciado(0.2), "moderadamente junto"); assert.equal(D.claseAbertura(0.05), "muy cerrada");
});
test("familia: recupera la orientación, también con polos a los dos lados de la red", () => {
  const r = azar(5);
  for (const p of [{ db: 120, b: 45 }, { db: 200, b: 89 }, { db: 30, b: 5 }]) { const m = D.familia(D.muestraFisher(p, 60, 800, r)); assert.ok(D.angulo(m, p) < 1.2, JSON.stringify(m)); assert.ok(Math.abs(m.K / 60 - 1) < 0.15); }
});
test("ley cúbica: e = 1 mm cada metro da 8,2e-4 m/s", () => { cerca(D.permeabilidadJuntas(1, 1), 8.175e-4, 1e-9); cerca(D.permeabilidadJuntas(2, 1) / D.permeabilidadJuntas(1, 1), 8); });
test("ejercicios: 3000 casos coherentes", () => {
  const r = azar(3); for (let i = 0; i < 3000; i++) assert.ok(D.ejercicioNotacion(r).ok && D.ejercicioInterseccion(r).ok && D.ejercicioBloque(r).ok);
});
