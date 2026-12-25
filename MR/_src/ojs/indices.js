// Motor de cálculo del tema 6: índice Q de Barton, GSI y relaciones entre clasificaciones.
const acota = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Q (Barton y otros, 1974) ----------
export const JN = [["masivo", 0.75], ["1 familia", 2], ["1 familia y sueltas", 3], ["2 familias", 4], ["2 familias y sueltas", 6], ["3 familias", 9], ["3 familias y sueltas", 12], ["4 o más familias", 15], ["roca triturada", 20]];
export const JR = [["discontinuas", 4], ["onduladas, rugosas", 3], ["onduladas, lisas", 2], ["onduladas, pulidas", 1.5], ["planas, rugosas", 1.5], ["planas, lisas", 1], ["planas, pulidas", 0.5], ["relleno grueso", 1]];
export const JA = [["soldada, muy dura", 0.75], ["sana, solo manchas", 1], ["algo alterada, sin arcilla", 2], ["pátina arcillo-limosa", 3], ["pátina de arcilla blanda", 4], ["relleno fino arenoso", 4], ["relleno fino de arcilla dura", 6], ["relleno fino de arcilla blanda", 8], ["relleno fino expansivo", 10]];
export const JW = [["seco o poca agua", 1], ["caudal medio", 0.66], ["mucha agua, sin relleno", 0.5], ["mucha agua, lava rellenos", 0.33], ["excepcional, disminuye", 0.15], ["excepcional, continuo", 0.075]];
export const ESR = [["mina temporal", 4], ["mina permanente, galería piloto", 1.6], ["almacén, túnel secundario", 1.3], ["carretera o ferrocarril", 1], ["estación, central nuclear", 0.8]];
export function q({ rqd, jn, jr, ja, jw = 1, srf = 1 }) { const r = Math.max(10, rqd), a = r / jn, b = jr / ja, c = jw / srf; return { bloque: a, corte: b, activa: c, qp: a * b, q: a * b * c, fi: Math.atan(b) * 180 / Math.PI }; }   // (6.1), (6.2) y (6.6)
export const CLASES_Q = [[0.001, "G", "excepcionalmente mala"], [0.01, "F", "extremadamente mala"], [0.1, "E", "muy mala"], [1, "D", "mala"], [4, "C", "media"], [10, "B", "buena"], [40, "A", "muy buena"], [100, "A", "extremadamente buena"], [400, "A", "excepcionalmente buena"]];
export const claseQ = (v) => { const c = CLASES_Q.findLast((k) => v >= k[0]) ?? CLASES_Q[0]; return { n: c[1], calidad: c[2] }; };
export const vanoMax = (Q, esr) => 2 * esr * Q ** 0.4;                                    // (6.4)
export const dimEq = (B, esr) => B / esr;                                                // (6.3)
export const qMin = (B, esr) => (B / (2 * esr)) ** 2.5;                                  // Q con el que un vano B no necesita sostenimiento

// ---------- Relaciones ----------
export const rmrDeQ = (Q) => 9 * Math.log(Q) + 44;                                       // (6.9)
export const qDeRmr = (r) => Math.exp((r - 44) / 9);
export const gsiCarta = (rqd, jc) => 1.5 * jc + rqd / 2;                                 // (6.5), Hoek y otros (2013)
export const gsiRmr = (rmrSeco) => rmrSeco > 23 ? rmrSeco - 5 : null;                    // (6.7)
export const gsiQ = (qp) => 9 * Math.log(qp) + 44;                                       // (6.8)
export const ESTRUCTURA = ["en bloques", "muy fracturada", "plegada o alterada", "desintegrada"], SUPERFICIE = ["muy buena", "buena", "media", "mala", "muy mala"];
export const casilla = (rqd, jc) => ({ estructura: rqd > 80 ? "casi masiva" : ESTRUCTURA[acota(Math.floor((80 - rqd) / 20), 0, 3)], superficie: SUPERFICIE[acota(Math.floor((30 - jc) / 6), 0, 4)] });

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1)), elige = (rng, l) => l[Math.floor(rng() * l.length)];
export function ejercicioQ(rng = Math.random) {
  const n = elige(rng, JN.slice(1, 8)), r = elige(rng, JR.slice(0, 7)), a = elige(rng, JA.slice(1, 7)), w = elige(rng, JW.slice(0, 4)), srf = elige(rng, [1, 1, 2.5, 5]), rqd = entre(rng, 5, 95, 5);
  const v = q({ rqd, jn: n[1], jr: r[1], ja: a[1], jw: w[1], srf }); return { rqd, n, r, a, w, srf, ...v, clase: claseQ(v.q) };
}
export function ejercicioVano(rng = Math.random) {
  const Q = elige(rng, [0.5, 0.8, 1.5, 2, 3, 5, 6, 8, 12, 15, 20, 30, 45, 60]), e = elige(rng, ESR.slice(1)), B = entre(rng, 4, 16, 1), v = vanoMax(Q, e[1]); return { Q, e, B, de: dimEq(B, e[1]), v, estable: B <= v, qmin: qMin(B, e[1]) };
}
export function ejercicioGSI(rng = Math.random) {
  let r; do { const rqd = entre(rng, 25, 80, 5) + 2, jc = entre(rng, 6, 26, 1), ps = elige(rng, [8, 10, 15]), psc = elige(rng, [4, 7, 12]), prqd = rqd >= 75 ? 17 : rqd >= 50 ? 13 : 8, n = elige(rng, JN.slice(3, 8)), jr = elige(rng, JR.slice(1, 7)), ja = elige(rng, JA.slice(1, 5));
    const seco = psc + prqd + ps + jc + 15, qp = q({ rqd, jn: n[1], jr: jr[1], ja: ja[1] }).qp; r = { rqd, jc, ps, psc, prqd, seco, n, jr, ja, qp, g: [gsiCarta(rqd, jc), gsiRmr(seco), gsiQ(qp)] }; r.ok = Math.max(...r.g) - Math.min(...r.g) < 16 && Math.min(...r.g) > 15; } while (!r.ok);
  r.media = r.g.reduce((a, b) => a + b) / 3; return r;
}
