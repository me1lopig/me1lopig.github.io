// Dibujos del Tema 4 de placas: superficies y mapas en coordenadas polares y figuras.
// Las funciones reciben f(r, θ); θ se mide de x hacia y. Sin dependencias.
import { COLOR } from "./dibujo.js";
import { nc } from "./formato.js";
import { f as red, abrir, poli, linea, texto, flecha, perspectiva, escalaDe, leyenda } from "./dibujo-placas.js";

const G = COLOR.linea, S = COLOR.suave, CUR = 'font-style="italic"', MED = 'text-anchor="middle"', C30 = Math.cos(Math.PI / 6);

function celdas(fn, a, b, nr, nt) {
  const r = Array.from({ length: nr + 1 }, (_, i) => b + ((a - b) * i) / nr), t = Array.from({ length: nt + 1 }, (_, j) => (2 * Math.PI * j) / nt);
  const m = r.map((ri) => t.map((tj) => fn(ri, tj)));
  const c = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) c.push({ i, j, v: (m[i][j] + m[i + 1][j] + m[i][j + 1] + m[i + 1][j + 1]) / 4, rm: (r[i] + r[i + 1]) / 2, tm: (t[j] + t[j + 1]) / 2 });
  return { r, t, m, c };
}

// Mapa en planta. marcas: { r, t, texto }
export function mapaPolar(fn, a, b = 0, { titulo = "", unidad = "", dec = 2, ancho = 320, secuencial = false, marcas = [], nr = 16, nt = 60 } = {}) {
  const W = ancho, R = W / 2 - 34, cx = W / 2, cy = 44 + R, H = 2 * R + 100, k = R / a;
  const { r, t, m, c } = celdas(fn, a, b, nr, nt), e = escalaDe(m, secuencial), P = (ri, tj) => [cx + ri * k * Math.cos(tj), cy + ri * k * Math.sin(tj)];
  let s = abrir(W, H, 12, `Mapa de ${titulo.replace(/_/g, "")}`) + texto(cx, 16, titulo, `${MED} font-weight="600"`);
  for (const q of c) { const col = e.color(q.v); s += poli([P(r[q.i], t[q.j]), P(r[q.i + 1], t[q.j]), P(r[q.i + 1], t[q.j + 1]), P(r[q.i], t[q.j + 1])], `fill="${col}" stroke="${col}" stroke-width="0.6"`).replace("/>", `><title>r = ${nc(q.rm / a, 2)} a, θ = ${nc((q.tm * 180) / Math.PI, 0)}°: ${nc(q.v, dec)} ${unidad}</title></polygon>`); }
  s += `<circle cx="${cx}" cy="${red(cy)}" r="${red(R)}" fill="none" stroke="${G}" stroke-width="1.3"/>` + (b > 0 ? `<circle cx="${cx}" cy="${red(cy)}" r="${red(b * k)}" fill="#fff" stroke="${G}" stroke-width="1.3"/>` : "");
  s += flecha([[cx + R, cy], [cx + R + 22, cy]], S, 1.1, 6) + texto(cx + R + 25, cy + 4, "x") + flecha([[cx, cy + R], [cx, cy + R + 18]], S, 1.1, 6) + texto(cx + 6, cy + R + 18, "y");
  for (const q of marcas) { const p = P(q.r, q.t); s += `<circle cx="${red(p[0])}" cy="${red(p[1])}" r="3.6" fill="${COLOR.acento}" stroke="#fff"/><text x="${red(p[0] + 7)}" y="${red(p[1] - 5)}" fill="${G}" stroke="#fff" stroke-width="3" paint-order="stroke" font-weight="600">${q.texto}</text>`; }
  return s + leyenda(cx - 80, cy + R + 26, 160, e, unidad, dec) + "</svg>";
}

