// Figuras del Tema 5 de placas: terreno de Winkler y continuo, normal de Mindlin y molécula de 13 puntos.
import { COLOR } from "./dibujo.js";
import { f, abrir, poli, linea, texto, flecha } from "./dibujo-placas.js";

const G = COLOR.linea, S = COLOR.suave, CUR = 'font-style="italic"', MED = 'text-anchor="middle"', NEG = 'font-weight="600"';
const curva = (fn, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n));

// (a) muelles independientes; (b) terreno continuo
export function figuraTerreno() {
  const W = 700, H = 250, y0 = 92;
  let s = abrir(W, H, 13, "Losa sobre muelles independientes y sobre un terreno continuo");
  const losa = (cx, w, L) => {
    const sup = curva((x) => [cx + x, y0 - 16 + w(x)], -L, L), inf = curva((x) => [cx + x, y0 + w(x)], L, -L);
    return poli([...sup, ...inf], `fill="${COLOR.elast}" stroke="${G}" stroke-width="1.3"`) + flecha([[cx, y0 - 64], [cx, y0 - 18 + w(0)]], COLOR.comp, 3, 11) + texto(cx + 9, y0 - 44, "P", CUR);
  };
  // Winkler
  const c1 = 175, L = 100, w = (x) => 8 + 20 * Math.exp(-((x / 48) ** 2)), base = 186;
  for (let x = -150; x <= 150; x += 20) {
    const y = Math.abs(x) <= L ? y0 + w(x) : y0 + 0, p = [[c1 + x, y]], n = 8, paso = (base - y - 12) / n;
    for (let i = 0; i < n; i++) p.push([c1 + x + (i % 2 ? 5 : -5), y + 6 + (i + 0.5) * paso]);
    p.push([c1 + x, base - 6], [c1 + x, base]); s += linea(p, `stroke="${S}" stroke-width="1.2"`);
  }
  s += `<line x1="${c1 - 160}" x2="${c1 + 160}" y1="${base}" y2="${base}" stroke="${G}" stroke-width="1.6"/>` + losa(c1, w, L);
  s += texto(c1, H - 34, "(a) Winkler: muelles independientes", `${MED} ${NEG}`) + texto(c1, H - 15, "Fuera de la losa el terreno no se mueve", `${MED} font-size="12"`);
  // continuo
  const c2 = 525, g = (x) => (Math.abs(x) <= L ? w(x) : w(L) * Math.exp(-(Math.abs(x) - L) / 42));
  s += poli([...curva((x) => [c2 + x, y0 + g(x)], -160, 160, 120), [c2 + 160, base], [c2 - 160, base]], `fill="#efe6d8" stroke="none"`) + linea(curva((x) => [c2 + x, y0 + g(x)], -160, 160, 120), `stroke="#9a7b4f" stroke-width="1.6"`);
  s += `<line x1="${c2 - 160}" x2="${c2 + 160}" y1="${y0}" y2="${y0}" stroke="${S}" stroke-dasharray="5 4"/>` + losa(c2, w, L);
  s += texto(c2, H - 34, "(b) Terreno continuo", `${MED} ${NEG}`) + texto(c2, H - 15, "El asiento se extiende alrededor de la losa", `${MED} font-size="12"`);
  return s + "</svg>";
}

// Giro de la normal: Kirchhoff y Mindlin
export function figuraMindlin() {
  const W = 700, H = 262, h = 74, ang = 0.3;
  let s = abrir(W, H, 13, "Giro de la normal según Kirchhoff y según Mindlin");
  const panel = (cx, psi) => {
    const x0 = cx - 130, y0 = 78, L = 230, y = (x) => y0 + ang * x - 0.00022 * x * x, d = (x) => ang - 0.00044 * x, xm = 120;
    const n = (x, t) => { const a = Math.atan(d(x)); return [x0 + x - t * Math.sin(a), y(x) + t * Math.cos(a)]; };
    let r = poli([...curva((x) => n(x, -h / 2), 0, L), ...curva((x) => n(x, h / 2), L, 0)], `fill="${COLOR.elast}" stroke="${G}" stroke-width="1.2"`) + linea(curva((x) => n(x, 0), 0, L), `stroke="${S}" stroke-dasharray="6 4"`);
    const m = n(xm, 0), a = Math.atan(d(xm)), R = h / 2 + 34, p = (ang2, t) => [m[0] - t * Math.sin(ang2), m[1] + t * Math.cos(ang2)];
    r += `<line x1="${f(m[0])}" x2="${f(m[0])}" y1="${f(m[1] - R)}" y2="${f(m[1] + R + 14)}" stroke="${S}" stroke-dasharray="4 3"/>`;
    if (psi < 1) r += linea([p(a, -R), p(a, R + 14)], `stroke="${S}" stroke-dasharray="4 3"`);
    r += linea([p(a * psi, -h / 2), p(a * psi, h / 2)], `stroke="${COLOR.trac}" stroke-width="2.6"`) + linea([p(a * psi, h / 2), p(a * psi, R + 14)], `stroke="${COLOR.trac}" stroke-width="1.2"`);
    r += linea([p(a, 0), [m[0] + 62 * Math.cos(a), m[1] + 62 * Math.sin(a)]], `stroke="${COLOR.comp}" stroke-width="1.8"`);
    r += `<circle cx="${f(m[0])}" cy="${f(m[1])}" r="3" fill="${G}"/>`;
    const arco = (de, A, rr, c) => linea(curva((t) => p(t, rr), de, A, 14), `stroke="${c}" stroke-width="1.6"`);
    return { r, m, a, p, arco, R };
  };
  const A = panel(180, 1), B = panel(530, 0.45);
  s += A.r + A.arco(0, A.a, A.R + 4, COLOR.trac); { const q = A.p(A.a, A.R + 14); s += texto(q[0] - 8, q[1] + 6, "∂w/∂x", 'text-anchor="end"'); }
  s += B.r + B.arco(0, B.a * 0.45, B.R + 4, COLOR.trac) + B.arco(B.a * 0.45, B.a, B.R - 6, COLOR.acento);
  { const q = B.p(B.a * 0.2, B.R + 14); s += texto(q[0] + 14, q[1] + 6, "ψ_x"); } { const q = B.p(B.a, B.R + 2); s += texto(q[0] - 10, q[1] + 2, "γ_xz", 'text-anchor="end"'); }
  s += texto(180, H - 14, "(a) Kirchhoff: la normal gira ∂w/∂x", `${MED} ${NEG}`) + texto(530, H - 14, "(b) Mindlin: gira ψ_x y no queda perpendicular", `${MED} ${NEG}`);
  return s + "</svg>";
}

