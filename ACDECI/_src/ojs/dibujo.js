// Dibujos SVG de los interactivos: sección con sus zonas plásticas y diagramas de
// deformaciones y tensiones, vigas con su mecanismo y su ley de flectores, y la celosía
// de tres barras. Devuelven cadenas SVG (sin dependencias).

import { nc } from "./formato.js";

export const COLOR = {
  linea: "#16324f", suave: "#8a9bb0", rejilla: "#e3e9ef",
  comp: "#2f6db5", compClaro: "#cfe0f5",     // compresión
  trac: "#c0392b", tracClaro: "#f6d5d0",     // tracción
  elast: "#eef2f6", rotula: "#ffffff", acento: "#d98b0b",
};

const f = (x) => (Math.round(x * 100) / 100).toString();

// Contorno de la sección (simétrica respecto al eje vertical) como polígono
function contorno(sec, X, Y) {
  const der = [], izq = [];
  for (const c of sec.capas) {
    der.push([X(c.b0 / 2), Y(c.y0)], [X(c.b1 / 2), Y(c.y1)]);
    izq.push([X(-c.b0 / 2), Y(c.y0)], [X(-c.b1 / 2), Y(c.y1)]);
  }
  return [...der, ...izq.reverse()].map((p) => p.map(f).join(",")).join(" ");
}

// Hueco interior del tubo y del cajón: se dibuja encima en blanco
function huecos(sec, X, Y) {
  if (sec.tipo === "cajon") {
    const { B, H, t } = sec.dims;
    return `<rect x="${f(X(-B / 2 + t))}" y="${f(Y(H - t))}" width="${f(X(B / 2 - t) - X(-B / 2 + t))}" height="${f(Y(t) - Y(H - t))}" fill="#fff" stroke="${COLOR.linea}" stroke-width="1.2"/>`;
  }
  if (sec.tipo === "tubo") {
    const { D, t } = sec.dims;
    return `<circle cx="${f(X(0))}" cy="${f(Y(D / 2))}" r="${f(X(D / 2 - t) - X(0))}" fill="#fff" stroke="${COLOR.linea}" stroke-width="1.2"/>`;
  }
  return "";
}