// Superficie deformada en perspectiva
export function superficiePolar(fn, a, b = 0, { titulo = "", unidad = "mm", dec = 2, realce = 0.42, ancho = 380, nr = 12, nt = 60 } = {}) {
  const W = ancho, { r, t, m, c } = celdas(fn, a, b, nr, nt), e = escalaDe(m, true), kz = e.abs < 1e-12 ? 0 : (realce * a) / e.abs;
  // en esta perspectiva la circunferencia de radio a mide a·√2·cos 30° en horizontal y a·√2/2 en vertical
  const esc = (W - 90) / (2 * a * Math.SQRT2 * C30), alto = a * Math.SQRT2 * 0.5 * esc, sube = Math.max(0, -e.min * kz) * esc, baja = Math.max(0, e.max * kz) * esc;
  const cy = 34 + alto + sube * 0.8, P0 = perspectiva(W / 2, cy, esc), P = (ri, tj, z = 0) => P0(ri * Math.cos(tj), ri * Math.sin(tj), z), H = cy + alto + Math.max(14, baja) + 46;
  let s = abrir(W, H, 12, "Superficie deformada en perspectiva") + (titulo ? texto(W / 2, 16, titulo, `${MED} font-weight="600"`) : "");
  const cir = (ri) => linea(Array.from({ length: 61 }, (_, i) => P(ri, (2 * Math.PI * i) / 60)), `stroke="${S}" stroke-dasharray="4 3"`);
  s += cir(a) + (b > 0 ? cir(b) : "");
  c.sort((p, q) => p.rm * (Math.cos(p.tm) + Math.sin(p.tm)) - q.rm * (Math.cos(q.tm) + Math.sin(q.tm)));
  for (const q of c) { const v = (i, j) => P(r[i], t[j], m[i][j] * kz); s += poli([v(q.i, q.j), v(q.i + 1, q.j), v(q.i + 1, q.j + 1), v(q.i, q.j + 1)], `fill="${e.color(q.v)}" stroke="#fff" stroke-width="${red(0.15 + (0.45 * q.rm) / a)}" stroke-opacity="0.75"`); }
  const x1 = P(a, 0), x2 = P(a * 1.16, 0), y1 = P(a, Math.PI / 2), y2 = P(a * 1.16, Math.PI / 2);
  s += flecha([x1, x2], G, 1.1, 6) + texto(x2[0] + 4, x2[1] + 6, "x") + flecha([y1, y2], G, 1.1, 6) + texto(y2[0] - 11, y2[1] + 6, "y");
  return s + leyenda(W / 2 - 80, H - 32, 160, e, unidad, dec) + "</svg>";
}

