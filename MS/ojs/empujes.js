// Empujes de Rankine (Tema 7): trasdós vertical y liso, terreno horizontal. kPa, kN/m³, m, grados.
import { GW } from "./suelos.js";
export function rankine(fi) { const s = Math.sin(fi * Math.PI / 180); return { Ka: (1 - s) / (1 + s), Kp: (1 + s) / (1 - s) }; }   // (7.11)
export const activa = (sv, c, fi) => { const { Ka } = rankine(fi); return Ka * sv - 2 * c * Math.sqrt(Ka); };                      // (7.12)
export const pasiva = (sv, c, fi) => { const { Kp } = rankine(fi); return Kp * sv + 2 * c * Math.sqrt(Kp); };                      // (7.13)

// Empuje por metro de muro de altura H. g: peso específico sobre el nivel freático; gs: saturado; q: sobrecarga;
// zw: profundidad del agua en el trasdós. kmin: presión mínima, kmin·σv′ (0: sin tracciones; 0,25: CTE). E: terreno, W: agua, y: altura de la resultante.
export function empuje({ H, g, gs = g, c = 0, fi, q = 0, zw = Infinity, kmin = 0 }, tipo = "activo") {
  const f = tipo === "activo" ? activa : pasiva;
  const sv = (z) => q + g * Math.min(z, zw) + (z > zw ? (gs - GW) * (z - zw) : 0);
  const falta = (z) => f(sv(z), c, fi) - kmin * sv(z), u = (z) => z > zw ? GW * (z - zw) : 0;
  let zs = [0, ...(zw > 0 && zw < H ? [zw] : []), H], z0 = 0;
  for (let i = 1; i < zs.length; i++) {                        // profundidad a la que deja de mandar el mínimo
    const a = falta(zs[i - 1]), b = falta(zs[i]);
    if (a < 0 && b > 0) { z0 = zs[i - 1] - a * (zs[i] - zs[i - 1]) / (b - a); zs.splice(i, 0, z0); break; }
    if (a < 0 && b <= 0) z0 = zs[i];
  }
  const pts = zs.map((z) => ({ z, sv: sv(z), s: Math.max(0, falta(z)) + kmin * sv(z), u: u(z) }));
  let E = 0, W = 0, M = 0;                                     // M: momento respecto al pie
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], h = b.z - a.z;
    for (const k of ["s", "u"]) {
      const A = (a[k] + b[k]) / 2 * h;
      if (k === "s") E += A; else W += A;
      M += a[k] * h * (H - a.z - h / 2) + (b[k] - a[k]) * h / 2 * (H - a.z - 2 * h / 3);
    }
  }
  return { pts, z0, E, W, T: E + W, y: E + W > 0 ? M / (E + W) : 0 };
}
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioMuro(rng = Math.random) {
  const H = entre(rng, 3, 7, 0.5), g = entre(rng, 17, 20, 0.5), fi = entre(rng, 28, 38, 1), q = entre(rng, 5, 20, 5), { Ka } = rankine(fi);
  const r = empuje({ H, g, fi, q });
  return { H, g, fi, q, Ka, s0: Ka * q, sH: Ka * (q + g * H), Eq: Ka * q * H, Eg: Ka * g * H * H / 2, E: r.E, y: r.y };
}
