// Pruebas del motor de placas con soluciones conocidas.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../ojs/placas.js";
import { ejercicioPlaca, ejercicioMohrPlaca, ejercicioNavier } from "../ojs/ejercicios-placas.js";

const cerca = (a, b, tol = 1e-6, msg = "") =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);
const nu = 0.3, D = 7;

test("rigidez: hormigón de 20 cm, E = 30 GPa, ν = 0,2 → 20 833 kN·m", () => {
  cerca(P.rigidez(30e6, 0.2, 0.2), 20833.33, 1e-6);
});

test("placa apoyada con carga uniforme: coeficientes de Timoshenko (ν = 0,3)", () => {
  // b/a: [w·D/(q a⁴), Mx/(q a²), My/(q a²)]
  const tabla = { 1: [0.00406, 0.0479, 0.0479], 1.5: [0.00772, 0.0812, 0.0498], 2: [0.01013, 0.1017, 0.0464], 3: [0.01223, 0.1189, 0.0406] };
  for (const [b, [w, mx, my]] of Object.entries(tabla)) {
    const fl = P.navier(1, +b, D, P.CARGAS.uniforme(1), 99);
    const v = (m) => P.valor(fl, m, D, nu, 0.5, +b / 2);
    assert.ok(Math.abs(v("w") * D - w) < 1.1e-5, `w b/a=${b}: ${v("w") * D}`);
    assert.ok(Math.abs(v("Mx") - mx) < 1.1e-4, `Mx b/a=${b}: ${v("Mx")}`);
    assert.ok(Math.abs(v("My") - my) < 1.1e-4, `My b/a=${b}: ${v("My")}`);
  }
});

test("placa muy alargada: tiende a la franja biapoyada", () => {
  const fl = P.navier(1, 8, D, P.CARGAS.uniforme(1), 159), f = P.franja(1, 1, D);
  cerca(P.valor(fl, "w", D, nu, 0.5, 4) / f.w, 1, 2e-3);
  cerca(P.valor(fl, "Mx", D, nu, 0.5, 4) / f.M, 1, 2e-3);
  cerca(P.valor(fl, "My", D, nu, 0.5, 4) / f.M, nu, 5e-3);
});

test("equilibrio: ∂Mx/∂x + ∂Mxy/∂y = Qx y ∂Qx/∂x + ∂Qy/∂y = −q (diferencias finitas)", () => {
  const e = 1e-4, a = 2, b = 3;
  for (const fl of [P.FLECHAS.dobleSeno(0.01, a, b), P.FLECHAS.cilindro(0.01, a), P.navier(a, b, D, P.CARGAS.uniforme(1), 9)]) {
    const v = (m, x, y) => P.valor(fl, m, D, nu, x, y), x = 0.63, y = 1.1;
    const dx = (m) => (v(m, x + e, y) - v(m, x - e, y)) / (2 * e), dy = (m) => (v(m, x, y + e) - v(m, x, y - e)) / (2 * e);
    cerca(dx("Mx") + dy("Mxy"), v("Qx", x, y), 1e-5); cerca(dy("My") + dx("Mxy"), v("Qy", x, y), 1e-5);
    cerca(dx("Qx") + dy("Qy"), -v("q", x, y), 1e-5);
  }
});

test("cortante máximo en el centro de los bordes y nulo en las esquinas", () => {
  const fl = P.navier(1, 1, D, P.CARGAS.uniforme(1), 399);
  cerca(P.valor(fl, "Qx", D, nu, 0, 0.5), 0.338, 1e-2); cerca(P.valor(fl, "Qx", D, nu, 0, 0), 0, 1e-12);
});