// Sección + deformaciones + tensiones para un estado calculado con secciones.estado()
export function dibujoEstado(sec, est, mat, opciones = {}) {
  const W = opciones.ancho ?? 640, H = opciones.alto ?? 320;
  const m = 34, alto = H - 2 * m;
  const p = est.p;
  const anchoMax = Math.max(...sec.capas.map((c) => Math.max(c.b0, c.b1)));
  const esc = Math.min(alto / sec.h, 170 / anchoMax);
  const cx = 120;
  const y0 = H - m - (alto - sec.h * esc) / 2;
  const X = (x) => cx + x * esc, Y = (y) => y0 - y * esc;
  const ef = mat.fy / mat.E;
  const id = "s" + Math.random().toString(36).slice(2, 7);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" font-family="Source Sans 3, sans-serif" font-size="12">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<defs><clipPath id="${id}"><polygon points="${contorno(sec, X, Y)}"/></clipPath></defs>`;
  // sección y zonas plásticas
  s += `<polygon points="${contorno(sec, X, Y)}" fill="${COLOR.elast}" stroke="none"/>`;
  if (est.fase !== "elástica" && est.yLim && est.yLim[0] !== null) {
    const [ya, yb] = est.yLim;
    // por encima de yb y por debajo de ya |ε| > εf
    const sup = est.epsSup < 0 ? COLOR.compClaro : COLOR.tracClaro;
    const inf = est.epsInf < 0 ? COLOR.compClaro : COLOR.tracClaro;
    if (yb < sec.h) s += `<rect clip-path="url(#${id})" x="0" y="${f(Y(sec.h))}" width="${cx * 2}" height="${f(Math.max(0, Y(Math.max(yb, 0)) - Y(sec.h)))}" fill="${sup}"/>`;
    if (ya > 0) s += `<rect clip-path="url(#${id})" x="0" y="${f(Y(Math.min(ya, sec.h)))}" width="${cx * 2}" height="${f(Math.max(0, Y(0) - Y(Math.min(ya, sec.h))))}" fill="${inf}"/>`;
  }
  s += `<polygon points="${contorno(sec, X, Y)}" fill="none" stroke="${COLOR.linea}" stroke-width="1.4"/>`;
  s += huecos(sec, X, Y);
  // centro de gravedad
  s += `<line x1="${f(X(-anchoMax / 2) - 12)}" x2="${f(X(anchoMax / 2) + 12)}" y1="${f(Y(p.yG))}" y2="${f(Y(p.yG))}" stroke="${COLOR.suave}" stroke-dasharray="2 3"/>`;
  s += `<circle cx="${f(X(0))}" cy="${f(Y(p.yG))}" r="3" fill="${COLOR.linea}"/><text x="${f(X(0) + 6)}" y="${f(Y(p.yG) - 5)}" fill="${COLOR.linea}">G</text>`;
  // fibra neutra
  const xEps = 300, xSig = 500, aEps = 70, aSig = 90;
  if (est.yn !== null && est.yn > -0.25 * sec.h && est.yn < 1.25 * sec.h) {
    s += `<line x1="${f(X(-anchoMax / 2) - 20)}" x2="${xSig + aSig + 10}" y1="${f(Y(est.yn))}" y2="${f(Y(est.yn))}" stroke="${COLOR.acento}" stroke-width="1.3" stroke-dasharray="7 4"/>`;
    s += `<text x="${f(X(-anchoMax / 2) - 22)}" y="${f(Y(est.yn) + 4)}" text-anchor="end" fill="${COLOR.acento}">f.n.</text>`;
  }
  // diagrama de deformaciones (escala: εf ↔ aEps/2… limitado)
  const eMax = Math.max(Math.abs(est.epsSup ?? 0), Math.abs(est.epsInf ?? 0), ef);
  const XE = (e) => xEps + (e / eMax) * aEps;
  s += `<text x="${xEps}" y="${m - 14}" text-anchor="middle" fill="${COLOR.linea}" font-weight="600">Deformaciones ε</text>`;
  s += `<line x1="${xEps}" x2="${xEps}" y1="${f(Y(0))}" y2="${f(Y(sec.h))}" stroke="${COLOR.linea}"/>`;
  for (const e of [-ef, ef]) s += `<line x1="${f(XE(e))}" x2="${f(XE(e))}" y1="${f(Y(0))}" y2="${f(Y(sec.h))}" stroke="${COLOR.suave}" stroke-dasharray="3 3"/>`;
  s += `<text x="${f(XE(ef))}" y="${f(Y(0) + 14)}" text-anchor="middle" fill="${COLOR.suave}">εf</text><text x="${f(XE(-ef))}" y="${f(Y(0) + 14)}" text-anchor="middle" fill="${COLOR.suave}">−εf</text>`;
  if (est.eps) {
    s += `<polygon points="${xEps},${f(Y(0))} ${f(XE(est.epsInf))},${f(Y(0))} ${f(XE(est.epsSup))},${f(Y(sec.h))} ${xEps},${f(Y(sec.h))}" fill="${COLOR.rejilla}" stroke="${COLOR.linea}"/>`;
  }
  // diagrama de tensiones
  const XS = (sg) => xSig + (sg / mat.fy) * aSig;
  s += `<text x="${xSig}" y="${m - 14}" text-anchor="middle" fill="${COLOR.linea}" font-weight="600">Tensiones σ</text>`;
  for (const sg of [-mat.fy, mat.fy]) s += `<line x1="${f(XS(sg))}" x2="${f(XS(sg))}" y1="${f(Y(0))}" y2="${f(Y(sec.h))}" stroke="${COLOR.suave}" stroke-dasharray="3 3"/>`;
  s += `<text x="${f(XS(mat.fy))}" y="${f(Y(0) + 14)}" text-anchor="middle" fill="${COLOR.suave}">σf</text><text x="${f(XS(-mat.fy))}" y="${f(Y(0) + 14)}" text-anchor="middle" fill="${COLOR.suave}">−σf</text>`;
  if (est.sigma) {
    const n = 160;
    const ys = new Set();
    for (let i = 0; i <= n; i++) ys.add((sec.h * i) / n);
    for (const y of [...(est.yLim || []), est.yn]) if (y !== null && y > 0 && y < sec.h) ys.add(y);
    const ord = [...ys].sort((a, b) => a - b);
    // se separa en tramos de tracción y compresión para colorearlos
    const tramo = (signo) => {
      const pts = ord.map((y) => { const v = est.sigma(y); return [XS(signo * v > 0 ? v : 0), Y(y)]; });
      return `${xSig},${f(Y(0))} ` + pts.map((q) => q.map(f).join(",")).join(" ") + ` ${xSig},${f(Y(sec.h))}`;
    };
    s += `<polygon points="${tramo(1)}" fill="${COLOR.tracClaro}" stroke="${COLOR.trac}" stroke-width="1.2"/>`;
    s += `<polygon points="${tramo(-1)}" fill="${COLOR.compClaro}" stroke="${COLOR.comp}" stroke-width="1.2"/>`;
  }
  s += `<line x1="${xSig}" x2="${xSig}" y1="${f(Y(0))}" y2="${f(Y(sec.h))}" stroke="${COLOR.linea}"/>`;
  // leyenda
  s += `<g transform="translate(12,${H - 8})"><rect width="10" height="10" y="-9" fill="${COLOR.compClaro}" stroke="${COLOR.comp}"/><text x="14">compresión</text>`;
  s += `<rect x="82" width="10" height="10" y="-9" fill="${COLOR.tracClaro}" stroke="${COLOR.trac}"/><text x="96">tracción</text></g>`;
  s += `<text x="${cx}" y="${m - 14}" text-anchor="middle" fill="${COLOR.linea}" font-weight="600">Sección</text>`;
  s += `</svg>`;
  return s;
}

