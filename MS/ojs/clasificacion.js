// Granulometría, plasticidad y clasificación de suelos (Tema 2). Porcentajes de 0 a 100.

// Tamaño (mm) por el que pasa el p %, interpolando en escala logarítmica.
// curva: [[tamaño, % que pasa], ...] en cualquier orden. Devuelve null si p queda fuera.
export function tamano(curva, p) {
  const c = [...curva].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < c.length; i++) {
    const [d0, p0] = c[i - 1], [d1, p1] = c[i];
    if (p >= p0 && p <= p1 && p1 > p0) return 10 ** (Math.log10(d0) + (p - p0) / (p1 - p0) * Math.log10(d1 / d0));
  }
  return null;
}
// Porcentaje que pasa por un tamaño d (inversa de tamano)
export function pasa(curva, d) {
  if (d <= curva[0][0]) return curva[0][1];
  for (let i = 1; i < curva.length; i++) {
    const [d0, p0] = curva[i - 1], [d1, p1] = curva[i];
    if (d <= d1) return p0 + (p1 - p0) * Math.log10(d / d0) / Math.log10(d1 / d0);
  }
  return 100;
}
export const coeficientes = (D10, D30, D60) => ({ Cu: D60 / D10, Cc: D30 ** 2 / (D60 * D10) });   // (2.2), (2.3)

export const lineaA = (LL) => 0.73 * (LL - 20);                                                 // (2.9)

// Símbolo de un suelo fino inorgánico en la carta de Casagrande
export function carta(LL, IP) {
  const encima = IP >= lineaA(LL);
  if (LL >= 50) return encima ? "CH" : "MH";
  if (IP < 4 || !encima) return "ML";
  return IP > 7 ? "CL" : "CL-ML";
}

export const NOMBRES = {
  GW: "grava bien graduada", GP: "grava mal graduada", GM: "grava limosa", GC: "grava arcillosa", "GC-GM": "grava limo-arcillosa",
  SW: "arena bien graduada", SP: "arena mal graduada", SM: "arena limosa", SC: "arena arcillosa", "SC-SM": "arena limo-arcillosa",
  CL: "arcilla de baja plasticidad", ML: "limo de baja plasticidad", "CL-ML": "arcilla limosa", CH: "arcilla de alta plasticidad", MH: "limo de alta plasticidad"
};

// SUCS para suelos inorgánicos. p4 y p200: % que pasa; LL e IP de la fracción fina
export function sucs({ p4, p200, Cu, Cc, LL, IP }) {
  if (p200 >= 50) return carta(LL, IP);
  const grava = 100 - p4 > (100 - p200) / 2, L = grava ? "G" : "S";
  const buena = Cu >= (grava ? 4 : 6) && Cc >= 1 && Cc <= 3, g = L + (buena ? "W" : "P");
  if (p200 < 5) return g;
  const f = carta(LL, IP);
  if (p200 > 12) return f === "CL-ML" ? `${L}C-${L}M` : L + (f[0] === "C" ? "C" : "M");
  return `${g}-${L}${f[0] === "C" ? "C" : "M"}`;
}

// Índice de grupo (2.10): entero y nunca negativo
export function indiceGrupo(F, LL, IP, soloPlasticidad = false) {
  const b = 0.01 * (F - 15) * (IP - 10);
  const ig = soloPlasticidad ? b : (F - 35) * (0.2 + 0.005 * (LL - 40)) + b;
  return Math.max(0, Math.round(ig));
}
// AASHTO M 145, por eliminación, del primer grupo al último. np: suelo no plástico
export function aashto({ p10, p40, p200, LL, IP, np = false }) {
  const ip = np ? 0 : IP, ll = np ? 0 : LL;
  if (p200 <= 35) {
    if (p10 <= 50 && p40 <= 30 && p200 <= 15 && ip <= 6) return { grupo: "A-1-a", IG: 0 };
    if (p40 <= 50 && p200 <= 25 && ip <= 6) return { grupo: "A-1-b", IG: 0 };
    if (p40 > 50 && p200 <= 10 && np) return { grupo: "A-3", IG: 0 };
    const grupo = "A-2-" + (ip <= 10 ? (ll <= 40 ? 4 : 5) : (ll <= 40 ? 6 : 7));
    return { grupo, IG: ip <= 10 ? 0 : indiceGrupo(p200, ll, ip, true) };
  }
  const IG = np ? 0 : indiceGrupo(p200, ll, ip);
  if (ip <= 10) return { grupo: ll <= 40 ? "A-4" : "A-5", IG };
  if (ll <= 40) return { grupo: "A-6", IG };
  return { grupo: ip <= ll - 30 ? "A-7-5" : "A-7-6", IG };
}

export const indices = (w, LL, LP) => { const IP = LL - LP; return { IP, IF: (w - LP) / IP, IC: (LL - w) / IP }; };
export const consistencia = (ic) => ic < 0.25 ? "muy blanda" : ic < 0.5 ? "blanda" : ic < 0.75 ? "media" : ic <= 1 ? "dura" : "muy dura";

