// Motor de cálculo de Mecánica de Rocas, tema 1 (sin dependencias).
// Cargas en kN, longitudes en mm, tensiones en MPa, masas en g, densidades en g/cm³ y velocidades en m/s.

// ---------- Propiedades físicas ----------
// Probeta cilíndrica: densidad seca y porosidad abierta a partir de la masa seca y la saturada
export function probeta(D, H, Ms, Msat) {
  const V = (Math.PI * D * D * H) / 4000;                    // cm³
  return { V, rhod: Ms / V, rhosat: Msat / V, n: (Msat - Ms) / V };   // (1.1), (1.2), con 1 g de agua = 1 cm³
}

// Índice de durabilidad: masas secas inicial y tras cada ciclo
export const durabilidad = (M0, M1, M2) => ({ id1: M1 / M0, id2: M2 / M0 });            // (1.3)
export const CLASES_ID2 = [[0.3, "muy baja"], [0.6, "baja"], [0.85, "media"], [0.95, "media-alta"], [0.98, "alta"], [Infinity, "muy alta"]];
export const claseId2 = (id2) => CLASES_ID2.find(([lim]) => id2 < lim)[1];

// ---------- Resistencia ----------
export const compresion = (P, D) => (4000 * P) / (Math.PI * D * D);                    // (1.4)
export const corrigeEsbeltez = (s, D, H) => s / (0.88 + (0.24 * D) / H);               // (1.5)
export const CLASES_RCS = [[0.25, "—", "suelo"], [1, "R0", "extremadamente blanda"], [5, "R1", "muy blanda"], [25, "R2", "blanda"],
  [50, "R3", "moderadamente dura"], [100, "R4", "dura"], [250, "R5", "muy dura"], [Infinity, "R6", "extremadamente dura"]];
export const claseRCS = (s) => { const [, grado, nombre] = CLASES_RCS.find(([lim]) => s < lim); return { grado, nombre }; };

// Carga puntual. tipo: "diametral" | otro (axial, bloque), en los que cuenta la sección W·D
export function cargaPuntual(P, D, W = null) {
  const De = W == null ? D : Math.sqrt((4 * W * D) / Math.PI);                         // (1.7)
  const Is = (1000 * P) / (De * De), F = (De / 50) ** 0.45;                            // (1.6), (1.8)
  return { De, Is, F, Is50: F * Is };
}
export const esclerometro = (R, gamma) => 10 ** (0.00088 * gamma * R + 1.01);          // (1.10)

// Ensayo brasileño: tracción y compresión en el centro, y tensiones a la altura y del diámetro cargado
export function brasileno(P, D, t) {
  const st = (2000 * P) / (Math.PI * D * t);                                           // (1.11)
  return { st, sc: 3 * st, vertical: (y) => st * ((4 * D * D) / (D * D - 4 * y * y) - 1) };
}

// ---------- Deformabilidad ----------
// Constantes dinámicas. rho en g/cm³, velocidades en m/s, módulos en GPa
export function dinamico(rho, Vp, Vs) {
  const G = (rho * Vs * Vs) / 1e6, nu = (Vp * Vp - 2 * Vs * Vs) / (2 * (Vp * Vp - Vs * Vs));   // (1.15)
  return { G, nu, E: 2 * G * (1 + nu), K: (rho * (Vp * Vp - (4 * Vs * Vs) / 3)) / 1e6 };
}
export const moduloDinamico = (rho, Vp, Vs) => ((rho * Vs * Vs) / 1e6) * (3 * Vp * Vp - 4 * Vs * Vs) / (Vp * Vp - Vs * Vs);   // (1.16)
export const moduloRelativo = (E, sc) => (1000 * E) / sc;                              // (1.13), E en GPa
export const claseModulo = (m) => (m > 500 ? "alto" : m >= 200 ? "medio" : "bajo");

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
const red = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;

// A · Una probeta: densidad, porosidad y compresión simple
export function ejercicioProbeta(rng = Math.random) {
  const D = [50, 54, 63][Math.floor(rng() * 3)], H = red(D * entre(rng, 2.5, 3, 0.1));
  const n0 = entre(rng, 0.01, 0.12, 0.005), G = entre(rng, 2.65, 2.75, 0.01), s0 = entre(rng, 20, 190, 5);
  const V = (Math.PI * D * D * H) / 4000, Ms = red(V * G * (1 - n0), 1), Msat = red(Ms + n0 * V, 1), P = red((s0 * Math.PI * D * D) / 4000);
  const r = probeta(D, H, Ms, Msat), sc = compresion(P, D);
  return { D, H, Ms, Msat, P, ...r, A: (Math.PI * D * D) / 4, sc, ...claseRCS(sc), Gs: r.rhod / (1 - r.n),
           ok: Math.abs(r.rhosat - r.rhod - r.n) < 1e-9 && r.rhod / (1 - r.n) > 2.6 && r.rhod / (1 - r.n) < 2.8 };
}
// B · Carga puntual y esclerómetro sobre la misma roca
export function ejercicioIndices(rng = Math.random) {
  const D = [47.6, 54, 63.5][Math.floor(rng() * 3)], gamma = red(entre(rng, 24, 27.5, 0.5), 1), s0 = entre(rng, 45, 160, 5), K = 23;
  const F = (D / 50) ** 0.45, P = red(((s0 / K / F) * D * D) / 1000, 1);
  const R = red((Math.log10(s0 * entre(rng, 0.85, 1.15, 0.05)) - 1.01) / (0.00088 * gamma));
  const c = cargaPuntual(P, D), s1 = K * c.Is50, s2 = esclerometro(R, gamma);
  return { D, gamma, P, R, K, ...c, s1, s2, dif: Math.abs(s1 - s2) / ((s1 + s2) / 2), c1: claseRCS(s1), c2: claseRCS(s2), ok: s1 > 25 && s2 < 260 };
}
// C · Constantes dinámicas a partir de los tiempos de paso
export function ejercicioOndas(rng = Math.random) {
  const L = entre(rng, 100, 160, 5), rho = red(entre(rng, 2.45, 2.85, 0.05), 2), v0 = entre(rng, 3000, 6000, 100), nu0 = entre(rng, 0.18, 0.32, 0.01);
  const vs0 = v0 * Math.sqrt((1 - 2 * nu0) / (2 * (1 - nu0)));
  const tp = red((1000 * L) / v0, 1), ts = red((1000 * L) / vs0, 1), Vp = (1000 * L) / tp, Vs = (1000 * L) / ts, r = dinamico(rho, Vp, Vs);
  return { L, rho, tp, ts, Vp, Vs, ...r, ok: Math.abs(moduloDinamico(rho, Vp, Vs) - r.E) < 1e-9 * r.E && r.nu > 0.1 && r.nu < 0.4 };
}

// ---------- Formato con coma decimal ----------
export const fmt = (x, d = 2) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
export const tx = (x, d = 2) => fmt(x, d).replace(/[.,]/g, (c) => (c === "." ? "\\," : "{,}"));   // para LaTeX
export const pct = (x, d = 1) => fmt(100 * x, d) + " %";