// Sección sola, con cotas sencillas y las fibras neutras elástica y plástica
export function dibujoSeccion(sec, p, opciones = {}) {
  const W = opciones.ancho ?? 300, H = opciones.alto ?? 300, m = 30;
  const anchoMax = Math.max(...sec.capas.map((c) => Math.max(c.b0, c.b1)));
  const esc = Math.min((H - 2 * m) / sec.h, (W - 2 * m - 60) / anchoMax);
  const cx = W / 2 - 10, y0 = H - m;
  const X = (x) => cx + x * esc, Y = (y) => y0 - y * esc;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" font-family="Source Sans 3, sans-serif" font-size="12">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<polygon points="${contorno(sec, X, Y)}" fill="${COLOR.elast}" stroke="${COLOR.linea}" stroke-width="1.4"/>` + huecos(sec, X, Y);
  const linea = (y, color, texto, dash, dy = 4) =>
    `<line x1="${f(X(-anchoMax / 2) - 10)}" x2="${f(X(anchoMax / 2) + 10)}" y1="${f(Y(y))}" y2="${f(Y(y))}" stroke="${color}" stroke-dasharray="${dash}" stroke-width="1.3"/>` +
    `<text x="${f(X(anchoMax / 2) + 14)}" y="${f(Y(y) + dy)}" fill="${color}">${texto}</text>`;
  // si las dos fibras neutras están cerca, se separan las etiquetas
  const juntas = Math.abs(Y(p.yP) - Y(p.yG)) < 16;
  const arriba = p.yP > p.yG;
  s += linea(p.yG, COLOR.comp, "f.n. elástica (G)", "2 3", juntas ? (arriba ? 14 : -6) : 4);
  if (Math.abs(p.yP - p.yG) > 1e-6 * sec.h) s += linea(p.yP, COLOR.trac, "f.n. plástica", "7 4", juntas ? (arriba ? -6 : 14) : 4);
  else s += `<text x="${f(X(anchoMax / 2) + 14)}" y="${f(Y(p.yG) + 18)}" fill="${COLOR.trac}">(= f.n. plástica)</text>`;
  s += `</svg>`;
  return s;
}

// --- vigas -------------------------------------------------------------------

function apoyoSVG(tipo, x, y) {
  if (tipo === "empotramiento-izq")
    return `<line x1="${x}" x2="${x}" y1="${y - 18}" y2="${y + 18}" stroke="${COLOR.linea}" stroke-width="2.5"/>` +
      [...Array(6).keys()].map((i) => `<line x1="${x}" x2="${x - 8}" y1="${y - 16 + i * 6.5}" y2="${y - 10 + i * 6.5}" stroke="${COLOR.linea}"/>`).join("");
  if (tipo === "empotramiento-der")
    return `<line x1="${x}" x2="${x}" y1="${y - 18}" y2="${y + 18}" stroke="${COLOR.linea}" stroke-width="2.5"/>` +
      [...Array(6).keys()].map((i) => `<line x1="${x}" x2="${x + 8}" y1="${y - 16 + i * 6.5}" y2="${y - 10 + i * 6.5}" stroke="${COLOR.linea}"/>`).join("");
  const tri = `<polygon points="${x},${y} ${x - 9},${y + 14} ${x + 9},${y + 14}" fill="#fff" stroke="${COLOR.linea}" stroke-width="1.3"/>`;
  if (tipo === "articulado") return tri + `<line x1="${x - 13}" x2="${x + 13}" y1="${y + 14}" y2="${y + 14}" stroke="${COLOR.linea}"/>`;
  return tri + `<line x1="${x - 13}" x2="${x + 13}" y1="${y + 19}" y2="${y + 19}" stroke="${COLOR.linea}"/>` +
    `<circle cx="${x - 5}" cy="${y + 16.5}" r="2.3" fill="#fff" stroke="${COLOR.linea}"/><circle cx="${x + 5}" cy="${y + 16.5}" r="2.3" fill="#fff" stroke="${COLOR.linea}"/>`;
}