// Suelos de ejemplo: [tamaño mm, % que pasa]
export const SUELOS = {
  "A · Arena uniforme": { curva: [[0.08, 0], [0.16, 4], [0.2, 12], [0.315, 50], [0.4, 80], [0.63, 98], [1.25, 100]] },
  "B · Grava arenosa bien graduada": { curva: [[0.08, 3], [0.16, 8], [0.4, 18], [1.25, 26], [2, 32], [5, 50], [10, 67], [20, 84], [40, 97], [63, 100]] },
  "C · Arcilla limosa": { curva: [[0.0005, 22], [0.001, 34], [0.002, 46], [0.006, 64], [0.02, 82], [0.063, 94], [0.16, 98], [0.4, 100]] },
  "D · Mezcla discontinua": { curva: [[0.08, 2], [0.16, 10], [0.2, 20], [0.315, 33], [0.4, 37], [1.25, 39], [5, 41], [10, 60], [20, 88], [40, 100]] }
};

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
const red = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
// Ejercicio A: clasificar un suelo. tipo 0: fino; 1: granular limpio; 2: granular con finos
export function ejercicioSucs(rng = Math.random, tipo = Math.floor(rng() * 3)) {
  const LP = entre(rng, 14, 26, 1), IP = entre(rng, 3, 38, 1), LL = LP + IP;
  const p200 = tipo === 0 ? entre(rng, 55, 95, 1) : tipo === 1 ? entre(rng, 1, 4, 1) : entre(rng, 14, 33, 1);
  let p4 = tipo === 0 ? entre(rng, 97, 100, 1) : entre(rng, 35, 92, 1);
  let p10 = Math.round(p200 + (p4 - p200) * 0.8), p40 = Math.round(p200 + (p4 - p200) * 0.45);
  const D10 = red(entre(rng, 0.1, 0.3, 0.02), 2), D30 = red(D10 * entre(rng, 1.6, 5, 0.2), 2), D60 = red(D30 * entre(rng, 1.5, 5, 0.5), 2);
  const { Cu, Cc } = coeficientes(D10, D30, D60);
  if (tipo === 1) {                         // los porcentajes salen de la misma curva que D10, D30 y D60
    const c = [[0.08, p200], [D10, 10], [D30, 30], [D60, 60], [D60 * 5, 100]];
    [p4, p10, p40] = [5, 2, 0.4].map((x) => Math.round(pasa(c, x)));
  }
  const d = { tipo, LP, IP, LL, p4, p10, p40, p200, D10, D30, D60, Cu, Cc, np: tipo === 1 };
  return { ...d, simbolo: sucs(d), aashto: aashto(d), A: lineaA(LL), grava: 100 - p4, arena: p4 - p200 };
}
// Ejercicio B: tamizado de un suelo grueso y limpio (menos del 5 % de finos)
export function ejercicioTamizado(rng = Math.random) {
  const D = [40, 20, 10, 5, 2, 1.25, 0.4, 0.16, 0.08], M = entre(rng, 1000, 2000, 100);
  const peso = D.map((d, i) => i === 0 ? 0 : 0.15 + rng() ** 2), suma = peso.reduce((a, b) => a + b);
  const fondo = Math.round(M * entre(rng, 1, 4, 1) / 100), ret = peso.map((p) => Math.round((M - fondo) * p / suma));
  ret[8] += M - fondo - ret.reduce((a, b) => a + b);          // el redondeo se ajusta en el último tamiz
  let acum = 0;
  const filas = D.map((d, i) => { acum += ret[i]; return { d, ret: ret[i], acum, pasa: 100 * (M - acum) / M }; });
  const curva = filas.map((f) => [f.d, f.pasa]).reverse();
  const [D10, D30, D60] = [10, 30, 60].map((p) => tamano(curva, p)), k = coeficientes(D10, D30, D60);
  const p4 = filas[3].pasa, p200 = filas[8].pasa;
  return { M, fondo, filas, curva, D10, D30, D60, ...k, p4, p200, simbolo: sucs({ p4, p200, ...k, LL: 0, IP: 0 }) };
}
export const actividad = (A) => A < 0.75 ? "inactiva" : A <= 1.25 ? "normal" : "activa";
// Ejercicio C: arcilla sobre la línea A, con su humedad natural y su fracción menor de 2 µm
export function ejercicioConsistencia(rng = Math.random) {
  const LP = entre(rng, 15, 26, 1), IP = entre(rng, 18, 50, 1), LL = LP + IP, w = entre(rng, LP - 3, LL - 1, 1);
  const arcilla = Math.min(70, Math.round(IP / (0.5 + 1.2 * rng())));
  return { LL, LP, w, arcilla, ...indices(w, LL, LP), act: IP / arcilla, simbolo: carta(LL, IP) };
}
