// Motor de cálculo de Mecánica de Suelos (sin dependencias).
// Grado de saturación, humedad y densidad relativa van en tanto por uno.
// Pesos específicos en kN/m³; masas en g y volúmenes en cm³ en los ensayos.

export const GW = 9.81;                       // peso específico del agua, kN/m³

// Estado del suelo a partir de G, e y Sr, tomando Vs = 1
export function estado(G, e, Sr, gw = GW) {
  const w = (Sr * e) / G;                     // (1.11)
  const gd = (G * gw) / (1 + e);              // (1.12)
  const g = ((G + Sr * e) * gw) / (1 + e);    // (1.13)
  const gsat = ((G + e) * gw) / (1 + e);      // (1.14)
  return { G, e, Sr, n: e / (1 + e), w, gs: G * gw, gd, g, gsat, gsum: gsat - gw,
           Vs: 1, Vw: Sr * e, Va: (1 - Sr) * e, V: 1 + e, Ws: G * gw, Ww: Sr * e * gw };
}

// Estado a partir de lo que se mide: masa húmeda M, masa seca Md (g), volumen V (cm³) y G.
// Se calcula por fases, sin usar las fórmulas de estado(): así una sirve para comprobar la otra.
export function desdeMuestra(M, Md, V, G, gw = GW) {
  const Vs = Md / G, Vv = V - Vs, Vw = M - Md;
  return { w: (M - Md) / Md, g: (M / V) * gw, gd: (Md / V) * gw, Vs, Vv, Vw,
           Va: Vv - Vw, e: Vv / Vs, n: Vv / V, Sr: Vw / Vv,
           posible: Md > 0 && M >= Md && Vv > 0 && Vw <= Vv * (1 + 1e-9) };
}

export const densidadRelativa = (e, emin, emax) => (emax - e) / (emax - emin);   // (1.16)
export const densidadRelativaGd = (gd, gmin, gmax) => (gmax / gd) * (gd - gmin) / (gmax - gmin);   // (1.17)

const CLASES_DR = [[0.15, "muy suelta"], [0.35, "suelta"], [0.65, "media"], [0.85, "compacta"], [Infinity, "muy compacta"]];
export const compacidad = (dr) => CLASES_DR.find(([lim]) => dr <= lim)[1];

const CLASES_SR = [[0, "seco"], [0.25, "ligeramente húmedo"], [0.5, "húmedo"], [0.75, "muy húmedo"], [0.9999, "mojado"], [Infinity, "saturado"]];
export const gradoHumedad = (sr) => CLASES_SR.find(([lim]) => sr <= lim)[1];

// Rectángulo de lados L ≥ B con esquinas redondeadas de radio r (r ≤ B/2)
export function forma(L, B, r) {
  const rIns = B / 2;
  const rCir = Math.hypot(L / 2 - r, B / 2 - r) + r;
  return { rIns, rCir, S: rIns / rCir, R: r / rIns };     // (1.1)
}

// Índice de huecos de esferas iguales
export const E_CUBICO = 6 / Math.PI - 1;
export const E_DENSO = (3 * Math.SQRT2) / Math.PI - 1;

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
const red = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

// A · Muestra inalterada: los datos se redondean y todo se calcula con los redondeados
export function ejercicioMuestra(rng = Math.random) {
  const G = red(entre(rng, 2.65, 2.75, 0.01), 2);
  const V = entre(rng, 180, 420, 5);
  const e0 = entre(rng, 0.45, 1.05, 0.05), s0 = entre(rng, 0.35, 0.9, 0.05);
  const Md = Math.round((G * V) / (1 + e0));
  const M = Math.round(Md + (s0 * e0 * V) / (1 + e0));
  const r = desdeMuestra(M, Md, V, G);
  const c = estado(G, r.e, r.Sr);
  return { G, V, M, Md, ...r, gsat: c.gsat, gsum: c.gsum,
           ok: Math.abs(c.g - r.g) < 1e-9 && Math.abs(c.w - r.w) < 1e-9 && Math.abs(c.gd - r.gd) < 1e-9 };
}

// B · Densidad in situ por el método de la arena y densidad relativa
export function ejercicioArena(rng = Math.random) {
  const G = 2.65, emin = red(entre(rng, 0.35, 0.45, 0.01), 2), emax = red(entre(rng, 0.75, 0.95, 0.01), 2);
  const dr0 = entre(rng, 0.2, 0.95, 0.05), w = red(entre(rng, 0.04, 0.12, 0.005), 3);
  const rhoA = red(entre(rng, 1.4, 1.55, 0.01), 2);
  const e0 = emax - dr0 * (emax - emin);
  const V0 = entre(rng, 1800, 2800, 50);
  const Mar = Math.round(V0 * rhoA);                         // arena que llena el hueco
  const M = Math.round(((V0 * G) / (1 + e0)) * (1 + w));     // suelo húmedo extraído
  const V = Mar / rhoA, rho = M / V, rhod = rho / (1 + w), e = G / rhod - 1;
  const Dr = densidadRelativa(e, emin, emax);
  const gmin = (G * GW) / (1 + emax), gmax = (G * GW) / (1 + emin);
  return { G, emin, emax, w, rhoA, Mar, M, V, rho, rhod, g: rho * GW, gd: rhod * GW, e, Dr, clase: compacidad(Dr),
           gmin, gmax, ok: Math.abs(densidadRelativaGd(rhod * GW, gmin, gmax) - Dr) < 1e-9 };
}

// C · Terraplén con material de préstamo: se conserva el peso de sólidos
export function ejercicioTerraplen(rng = Math.random) {
  const G = red(entre(rng, 2.66, 2.72, 0.01), 2), VT = entre(rng, 5000, 40000, 1000);
  const eP = red(entre(rng, 0.7, 1.0, 0.05), 2), eT = red(entre(rng, 0.4, 0.55, 0.01), 2);
  const wP = red(entre(rng, 0.04, 0.08, 0.01), 2), wT = red(wP + entre(rng, 0.03, 0.05, 0.01), 2);
  const gdT = (G * GW) / (1 + eT), gdP = (G * GW) / (1 + eP);
  const Ws = gdT * VT, VP = Ws / gdP, Wag = Ws * (wT - wP), Vag = Wag / GW;
  return { G, VT, eP, eT, wP, wT, gdT, gdP, Ws, VP, Wag, Vag, litros: (Vag * 1000) / VP,
           SrT: (wT * G) / eT, ok: Math.abs(VP - (VT * (1 + eP)) / (1 + eT)) < 1e-6 };
}

// ---------- Formato con coma decimal ----------
export const fmt = (x, d = 2) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
export const tx = (x, d = 2) => fmt(x, d).replace(/[.,]/g, (c) => (c === "." ? "\\," : "{,}"));   // para LaTeX
export const pct = (x, d = 1) => fmt(100 * x, d) + " %";