// Viga con cargas, mecanismo (deformada exagerada) y ley de flectores en el colapso
export function dibujoViga(viga, mec, estatica, opciones = {}) {
  const W = opciones.ancho ?? 640, H = opciones.alto ?? (estatica ? 330 : 170);
  const m = 50, X = (x) => m + (x / viga.L) * (W - 2 * m);
  const yb = 70;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" font-family="Source Sans 3, sans-serif" font-size="12">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<defs><marker id="flv" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${COLOR.trac}"/></marker></defs>`;
  // cargas
  if (viga.q > 0) {
    s += `<line x1="${X(0)}" x2="${X(viga.L)}" y1="${yb - 30}" y2="${yb - 30}" stroke="${COLOR.trac}"/>`;
    for (let i = 0; i <= 16; i++) { const x = X((viga.L * i) / 16); s += `<line x1="${f(x)}" x2="${f(x)}" y1="${yb - 30}" y2="${yb - 4}" stroke="${COLOR.trac}" marker-end="url(#flv)"/>`; }
    s += `<text x="${X(viga.L) + 6}" y="${yb - 26}" fill="${COLOR.trac}">${viga.etiquetaQ ?? "q"}</text>`;
  }
  for (const [i, c] of (viga.cargas || []).entries()) {
    s += `<line x1="${f(X(c.x))}" x2="${f(X(c.x))}" y1="${yb - 52}" y2="${yb - 3}" stroke="${COLOR.trac}" stroke-width="2" marker-end="url(#flv)"/>`;
    s += `<text x="${f(X(c.x) + 5)}" y="${yb - 42}" fill="${COLOR.trac}" font-weight="600">${c.etiqueta ?? (viga.cargas.length > 1 ? `P${i + 1}` : "P")}</text>`;
  }
  // viga y apoyos
  s += `<line x1="${X(0)}" x2="${X(viga.L)}" y1="${yb}" y2="${yb}" stroke="${COLOR.linea}" stroke-width="3"/>`;
  const ap = viga.apoyo;
  s += apoyoSVG(ap === "biapoyada" ? "articulado" : "empotramiento-izq", X(0), yb);
  if (ap === "biapoyada" || ap === "empotrada-apoyada") s += apoyoSVG("movil", X(viga.L), yb);
  if (ap === "biempotrada") s += apoyoSVG("empotramiento-der", X(viga.L), yb);
  s += `<text x="${X(0)}" y="${yb + 36}" text-anchor="middle" fill="${COLOR.linea}">A</text><text x="${X(viga.L)}" y="${yb + 36}" text-anchor="middle" fill="${COLOR.linea}">B</text>`;
  // mecanismo
  if (mec) {
    const vmax = Math.max(...mec.v.map(Math.abs)) || 1;
    const amp = 34 / vmax;
    const pts = mec.xs.map((x, i) => `${f(X(x))},${f(yb + mec.v[i] * amp)}`).join(" ");
    s += `<polyline points="${pts}" fill="none" stroke="${COLOR.acento}" stroke-width="2" stroke-dasharray="6 3"/>`;
    for (const x of mec.rotulas) {
      const v = mec.xs.findIndex((xx) => Math.abs(xx - x) < 1e-9);
      const yv = v >= 0 ? yb + mec.v[v] * amp : yb;
      s += `<circle cx="${f(X(x))}" cy="${f(yv)}" r="5.5" fill="#fff" stroke="${COLOR.acento}" stroke-width="2.2"/>`;
    }
  }
  // ley de flectores
  if (estatica) {
    const y0 = 225, Mp = viga.Mp;
    const Mref = Math.max(Mp, Mp * estatica.maxRel);
    const esc = 62 / Mref;
    const n = 300;
    const xs = [...new Set([...[...Array(n + 1).keys()].map((i) => (viga.L * i) / n), ...(viga.cargas || []).map((c) => c.x)])].sort((a, b) => a - b);
    const pts = xs.map((x) => `${f(X(x))},${f(y0 + estatica.M(x) * esc)}`).join(" ");
    s += `<polygon points="${f(X(0))},${y0} ${pts} ${f(X(viga.L))},${y0}" fill="${COLOR.compClaro}" fill-opacity=".75" stroke="${COLOR.comp}" stroke-width="1.4"/>`;
    s += `<line x1="${X(0)}" x2="${X(viga.L)}" y1="${y0}" y2="${y0}" stroke="${COLOR.linea}"/>`;
    for (const sg of [1, -1]) {
      s += `<line x1="${X(0)}" x2="${X(viga.L)}" y1="${f(y0 + sg * Mp * esc)}" y2="${f(y0 + sg * Mp * esc)}" stroke="${COLOR.trac}" stroke-dasharray="5 4"/>`;
      s += `<text x="${X(viga.L) + 6}" y="${f(y0 + sg * Mp * esc + 4)}" fill="${COLOR.trac}">${sg > 0 ? "+Mp" : "−Mp"}</text>`;
    }
    s += `<text x="${X(0) - 8}" y="${y0 + 4}" text-anchor="end" fill="${COLOR.linea}">M</text>`;
    s += `<text x="${W / 2}" y="${H - 8}" text-anchor="middle" fill="${COLOR.suave}">Ley de flectores del mecanismo (positivos hacia abajo). Máx. |M|/Mp = ${nc(estatica.maxRel, 3)}</text>`;
  }
  s += `</svg>`;
  return s;
}

// Celosía simétrica de tres barras (Tema 1): central vertical de longitud L y dos inclinadas α
export function dibujoTresBarras(alfa, est, opciones = {}) {
  const W = opciones.ancho ?? 360, H = opciones.alto ?? 250;
  const a = (alfa * Math.PI) / 180;
  const Lv = 150, x0 = W / 2, yTecho = 40, yNudo = yTecho + Lv;
  const dx = Lv * Math.tan(a);
  const color = (k) => (est.plast[k] ? COLOR.trac : COLOR.comp);
  const ancho = (k) => (est.plast[k] ? 5 : 3);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" font-family="Source Sans 3, sans-serif" font-size="12">`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<defs><marker id="flt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${COLOR.linea}"/></marker></defs>`;
  s += `<line x1="${f(x0 - dx - 20)}" x2="${f(x0 + dx + 20)}" y1="${yTecho}" y2="${yTecho}" stroke="${COLOR.linea}" stroke-width="2.5"/>`;
  for (let i = 0; i < 16; i++) { const x = x0 - dx - 18 + (i * (2 * dx + 36)) / 15; s += `<line x1="${f(x)}" x2="${f(x + 7)}" y1="${yTecho}" y2="${yTecho - 7}" stroke="${COLOR.linea}"/>`; }
  s += `<line x1="${f(x0 - dx)}" y1="${yTecho}" x2="${x0}" y2="${yNudo}" stroke="${color(1)}" stroke-width="${ancho(1)}"/>`;
  s += `<line x1="${f(x0 + dx)}" y1="${yTecho}" x2="${x0}" y2="${yNudo}" stroke="${color(1)}" stroke-width="${ancho(1)}"/>`;
  s += `<line x1="${x0}" y1="${yTecho}" x2="${x0}" y2="${yNudo}" stroke="${color(0)}" stroke-width="${ancho(0)}"/>`;
  s += `<circle cx="${x0}" cy="${yNudo}" r="4" fill="#fff" stroke="${COLOR.linea}" stroke-width="1.5"/>`;
  s += `<line x1="${x0}" x2="${x0}" y1="${yNudo + 6}" y2="${yNudo + 45}" stroke="${COLOR.linea}" stroke-width="2" marker-end="url(#flt)"/>`;
  s += `<text x="${x0 + 8}" y="${yNudo + 35}" fill="${COLOR.linea}" font-weight="600">P</text>`;
  s += `<text x="${x0 + 6}" y="${(yTecho + yNudo) / 2}" fill="${color(0)}">1</text>`;
  s += `<text x="${f(x0 - dx / 2 - 14)}" y="${(yTecho + yNudo) / 2}" fill="${color(1)}">2</text><text x="${f(x0 + dx / 2 + 8)}" y="${(yTecho + yNudo) / 2}" fill="${color(1)}">2</text>`;
  s += `<text x="${x0 + 4}" y="${yTecho + 30}" fill="${COLOR.suave}">α</text>`;
  s += `</svg>`;
  return s;
}
