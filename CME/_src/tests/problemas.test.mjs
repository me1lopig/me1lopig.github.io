// Problemas del tema 8: los resultados de CALFEM que cita la página, con el programa del tema 7 (otro código y otro lenguaje).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as P from "../ojs/programa.js";
import { PROBLEMAS, enlace, objeto } from "./problemas8.mjs";
const lee = (r) => readFileSync(new URL(r, import.meta.url), "utf8"), q = lee("../tema8.qmd");
const cerca = (a, b, tol = 0.006) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`), calc = (d) => { const v = objeto(d), e = P.errorDatos(v); assert.equal(e, null); const r = P.calcula(P.desdePanel(v)); P.comprueba(r).forEach((x) => cerca(x, 0, 1e-6)); return r; };
const M = (r, b, x) => P.leyes(r.B[b - 1], x * r.B[b - 1].L).M, N = (r, b, x = 0) => P.leyes(r.B[b - 1], x * r.B[b - 1].L).N, u = (r, k, i) => 1000 * r.u[3 * k - 3 + i], R = (r, k, i) => r.R[3 * k - 3 + i], ext = (r, b, s) => s * Math.max(...P.curva(r.B[b - 1], 400).map((p) => s * p.M));
const con = (n, o) => calc({ ...PROBLEMAS[n], ...o });
test("1 a 4: vigas y celosía", () => {
  let r = calc(PROBLEMAS[1]); cerca(R(r, 1, 2), 81.47); cerca(R(r, 2, 1), 122.27); cerca(R(r, 3, 1), 127.99); cerca(M(r, 2, 0), -53.05); cerca(M(r, 3, 0), -78); cerca(u(r, 2, 2), 0.585); cerca(u(r, 3, 2), -1.013); cerca(u(r, 4, 1), -3.84); cerca(ext(r, 1, 1), 41.2, 0.05); cerca(ext(r, 2, 1), 10, 0.05);
  r = calc(PROBLEMAS[2]); cerca(M(r, 1, 1), 133.39); cerca(M(r, 2, 1), -53.22); r = con(2, { asi: [] }); cerca(M(r, 1, 1), 111.25); cerca(M(r, 2, 1), -97.5); r = con(2, { cargas: [], rep: [] }); cerca(M(r, 2, 1), 44.28); cerca(R(r, 3, 1), -12.92);
  r = calc(PROBLEMAS[3]); cerca(R(r, 1, 2), 300); cerca(R(r, 3, 1), 45); cerca(u(r, 2, 1), -42.15); cerca(u(r, 2, 2), -15.22);
  const N5 = (r) => [1, 2, 3, 4, 5].map((b) => N(r, b)); N5(calc(PROBLEMAS["4n"])).forEach((x, i) => cerca(x, [-28.44, 24.89, 18.67, -31.11, 35.56][i])); N5(con(4, { cargas: [] })).forEach((x, i) => cerca(x, [29.87, 29.87, 22.4, -37.33, -37.33][i])); N5(calc(PROBLEMAS[4])).forEach((x, i) => cerca(x, [1.42, 54.76, 41.07, -68.44, -1.78][i], 0.011));
});
test("5 a 7: pórticos con cargas", () => {
  let r = calc(PROBLEMAS[5]); cerca(u(r, 2, 0), 8.901, 1e-3); cerca(R(r, 1, 2), 33.36); cerca(R(r, 4, 1), 128.91); cerca(M(r, 2, 0), 26.81); cerca(M(r, 2, 1), -26.68);
  r = con(6, { rep: [[2, 0, -18]] }); cerca(R(r, 1, 0), 8.76); cerca(M(r, 2, 0), -43.79); cerca(ext(r, 2, 1), 100.2, 0.05); r = con(6, { rep: [[1, 4, 0]] }); cerca(R(r, 1, 1), -6.25); cerca(M(r, 2, 0), 21.62); cerca(M(r, 2, 1), -28.38); cerca(u(r, 2, 0), 18.79); r = calc(PROBLEMAS[6]); cerca(M(r, 2, 1), -72.17); cerca(ext(r, 2, 1), 97.91, 0.01);
  r = calc(PROBLEMAS["7r"]); cerca(R(r, 3, 1), 28.46); cerca(M(r, 1, 1), 46.15); cerca(ext(r, 1, 1), 49.73, 0.02); cerca(u(r, 2, 1), -16.24); r = calc(PROBLEMAS[7]); cerca(R(r, 1, 0), 52.97); cerca(M(r, 1, 1), -14.97); cerca(ext(r, 1, 1), 13.2, 0.05);
});
test("8 a 10: temperatura, movimientos de un apoyo y apoyo no concordante", () => {
  let r = con(8, { rep2: [[2, 30, 0]] }); cerca(M(r, 1, 0), 10.91); cerca(M(r, 2, 0), -5.95); cerca(u(r, 3, 0), 1.79); r = con(8, { rep2: [[2, 0, 20 / 0.45]] }); cerca(M(r, 1, 0), -11.68); cerca(M(r, 2, 0.5), 23.56); r = con(8, { rep2: [[2, 30, 0]], apoyos: [[1, 1, 1, 0], [4, 1, 1, 0]] }); cerca(M(r, 2, 0), -3.54);
  const d = P.desdePanel(objeto(PROBLEMAS[9])), g = (a) => P.calcula({ ...d, asientos: [[4, ...a]] }); r = g([0, -0.012, 0]); cerca(M(r, 1, 0), -5.33); r = g([0.005, 0, 0]); cerca(M(r, 1, 0), -7.87); r = g([0, 0, -0.002]); cerca(M(r, 3, 0), 12.83); cerca(M(r, 1, 0), -7.5); r = g([0.005, -0.012, -0.002]); cerca(M(r, 1, 0), -20.71); cerca(M(r, 3, 0), 15.37);
  r = calc(PROBLEMAS[10]); cerca(-N(r, 4), 65.16); cerca(R(r, 1, 2), -5.68); cerca(R(r, 1, 0), 7.29); cerca(M(r, 2, 1), -66.86); cerca(ext(r, 2, 1), 37.28, 0.02); const a = Math.PI / 9; cerca(u(r, 4, 0) * Math.cos(a) + u(r, 4, 1) * Math.sin(a), -8.971, 2e-3);
});
test("11: viga de cimentación, con 201 muelles", () => {
  const n = 200, dx = 0.05, k = 36000, nudos = Array.from({ length: n + 1 }, (_, i) => [i * dx, 0]), r = P.calcula({ nudos, barras: nudos.slice(1).map((_, i) => [i + 1, i + 2, 30e6 * 0.72, 648000, 0, 0]), apoyos: [[1, 1, 0, 0]], cargas: [[11, 0, -350, 0], [101, 0, -600, 0], [191, 0, -350, 0]], muelles: nudos.map((_, i) => [i + 1, 0, k * dx * (i % n ? 1 : 0.5), 0]) }), m = r.B.map((b) => P.leyes(b, 0).M), p = nudos.map((_, i) => -30e3 * r.u[3 * i + 1]);
  cerca(Math.max(...m), 172.43, 0.05); cerca(Math.min(...m), -217.98, 0.05); cerca(u(r, 101, 1), -3.239, 2e-3); cerca(Math.max(...p), 147, 0.1); cerca(Math.min(...p), 94.8, 0.1);
});
test("12: acciones y combinaciones", () => {
  const h = (a) => con(12, { cargas: [], rep: [], ...a }), v = (w) => [[5, 0, -w], [6, 0, -w]], V = (f) => [[3, 14 * f, 0, 0], [5, 8 * f, 0, 0]]; let r = h({ rep: v(22) }); cerca(N(r, 2), -132); r = h({ cargas: V(1) }); cerca(u(r, 6, 0), 6.08); cerca(N(r, 1), 10.7, 0.05);
  r = h({ rep: v(1.35 * 22 + 1.5 * 12), cargas: V(0.9) }); cerca(M(r, 5, 1), -144.8, 0.05); cerca(Math.max(...[1, 2, 3, 4].flatMap((b) => [Math.abs(M(r, b, 0)), Math.abs(M(r, b, 1))])), 115.2, 0.05); r = calc(PROBLEMAS[12]); cerca(M(r, 5, 1), -144.2, 0.05); cerca(u(r, 6, 0), 9.02); r = h({ rep: v(1.35 * 22 + 1.05 * 12), mas: true, rep2: [[5, 37.5, 0], [6, 37.5, 0]] }); cerca(Math.max(...[5, 6].flatMap((b) => ext(r, b, 1))), 96.6, 0.06);
});
test("problemas propuestos", () => {
  let r = calc(PROBLEMAS.p1); cerca(M(r, 1, 1), -65); cerca(R(r, 2, 1), 141.67); r = calc(PROBLEMAS.p2); cerca(R(r, 1, 2), 80); cerca(u(r, 2, 1), -9.37); r = calc(PROBLEMAS.p3); cerca(u(r, 2, 0), 36.56); cerca(M(r, 2, 0), 60, 0.05); r = calc(PROBLEMAS.p4); cerca(M(r, 1, 0), 10.91); cerca(M(r, 2, 0), -5.95); cerca(u(r, 2, 1), 1.44);
  r = calc(PROBLEMAS.p5); cerca(R(r, 1, 2), 51.71); cerca(-N(r, 4), 55.38); cerca(u(r, 4, 0), 21.26); r = calc(PROBLEMAS.p6); cerca(u(r, 6, 0), 18.82); cerca(u(r, 4, 0), 15.2, 0.05);
});
test("tema8.qmd muestra el código de python/ y sus enlaces abren cada problema en la calculadora", () => {
  const fs = readdirSync(new URL("../python/", import.meta.url)).filter((f) => /^(t8_\d\d_\w+|cme_calfem)\.py$/.test(f)); assert.equal(fs.length, 17);
  for (const f of fs) for (const p of lee("../python/" + f).split(/^# %% \w+\n/m).slice(1)) assert.ok(q.includes(p.trim()), f);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) assert.ok(q.includes(enlace(n)), `enlace del problema ${n}`);
});