// Elemento diferencial en coordenadas polares: (a) cortantes, (b) momentos
export function figuraElementoPolar() {
  const W = 720, H = 268, r1 = 2.0, r2 = 3.5, t1 = -0.52, t2 = 0.2, h = 0.6, tm = (t1 + t2) / 2, rm = (r1 + r2) / 2;
  let s = abrir(W, H, 13, "Elemento diferencial en coordenadas polares con la carga, los cortantes y los momentos");
  const arco = (r, z, a = t1, b = t2) => Array.from({ length: 17 }, (_, i) => [r, a + ((b - a) * i) / 16, z]);
  const pol = (cx, cy) => { const P = perspectiva(cx, cy, 58); return (r, t, z = 0) => P(r * Math.cos(t), r * Math.sin(t), z); };
  const bloque = (Q) => {
    const m = (ps) => ps.map((p) => Q(...p));
    return poli(m([...arco(r2, -h / 2), ...arco(r2, h / 2).reverse()]), `fill="#dfe7ef" stroke="${G}"`) + poli(m([[r1, t2, -h / 2], [r2, t2, -h / 2], [r2, t2, h / 2], [r1, t2, h / 2]]), `fill="#cdd9e5" stroke="${G}"`)
      + poli(m([...arco(r1, -h / 2), ...arco(r2, -h / 2).reverse()]), `fill="${COLOR.elast}" stroke="${G}"`);
  };
  const ver = (p, d, c = COLOR.trac) => flecha([[p[0], p[1] - d / 2], [p[0], p[1] + d / 2]], c, 2.2, 9);
  // (a)
  const A = pol(38, 52); s += bloque(A);
  const o = A(0, 0), l1 = A(r1, t1, 0), l2 = A(r1, t2, 0);
  s += linea([o, l1], `stroke="${S}" stroke-dasharray="4 3"`) + linea([o, l2], `stroke="${S}" stroke-dasharray="4 3"`) + texto(o[0] - 14, o[1] - 6, "O");
  const an = Array.from({ length: 9 }, (_, i) => A(0.95, t1 + ((t2 - t1) * i) / 8, 0)); s += linea(an, `stroke="${COLOR.acento}" stroke-width="1.6"`); { const q = A(1.22, tm, 0); s += texto(q[0] - 6, q[1] + 6, "dθ"); }
  s += ver(A(r2, tm, 0), 50) + ver(A(rm, t2, 0), 50);
  { const q = A(r1, tm, 0); s += ver([q[0] - 4, q[1] - 26], -46) + texto(q[0] - 10, q[1] - 40, "Q_r", 'text-anchor="end"'); }
  { const q = A(rm, t1, 0); s += ver([q[0] + 6, q[1] - 30], -46) + texto(q[0] + 13, q[1] - 42, "Q_θ"); }
  { const q = A(rm, tm, -h / 2); s += flecha([[q[0], q[1] - 48], q], COLOR.comp, 3, 11) + texto(q[0] + 8, q[1] - 26, "q", CUR); }
  { const q = A(r2, tm, 0); s += texto(q[0] + 10, q[1] + 34, "Q_r + …"); } { const q = A(rm, t2, 0); s += texto(q[0] - 10, q[1] + 38, "Q_θ + …", 'text-anchor="end"'); }
  s += texto(190, H - 34, "(a) Carga y cortantes", `${MED} font-weight="600"`);
  // (b)
  const B = pol(388, 52); s += bloque(B);
  const curva = (fn, a, b) => Array.from({ length: 25 }, (_, i) => fn(a + ((b - a) * i) / 24)), R = 0.5, T = 0.23;
  const tf = t1 + (t2 - t1) * 0.3, tt = t1 + (t2 - t1) * 0.72;
  s += flecha(curva((u) => B(r2 + R * Math.sin(u), tf, R * Math.cos(u)), 0.15, Math.PI - 0.1), COLOR.trac, 2.2, 9);
  // M_θ: sale perpendicular a la cara θ = t2
  const nrm = (r, d, z) => { const x = r * Math.cos(t2) - d * Math.sin(t2), y = r * Math.sin(t2) + d * Math.cos(t2); return B(Math.hypot(x, y), Math.atan2(y, x), z); };
  s += flecha(curva((u) => nrm(r1 + 0.42, R * Math.sin(u), R * Math.cos(u)), 0.15, Math.PI - 0.1), COLOR.trac, 2.2, 9);
  s += flecha(curva((u) => B(r2, tt + (T * Math.sin(u)) / r2, T * Math.cos(u)), -0.6, 4.1), COLOR.comp, 2, 8);
  s += flecha(curva((u) => B(r2 - 0.45 + T * Math.sin(u), t2, T * Math.cos(u)), -0.6, 4.1), COLOR.comp, 2, 8);
  { const q = B(r2 + R, tf, 0); s += texto(q[0] + 6, q[1] + 14, "M_r + …"); } { const q = nrm(r1 + 0.42, R, 0); s += texto(q[0] - 6, q[1] + 16, "M_θ + …", 'text-anchor="end"'); }
  { const q = B(r2, tt, h / 2); s += texto(q[0] + 12, q[1] + 22, "M_rθ + …"); } { const q = B(r2 - 0.45, t2, h / 2); s += texto(q[0] - 14, q[1] + 26, "M_θr + …", 'text-anchor="end"'); }
  s += texto(540, H - 34, "(b) Flectores (rojo) y torsores (azul)", `${MED} font-weight="600"`);
  return s + texto(W / 2, H - 10, "La cara exterior mide (r + dr)dθ y la interior, r·dθ: esa diferencia añade términos al equilibrio.", `${MED} font-size="12"`) + "</svg>";
}

// Equilibrio del disco interior de radio r: Q_r·2πr = −carga interior
export function figuraDisco() {
  const W = 520, H = 200, cx = 210, y = 88, e = 26, L = 190, r = 110;
  let s = abrir(W, H, 13, "Equilibrio vertical del disco interior de radio r");
  s += `<rect x="${cx - L}" y="${y}" width="${2 * L}" height="${e}" fill="${COLOR.elast}" stroke="${S}" stroke-dasharray="5 4"/><rect x="${cx - r}" y="${y}" width="${2 * r}" height="${e}" fill="${COLOR.compClaro}" stroke="${G}" stroke-width="1.5"/>`;
  for (let i = -5; i <= 5; i++) s += flecha([[cx + i * 21, y - 34], [cx + i * 21, y - 4]], COLOR.comp, 1.3, 6);
  s += linea([[cx - 105, y - 34], [cx + 105, y - 34]], `stroke="${COLOR.comp}"`) + texto(cx + 116, y - 22, "q", CUR);
  for (const x of [cx - r, cx + r]) s += flecha([[x, y + e + 22], [x, y - 6 + e / 2]], COLOR.trac, 2.4, 9);
  s += texto(cx + r + 10, y + e + 24, "|Q_r| por unidad de longitud") + texto(cx + r + 10, y + e + 42, "de circunferencia");
  s += `<line x1="${cx}" x2="${cx}" y1="${y - 48}" y2="${y + e + 52}" stroke="${S}" stroke-dasharray="8 3 2 3"/>` + flecha([[cx, y + e + 46], [cx - r, y + e + 46]], G, 1.2, 7) + texto(cx - r / 2, y + e + 41, "r", `${MED} ${CUR}`);
  return s + "</svg>";
}