test("flexión pura: paraboloide, silla y torsión sin carga ni cortantes", () => {
  for (const n of ["paraboloide", "silla", "torsion"]) {
    const fl = P.FLECHAS[n](0.01, 2, 2);
    for (const m of ["q", "Qx", "Qy"]) cerca(P.valor(fl, m, D, nu, 0.3, 1.7), 0, 1e-12, n);
  }
  const par = P.FLECHAS.paraboloide(0.01, 2, 2);
  cerca(P.derivada(par, 0, 0, 1, 1), 0.01); cerca(P.derivada(par, 0, 0, 0, 0), 0, 1e-12);
  // Mx = My = M y w = −M r²/[2D(1+ν)]
  const M = P.valor(par, "Mx", D, nu, 1, 1);
  cerca(P.valor(par, "My", D, nu, 0.2, 0.4), M); cerca(P.derivada(par, 2, 0, 0, 0), -M / (D * (1 + nu)));
});

test("la malla coincide con el valor punto a punto", () => {
  const fl = P.navier(1, 2, D, P.CARGAS.uniforme(1), 7), xs = P.reticula(1, 4), ys = P.reticula(2, 5);
  for (const m of Object.keys(P.MAGNITUDES)) {
    const g = P.malla(fl, m, D, nu, xs, ys);
    assert.equal(g.length, 6); assert.equal(g[0].length, 5);
    ys.forEach((y, r) => xs.forEach((x, k) => cerca(g[r][k], P.valor(fl, m, D, nu, x, y), 1e-10, m)));
  }
});

test("las tensiones integradas en el espesor devuelven los esfuerzos", () => {
  const h = 0.2, n = 2000; let M = 0, Q = 0;
  for (let i = 0; i < n; i++) { const z = -h / 2 + ((i + 0.5) * h) / n; M += P.tensionFlexion(5, h, z) * z * (h / n); Q += P.tensionCortante(9, h, z) * (h / n); }
  cerca(M, 5, 1e-5); cerca(Q, 9, 1e-5);
  cerca(P.tensionFlexion(6, 1, 0.5), 36);           // 6M/h²
});

test("límites de la teoría: flecha del 10 % del espesor y placa con h/a = 1/10", () => {
  const w = P.flechaConMembrana(0.1); cerca(w + P.K_MEMBRANA * w ** 3, 0.1, 1e-10);
  assert.ok(0.1 / w - 1 < 0.005 && 0.1 / w - 1 > 0.004);
  const g = P.flechaConMembrana(1); assert.ok(g > 0.7 && g < 0.8);
  cerca(P.aumentoCortante(0.1), 0.0518, 1e-3); cerca(P.aumentoCortante(0.05), 0.01295, 1e-3);
});

