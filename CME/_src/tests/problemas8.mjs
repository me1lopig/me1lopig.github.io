// Datos de los problemas del tema 8, en el formato de la calculadora del tema 7 (kN, m, cm², cm⁴, °C, mm).
// Sirven para comprobar los resultados de CALFEM con otro programa y para los enlaces «Abrir en la calculadora».
import { numero, opcion, tabla, casilla, codificar } from "../ojs/controles.js";
const c = (...k) => k.map((q) => ({ k: q, label: q, min: -1e9, max: 1e9 }));
export const CAMPOS = { m: opcion(["Datos", "Deformada", "Axil N", "Cortante V", "Flector M"]), E: numero([0.1, 1000], { value: 210 }), nudos: tabla(c("x", "y"), []), barras: tabla(c("i", "j", "A", "I", "ri", "rj"), []), apoyos: tabla(c("n", "u", "v", "t"), []), cargas: tabla(c("n", "fx", "fy", "m"), []), rep: tabla(c("b", "qx", "qy"), []), mas: casilla(), rep2: tabla(c("b", "tm", "tg"), [], { si: (v) => v.mas }), asi: tabla(c("n", "dx", "dy"), [], { si: (v) => v.mas }), mue: tabla(c("n", "kx", "ky", "kt"), [], { si: (v) => v.mas }) };
const HEB200 = [78.1, 5696], HEB220 = [91, 8091], HEB240 = [106, 11260], IPE330 = [62.6, 11770], IPE360 = [72.7, 16270], IPE400 = [84.5, 23130], IPE450 = [98.8, 33740];
const b = (s, ...l) => l.map(([i, j, a = 0, d = 0]) => [i, j, ...s, a, d]), d0 = { m: "Datos", E: 210, cargas: [], rep: [], mas: false, rep2: [], asi: [], mue: [] };
const marco = (L, h, p, v, h4 = 0) => ({ nudos: [[0, 0], [0, h], [L, h], [L, h4]], barras: [...b(p, [1, 2]), ...b(v, [2, 3]), ...b(p, [4, 3])] }), emp = (...n) => n.map((k) => [k, 1, 1, 1]), art = (...n) => n.map((k) => [k, 1, 1, 0]), rod = (...n) => n.map((k) => [k, 0, 1, 0]);
const plantas = { nudos: [[0, 0], [6, 0], [0, 4], [6, 4], [0, 7.5], [6, 7.5]], barras: [...b(HEB240, [1, 3], [2, 4], [3, 5], [4, 6]), ...b(IPE360, [3, 4], [5, 6])] };
const a20 = Math.PI / 9, dec = (x) => +x.toFixed(6);
export const inclinado = (g) => { const a = (g * Math.PI) / 180, n = marco(6, 4, HEB240, IPE400, 1); return { ...d0, ...n, nudos: [...n.nudos, [dec(6 + Math.sin(a)), dec(1 - Math.cos(a))]], barras: [...n.barras, [5, 4, 1e5, 0, 1, 1]], apoyos: [...emp(1), ...art(5)], cargas: [[2, 15, 0, 0]], rep: [[2, 0, -18]] }; };
const losa = { E: 30, nudos: [[0, 0], [4, 3], [6.5, 3]], barras: b([1800, 48600], [1, 2], [2, 3]), rep: [[1, 0, -8], [2, 0, -8]] }, cel = { nudos: [[0, 0], [0, 3], [4, 0], [4, 3]], barras: b([12, 0], [1, 3, 1, 1], [2, 4, 1, 1], [3, 4, 1, 1], [1, 4, 1, 1], [2, 3, 1, 1]), apoyos: art(1, 2), cargas: [[3, 0, -40, 0]] };
export const PROBLEMAS = {
  1: { ...d0, nudos: [[0, 0], [6, 0], [11, 0], [13, 0]], barras: b(IPE400, [1, 2], [2, 3], [3, 4]), apoyos: [...emp(1), ...rod(2, 3)], cargas: [[4, 0, -15, 0]], rep: [[1, 0, -24], [2, 0, -24], [3, 0, -24]] },
  2: { ...d0, nudos: [[0, 0], [4, 0], [8, 0], [14, 0]], barras: b(IPE450, [1, 2], [2, 3], [3, 4]), apoyos: [...art(1), ...rod(3, 4)], cargas: [[2, 0, -80, 0]], rep: [[3, 0, -15]], mas: true, asi: [[3, 0, -10]] },
  3: { ...d0, nudos: [[0, 0], [4, 0], [10, 0]], barras: b(IPE360, [1, 2], [2, 3, 1, 0]), apoyos: [...emp(1), ...rod(3)], rep: [[1, 0, -15], [2, 0, -15]] },
  4: { ...d0, ...cel, mas: true, rep2: [[5, 40, 0]] },
  5: { ...d0, ...marco(6, 4, HEB200, IPE330), apoyos: emp(1, 4), cargas: [[2, 30, -120, 0], [3, 0, -120, 0]] },
  6: { ...d0, ...marco(8, 5, HEB220, IPE400), apoyos: art(1, 4), rep: [[2, 0, -18], [1, 4, 0]] },
  7: { ...d0, ...losa, apoyos: art(1, 3) },
  8: { ...d0, ...marco(10, 4, HEB240, IPE450), apoyos: emp(1, 4), mas: true, rep2: [[2, 30, dec(20 / 0.45)]] },
  9: { ...d0, ...marco(6, 4, HEB200, IPE330), apoyos: emp(1, 4), mas: true, asi: [[4, 5, -12]] },
  10: inclinado(20),
  12: { ...d0, ...plantas, apoyos: emp(1, 2), cargas: [[3, 21, 0, 0], [5, 12, 0, 0]], rep: [[5, 0, -42.3], [6, 0, -42.3]] },
  "7r": { ...d0, ...losa, apoyos: [...art(1), ...rod(3)] }, "4n": { ...d0, ...cel },
  p1: { ...d0, nudos: [[0, 0], [6, 0], [12, 0]], barras: b([100, 20000 / 2.1], [1, 2], [2, 3]), apoyos: [...art(1), ...rod(2, 3)], rep: [[1, 0, -20], [2, 0, -20]], mas: true, asi: [[2, 0, -15]] },
  p2: { ...d0, nudos: [[0, 0], [4, 0], [8, 0]], barras: b(IPE360, [1, 2], [2, 3, 1, 0]), apoyos: emp(1, 3), rep: [[1, 0, -10], [2, 0, -10]] },
  p3: { ...d0, ...marco(6, 4, HEB200, IPE330), apoyos: art(1, 4), cargas: [[2, 30, 0, 0]] },
  p4: { ...d0, ...marco(10, 4, HEB240, IPE450), apoyos: emp(1, 4), mas: true, rep2: [[1, 30, 0], [2, 30, 0], [3, 30, 0]] },
  p5: inclinado(0),
  p6: { ...d0, ...plantas, apoyos: art(1, 2), cargas: [[3, 14, 0, 0], [5, 8, 0, 0]] }
};
export const enlace = (n) => `tema7.html?${codificar("c7-calculadora", CAMPOS, objeto(PROBLEMAS[n]))}#i-c7-calculadora`;
export const objeto = (d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, CAMPOS[k].tipo === "tabla" ? v.map((f) => Object.fromEntries(CAMPOS[k].columnas.map((q, i) => [q.k, f[i]]))) : v]));
