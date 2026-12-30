// Pruebas del motor de placas circulares con soluciones conocidas.
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/placas-circulares.js";
import { ejercicioTapa } from "../ojs/ejercicios-placas.js";

const tol = (a, b, t, m = "") => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} ≠ ${b}`);
const nu = 0.3, D = 5, a = 1.4, pi = Math.PI;

test("maciza con carga uniforme: fórmulas cerradas", () => {
  const e = C.axisimetrica({ a, D, nu, q: 3, ext: "empotrado" }), s = C.axisimetrica({ a, D, nu, q: 3 });
  for (const r of [0, 0.4, 1.1, a]) {
    tol(e.w(r), (3 * (a * a - r * r) ** 2) / (64 * D), 1e-12, "w emp"); tol(e.Mr(r), (3 / 16) * ((1 + nu) * a * a - (3 + nu) * r * r), 1e-11, "Mr emp");
    tol(e.Mt(r), (3 / 16) * ((1 + nu) * a * a - (1 + 3 * nu) * r * r), 1e-11, "Mt emp");
    tol(s.w(r), ((3 * (a * a - r * r)) / (64 * D)) * (((5 + nu) / (1 + nu)) * a * a - r * r), 1e-12, "w ap");
    tol(s.Mr(r), (3 / 16) * (3 + nu) * (a * a - r * r), 1e-11, "Mr ap"); tol(s.Mt(r), (3 / 16) * ((3 + nu) * a * a - (1 + 3 * nu) * r * r), 1e-11, "Mt ap");
  }
});

test("maciza con carga central P: fórmulas cerradas", () => {
  const e = C.axisimetrica({ a, D, nu, P: 2, ext: "empotrado" }), s = C.axisimetrica({ a, D, nu, P: 2 });
  tol(e.w(0), (2 * a * a) / (16 * pi * D), 1e-12, "w emp"); tol(s.w(0), ((3 + nu) * 2 * a * a) / (16 * pi * (1 + nu) * D), 1e-12, "w ap");
  for (const r of [0.2, 0.9]) {
    tol(e.Mr(r), (2 / (4 * pi)) * ((1 + nu) * Math.log(a / r) - 1), 1e-11); tol(e.Mt(r), (2 / (4 * pi)) * ((1 + nu) * Math.log(a / r) - nu), 1e-11);
    tol(s.Mr(r), (2 / (4 * pi)) * (1 + nu) * Math.log(a / r), 1e-11); tol(s.Mt(r), (2 / (4 * pi)) * ((1 + nu) * Math.log(a / r) + 1 - nu), 1e-11);
    tol(e.Qr(r), -2 / (2 * pi * r), 1e-12);
  }
});

test("momento de borde: flexión pura", () => {
  const m = C.axisimetrica({ a, D, nu, M: 4 });
  for (const r of [0, 0.7]) { tol(m.Mr(r), 4, 1e-11); tol(m.Mt(r), 4, 1e-11); tol(m.w(r), (4 * (a * a - r * r)) / (2 * D * (1 + nu)), 1e-12); }
});

test("coronas: condiciones de cada borde, equilibrio y ecuación diferencial", () => {
  const b = 0.5, e = 1e-4;
  for (const ext of ["apoyado", "empotrado", "libre"]) for (const int of ["libre", "apoyado", "empotrado", "rigido"]) {
    if (ext === "libre" && (int === "libre" || int === "rigido")) continue;          // sin apoyo
    const P = int === "libre" || int === "rigido" ? 2.5 : 0, c = C.axisimetrica({ a, b, D, nu, q: 3, P, ext, int }), n = `${ext}/${int}`;
    if (ext !== "libre") tol(c.w(a), 0, 1e-11, n); if (ext !== "empotrado") tol(c.Mr(a), 0, 1e-10, n); if (ext === "empotrado") tol(c.giro(a), 0, 1e-11, n); if (ext === "libre") tol(c.Qr(a), 0, 1e-10, n);
    if (int === "apoyado" || int === "empotrado") tol(c.w(b), 0, 1e-11, n); if (int === "libre" || int === "apoyado") tol(c.Mr(b), 0, 1e-10, n); if (int === "empotrado" || int === "rigido") tol(c.giro(b), 0, 1e-11, n);
    if (P) tol(-c.Qr(a) * 2 * pi * a, 3 * pi * (a * a - b * b) + P, 1e-9, n + " equilibrio");
    const r = 0.83, d = (f) => (f(r + e) - f(r - e)) / (2 * e);
    tol(d(c.Mr) + (c.Mr(r) - c.Mt(r)) / r, c.Qr(r), 1e-5, n + " momentos"); tol(d(c.Qr) + c.Qr(r) / r, -3, 1e-5, n + " cortante");
    tol(d(c.w), c.giro(r), 1e-6, n + " giro");
  }
});

test("orificio muy pequeño: duplica el momento circunferencial del centro", () => {
  for (const ext of ["apoyado", "empotrado"]) {
    const m = C.axisimetrica({ a: 1, D, nu, q: 1, ext }), o = C.axisimetrica({ a: 1, b: 1e-4, D, nu, q: 1, ext });
    tol(o.Mt(1e-4) / m.Mt(0), 2, 1e-4, ext); tol(o.w(0.5), m.w(0.5), 1e-6, ext);
  }
});

test("carga lineal: bilaplaciano, bordes y fórmulas de los momentos", () => {
  for (const borde of ["empotrado", "apoyado"]) {
    const f = C.cargaLineal({ a, D, nu, q1: 6, borde }), t = 0.7;
    tol(f.w(a, t), 0, 1e-12); tol(borde === "empotrado" ? f.giro(a, t) : f.Mr(a, t), 0, 1e-11, borde);
    // equilibrio en polares con diferencias finitas
    const e = 1e-4, r = 0.8, dr = (g) => (g(r + e, t) - g(r - e, t)) / (2 * e), dt = (g) => (g(r, t + e) - g(r, t - e)) / (2 * e);
    const Qr = (R, T) => (f.Mr(R + e, T) - f.Mr(R - e, T)) / (2 * e) + (f.Mrt(R, T + e) - f.Mrt(R, T - e)) / (2 * e * R) + (f.Mr(R, T) - f.Mt(R, T)) / R;
    const Qt = (R, T) => (f.Mrt(R + e, T) - f.Mrt(R - e, T)) / (2 * e) + (f.Mt(R, T + e) - f.Mt(R, T - e)) / (2 * e * R) + (2 * f.Mrt(R, T)) / R;
    tol(dr(Qr) + dt(Qt) / r + Qr(r, t) / r, (-6 * r * Math.cos(t)) / a, 1e-5, borde + " equilibrio");
  }
  const e = C.cargaLineal({ a, D, nu, q1: 6 }), s = C.cargaLineal({ a, D, nu, q1: 6, borde: "apoyado" }), r = 0.6;
  tol(e.w(r, 0), (6 * r * (a * a - r * r) ** 2) / (192 * a * D), 1e-12); tol(e.Mr(a, 0), (-6 * a * a) / 24, 1e-11);
  tol(s.w(r, 0), ((6 * r * (a * a - r * r)) / (192 * a * D * (3 + nu))) * ((7 + nu) * a * a - (3 + nu) * r * r), 1e-12);
  tol(s.Mr(r, 0), ((6 * r * (a * a - r * r)) / (48 * a)) * (5 + nu), 1e-11);
  tol(s.Mt(r, 0), ((6 * r) / (48 * a * (3 + nu))) * ((5 + nu) * (1 + 3 * nu) * a * a - (1 + 5 * nu) * (3 + nu) * r * r), 1e-11);
});

test("carga puntual excéntrica: caso central, borde empotrado y reciprocidad", () => {
  const c = C.axisimetrica({ a, D, nu, P: 2, ext: "empotrado" }), m0 = C.puntualExcentrica({ a, D, P: 2, xi: 0 });
  for (const r of [0, 0.5, 1.2]) tol(m0.w(r, 1), c.w(r), 1e-12);
  const m = C.puntualExcentrica({ a, D, P: 2, xi: 0.6 }), t = 0.9, e = 1e-4;
  tol(m.w(a, t), 0, 1e-13); tol((-D * (m.w(a, t) - 2 * m.w(a - e, t) + m.w(a - 2 * e, t))) / e ** 2, m.MrBorde(t), 1e-3, "Mr borde");
  tol(m.w(0, 0), c.w(0.6), 1e-12, "reciprocidad");
});

function rngSemilla(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
test("ejercicio de la tapa: 300 semillas comprobadas", () => {
  for (let s = 1; s <= 300; s++) { const e = ejercicioTapa(rngSemilla(s)); assert.ok(e.ok && e.sig > 25 && e.sig < 300, `semilla ${s}: ${e.sig}`); }
});