function rngSemilla(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
test("ejercicio de placa: 300 semillas comprobadas", () => {
  for (let s = 1; s <= 300; s++) { const e = ejercicioPlaca(rngSemilla(s)); assert.ok(e.ok, `semilla ${s}`); }
});
test("ejercicio de Mohr: 300 semillas comprobadas", () => {
  for (let s = 1; s <= 300; s++) { const e = ejercicioMohrPlaca(rngSemilla(s)); assert.ok(e.ok, `semilla ${s}`); }
});

// --- Tema 2 ------------------------------------------------------------------
const ap = { tipo: "apoyado" }, em = { tipo: "empotrado" }, li = { tipo: "libre" };
const tol = (a, b, t, msg) => assert.ok(Math.abs(a - b) <= t, `${msg}: ${a} ≠ ${b}`);

test("Lévy con los cuatro bordes apoyados coincide con Navier", () => {
  const f = P.levy(1, 1.4, D, nu, 1, ap, ap, 40), g = P.navier(1, 1.4, D, P.CARGAS.uniforme(1), 199);
  for (const m of ["w", "Mx", "My", "Mxy"]) tol(P.valor(f, m, D, nu, 0.3, 0.5), P.valor(g, m, D, nu, 0.3, 0.5), 2e-5, m);
});

test("Lévy: tablas de Timoshenko para placas cuadradas (ν = 0,3)", () => {
  const v = (f, m, x, y) => P.valor(f, m, 1, nu, x, y);
  let f = P.levy(1, 1, 1, nu, 1, em, em, 60);
  tol(v(f, "w", 0.5, 0.5), 0.00192, 1e-5, "w 2 empotrados"); tol(v(f, "My", 0.5, 0), -0.0697, 2e-4, "M borde");
  tol(v(f, "Mx", 0.5, 0.5), 0.0244, 1e-4, "Mx"); tol(v(f, "My", 0.5, 0.5), 0.0332, 1e-4, "My");
  f = P.levy(1, 1, 1, nu, 1, ap, em, 60);
  tol(v(f, "w", 0.5, 0.5), 0.0028, 5e-5, "w 1 empotrado"); tol(v(f, "My", 0.5, 1), -0.084, 5e-4, "M borde");
  f = P.levy(1, 1, 1, nu, 1, li, li, 60);
  tol(v(f, "w", 0.5, 0.5), 0.01309, 2e-5, "w 2 libres"); tol(v(f, "w", 0.5, 0), 0.01501, 3e-5, "w borde libre");
  tol(v(f, "Mx", 0.5, 0.5), 0.1225, 2e-4, "Mx"); tol(v(f, "Mx", 0.5, 0), 0.1318, 1e-3, "Mx borde");
  f = P.levy(1, 1, 1, nu, 1, ap, li, 60);
  tol(v(f, "w", 0.5, 1), 0.01286, 3e-5, "w 1 libre"); tol(v(f, "Mx", 0.5, 1), 0.112, 5e-4, "Mx borde");
});

test("Lévy: cada borde cumple sus condiciones, y también la ecuación de la placa", () => {
  const casos = { apoyado: 0, empotrado: 0, libre: 0, elastico: 30, giro: 4, viga: 2 };
  for (const [tipo, k] of Object.entries(casos)) for (const lado of [0, 1]) {
    const b = 1.3, B = { tipo, k }, f = lado ? P.levy(1, b, D, nu, 1, ap, B, 20) : P.levy(1, b, D, nu, 1, B, ap, 20);
    const y = lado ? b : 0, s = lado ? 1 : -1, x = 0.37, v = (m) => P.valor(f, m, D, nu, x, y), g = P.derivada(f, 0, 1, x, y);
    const c0 = (z) => tol(z, 0, 1e-7, `${tipo} lado ${lado}`);
    if (["apoyado", "empotrado", "giro"].includes(tipo)) c0(v("w"));
    if (["apoyado", "libre", "elastico", "viga"].includes(tipo)) c0(v("My"));
    if (tipo === "empotrado") c0(g);
    if (tipo === "libre") c0(v("Vy"));
    if (tipo === "elastico") c0(s * v("Vy") + k * v("w"));
    if (tipo === "viga") c0(s * v("Vy") + k * P.derivada(f, 4, 0, x, y));
    if (tipo === "giro") c0(v("My") - s * k * g);
    // la carga es la suma parcial de la serie de senos
    const q = Array.from({ length: 20 }, (_, i) => (4 / ((2 * i + 1) * Math.PI)) * Math.sin((2 * i + 1) * Math.PI * x)).reduce((t, z) => t + z, 0);
    tol(P.valor(f, "q", D, nu, x, 0.6), q, 1e-6, "q");
  }
});

test("Lévy: el apoyo elástico y el empotramiento elástico tienden a los casos límite", () => {
  const w = (B) => P.valor(P.levy(1, 1, D, nu, 1, B, B), "w", D, nu, 0.5, 0.5);
  cerca(w({ tipo: "elastico", k: 1e10 }) / w(ap), 1, 1e-5); cerca(w({ tipo: "elastico", k: 0 }) / w(li), 1, 1e-9);
  cerca(w({ tipo: "giro", k: 1e10 }) / w(em), 1, 1e-5); cerca(w({ tipo: "giro", k: 0 }) / w(ap), 1, 1e-9);
  cerca(w({ tipo: "viga", k: 1e10 }) / w(ap), 1, 1e-5);
});

test("reacciones de la placa apoyada: V = 0,420 qa, Q = 0,338 qa, R = 0,065 qa² y equilibrio", () => {
  for (const b of [1, 1.7]) {
    const r = P.reaccionesApoyada(1, b, nu, 1, 200), n = 400; let S = 0;
    if (b === 1) { tol(r.bordeY(0.5), 0.42, 1e-3, "V"); tol(r.cortanteY(0.5), 0.338, 1e-3, "Q"); tol(r.R, 0.065, 1e-4, "R"); tol(r.bordeX(0.3), r.bordeY(0.3), 1e-9, "simetría"); }
    for (let i = 0; i < n; i++) S += (2 * r.bordeY((i + 0.5) / n)) / n + (2 * r.bordeX(((i + 0.5) * b) / n) * b) / n;
    tol(S - 4 * r.R, b, 2e-3, "equilibrio");
  }
});

test("Mohr: invariantes, principales y armadura con |Mxy| suficiente en cualquier dirección", () => {
  const M = { Mx: 30, My: 12, Mxy: -9 }, p = P.momentosPrincipales(M);
  for (let i = 0; i < 180; i++) {
    const al = (i * Math.PI) / 180, g = P.momentosGirados(M, al), c = Math.cos(al), s = Math.sin(al);
    cerca(g.Mn + g.Mt, 42, 1e-12); cerca(g.Mn * g.Mt - g.Mnt ** 2, 30 * 12 - 81, 1e-9);
    assert.ok(g.Mn <= p.M1 + 1e-9 && g.Mn >= p.M2 - 1e-9);
    assert.ok(g.Mn <= (M.Mx + Math.abs(M.Mxy)) * c * c + (M.My + Math.abs(M.Mxy)) * s * s + 1e-9);
  }
  const q = P.momentosGirados(M, Math.PI / 2); cerca(q.Mn, 12); cerca(q.Mnt, 9);
});

test("flexión pura: devuelve los momentos impuestos y no hay carga", () => {
  const M = { Mx: 5, My: -2, Mxy: 3 }, f = P.flexionPura(M, D, nu, 1, 1);
  for (const [k, v] of Object.entries(M)) cerca(P.valor(f, k, D, nu, 0.2, 1.9), v);
  for (const k of ["q", "Qx", "Qy", "Vx", "Vy"]) cerca(P.valor(f, k, D, nu, 0.2, 1.9), 0, 1e-12);
  const e = P.flexionPura({ Mx: 4, My: 4 }, D, nu); cerca(P.derivada(e, 0, 0, 1, 2), (-4 * 5) / (2 * D * (1 + nu)));
  // cilindro si My = ν·Mx
  cerca(P.derivada(P.flexionPura({ Mx: 4, My: 4 * nu }, D, nu), 0, 2, 0, 0), 0, 1e-12);
});

// --- Tema 3 ------------------------------------------------------------------
test("cargas de Navier: los coeficientes coinciden con la integral de la carga", () => {
  const a = 1.3, b = 0.9, n = 260, dA = (a * b) / n ** 2;
  const integra = (q, m, k) => { let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = ((i + 0.5) * a) / n, y = ((j + 0.5) * b) / n; s += q(x, y) * Math.sin((m * Math.PI * x) / a) * Math.sin((k * Math.PI * y) / b); } return (4 / (a * b)) * s * dA; };
  const u = 0.4 * a, v = 0.2 * b, x0 = 0.5 * a, y0 = 0.3 * b;
  const casos = [[P.CARGAS.uniforme(2), () => 2], [P.CARGAS.hidrostatica(2), (x) => (2 * x) / a],
    [P.CARGAS.parche(3, a, b, x0, y0, u, v), (x, y) => (Math.abs(x - x0) < u / 2 && Math.abs(y - y0) < v / 2 ? 3 / (u * v) : 0)]];
  for (const [c, q] of casos) for (const [m, k] of [[1, 1], [2, 1], [1, 2], [3, 1], [2, 3], [3, 3]]) tol(c(m, k), integra(q, m, k), 2e-3 * 3, `q(${m},${k})`);
  const tr = P.CARGAS.trianguloUniforme(1), I = (m, k) => { let s = 0; const N = 400; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i + 0.5) / N, y = (j + 0.5) / N; s += (x + y < 1 - 1e-9 ? 1 : x + y > 1 + 1e-9 ? -1 : 0) * Math.sin(m * Math.PI * x) * Math.sin(k * Math.PI * y); } return (4 * s) / N ** 2; };
  for (const [m, k] of [[1, 1], [1, 2], [2, 1], [3, 2], [1, 4], [2, 2]]) tol(tr(m, k), I(m, k), 2e-3, `triángulo ${m},${k}`);
});

