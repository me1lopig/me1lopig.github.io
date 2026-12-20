// Dibujos SVG de los interactivos del Tema 1 (devuelven texto SVG)
import { fmt } from "./suelos.js";
const TI = "#22303c", FU = 'font-family="Segoe UI, Helvetica, Arial, sans-serif"';

// Diagrama de fases a escala con Vs = 1. La escala se fija con eMax para comparar estados.
export function svgFases(s, eMax = 1.5) {
  const X = 190, A = 150, Y0 = 290, k = 250 / (1 + eMax);
  const hs = k, hw = s.Vw * k, ha = s.Va * k;
  const ys = Y0 - hs, yw = ys - hw, ya = yw - ha;
  const caja = (y, h, c, n) => h < 0.5 ? "" :
    `<rect x="${X}" y="${y}" width="${A}" height="${h}" fill="${c}" stroke="${TI}"/>` +
    (h > 15 ? `<text x="${X + A / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-weight="600">${n}</text>` : "");
  const izq = (y, h, n) => h < 12 ? "" : `<text x="${X - 10}" y="${y + h / 2 + 5}" text-anchor="end">${n}</text>`;
  const der = (y, h, n) => h < 12 ? "" : `<text x="${X + A + 10}" y="${y + h / 2 + 5}">${n}</text>`;
  return `<svg viewBox="0 0 560 312" width="560" style="max-width:100%;height:auto" role="img" aria-label="Diagrama de fases a escala" ${FU} font-size="14" fill="${TI}">
    <text x="${X - 10}" y="18" text-anchor="end" font-weight="600" fill="#1f4e79">Volúmenes</text>
    <text x="${X + A + 10}" y="18" font-weight="600" fill="#1f4e79">Pesos (kN)</text>
    ${caja(ys, hs, "#c79a5b", "Sólidos")}${caja(yw, hw, "#8fc3ea", "Agua")}${caja(ya, ha, "#ffffff", "Aire")}
    ${izq(ys, hs, "Vs = 1 m³")}${izq(yw, hw, `Vw = ${fmt(s.Vw)} m³`)}${izq(ya, ha, `Va = ${fmt(s.Va)} m³`)}
    ${der(ys, hs, `Ws = G·γw = ${fmt(s.Ws, 1)}`)}${der(yw, hw, `Ww = Sr·e·γw = ${fmt(s.Ww, 1)}`)}${der(ya, ha, "0")}
    <text x="${X + A / 2}" y="307" text-anchor="middle" font-size="12.5">V = 1 + e = ${fmt(s.V)} m³</text></svg>`;
}

// Partícula rectangular redondeada con los círculos inscrito y circunscrito
export function svgForma(L, B, r, f) {
  const k = 200 / Math.hypot(L, B), l = L * k, b = B * k, q = r * k, cx = 150, cy = 125;
  const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => q < 1 ? "" :
    `<circle cx="${cx + i * (l / 2 - q)}" cy="${cy + j * (b / 2 - q)}" r="${q}" fill="none" stroke="#2c7a4b" stroke-dasharray="4 3"/>`).join("");
  return `<svg viewBox="0 0 480 250" width="480" style="max-width:100%;height:auto" role="img" aria-label="Partícula con círculo inscrito y circunscrito" ${FU} font-size="13.5" fill="${TI}">
    <circle cx="${cx}" cy="${cy}" r="${f.rCir * k}" fill="#eef4fa" stroke="#1f6fb2" stroke-width="1.6"/>
    <rect x="${cx - l / 2}" y="${cy - b / 2}" width="${l}" height="${b}" rx="${q}" fill="#c79a5b" stroke="#5f4522" stroke-width="1.4"/>
    <circle cx="${cx}" cy="${cy}" r="${f.rIns * k}" fill="none" stroke="#c0392b" stroke-width="1.6"/>${esq}
    <g transform="translate(285,82)"><circle cx="8" r="7" fill="none" stroke="#1f6fb2" stroke-width="1.6"/><text x="24" y="5">menor círculo circunscrito</text>
    <circle cx="8" cy="30" r="7" fill="none" stroke="#c0392b" stroke-width="1.6"/><text x="24" y="35">mayor círculo inscrito</text>
    <circle cx="8" cy="60" r="7" fill="none" stroke="#2c7a4b" stroke-dasharray="4 3"/><text x="24" y="65">curvatura de las esquinas</text></g></svg>`;
}

// Barra de compacidad: emáx a la izquierda (suelta), emín a la derecha (compacta)
export function svgCompacidad(e, emin, emax, dr, clase) {
  const x = (p) => 30 + 520 * p, t = [0, 0.15, 0.35, 0.65, 0.85, 1];
  const c = ["#f7ecc8", "#efd99f", "#dfbd73", "#c79a5b", "#a9784a"], n = ["muy suelta", "suelta", "media", "compacta", "muy compacta"];
  return `<svg viewBox="0 0 580 118" width="580" style="max-width:100%;height:auto" role="img" aria-label="Densidad relativa ${fmt(100 * dr, 0)} %, ${clase}" ${FU} font-size="12.5" fill="${TI}">
    ${c.map((q, i) => `<rect x="${x(t[i])}" y="42" width="${520 * (t[i + 1] - t[i])}" height="30" fill="${q}" stroke="#fff"/><text x="${x((t[i] + t[i + 1]) / 2)}" y="61" text-anchor="middle" font-size="${i === 4 ? 10.5 : 11.5}">${n[i]}</text>`).join("")}
    ${t.map((p) => `<text x="${x(p)}" y="88" text-anchor="middle">${100 * p} %</text>`).join("")}
    <text x="30" y="108">emáx = ${fmt(emax)}</text><text x="550" y="108" text-anchor="end">emín = ${fmt(emin)}</text>
    <path d="M${x(dr)},40 l-7,-11 h14 z" fill="#c0392b"/><text x="${Math.min(500, Math.max(80, x(dr)))}" y="21" text-anchor="middle" font-weight="600" font-size="14">e = ${fmt(e)} · Dr = ${fmt(100 * dr, 0)} %</text></svg>`;
}
