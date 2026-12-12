// Modelos sencillos y generadores de ejercicios con datos aleatorios.
// Cada ejercicio devuelve los datos, la resolución «a mano» con fórmulas cerradas
// y una comprobación independiente hecha con el motor numérico.

import * as S from "./secciones.js";
import * as V from "./vigas.js";

const entero = (rng, min, max, paso = 1) => min + paso * Math.floor(rng() * (Math.floor((max - min) / paso) + 1));
const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];
const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// ---------------------------------------------------------------------------
// Tema 1 · Celosía simétrica de tres barras iguales (central vertical de longitud L)
// ---------------------------------------------------------------------------
export function tresBarras(alfaGrados, A, L, mat, P) {
  const c = Math.cos((alfaGrados * Math.PI) / 180);
  const Nf = mat.fy * A;
  const Pf = Nf * (1 + 2 * c ** 3);             // plastifica la barra central
  const Pp = Nf * (1 + 2 * c);                  // plastifican las tres
  const df = (mat.fy * L) / mat.E;              // alargamiento de la central al plastificar
  const dp = df / (c * c);                      // cuando plastifican las inclinadas
  const k = (mat.E * A) / L;
  let d, N1, N2, fase;
  if (P <= Pf) { d = P / (k * (1 + 2 * c ** 3)); N1 = k * d; N2 = k * d * c * c; fase = "elástica"; }
  else if (P < Pp) { d = (P - Nf) / (2 * k * c ** 3); N1 = Nf; N2 = k * d * c * c; fase = "elastoplástica"; }
  else { d = Infinity; N1 = Nf; N2 = Nf; fase = "colapso"; }
  return { c, Nf, Pf, Pp, df, dp, d, N1, N2, fase, plast: [P >= Pf - 1e-9, P >= Pp - 1e-9] };
}

export function ejercicioTresBarras(rng = Math.random) {
  const alfa = elegir(rng, [30, 35, 40, 45, 50, 60]);
  const A = entero(rng, 4, 20) * 100;           // mm²
  const fy = elegir(rng, [235, 275, 355]);
  const L = entero(rng, 10, 30) * 100;          // mm
  const mat = { E: 210000, fy };
  const r = tresBarras(alfa, A, L, mat, 0);
  // comprobación: equilibrio del nudo y compatibilidad al plastificar las inclinadas
  const eq = cerca(r.Nf + 2 * r.Nf * r.c, r.Pp);
  const comp = cerca(r.dp * r.c, (fy * (L / r.c)) / mat.E);
  return { alfa, A, fy, L, ...r, ok: eq && comp };
}

// ---------------------------------------------------------------------------
// Tema 2 · Sección en T: momentos elástico y plástico y coeficiente de forma
// ---------------------------------------------------------------------------
export function ejercicioT(rng = Math.random) {
  const B = entero(rng, 12, 30) * 10, tf = entero(rng, 10, 25);
  const h = entero(rng, 20, 50) * 10, tw = entero(rng, 8, 16);
  const fy = elegir(rng, [235, 275, 355]);
  const Af = B * tf, Aw = tw * (h - tf), A = Af + Aw;
  const yG = (Aw * (h - tf) / 2 + Af * (h - tf / 2)) / A;
  const I = (tw * (h - tf) ** 3) / 12 + Aw * (yG - (h - tf) / 2) ** 2 + (B * tf ** 3) / 12 + Af * (h - tf / 2 - yG) ** 2;
  const cMax = Math.max(yG, h - yG);
  const Wel = I / cMax;
  // fibra neutra plástica: área a cada lado = A/2
  let yP, Wpl;
  if (Aw >= A / 2) {                     // en el alma
    yP = A / 2 / tw;
    Wpl = tw * yP ** 2 / 2 + tw * (h - tf - yP) ** 2 / 2 + Af * (h - tf / 2 - yP);
  } else {                               // en el ala
    yP = h - tf + (A / 2 - Aw) / B;
    Wpl = Aw * (yP - (h - tf) / 2) + B * (yP - (h - tf)) ** 2 / 2 + B * (h - yP) ** 2 / 2;
  }
  const Me = fy * Wel, Mp = fy * Wpl;
  const p = S.propiedades(S.enT(B, h, tf, tw));
  const ok = cerca(p.A, A) && cerca(p.yG, yG) && cerca(p.I, I) && cerca(p.yP, yP) && cerca(p.Wpl, Wpl);
  return { B, tf, h, tw, fy, Af, Aw, A, yG, I, cMax, Wel, yP, Wpl, Me, Mp, lambda: Wpl / Wel, enAlma: Aw >= A / 2, ok };
}

