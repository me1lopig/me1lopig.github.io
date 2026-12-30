// Pruebas del motor del Tema 5: lecho elástico, Mindlin y diferencias finitas.
import test from "node:test";
import assert from "node:assert/strict";
import * as A from "../ojs/placas-ampliacion.js";
import { aumentoCortante } from "../ojs/placas.js";
import { ejercicioSolera } from "../ojs/ejercicios-placas.js";

const tol = (a, b, t, m = "") => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} ≠ ${b}`);
const todos = (t) => ({ x0: t, xa: t, y0: t, yb: t }), base = { a: 1, b: 1, D: 1, nu: 0.3 };

test("Bessel y Kelvin: valores tabulados", () => {
  tol(A.J0(1), 0.7651976866, 1e-7); tol(A.J0(10), -0.2459357645, 1e-7); tol(A.J1(1), 0.4400505857, 1e-7); tol(A.J1(10), 0.0434727462, 1e-7);
  tol(A.kei(0), -Math.PI / 4, 1e-12); tol(A.kei(1), -0.4949946365, 1e-8); tol(A.kei(3.91467), 0, 1e-5, "primer cero");
});

test("losa indefinida: carga puntual, Westergaard y equilibrio con el terreno", () => {
  const D = 4, k = 9, l = A.radioRigidez(D, k), g = A.losaIndefinida({ D, k, nu: 0.2, P: 5, c: 0.02 * l });
  tol(g.w(0), A.flechaPuntual(5, D, k), 2e-4);
  for (const x of [0.5, 1, 2, 4, 6]) tol(g.w(x * l), (-5 * l * l * A.kei(x)) / (2 * Math.PI * D), 2e-5, "kei");
  for (const c of [0.05, 0.1, 0.3]) { const M = A.losaIndefinida({ D, k, nu: 0.2, P: 5, c: c * l }).Mr(0); tol(A.momentoWestergaard(5, 0.2, c * l, l) / M, 1, 2e-3, "Westergaard"); }
  let R = 0; const n = 800, L = 16 * l, s = L / n; for (let i = 0; i < n; i++) { const r = (i + 0.5) * s; R += 2 * Math.PI * r * g.p(r) * s; } tol(R, 5, 5e-3, "reacción");
});

test("diferencias finitas: valores de referencia de placas cuadradas", () => {
  const r = (bordes, n = 32) => A.diferencias({ ...base, nx: n, ny: n, q: 1, bordes });
  const ap = r(todos("apoyado")); tol(ap.w[16][16], 0.0040624, 1e-5); tol(ap.Mx[16][16], 0.04789, 1e-4);
  const em = r(todos("empotrado")); tol(em.w[16][16], 0.001265, 2e-5); tol(em.Mx[16][16], 0.0229, 1e-4); tol(em.Mx[16][0], -0.0513, 3e-4);
  const li = r({ ...todos("apoyado"), yb: "libre" }); tol(li.w[32][16], 0.01286, 2e-5, "borde libre"); tol(li.Mx[32][16], 0.112, 4e-4);
});

test("diferencias finitas: convergencia de orden 2", () => {
  const e = [8, 16, 32].map((n) => A.diferencias({ ...base, nx: n, ny: n, q: 1, bordes: todos("empotrado") }).w[n / 2][n / 2]);
  tol((e[0] - e[1]) / (e[1] - e[2]), 4, 0.6);
});

test("diferencias finitas: molécula de 13 puntos en un nodo interior", () => {
  const n = 12, g = A.diferencias({ ...base, nx: n, ny: n, q: 1, bordes: { x0: "empotrado", xa: "libre", y0: "apoyado", yb: "empotrado" } }), w = g.w, i = 5, j = 6;
  const s = 20 * w[j][i] - 8 * (w[j][i + 1] + w[j][i - 1] + w[j + 1][i] + w[j - 1][i]) + 2 * (w[j + 1][i + 1] + w[j + 1][i - 1] + w[j - 1][i + 1] + w[j - 1][i - 1]) + w[j][i + 2] + w[j][i - 2] + w[j + 2][i] + w[j - 2][i];
  tol(s * n ** 4, 1, 1e-6);
});

test("diferencias finitas: las 81 combinaciones de bordes", () => {
  const T = ["apoyado", "empotrado", "libre"];
  for (const x0 of T) for (const xa of T) for (const y0 of T) for (const yb of T) {
    const l = [x0, xa, y0, yb], g = A.diferencias({ ...base, b: 1.3, nx: 10, ny: 13, q: 1, bordes: { x0, xa, y0, yb } });
    const inestable = !l.includes("empotrado") && l.filter((t) => t === "apoyado").length < 2;
    assert.equal(g === null, inestable, l.join()); if (g) assert.ok(g.w.flat().every(Number.isFinite) && Math.max(...g.w.flat()) > 0);
  }
});

test("lecho elástico: placa apoyada (Navier), losa libre con carga uniforme y equilibrio", () => {
  tol(A.diferencias({ ...base, nx: 32, ny: 32, q: 1, k: 500, bordes: todos("apoyado") }).w[16][16], A.navierLecho(1, 1, 1, 500, 1, 0.5, 0.5), 5e-6);
  const u = A.diferencias({ a: 3, b: 2, nx: 12, ny: 8, D: 5, nu: 0.2, k: 10, q: 7, bordes: todos("libre") });
  for (const v of u.w.flat()) tol(v, 0.7, 1e-10); for (const v of u.Mx.flat()) tol(v, 0, 1e-9, "sin momentos");
  const o = { a: 6, b: 4, nx: 24, ny: 16, D: 2e4, nu: 0.2, k: 2e4, q: 5, cargas: [{ x: 0.7, y: 0.9, P: 300, u: 0.4, v: 0.4 }, { x: 5, y: 3, P: 500, u: 0.4, v: 0.4 }], bordes: todos("libre") };
  const g = A.diferencias(o), d = A.diferencias({ ...o, D: 5e3, q: 0, despegue: true });
  tol(g.reaccionTerreno, g.cargaTotal, 1e-6); tol(d.reaccionTerreno, d.cargaTotal, 1e-6); assert.ok(d.p.flat().every((v) => v >= 0), "sin tracciones");
});

test("lecho elástico: losa grande igual que la indefinida y losa rígida igual que N/A ± M/W", () => {
  const g = A.diferencias({ a: 16, b: 16, nx: 64, ny: 64, D: 1, nu: 0.15, k: 1, cargas: [{ x: 8, y: 8, P: 1, u: 0.5, v: 0.5 }], bordes: todos("libre") });
  tol(g.w[32][32], A.losaIndefinida({ D: 1, k: 1, nu: 0.15, P: 1, c: 0.5 / Math.sqrt(Math.PI) }).w(0), 5e-4);
  const cargas = [{ x: 1, y: 1.2, P: 10 }], r = A.diferencias({ a: 3, b: 2, nx: 40, ny: 40, D: 1e5, nu: 0.2, k: 1, cargas, bordes: todos("libre") }), p = A.losaRigida(3, 2, 0, cargas);
  // la malla integra los momentos de segundo orden con un error relativo 2/n²
  for (const [i, j] of [[0, 0], [40, 0], [0, 40], [40, 40]]) tol(r.p[j][i], p((3 * i) / 40, j / 20), 0.006);
});

test("Mindlin: relación con Kirchhoff", () => {
  for (const t of [0.02, 0.1, 0.2]) {
    const g = A.gruesa("cuadrada", t, 0.3, 5 / 6, 199); tol(g.M(0) / g.K(0) - 1, aumentoCortante(t), 1e-4);
    for (const f of ["apoyada", "empotrada"]) { const c = A.gruesa(f, t, 0.3); tol(c.M(0) - c.K(0), t ** 2 / (4 * 5 * 0.7), 1e-12, f); }
  }
  tol(A.gruesa("cuadrada", 0.1, 0.3).M(0), 0.00427, 5e-6, "a/h = 10");
});

function rngSemilla(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
test("ejercicio de la solera: 100 semillas comprobadas", () => {
  for (let s = 1; s <= 100; s++) { const e = ejercicioSolera(rngSemilla(s)); assert.ok(e.ok && e.sig > 0.1 && e.sig < 8, `semilla ${s}: ${e.sig}`); }
});