test("carga puntual: límite del parche, tabla de Timoshenko y reciprocidad", () => {
  const p = P.CARGAS.puntual(1, 1, 1, 0.3, 0.6), e = P.CARGAS.parche(1, 1, 1, 0.3, 0.6, 1e-4, 1e-4);
  for (const [m, n] of [[1, 1], [2, 3], [5, 4]]) cerca(e(m, n), p(m, n), 1e-6);
  tol(P.valor(P.navier(1, 1, 1, P.CARGAS.puntual(1, 1, 1, 0.5, 0.5), 99), "w", 1, nu, 0.5, 0.5), 0.0116, 1e-5, "b/a = 1");
  tol(P.valor(P.navier(1, 2, 1, P.CARGAS.puntual(1, 1, 2, 0.5, 1), 99), "w", 1, nu, 0.5, 1), 0.01651, 2e-5, "b/a = 2");
  const w = (x, y, X, Y) => P.valor(P.navier(1, 1.4, 1, P.CARGAS.puntual(1, 1, 1.4, X, Y), 39), "w", 1, nu, x, y);
  cerca(w(0.2, 0.5, 0.7, 1.1), w(0.7, 1.1, 0.2, 0.5), 1e-10);
});

test("hidrostática: la flecha del centro es la mitad que con carga uniforme", () => {
  const f = P.navier(1, 1.2, 1, P.CARGAS.hidrostatica(1), 59), g = P.navier(1, 1.2, 1, P.CARGAS.uniforme(1), 59);
  cerca(P.valor(f, "w", 1, nu, 0.5, 0.6), P.valor(g, "w", 1, nu, 0.5, 0.6) / 2, 1e-9);
});

