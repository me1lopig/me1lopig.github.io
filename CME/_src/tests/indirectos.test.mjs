// Pruebas de los métodos indirectos (tema 6) frente a soluciones independientes.
import test from "node:test";
import assert from "node:assert/strict";
import * as I from "../ojs/indirectos.js";
import { calcular, portico5 } from "../ojs/estructuras.js";
import { calcularCargas } from "../ojs/cargas.js";
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const iguales = (A, B, tol = 1e-9) => { const e = Math.max(...B.flat().map(Math.abs)); A.forEach((f, i) => f.forEach((x, j) => assert.ok(Math.abs(x - B[i][j]) <= tol * e, `[${i}][${j}] ${x} ≠ ${B[i][j]}`))); };
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, I4 = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => +(i === j)));
// Referencia: método directo con las barras casi inextensibles
const directo = ({ h, L, EI, r = 1, H = 0, q = 0, s = 0 }) => calcularCargas({ nudos: [[0, 0], [0, h], [L, h]], barras: [{ i: 1, j: 2, EA: 1e11, EI }, { i: 2, j: 3, EA: 1e11, EI: EI * r, acc: [{ t: "q", qy: -q }] }], apoyos: { 1: [1, 1, 1], 3: [0, 1, 0] }, cargas: { 2: [H, 0, 0] }, asientos: { 3: [0, -s, 0] } });
test("matrices elementales: a es la inversa de k, y las dos elecciones dan la misma energía", () => {
  iguales(I.inversa(I.kGiros(9000, 4)), I.aGiros(9000, 4)); iguales(I.inversa(I.kVoladizo(9000, 4)), I.aVoladizo(9000, 4));
  const L = 4, v = 0.01, t = -0.004, U = (k, d) => I.matvec(k, d).reduce((s, x, i) => s + x * d[i], 0); cerca(U(I.kVoladizo(9000, L), [v, t]), U(I.kGiros(9000, L), [-v / L, t - v / L]), 1e-12);
});
test("contragradiencia: αᵀb = bᵀα = I, y b es la inversa de αᵀ", () => { const a = I.cinematica(3, 5), b = I.estatica(3, 5); iguales(I.matmul(I.traspuesta(a), b), I4); iguales(I.matmul(I.traspuesta(b), a), I4); iguales(I.inversa(I.traspuesta(a)), b); });
test("matriz estática: columnas por equilibrio directo en la base y en la esquina", () => {
  const h = 3, L = 5, b = I.estatica(h, L); for (const [j, mb, me] of [[0, h, 0], [1, -1, 0], [2, -L, -L], [3, -1, -1]]) { cerca(b[0][j], mb); cerca(b[2][j], me); } for (let j = 0; j < 4; j++) cerca(b[1][j] + b[2][j], +(j === 1));   // nudo 2
});
test("la matriz de las diapositivas no cumple el equilibrio y la corregida sí", () => {
  const L = 4, h = 3, at = I.traspuesta(I.cinematica(h, L)), F = I.matvec(at, [0, 0, 1, -1]); assert.ok(Math.abs(F[1] - 1) < 1e-12 && Math.abs(F[3] + 1) < 1e-12);   // su tercera columna mete además un momento −1 en el extremo
  const G = I.matvec(at, [-1, 1, 0, 0]); [0, 1, 0, 0].forEach((x, i) => cerca(G[i], x));
});
test("método indirecto de la rigidez, frente al directo", () => {
  for (const o of [{ h: 3, L: 4, EI: 12600, H: 30 }, { h: 4, L: 6, EI: 20000, r: 2.5, H: -12, q: 18, s: 0.008 }]) { const a = I.rigidezIndirecta(o), d = directo(o), T = 1e-5; cerca(a.u[0], d.u[3], T, 1e-3); cerca(a.u[1], d.u[5], T, 1e-3); cerca(a.u[3], d.u[8], T, 1e-3); cerca(a.R, d.R[7], T, 10); cerca(a.P[0], d.B[0].Pl[2], T, 10); cerca(a.P[1], d.B[0].Pl[5], T, 10); cerca(a.P[2], d.B[1].Pl[2], T, 10); cerca(a.P[3], 0, 1e-6, 10); }
});
test("método indirecto de la flexibilidad: las tres hiperestáticas dan lo mismo que la rigidez", () => {
  const o = { h: 4, L: 6, EI: 20000, r: 2.5, H: -12, q: 18, s: 0.008 }, a = I.rigidezIndirecta(o); for (const m of I.HIPER) { const f = I.flexibilidadIndirecta(o, m); f.P.forEach((x, i) => cerca(x, a.P[i], 1e-9, 10)); f.u.forEach((x, i) => cerca(x, a.u[i], 1e-9, 1e-2)); cerca(f.R, a.R, 1e-9, 10); }
  const e = I.flexibilidadIndirecta({ H: 30 }); cerca(e.X, 540 / (208 / 3)); cerca(e.P[0], 765 / 13); cerca(e.P[1], 405 / 13); cerca(I.flexibilidadIndirecta({ q: 20 }, I.HIPER[1]).P0[0], 0, 1e-9); cerca(I.flexibilidadIndirecta({ q: 20 }, I.HIPER[2]).P0[1], 0, 1e-9);
});
test("pórtico de cinco nudos: los dos métodos dan los resultados del tema 3", () => {
  const c = I.cinco(), d = calcular(portico5()); [3, 4, 5, 6, 7, 8, 12, 13, 14].forEach((i, k) => cerca(c.u[k], d.u[i], 1e-9, 1e-4)); d.B.forEach((b, e) => [b.N, b.Pl[2], b.Pl[5]].forEach((x, r) => { cerca(c.Pr[3 * e + r], x, 1e-8, 10); cerca(c.P[3 * e + r], x, 1e-8, 10); })); d.R.slice(9, 12).forEach((x, i) => cerca(c.X[i], x, 1e-8, 10)); cerca(c.u0[0], d.u[3], 1e-9, 1e-4); cerca(c.u0[1], d.u[7], 1e-9, 1e-4);
  iguales(c.AHH, I.traspuesta(c.AHH)); assert.equal(c.AHH.length, 6); assert.equal(c.K.length, 9);
});
test("viga continua: las dos elecciones coinciden con el método directo, y su condicionamiento no", () => {
  for (const n of [2, 3, 6]) { const nudos = Array.from({ length: n + 1 }, (_, i) => [i, 0]), d = calcularCargas({ nudos, barras: nudos.slice(1).map((_, i) => ({ i: i + 1, j: i + 2, EA: 1e3, EI: 1, acc: [{ t: "q", qy: -1 }] })), apoyos: Object.fromEntries(nudos.map((_, i) => [i + 1, [+(i === 0), 1, 0]])) }), a = I.vigaContinua(n, "Momentos en los apoyos"), b = I.vigaContinua(n, "Reacciones"); cerca(a.M1, d.B[0].MJ, 1e-9); cerca(b.M1, d.B[0].MJ, 1e-8); if (n === 2) cerca(a.M1, -1 / 8); if (n === 6) assert.ok(a.cond < 3 && b.cond > 100); }
  const w = I.autovalores([[2, 1], [1, 2]]); cerca(w[0], 1); cerca(w[1], 3);
});
test("ejercicios: 300 variantes coherentes", () => { const g = azar(29); for (let i = 0; i < 300; i++) for (const f of [I.ejercicioEstatica, I.ejercicioRigidez, I.ejercicioFlexibilidad]) assert.ok(f(g).ok, f.name); });
