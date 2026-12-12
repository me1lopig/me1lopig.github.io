// Pruebas del motor de cálculo con valores de referencia conocidos.
// Uso: node --test ACDECI/_src/tests
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../ojs/secciones.js";
import * as V from "../ojs/vigas.js";

const cerca = (a, b, tol = 1e-6, msg = "") =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg} ${a} ≠ ${b}`);

const mat = S.ACERO;

test("rectangular: Wel = bh²/6, Wpl = bh²/4, λ = 1,5", () => {
  const p = S.propiedades(S.rectangular(100, 200));
  cerca(p.A, 20000); cerca(p.yG, 100); cerca(p.I, (100 * 200 ** 3) / 12);
  cerca(p.Wel, (100 * 200 ** 2) / 6); cerca(p.Wpl, (100 * 200 ** 2) / 4); cerca(p.lambda, 1.5);
  cerca(p.nucleoSup, 200 / 6); cerca(p.nucleoInf, 200 / 6);
});

test("circular: λ = 16/(3π) ≈ 1,698", () => {
  const p = S.propiedades(S.circular(100, 400));
  cerca(p.A, Math.PI * 50 ** 2, 1e-4);
  cerca(p.Wel, (Math.PI * 100 ** 3) / 32, 1e-4);
  cerca(p.Wpl, 100 ** 3 / 6, 1e-4);
  cerca(p.lambda, 16 / (3 * Math.PI), 1e-4);
});

test("triangular: fibra neutra plástica en h(1 − 1/√2) y λ = 2,343", () => {
  const p = S.propiedades(S.triangular(120, 180));
  cerca(p.yG, 60);
  cerca(p.yP, 180 * (1 - 1 / Math.SQRT2), 1e-8);
  cerca(p.lambda, 2.343, 1e-3);
});

test("doble T: λ entre 1,1 y 1,2 (IPE 300 aproximado sin acuerdos)", () => {
  const p = S.propiedades(S.dobleT(150, 300, 10.7, 7.1));
  assert.ok(p.lambda > 1.1 && p.lambda < 1.2, `λ = ${p.lambda}`);
  // Wpl = B tf (h − tf) + tw (h − 2tf)²/4
  cerca(p.Wpl, 150 * 10.7 * (300 - 10.7) + (7.1 * (300 - 21.4) ** 2) / 4);
});

test("T: la fibra neutra plástica divide el área en dos mitades", () => {
  const sec = S.enT(200, 300, 20, 10);
  const p = S.propiedades(sec);
  cerca(S.areaBajo(sec, p.yP), p.A / 2);
  // ala 4000 mm², alma 2800 mm²: la mitad (3400) cae en el ala → 2800 + 200(yP − 280) = 3400
  cerca(p.yP, 283);
});

test("momento-curvatura de la rectangular: M/Me = 1,5 − 0,5 (χe/χ)²", () => {
  const sec = S.rectangular(100, 200), p = S.propiedades(sec);
  const Me = mat.fy * p.Wel;
  const chiE = S.chiElastica(sec, mat, p);
  for (const r of [0.5, 1, 2, 4]) {
    const M = S.esfuerzos(sec, mat, 0, r * chiE, p.yG).M;
    const ref = r <= 1 ? r * Me : Me * (1.5 - 0.5 / (r * r));
    cerca(M, ref, 1e-8, `χ/χe = ${r}`);
  }
});

test("estado elastoplástico: núcleo elástico de semicanto a0 para M dado", () => {
  const sec = S.rectangular(100, 200), p = S.propiedades(sec);
  const Me = mat.fy * p.Wel;
  const est = S.estado(sec, mat, 1.375 * Me);   // 1,5 − 0,5(a0/c)² = 1,375 → a0 = c/2
  assert.equal(est.fase, "elastoplástica");
  cerca(est.chiRel, 2, 1e-6);
  cerca(est.yLim[1] - est.yLim[0], 100, 1e-5);
  cerca(est.yn, 100, 1e-6);
});

test("interacción N–M rectangular: M/Mp + (N/Np)² = 1", () => {
  const sec = S.rectangular(80, 160), p = S.propiedades(sec);
  const Np = mat.fy * p.A, Mp = mat.fy * p.Wpl;
  for (const n of [-0.8, -0.3, 0, 0.5, 0.9]) {
    const r = S.momentoPlasticoReducido(sec, mat.fy, n * Np, p);
    cerca(r.M / Mp, 1 - n * n, 1e-7, `n = ${n}`);
  }
});

test("con axil, el estado plástico tiende al momento plástico reducido", () => {
  const sec = S.enT(200, 300, 20, 10), p = S.propiedades(sec);
  const N = -0.3 * mat.fy * p.A;
  const Mr = S.momentoPlasticoReducido(sec, mat.fy, N, p).M;
  const pts = S.curvaMomentoCurvatura(sec, mat, N, 200, 4, p);
  cerca(pts.at(-1).M, Mr, 1e-3);
});

test("flexión simple: τmax = 1,5 V/A en la rectangular y σco en la fibra extrema", () => {
  const sec = S.rectangular(100, 200), p = S.propiedades(sec);
  const r = S.flexionSimple(sec, 0, 30000, 400, 3, p);
  cerca(Math.max(...r.pts.map((q) => q.t)), 1.5 * 30000 / p.A, 1e-6);
  const r2 = S.flexionSimple(sec, 50e6, 30000, 400, 3, p);
  cerca(r2.max.y === 0 || r2.max.y === 200 ? 1 : 0, 1);
});

// --- vigas -------------------------------------------------------------------
const L = 6, Mp = 100;

test("biapoyada con carga centrada: Pp = 4Mp/L", () => {
  const r = V.analisisPlastico({ L, apoyo: "biapoyada", cargas: [{ x: 3, P: 1 }], Mp });
  cerca(r.colapso.lambda, (4 * Mp) / L);
  assert.ok(r.colapso.estatica.cumple);
});

test("empotrada-apoyada con P a distancia a del empotramiento: Pp = Mp(2L − a)/(a(L − a))", () => {
  for (const a of [1.5, 3, 4.5]) {
    const r = V.analisisPlastico({ L, apoyo: "empotrada-apoyada", cargas: [{ x: a, P: 1 }], Mp });
    cerca(r.colapso.lambda, (Mp * (2 * L - a)) / (a * (L - a)), 1e-9, `a = ${a}`);
    assert.ok(r.colapso.estatica.cumple);
  }
});

test("empotrada-apoyada con carga repartida: q = 2(3 + 2√2)Mp/L², rótula a 0,586L", () => {
  const r = V.analisisPlastico({ L, apoyo: "empotrada-apoyada", q: 1, Mp });
  cerca(r.colapso.lambda, (2 * (3 + 2 * Math.SQRT2) * Mp) / L ** 2, 1e-6);
  cerca(r.colapso.xVariable / L, 2 - Math.SQRT2, 1e-4);
  assert.ok(r.colapso.estatica.cumple);
});

test("biempotrada: P en L1: Pp = 2Mp L/(L1 L2); repartida: 16Mp/L²", () => {
  const r = V.analisisPlastico({ L, apoyo: "biempotrada", cargas: [{ x: 2, P: 1 }], Mp });
  cerca(r.colapso.lambda, (2 * Mp * L) / (2 * 4));
  const r2 = V.analisisPlastico({ L, apoyo: "biempotrada", q: 1, Mp });
  cerca(r2.colapso.lambda, (16 * Mp) / L ** 2, 1e-6);
  assert.ok(r2.colapso.estatica.cumple);
});

test("biempotrada con dos cargas: C(4,3) = 4 mecanismos y el menor cumple la estática", () => {
  const viga = { L, apoyo: "biempotrada", cargas: [{ x: 2, P: 1 }, { x: 4, P: 1 }], Mp };
  const r = V.analisisPlastico(viga);
  assert.equal(r.posibles, 4);
  assert.ok(r.colapso.estatica.cumple);
  // A-C1-B: Mp(θ + 1,5θ + 0,5θ) = P(2θ) + P(θ) → P = Mp (colapso sobrecompleto: A-C2-B da lo mismo)
  cerca(r.colapso.lambda, Mp);
  cerca(r.mecanismos[1].lambda, Mp);
  for (const m of r.mecanismos.slice(1)) assert.ok(m.lambda >= r.colapso.lambda - 1e-9);
});

test("ménsula: Pp = Mp/a y q = 2Mp/L²", () => {
  cerca(V.analisisPlastico({ L, apoyo: "mensula", cargas: [{ x: 4, P: 1 }], Mp }).colapso.lambda, Mp / 4);
  cerca(V.analisisPlastico({ L, apoyo: "mensula", q: 1, Mp }).colapso.lambda, (2 * Mp) / L ** 2);
});

test("cargas de primera plastificación (tabla clásica)", () => {
  const Me = 80;
  cerca(V.analisisElastico({ L, apoyo: "biempotrada", q: 1 }, Me).lambdaE, (12 * Me) / L ** 2);
  cerca(V.analisisElastico({ L, apoyo: "empotrada-apoyada", q: 1 }, Me).lambdaE, (8 * Me) / L ** 2);
  const a = 2;   // a < (2 − √2)L: manda el empotramiento
  cerca(V.analisisElastico({ L, apoyo: "empotrada-apoyada", cargas: [{ x: a, P: 1 }] }, Me).lambdaE,
    (2 * Me * L ** 2) / (a * (2 * L ** 2 + a * a - 3 * a * L)));
  const a2 = 4.5; // a > (2 − √2)L: manda la sección bajo la carga
  cerca(V.analisisElastico({ L, apoyo: "empotrada-apoyada", cargas: [{ x: a2, P: 1 }] }, Me).lambdaE,
    (2 * L ** 3 * Me) / (a2 * a2 * (3 * L - a2) * (L - a2)));
});

test("viga continua: vano extremo 11,66 Mp/L² y vano interior 16 Mp/L²", () => {
  const r = V.vigaContinua([{ L: 6, Mp: 1, q: 1 }, { L: 6, Mp: 1, q: 1 }, { L: 6, Mp: 1, q: 1 }]);
  cerca(r[0].qColapso, (2 * (3 + 2 * Math.SQRT2)) / 36);
  cerca(r[1].qColapso, 16 / 36);
});
