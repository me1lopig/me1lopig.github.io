// Dibujos SVG de los interactivos de los Temas 2 (curva y carta) y 7 (Mohr)
import { fmt } from "./suelos.js";
import { coulomb, enPlano } from "./corte.js";
import { lineaA } from "./clasificacion.js";
const TI = "#22303c", AZ = "#1f4e79", RO = "#c0392b", FU = 'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13"';
const cab = (w, h, et) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" style="max-width:100%;height:auto" role="img" aria-label="${et}" ${FU} fill="${TI}">`;

export function svgCurva(curva, marcas) {
  const X = (d) => 60 + (Math.log10(d) + 4) / 6 * 530, Y = (p) => 240 - 2.1 * p;
  let g = "";
  for (let k = -4; k < 3; k++) {
    for (let m = 1; m < 10; m++) { const d = m * 10 ** k; if (d <= 100.1) g += `<line x1="${X(d)}" x2="${X(d)}" y1="30" y2="240" stroke="${m > 1 ? "#e3e9ef" : "#b9c6d2"}" stroke-width=".8"/>`; }
    g += `<text x="${X(10 ** k)}" y="256" text-anchor="middle">${["0,0001", "0,001", "0,01", "0,1", "1", "10", "100"][k + 4]}</text>`;
  }
  for (let p = 0; p <= 100; p += 20) g += `<line x1="60" x2="590" y1="${Y(p)}" y2="${Y(p)}" stroke="#e3e9ef" stroke-width=".8"/><text x="53" y="${Y(p) + 4}" text-anchor="end">${p}</text>`;
  for (const [a, b, n, c] of [[1e-4, .002, "arcilla", "#cfa48f"], [.002, .06, "limo", "#dcc19a"], [.06, 2, "arena", "#ecd08a"], [2, 60, "grava", "#b9c4cd"]])
    g += `<rect x="${X(a)}" y="10" width="${X(b) - X(a)}" height="18" fill="${c}"/><text x="${(X(a) + X(b)) / 2}" y="23" text-anchor="middle" font-size="12">${n}</text>`;
  g += `<polyline points="${curva.map(([d, p]) => `${X(d)},${Y(p)}`).join(" ")}" fill="none" stroke="${AZ}" stroke-width="2.6"/>`;
  for (const [p, d] of marcas) if (d) g += `<path d="M60,${Y(p)} H${X(d)} V240" fill="none" stroke="${RO}" stroke-dasharray="5 3"/><circle cx="${X(d)}" cy="${Y(p)}" r="4" fill="${RO}"/><text x="${X(d) + 6}" y="${Y(p) + 15}" fill="#a02c20" font-weight="600">D${p}</text>`;
  return cab(610, 280, "Curva granulométrica") + g + `<text x="325" y="275" text-anchor="middle">Tamaño (mm)</text><text transform="translate(16,135) rotate(-90)" text-anchor="middle">% que pasa</text></svg>`;
}

export function svgCarta(LL, IP, simbolo) {
  const X = (l) => 45 + 4.6 * l, Y = (i) => 265 - 3.9 * i;
  let g = "";
  for (let v = 0; v <= 100; v += 20) g += `<text x="${X(v)}" y="282" text-anchor="middle">${v}</text>`;
  for (let v = 0; v <= 60; v += 20) g += `<text x="38" y="${Y(v) + 4}" text-anchor="end">${v}</text><line x1="45" x2="505" y1="${Y(v)}" y2="${Y(v)}" stroke="#e3e9ef"/>`;
  g += `<path d="M45,${Y(65)} V265 H505" fill="none" stroke="${TI}"/><line x1="${X(20 + 4 / .73)}" y1="${Y(4)}" x2="${X(100)}" y2="${Y(lineaA(100))}" stroke="${AZ}" stroke-width="2.4"/><line x1="${X(50)}" x2="${X(50)}" y1="265" y2="${Y(37.8)}" stroke="${TI}"/>
    <path d="M${X(12.5)},${Y(4)} H${X(20 + 4 / .73)} L${X(20 + 7 / .73)},${Y(7)} H${X(15.8)} z" fill="#9fb9a4"/>`;
  for (const [l, i, n] of [[36, 24, "CL"], [66, 45, "CH"], [40, 5, "ML"], [74, 15, "MH"]]) g += `<text x="${X(l)}" y="${Y(i)}" text-anchor="middle" font-size="17" font-weight="700" fill="#8a97a3">${n}</text>`;
  g += `<text x="${X(86)}" y="${Y(52)}" text-anchor="end" fill="${AZ}">línea A</text>`;
  const x = X(Math.min(100, LL)), y = Y(Math.min(64, IP));
  return cab(520, 305, "Carta de Casagrande") + g + `<circle cx="${x}" cy="${y}" r="6" fill="${RO}" stroke="#fff" stroke-width="1.5"/><text x="${x + (LL > 80 ? -10 : 10)}" y="${y - 8}" text-anchor="${LL > 80 ? "end" : "start"}" font-weight="700" fill="#a02c20">${simbolo}</text><text x="275" y="301" text-anchor="middle">LL</text><text transform="translate(12,140) rotate(-90)" text-anchor="middle">IP</text></svg>`;
}

