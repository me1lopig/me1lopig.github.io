// Pruebas del motor de líneas de rotura (Tema 6 de placas).
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../ojs/lineas-rotura.js";
import { ROTURA } from "../ojs/datos-rotura.js";
import { ejercicioRotura } from "../ojs/ejercicios-placas.js";

const tol = (a, b, t, m = "") => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} ≠ ${b}`);
function rngSemilla(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
const pes = (o) => R.pesimo(R.mecanismos({ a: 1, b: 1, mx: 1, my: 1, ...o })).qs;

test("casos clásicos: cuadrada apoyada y empotrada, rectangular de Johansen y banda larga", () => {
  tol(pes({}), 24, 1e-9); tol(pes({ neg: { x0: 1, xa: 1, y0: 1, yb: 1 } }), 48, 1e-9);
  for (const b of [1.2, 2, 4]) tol(pes({ b }), 24 / (Math.sqrt(3 + 1 / b ** 2) - 1 / b) ** 2, 1e-9);
  tol(pes({ b: 1e4 }), 8, 0.01, "viga"); tol(pes({ b: 1e4, neg: { x0: 1, xa: 1 } }), 16, 0.02, "viga biempotrada");
});

test("borde libre: el primer mecanismo es media losa apoyada del doble de fondo; el segundo solo puede bajar la carga", () => {
  for (const b of [0.5, 0.8, 1, 2]) { const u = pes({ b: 2 * b }); tol(R.mecanismos({ a: 1, b, mx: 1, my: 1, libre: true })[0].qs, u, 1e-9); assert.ok(pes({ b, libre: true }) <= u + 1e-9); }
});

test("fórmulas frente a trabajos virtuales integrados, en 120 losas al azar", () => {
  const g = rngSemilla(7), r = (u, v) => u + (v - u) * g();
  for (let i = 0; i < 120; i++) {
    const P = { a: r(1, 3), b: r(1, 3), mx: r(0.4, 2), my: r(0.4, 2), neg: { x0: r(0, 2), xa: r(0, 2), y0: r(0, 2), yb: r(0, 2) }, libre: i % 2 === 0 };
    for (const k of R.mecanismos(P)) {
      for (const s of [k.s, k.tope * r(0.2, 1)]) tol(R.trabajos(P, k.geom(s), 200).q / k.q(s), 1, 1e-3, k.nombre);
      for (let j = 1; j <= 100; j++) assert.ok(k.q((k.tope * j) / 100) >= k.qs - 1e-9, "mínimo");
    }
  }
});

test("afinidad: la losa ortótropa equivale a una isótropa con un lado dividido por √μ", () => {
  for (const mu of [0.3, 0.6, 1.5]) tol(pes({ b: 1.4, my: mu, neg: { x0: 1, y0: mu } }), pes({ b: 1.4 / Math.sqrt(mu), neg: { x0: 1, y0: 1 } }), 1e-9);
});

test("cota inferior: equilibrio, criterio de Johansen y siempre por debajo de la superior", () => {
  for (const b of [1, 1.5, 2, 4]) {
    const q = R.cotaInferior(1, b, 1); assert.ok(q <= pes({ b }) + 1e-9 && pes({ b }) / q < 1.016);
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
      const x = i / 10 - 0.5, y = (j / 10 - 0.5) * b, Mx = 1 - 4 * x * x, My = 1 - (4 * y * y) / b ** 2, T = (-4 * x * y) / b, c = (Mx + My) / 2, r = Math.hypot((Mx - My) / 2, T);
      assert.ok(c + r <= 1 + 1e-9 && c - r >= -1 - 1e-9);
    }
  }
  tol(R.cotaInferior(1, 1, 1), 24, 1e-12, "exacta");
});

test("polígonos, círculo y carga puntual", () => {
  tol(R.cargaPoligono(0.5, 1), 24, 1e-12); tol(R.puntualPiramide(4, 1), 8, 1e-12); tol(R.puntualPiramide(200, 1), 2 * Math.PI, 1e-3); tol(R.puntualPiramide(Infinity, 1), R.puntualAbanico(1, 0), 1e-12);
});

test("sección de losa: momento último y armadura son inversos", () => {
  const { As } = R.armadura(40, 0.17, 435, 16.7); tol(R.momentoUltimo(As, 0.17, 435, 16.7).m, 40, 1e-9); tol(As, 5.65, 0.01);
});

test("mecanismos automáticos: los giros se cierran en los nodos interiores", () => {
  for (const [k, L] of Object.entries(ROTURA)) {
    const n = {}; for (const [a, b, c, d, g] of L) { const l = Math.hypot(c - a, d - b), e = [(c - a) / l, (d - b) / l]; for (const [p, s] of [[[a, b], 1], [[c, d], -1]]) { const h = (n[p] ??= [0, 0]); h[0] += s * g * e[0]; h[1] += s * g * e[1]; } }
    for (const [p, h] of Object.entries(n)) { const [x, y] = p.split(",").map(Number); if (x > 0 && x < 1 && y > 0 && y < 1) assert.ok(Math.hypot(...h) < 0.06, `${k} ${p}: ${h}`); }
  }
});

test("ejercicio de la losa: 300 semillas comprobadas", () => {
  for (let s = 1; s <= 300; s++) { const e = ejercicioRotura(rngSemilla(s)); assert.ok(e.ok && e.xd < 0.25, `semilla ${s}: ${JSON.stringify(e)}`); }
});