// (a) molécula de 13 puntos; (b) nodos ficticios junto al borde
export function figuraMolecula() {
  const W = 700, H = 300, d = 46, cx = 160, cy = 134;
  let s = abrir(W, H, 13, "Molécula de trece puntos y nodos ficticios del borde");
  const P = (i, j) => [cx + i * d, cy + j * d];
  const pts = [[0, 0, 20], [1, 0, -8], [-1, 0, -8], [0, 1, -8], [0, -1, -8], [1, 1, 2], [1, -1, 2], [-1, 1, 2], [-1, -1, 2], [2, 0, 1], [-2, 0, 1], [0, 2, 1], [0, -2, 1]];
  const ln = (a, b, c = S) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}"/>`;
  s += ln(P(-2, 0), P(2, 0)) + ln(P(0, -2), P(0, 2)) + ln(P(-1, -1), P(1, -1)) + ln(P(-1, 1), P(1, 1)) + ln(P(-1, -1), P(-1, 1)) + ln(P(1, -1), P(1, 1));
  for (const [i, j, c] of pts) {
    const [x, y] = P(i, j), col = c === 20 ? COLOR.trac : c === -8 ? COLOR.comp : "#fff", t = c === 20 || c === -8 ? "#fff" : G;
    s += `<circle cx="${x}" cy="${y}" r="15" fill="${col}" stroke="${G}"/><text x="${x}" y="${y + 4.5}" ${MED} ${NEG} fill="${t}">${c < 0 ? "−" + -c : c}</text>`;
  }
  s += texto(cx, H - 32, "(a) Coeficientes de d⁴·ΔΔw", `${MED} ${NEG}`) + texto(cx, H - 13, "Malla cuadrada de paso d", `${MED} font-size="12"`);
  // borde
  const x0 = 470, y0 = 42, e = 48;
  s += `<rect x="${x0}" y="${y0}" width="${3.4 * e}" height="${4 * e}" fill="${COLOR.elast}"/>`;
  for (let j = 0; j <= 4; j++) s += `<line x1="${x0}" x2="${x0 + 3.4 * e}" y1="${y0 + j * e}" y2="${y0 + j * e}" stroke="${S}" stroke-width="0.8"/>`;
  for (let i = 1; i <= 3; i++) s += `<line y1="${y0}" y2="${y0 + 4 * e}" x1="${x0 + i * e}" x2="${x0 + i * e}" stroke="${S}" stroke-width="0.8"/>`;
  s += `<line x1="${x0}" x2="${x0}" y1="${y0 - 8}" y2="${y0 + 4 * e + 8}" stroke="${G}" stroke-width="2.6"/>`;
  for (let j = 0; j <= 4; j++) for (let i = -1; i <= 3; i++) s += `<circle cx="${x0 + i * e}" cy="${y0 + j * e}" r="${i < 0 ? 5 : 4}" fill="${i < 0 ? "#fff" : i === 0 ? S : G}" stroke="${i < 0 ? COLOR.acento : G}" stroke-width="${i < 0 ? 2 : 1}"/>`;
  const ym = y0 + 2 * e, sello = (x, t) => `<text x="${x}" y="${ym - 11}" ${MED} fill="${G}" stroke="#fff" stroke-width="4" paint-order="stroke" ${NEG}>${t}</text>`;
  s += sello(x0 - e, "w₋₁") + sello(x0 + 16, "w₀") + sello(x0 + e + 4, "w₁");
  s += texto(x0 - e - 12, y0 + 6, "ficticios", `text-anchor="end" font-size="12"`) + texto(x0 + 50, H - 32, "(b) Nodos ficticios al otro lado del borde", `${MED} ${NEG}`);
  s += texto(x0 + 50, H - 13, "Apoyado: w₋₁ = −w₁.  Empotrado: w₋₁ = w₁", `${MED} font-size="12"`);
  return s + "</svg>";
}