// Círculos de Mohr: [{s1, s3, color, trazo, rotulo}], envolvente (c, fi) y plano opcional
// cu: si se da, añade la envolvente horizontal en tensiones totales
export function svgMohr(circulos, c, fi, plano, cu) {
  const max = Math.max(...circulos.map((k) => k.s1), 50) * 1.12, min = Math.min(0, ...circulos.map((k) => k.s3)) * 1.1;
  const tmax = Math.max(...circulos.map((k) => (k.s1 - k.s3) / 2), c) * 1.35;
  const e = Math.min(520 / (max - min), 230 / tmax), ox = 45 - min * e, X = (s) => ox + s * e, Y = (t) => 265 - t * e;
  const paso = [10, 20, 50, 100, 200, 500, 1000].find((p) => (max - min) / p <= 8) ?? 2000;
  let g = "";
  for (let v = 0; v <= max; v += paso) g += `<line x1="${X(v)}" x2="${X(v)}" y1="265" y2="270" stroke="${TI}"/><text x="${X(v)}" y="284" text-anchor="middle" font-size="12">${v}</text>`;
  for (let v = paso; v <= 235 / e; v += paso) g += `<line x1="${ox - 5}" x2="${ox}" y1="${Y(v)}" y2="${Y(v)}" stroke="${TI}"/><text x="${ox - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="12">${v}</text>`;
  g += `<path d="M${ox},25 V265 M40,265 H585" stroke="${TI}" stroke-width="1.4" fill="none"/>`;
  const sf = Math.min(540 / e + min, fi > 0 ? (238 / e - c) / Math.tan(fi * Math.PI / 180) : Infinity);
  g += `<line x1="${X(0)}" y1="${Y(c)}" x2="${X(sf)}" y2="${Y(coulomb(sf, c, fi))}" stroke="${TI}" stroke-width="2"/>`;
  if (cu != null) g += `<path d="M${X(0)},${Y(cu)} H${X(max)}" stroke="${AZ}" stroke-width="2"/><text x="${X(max) - 4}" y="${Y(cu) - 7}" text-anchor="end" fill="${AZ}" font-weight="600">cᵤ = ${fmt(cu, 0)} kPa, φᵤ = 0</text>`;
  for (const k of circulos) { const r = (k.s1 - k.s3) / 2 * e; g += `<path d="M${X(k.s3)},265 A${r},${r} 0 0 1 ${X(k.s1)},265" fill="${k.relleno ?? "none"}" stroke="${k.color}" stroke-width="2.4" ${k.trazo ? 'stroke-dasharray="6 4"' : ""}/>`; }
  if (plano != null) { const k = circulos[0], p = enPlano(k.s1, k.s3, plano); g += `<line x1="${X((k.s1 + k.s3) / 2)}" y1="265" x2="${X(p.s)}" y2="${Y(p.t)}" stroke="#66717b" stroke-dasharray="4 3"/><circle cx="${X(p.s)}" cy="${Y(p.t)}" r="5" fill="${RO}"/>`; }
  return cab(600, 305, "Círculos de Mohr y envolvente de rotura") + g + `<text x="585" y="302" text-anchor="end">tensión normal (kPa)</text><text x="${ox + 8}" y="22">τ (kPa)</text></svg>`;
}

// Muro con su ley de empujes: r = empuje(...), H altura, zw nivel freático
export function svgMuro(r, H, zw, minimo = false) {
  const e = 220 / H, Y = (z) => 40 + z * e, m = Math.max(...r.pts.map((p) => p.s + p.u), 1), k = 210 / m, x0 = 160;
  const pol = (f, g) => r.pts.map((p) => `${x0 + f(p) * k},${Y(p.z)}`).concat([...r.pts].reverse().map((p) => `${x0 + g(p) * k},${Y(p.z)}`)).join(" ");
  const b = r.pts.at(-1);
  let g = `<rect x="${x0}" y="40" width="400" height="220" fill="#f1e6d4"/><path d="M110,260 L128,40 H${x0} V260 z" fill="#b9c4cd" stroke="${TI}"/><path d="M20,260 H580 M${x0},40 H560" stroke="${TI}" stroke-width="1.4"/>`;
  if (zw < H) g += `<rect x="${x0}" y="${Y(zw)}" width="400" height="${(H - zw) * e}" fill="#8fc3ea" opacity=".3"/><path d="M400,${Y(zw)} H560" stroke="${AZ}" stroke-dasharray="6 3"/><text x="556" y="${Y(zw) + 16}" text-anchor="end" fill="${AZ}">nivel freático</text>`;
  g += `<polygon points="${pol((p) => p.s, () => 0)}" fill="rgba(192,57,43,.35)" stroke="${RO}" stroke-width="1.6"/>`;
  if (r.W > 0) g += `<polygon points="${pol((p) => p.s + p.u, (p) => p.s)}" fill="rgba(31,78,121,.35)" stroke="${AZ}" stroke-width="1.6"/>`;
  if (r.z0 > 0) g += `<path d="M${x0 + 8},${Y(0)} V${Y(r.z0)}" stroke="${TI}" stroke-width="3" stroke-dasharray="3 3"/><text x="${x0 + 16}" y="${Math.max(56, Y(r.z0 / 2) + 4)}">${minimo ? "mínimo del CTE" : "tracción"}: ${fmt(r.z0)} m</text>`;
  if (r.T > 0) g += `<path d="M${x0 + 300},${Y(H - r.y)} H${x0 + 6}" stroke="${TI}" stroke-width="2.4"/><path d="M${x0 + 2},${Y(H - r.y)} l12,-5 v10 z" fill="${TI}"/><text x="${x0 + 306}" y="${Y(H - r.y) + 4}" font-weight="700">${fmt(r.T, 0)} kN/m</text>`;
  g += `<text x="${x0}" y="278">en la base: ${fmt(b.s, 1)} kPa del terreno${r.W > 0 ? ` + ${fmt(b.u, 1)} kPa del agua` : ""}</text><text x="100" y="150" text-anchor="end">H = ${fmt(H, 1)} m</text>`;
  return cab(600, 290, "Muro con la ley de empujes del terreno y del agua") + g + "</svg>";
}
