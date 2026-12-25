// Motor de cálculo del tema 5: clasificaciones geomecánicas (RQD, RMR, SMR) y carga sobre el sostenimiento.
const G = Math.PI / 180, acota = (v, a, b) => Math.min(b, Math.max(a, v));
const tramo = (v, t) => t.find(([lim]) => v >= lim)[1];                                  // tablas de mayor a menor: [límite inferior, valor]

// ---------- RQD ----------
export function rqd(piezas, total) { const cuenta = piezas.filter((p) => p >= 10), suma = cuenta.reduce((a, b) => a + b, 0), rec = piezas.reduce((a, b) => a + b, 0); return { suma, rqd: (100 * suma) / total, rec: (100 * rec) / total }; }   // cm, (5.3)
export const calidadRQD = (v) => tramo(v, [[90, "muy buena"], [75, "buena"], [50, "media"], [25, "mala"], [-Infinity, "muy mala"]]);
export const rqdJv = (Jv) => acota(110 - 2.5 * Jv, 0, 100);                               // (5.4), Palmström (2005)
export const rqdJvAntigua = (Jv) => acota(115 - 3.3 * Jv, 0, 100);                        // Palmström (1982)

// ---------- Carga sobre el sostenimiento ----------
// Altura de roca de Terzaghi (1946), con los tipos 4 a 6 reducidos después a la mitad: [mín, máx] en función de B y Ht
export const TERZAGHI = [
  ["1. Dura e intacta", () => [0, 0]], ["2. Dura estratificada", (B) => [0, 0.5 * B]], ["3. Masiva, algo diaclasada", (B) => [0, 0.25 * B]],
  ["4. En bloques, moderada", (B, H) => [0.25 * B, 0.2 * (B + H)]], ["5. Muy fracturada", (B, H) => [0.2 * (B + H), 0.6 * (B + H)]],
  ["6. Triturada", (B, H) => [0.6 * (B + H), 1.1 * (B + H)]], ["7. Fluyente, prof. media", (B, H) => [1.1 * (B + H), 2.1 * (B + H)]], ["8. Fluyente, gran prof.", (B, H) => [2.1 * (B + H), 4.5 * (B + H)]]];
export const terzaghi = (n, B, H) => TERZAGHI[n - 1][1](B, H).sort((a, b) => a - b);
export const protodyakonov = (f, B, gamma) => ({ h: B / (2 * f), p: (gamma * B) / (3 * f), Q: (gamma * B * B) / (3 * f) });   // (5.1) y (5.2), kPa
export const unal = (RMR, B, gamma) => ((100 - RMR) / 100) * gamma * B;                    // (5.7), kPa

// ---------- RMR (Bieniawski, 1989) ----------
export const PUNTOS = {
  sc: [[250, 15], [100, 12], [50, 7], [25, 4], [5, 2], [1, 1], [-Infinity, 0]],
  rqd: [[90, 20], [75, 17], [50, 13], [25, 8], [-Infinity, 3]],
  s: [[2, 20], [0.6, 15], [0.2, 10], [0.06, 8], [-Infinity, 5]]
};
export const ESTADO = {
  persistencia: [["menos de 1 m", 6], ["1 – 3 m", 4], ["3 – 10 m", 2], ["10 – 20 m", 1], ["más de 20 m", 0]],
  abertura: [["cerrada", 6], ["menos de 0,1 mm", 5], ["0,1 – 1 mm", 4], ["1 – 5 mm", 1], ["más de 5 mm", 0]],
  rugosidad: [["muy rugosa", 6], ["rugosa", 5], ["algo rugosa", 3], ["lisa", 1], ["pulida", 0]],
  relleno: [["sin relleno", 6], ["duro, menos de 5 mm", 4], ["duro, más de 5 mm", 2], ["blando, menos de 5 mm", 2], ["blando, más de 5 mm", 0]],
  alteracion: [["sana", 6], ["algo alterada", 5], ["moderada", 3], ["muy alterada", 1], ["descompuesta", 0]]
};
export const AGUA = [["seco", 15], ["algo húmedo", 10], ["húmedo", 7], ["goteo", 4], ["flujo", 0]];
export const ORIENTACION = ["muy favorable", "favorable", "media", "desfavorable", "muy desfavorable"];
export const AJUSTE = { "túnel": [0, -2, -5, -10, -12], "cimentación": [0, -2, -7, -15, -25] };
export const opciones = (t) => t.map((q) => q[0]);
export const puntosDe = (t, nombre) => t.find((q) => q[0] === nombre)[1];
export function rmr({ sc, rqd, s, agua, obra, orient, ...e }) {                            // (5.5) y (5.6)
  const p = { sc: tramo(sc, PUNTOS.sc), rqd: tramo(rqd, PUNTOS.rqd), s: tramo(s, PUNTOS.s), estado: Object.keys(ESTADO).reduce((a, k) => a + puntosDe(ESTADO[k], e[k]), 0), agua: puntosDe(AGUA, agua) };
  const basico = p.sc + p.rqd + p.s + p.estado + p.agua, ajuste = obra ? AJUSTE[obra][ORIENTACION.indexOf(orient)] : 0;
  return { ...p, basico, ajuste, rmr: Math.max(0, basico + ajuste) };
}
const CLASES = [["V", "muy mala"], ["IV", "mala"], ["III", "media"], ["II", "buena"], ["I", "muy buena"]];
export const clase = (v) => { const k = acota(Math.ceil(Math.round(v) / 20) - 1, 0, 4); return { n: CLASES[k][0], calidad: CLASES[k][1], k }; };   // 0-20, 21-40, 41-60…

