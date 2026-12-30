// Pruebas del motor de placas con soluciones conocidas.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../ojs/placas.js";
import { ejercicioPlaca } from "../ojs/ejercicios-placas.js";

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
