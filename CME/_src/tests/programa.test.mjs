// Pruebas del programa del tema 7 y de la calculadora frente a los motores de los temas anteriores.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../ojs/programa.js";
import { calcularCargas, portico5q, leyes as leyes4 } from "../ojs/cargas.js";
import { calcularT, portico5r } from "../ojs/tecnicas.js";
import { rigidezIndirecta } from "../ojs/indirectos.js";
import { conValores, evaluar, iniciales, tabla, numero, casilla } from "../ojs/controles.js";
const cerca = (a, b, tol = 1e-9, esc = 1) => assert.ok(Math.abs(a - b) <= tol * Math.max(esc, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, EA = 1.68e6, EI = 12600;
const X5 = [[0, 0], [0, 3], [4, 6], [4, 0], [4, 3]], B5 = (rot = {}) => [[1, 2], [2, 3], [5, 2], [5, 3], [5, 4]].map((b, k) => [...b, EA, EI, ...(rot[k] ?? [0, 0])]), A5 = [[1, 1, 1, 1], [4, 1, 1, 1]];
test("pórtico con carga, asiento y calor: como en el tema 4", () => {
  const r = P.calcula({ nudos: X5, barras: B5(), apoyos: A5, repartidas: [[3, 0, -20]], termicas: [[2, 30, 0]], asientos: [[4, 0, -0.01, 0]] }), c = calcularCargas(portico5q({ qc: 20, Tb: 30, dy: 10 }));
  r.u.forEach((x, i) => cerca(x, c.u[i], 1e-9, 1e-3)); r.R.forEach((x, i) => cerca(x, c.R[i], 1e-7, 10)); r.B.forEach((b, k) => { const a = P.curva(b, 60), d = leyes4(c.B[k], 60); a.forEach((p, i) => { for (const z of ["N", "V", "M"]) cerca(p[z], d[i][z], 1e-7, 10); for (const z of ["u", "v"]) cerca(p[z], d[i][z], 1e-7, 1e-3); }); }); P.comprueba(r).forEach((x) => cerca(x, 0, 1e-8, 10));
});
test("gradiente térmico, rótulas y muelle: como en los temas 4 y 5", () => {
  const g = P.calcula({ nudos: X5, barras: B5(), apoyos: A5, termicas: [[3, 0, -100]] }), h = calcularCargas(portico5q({ dT: 20, h: 0.2 })); g.R.forEach((x, i) => cerca(x, h.R[i], 1e-7, 10));
  const a = P.calcula({ nudos: X5, barras: B5({ 1: [1, 0], 2: [1, 1] }), apoyos: [[1, 1, 1, 1], [4, 1, 1, 0]], cargas: [[2, 30, 0, 0], [3, 0, -60, 0]], repartidas: [[3, 0, -20]], muelles: [[4, 0, 0, 1e4]] }), t = calcularT(portico5r({ rot: ["b2", "c5", "c2"], qc: 20, muelles: { 4: [0, 0, 1e4] } }));
  a.u.forEach((x, i) => cerca(x, t.u[i], 1e-8, 1e-3)); a.R.forEach((x, i) => cerca(x, t.R[i], 1e-7, 10));
});
test("pilar y viga del tema 6, con barras casi inextensibles", () => { const r = P.calcula({ nudos: [[0, 0], [0, 3], [4, 3]], barras: [[1, 2, 1e10, EI, 0, 0], [2, 3, 1e10, EI, 0, 0]], apoyos: [[1, 1, 1, 1], [3, 0, 1, 0]], cargas: [[2, 30, 0, 0]], repartidas: [[2, 0, -20]] }), i = rigidezIndirecta({ H: 30, q: 20 }); cerca(r.R[7], i.R, 1e-4); cerca(r.R[2], i.P[0], 1e-4); });
test("celosía: giros sin rigidez, equilibrio por secciones y avisos", () => {
  const e = P.EJEMPLOS.find((x) => x[0] === "Celosía")[1], d = { ...e, mas: false, nudos: e.nudos.map(([x, y]) => ({ x, y })), barras: e.barras.map(([i, j, A, I, ri, rj]) => ({ i, j, A, I, ri, rj })), apoyos: e.apoyos.map(([n, u, v, t]) => ({ n, u, v, t })), cargas: e.cargas.map(([n, fx, fy, m]) => ({ n, fx, fy, m })), rep: [] };
  assert.equal(P.errorDatos(d), null); const r = P.calcula(P.desdePanel(d)); cerca(r.R[1], 45); cerca(r.B[1].P[3], (45 * 3) / 2, 1e-8); r.B.forEach((b) => cerca(P.leyes(b, b.L / 2).M, 0, 1e-6)); cerca(P.leyes(r.B[8], 1).N, 30, 1e-8);
  assert.match(P.errorDatos({ ...d, cargas: [{ n: 2, fx: 0, fy: 0, m: 5 }] }), /momento/); assert.match(P.errorDatos({ ...d, barras: d.barras.slice(1) }), /mecanismo/); assert.match(P.errorDatos({ ...d, barras: d.barras.map((b) => ({ ...b, ri: 0 })) }), /inercia nula/); assert.match(P.errorDatos({ ...d, cargas: [{ n: 9, fx: 0, fy: 1, m: 0 }] }), /solo hay 8 nudos/);
});
test("nave: los mismos resultados que los programas de Julia y Octave", () => { const e = { nudos: [[0, 0], [0, 5], [6, 7], [12, 5], [12, 0]], barras: [[1, 2], [2, 3], [3, 4], [5, 4]].map((b) => [...b, 210e6 * 62.6e-4, 210e6 * 11770e-8, 0, 0]), apoyos: [[1, 1, 1, 0], [5, 1, 1, 0]], repartidas: [[1, 4, 0], [2, 0, -6], [3, 0, -6]] }, a = P.calcula(e), b = P.calcula({ ...e, barras: [...e.barras, [2, 4, 210e6 * 4.91e-4, 0, 1, 1]] }); cerca(-1000 * a.u[7], 16.8, 0.01); cerca(a.R[12], -15.5, 1e-2); cerca(-1000 * b.u[7], 6.7, 0.01); cerca(P.leyes(b.B[4], 0).N, 33.4, 2e-3); });
test("fallos: cada comprobación detecta los suyos", () => {
  const s = P.FALLOS.map((_, i) => P.revisa(i).pasa.map((x) => (x ? 1 : 0)).join("")); assert.equal(s[0], "111111"); s.slice(1).forEach((x, i) => assert.notEqual(x, "111111", P.FALLOS[i + 1])); assert.equal(s[6], "111110");
});
test("ejemplos de la calculadora: datos válidos en el panel y sin avisos", () => {
  const col = (...k) => k.map((q) => ({ k: q, label: q, min: -1e6, max: 1e6 })), campos = { E: numero([1, 300], { value: 210 }), nudos: tabla(col("x", "y"), [[0, 0]], { max: 12 }), barras: tabla(col("i", "j", "A", "I", "ri", "rj"), [[1, 2, 1, 1, 0, 0]], { max: 16 }), apoyos: tabla(col("n", "u", "v", "t"), [[1, 1, 1, 1]]), cargas: tabla(col("n", "fx", "fy", "m"), [], { min: 0 }), rep: tabla(col("b", "qx", "qy"), [], { min: 0 }), mas: casilla(), rep2: tabla(col("b", "tm", "tg"), [], { min: 0 }), asi: tabla(col("n", "dx", "dy"), [], { min: 0 }), mue: tabla(col("n", "kx", "ky", "kt"), [], { min: 0 }) };
  for (const [n, d] of P.EJEMPLOS) { const r = evaluar(campos, conValores(campos, d), P.errorDatos); assert.ok(r.ok, `${n}: ${r.general} ${JSON.stringify(r.errores)}`); } assert.deepEqual(conValores(campos, {}), iniciales(campos));
});
test("ejercicios: 300 variantes coherentes", () => { const g = azar(31); for (let i = 0; i < 300; i++) for (const f of [P.ejercicioFilas, P.ejercicioRevisar, P.ejercicioInclinada]) assert.ok(f(g).ok, f.name); });
test("tema7.qmd muestra el mismo código que python/cme.py", async () => {
  const { readFile } = await import("node:fs/promises"), lee = (r) => readFile(new URL(r, import.meta.url), "utf8"), [py, q] = await Promise.all([lee("../python/cme.py"), lee("../tema7.qmd")]);
  const partes = py.split(/^# %% \w+\n/m).slice(1); assert.equal(partes.length, 6); partes.forEach((p, i) => assert.ok(q.includes(p.trim()), `parte ${i + 1}`));
});