test("triángulo de Nadai: hipotenusa apoyada y contraste con diferencias finitas", () => {
  const f = P.navier(1, 1, 1, P.CARGAS.trianguloUniforme(1), 99);
  tol(P.valor(f, "w", 1, nu, 0.25, 0.25), 0.00060656, 1e-7, "w(1/4, 1/4)");          // dos ecuaciones de Poisson, extrapolado
  for (const g of [f, P.navier(1, 1, 1, P.CARGAS.trianguloPuntual(1, 1, 0.2, 0.35), 40)]) for (const t of [0.2, 0.5, 0.7]) {
    const M = Object.fromEntries(["Mx", "My", "Mxy"].map((k) => [k, P.valor(g, k, 1, nu, t, 1 - t)]));
    tol(P.valor(g, "w", 1, nu, t, 1 - t), 0, 1e-12, "w"); tol(P.momentosGirados(M, Math.PI / 4).Mn, 0, 1e-10, "Mn");
  }
});

test("series de senos: coeficientes y suma de los perfiles", () => {
  for (const [k, p] of Object.entries(P.PERFILES)) {
    for (const m of [1, 2, 5]) { let s = 0; const N = 20000; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; s += (2 / N) * p.f(t) * Math.sin(m * Math.PI * t); } tol(p.b(m), s, 1e-4, k + m); }
    tol(P.sumaSenos(p.b, 4000, 0.41), p.f(0.41), 2e-3, k);
  }
});

test("ejercicio de Navier: 300 semillas comprobadas", () => {
  for (let s = 1; s <= 300; s++) { const e = ejercicioNavier(rngSemilla(s)); assert.ok(e.ok, `semilla ${s}`); }
});