// ---------- SMR (Romana, 1985) ----------
export const dif = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); };
export const EXCAVACION = [["talud natural", 15], ["precorte", 10], ["voladura suave", 8], ["voladura normal o mecánica", 0], ["voladura deficiente", -8]];
export function factores({ as, bs, aj, bj, vuelco = false }) {
  const A = dif(aj, vuelco ? as + 180 : as), C = vuelco ? bj + bs : bj - bs;
  const F1 = A > 30 ? 0.15 : A > 20 ? 0.4 : A > 10 ? 0.7 : A > 5 ? 0.85 : 1;
  const F2 = vuelco ? 1 : bj < 20 ? 0.15 : bj < 30 ? 0.4 : bj < 35 ? 0.7 : bj <= 45 ? 0.85 : 1;
  const F3 = vuelco ? (C < 110 ? 0 : C <= 120 ? -6 : -25) : C > 10 ? 0 : C > 0 ? -6 : C === 0 ? -25 : C >= -10 ? -50 : -60;
  return { A, C, F1, F2, F3 };
}
export function smr({ rmrb, F4, ...g }) { const f = factores(g), v = rmrb + f.F1 * f.F2 * f.F3 + F4; return { ...f, F4, ajuste: f.F1 * f.F2 * f.F3, smr: acota(v, 0, 100) }; }   // (5.8)
export const f1Formula = (A) => (1 - Math.sin(A * G)) ** 2, f2Formula = (b) => Math.min(1, Math.tan(b * G) ** 2);   // (5.9) y (5.10)
export const ESTABILIDAD = { I: "totalmente estable", II: "estable", III: "parcialmente estable", IV: "inestable", V: "totalmente inestable" };

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1)), elige = (rng, l) => l[Math.floor(rng() * l.length)];
export function ejercicioRQD(rng = Math.random) {
  let r; do { const piezas = Array.from({ length: 6 }, () => rng() < 0.4 ? entre(rng, 3, 9, 1) : entre(rng, 11, 38, 1)), total = elige(rng, [120, 150]); r = { piezas, total, ...rqd(piezas, total) }; r.ok = r.rec <= 97 && piezas.some((p) => p < 10) && r.suma > 0; } while (!r.ok); return r;
}
export function ejercicioRMR(rng = Math.random) {
  const e = Object.fromEntries(Object.entries(ESTADO).map(([k, t]) => [k, elige(rng, opciones(t).slice(0, 4))]));
  const d = { sc: entre(rng, 15, 180, 5) + 2, rqd: entre(rng, 20, 95, 5) + 1, s: elige(rng, [0.1, 0.15, 0.3, 0.4, 0.8, 1.2]), agua: elige(rng, opciones(AGUA)), obra: elige(rng, Object.keys(AJUSTE)), orient: elige(rng, ORIENTACION), ...e };
  const r = rmr(d); return { d, ...r, clase: clase(r.rmr), pE: Object.keys(ESTADO).map((k) => puntosDe(ESTADO[k], d[k])) };
}
export function ejercicioSMR(rng = Math.random) {
  let r; do { const as = entre(rng, 0, 355, 5), bs = entre(rng, 55, 75, 5), vuelco = rng() < 0.35, D = entre(rng, 2, 28, 1), aj = (as + (vuelco ? 180 : 0) + (rng() < 0.5 ? -D : D) + 360) % 360, bj = vuelco ? entre(rng, 50, 85, 1) : entre(rng, 22, 80, 1), ex = elige(rng, EXCAVACION), rmrb = entre(rng, 45, 78, 1);
    r = { as, bs, aj, bj, vuelco, ex: ex[0], rmrb, ...smr({ rmrb, as, bs, aj, bj, vuelco, F4: ex[1] }) }; r.ok = ![5, 10, 20].includes(r.A) && ![20, 30, 35, 45].includes(bj) && ![10, -10, 110, 120].includes(r.C) && r.smr > 0 && r.smr < 100 && Math.abs(r.C) > 1; r.clase = clase(r.smr); } while (!r.ok); return r;
}
