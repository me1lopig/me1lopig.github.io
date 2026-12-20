// Tensiones en el terreno (Tema 4). kPa, kN/m³, m, grados. Compresión positiva.
import { GW } from "./suelos.js";
// Perfil: capas [{h, g, gs}] (aparente sobre el agua, saturado debajo), nivel freático a zw, sobrecarga q.
// hc: altura de ascenso capilar, con suelo saturado y u negativa en esa franja.
export function perfil(capas, zw = Infinity, q = 0, hc = 0) {
  const fin = capas.reduce((s, c) => s + c.h, 0), cortes = new Set([0, fin]); let z = 0;
  for (const c of capas) { z += c.h; cortes.add(z); }
  if (zw < fin) cortes.add(Math.max(0, zw)); const zc = Math.max(0, zw - hc); if (hc > 0 && zc < fin) cortes.add(zc);
  const zs = [...cortes].sort((a, b) => a - b), en = (x) => { let a = 0; for (const c of capas) { a += c.h; if (x < a) return c; } return capas.at(-1); };
  let s = q + (zw < 0 ? -GW * zw : 0); const u = (x) => x >= zc && Number.isFinite(zw) ? GW * (x - zw) : 0;
  const pts = [{ z: 0, s, u: u(0), se: s - u(0) }];
  for (let i = 1; i < zs.length; i++) { const m = (zs[i] + zs[i - 1]) / 2, c = en(m); s += (m > zc ? c.gs : c.g) * (zs[i] - zs[i - 1]); 
    if (hc > 0 && Math.abs(zs[i] - zc) < 1e-9) pts.push({ z: zs[i], s, u: 0, se: s });      // salto de u en el borde capilar
    pts.push({ z: zs[i], s, u: u(zs[i]), se: s - u(zs[i]) }); }
  return pts;
}
export const k0 = (fi, ocr = 1, exp) => (1 - Math.sin(fi * Math.PI / 180)) * ocr ** (exp ?? Math.sin(fi * Math.PI / 180));   // (4.6)

// ---- Incrementos por cargas en superficie (Boussinesq) ----
export const puntual = (P, r, z) => 3 * P / (2 * Math.PI * z * z * (1 + (r / z) ** 2) ** 2.5);      // (4.8)
export const circular = (q, R, z) => z === 0 ? q : q * (1 - 1 / (1 + (R / z) ** 2) ** 1.5);          // (4.10)
// Factor de la esquina de un rectángulo. El arcotangente se toma en (0, π)
export function esquina(B, L, z) {
  if (B <= 0 || L <= 0) return 0; if (z <= 0) return 0.25;
  const m = B / z, n = L / z, V = m * m + n * n + 1, V1 = m * m * n * n, a = 2 * m * n * Math.sqrt(V);
  return (a / (V + V1) * (V + 1) / V + Math.atan2(a, V - V1)) / (4 * Math.PI);                         // (4.11)
}
// Incremento bajo un punto (x, y) respecto al centro de un rectángulo B×L, por superposición con signo
export function rectangulo(q, B, L, x, y, z) {
  const s = (a, b) => Math.sign(a) * Math.sign(b) * esquina(Math.abs(a), Math.abs(b), z);
  const [a, b, c, d] = [B / 2 - x, B / 2 + x, L / 2 - y, L / 2 + y];
  return q * (s(a, c) + s(a, d) + s(b, c) + s(b, d));
}
// Faja de ancho B, a distancia x del eje
export function faja(q, B, x, z) { const a = Math.atan2(x + B / 2, z), b = Math.atan2(x - B / 2, z), e = a - b; return q / Math.PI * (e + Math.sin(e) * Math.cos(a + b)); }   // (4.9)
export const reparto21 = (q, B, L, z) => q * B * L / ((B + z) * (L + z));                               // (4.13)
// Medio terraplén (un solo lado), bajo el eje: B1 media coronación, B2 derrame. El terraplén completo es el doble
export function terraplen(q, B1, B2, z) { const a2 = Math.atan(B1 / z), a1 = Math.atan((B1 + B2) / z) - a2; return q / Math.PI * ((B1 + B2) / B2 * (a1 + a2) - B1 / B2 * a2); }
export function profundidad(f, objetivo, a, b) { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > objetivo) a = m; else b = m; } return (a + b) / 2; }

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioPerfil(rng = Math.random) {
  const h1 = entre(rng, 2, 5, 1), h2 = entre(rng, 3, 8, 1), zw = entre(rng, 1, h1, 0.5), g = entre(rng, 16.5, 18.5, 0.5), gs = entre(rng, 19.5, 20.5, 0.5), gs2 = entre(rng, 17.5, 19.5, 0.5), fi = entre(rng, 22, 30, 1);
  const pts = perfil([{ h: h1, g, gs }, { h: h2, g: gs2, gs: gs2 }], zw), b = pts.at(-1), K0 = k0(fi);
  return { h1, h2, zw, g, gs, gs2, fi, pts, ...b, K0, sh: K0 * b.se, sht: K0 * b.se + b.u };
}
export function ejercicioZapata(rng = Math.random) {
  const B = entre(rng, 1.5, 4, 0.5), L = B + entre(rng, 0, 3, 0.5), q = entre(rng, 100, 300, 25), z = entre(rng, 1, 5, 0.5), m = B / 2 / z, n = L / 2 / z, I = esquina(B / 2, L / 2, z);
  return { B, L, q, z, m, n, I, c: 4 * q * I, e: q * esquina(B, L, z), Ie: esquina(B, L, z), ap: reparto21(q, B, L, z) };
}
export function ejercicioRebaja(rng = Math.random) {
  const g = entre(rng, 17, 18.5, 0.5), gs = entre(rng, 19.5, 21, 0.5), z1 = entre(rng, 1, 2, 0.5), dz = entre(rng, 2, 5, 0.5), z = z1 + dz + entre(rng, 2, 6, 1);
  const a = perfil([{ h: z, g, gs }], z1).at(-1), b = perfil([{ h: z, g, gs }], z1 + dz).at(-1);
  return { g, gs, z1, z2: z1 + dz, z, a, b, d: b.se - a.se };
}