// ---------------------------------------------------------------------------
// Tema 3 · Flexión simple en sección rectangular: tensión de comparación
// ---------------------------------------------------------------------------
export function ejercicioFlexionSimple(rng = Math.random) {
  const b = entero(rng, 8, 20) * 10, h = entero(rng, 20, 50) * 10;
  const fy = elegir(rng, [235, 275, 355]);
  const M = entero(rng, 10, 120) * 1e6 * (b * h * h) / (100 * 300 * 300);   // escala con la sección
  const V = entero(rng, 10, 60) * 1e3 * (b * h) / (100 * 300) * elegir(rng, [1, 2, 4]);
  const A = b * h, I = (b * h ** 3) / 12, W = (b * h * h) / 6;
  const sMax = M / W;                    // fibra extrema
  const tMax = (1.5 * V) / A;            // fibra neutra
  const caso = sMax ** 2 > 3 * tMax ** 2 ? "extrema" : sMax ** 2 < 3 * tMax ** 2 ? "neutra" : "simultánea";
  // σco(y) en toda la altura (y desde la f.n.): σ = M y/I, τ = 1,5 V/A (1 − 4y²/h²)
  const r = S.flexionSimple(S.rectangular(b, h), M, V, 800);
  const scoMax = r.max.sco;
  const yMax = r.max.y - h / 2;
  const lambdaE = fy / scoMax;           // factor de carga de inicio de plastificación
  const ok = cerca(Math.abs(r.pts[0].s), sMax, 1e-9) && cerca(Math.max(...r.pts.map((q) => q.t)), tMax, 1e-4);
  return { b, h, fy, M, V, A, I, W, sMax, tMax, caso, scoMax, yMax, lambdaE, scoExtrema: sMax, scoNeutra: Math.sqrt(3) * tMax, ok };
}

// ---------------------------------------------------------------------------
// Tema 4 · Compresión compuesta en sección rectangular
// ---------------------------------------------------------------------------
export function ejercicioCompuesta(rng = Math.random) {
  const b = entero(rng, 10, 30) * 10, h = entero(rng, 20, 60) * 10;
  const fy = elegir(rng, [235, 275, 355]);
  const e = Math.round(h * elegir(rng, [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6]));   // excentricidad (mm), hacia arriba
  const A = b * h, I = (b * h ** 3) / 12, W = (b * h * h) / 6;
  const N = -Math.round((entero(rng, 15, 45) / 100) * fy * A / 1000) * 1000;      // compresión (N < 0)
  const M = -N * e;                        // la carga por encima de G comprime la fibra superior
  const sSup = N / A - M / W, sInf = N / A + M / W;
  const dentroNucleo = e <= h / 6;
  // fibra neutra elástica medida desde G (hacia arriba): σ = N/A − M·y/I = 0
  const ynG = (N / A) * (I / M);
  // factor de carga de inicio de plastificación (fibra superior, la más comprimida)
  const lambdaE = fy / Math.abs(sSup);
  // agotamiento plástico: λ·M/Mp + (λ·N/Np)² = 1
  const Np = fy * A, Mp = (fy * b * h * h) / 4;
  const a = (N / Np) ** 2, bb = M / Mp;
  const lambdaP = (-bb + Math.sqrt(bb * bb + 4 * a)) / (2 * a);
  const sec = S.rectangular(b, h), p = S.propiedades(sec);
  const r = S.momentoPlasticoReducido(sec, fy, lambdaP * N, p);
  const ok = cerca(r.M, lambdaP * M, 1e-6);
  return { b, h, fy, e, A, I, W, N, M, sSup, sInf, dentroNucleo, ynG, lambdaE, Np, Mp, lambdaP, ok, ynPlast: r.yn };
}

// ---------------------------------------------------------------------------
// Tema 5 · Viga de un vano: carga de colapso por trabajos virtuales
// ---------------------------------------------------------------------------
export function ejercicioViga(rng = Math.random) {
  const apoyo = elegir(rng, ["biapoyada", "empotrada-apoyada", "biempotrada", "mensula"]);
  const L = entero(rng, 4, 10);                       // m
  const Mp = entero(rng, 6, 30) * 10;                 // kN·m
  const lambda = elegir(rng, [1.12, 1.14, 1.5]);      // coeficiente de forma
  const repartida = rng() < 0.4;
  let viga, Pp, formula;
  if (repartida) {
    viga = { L, apoyo, q: 1, Mp, cargas: [] };
    const k = { "biapoyada": 8, "empotrada-apoyada": 2 * (3 + 2 * Math.SQRT2), "biempotrada": 16, "mensula": 2 }[apoyo];
    Pp = (k * Mp) / L ** 2;
    formula = { "biapoyada": "q_p = 8M_p/L^2", "empotrada-apoyada": "q_p = 2(3+2\\sqrt2)\\,M_p/L^2", "biempotrada": "q_p = 16M_p/L^2", "mensula": "q_p = 2M_p/L^2" }[apoyo];
  } else {
    const a = entero(rng, 1, L - 1);                  // m desde A
    viga = { L, apoyo, cargas: [{ x: a, P: 1 }], Mp };
    const b = L - a;
    Pp = { "biapoyada": (Mp * L) / (a * b), "empotrada-apoyada": (Mp * (2 * L - a)) / (a * b), "biempotrada": (2 * Mp * L) / (a * b), "mensula": Mp / a }[apoyo];
    formula = { "biapoyada": "P_p = M_p L/(ab)", "empotrada-apoyada": "P_p = M_p(2L-a)/(ab)", "biempotrada": "P_p = 2M_p L/(ab)", "mensula": "P_p = M_p/a" }[apoyo];
  }
  const res = V.analisisPlastico(viga);
  const el = V.analisisElastico(viga, Mp / lambda);
  const ok = cerca(res.colapso.lambda, Pp, 1e-5) && res.colapso.estatica.cumple;
  return { viga, apoyo, L, Mp, lambda, repartida, a: viga.cargas[0]?.x, Pp, formula, res, el, nu: Pp / el.lambdaE, ok };
}
