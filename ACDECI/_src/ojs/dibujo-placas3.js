// Figuras del Tema 3 de placas: planteamiento de Lévy e imagen de Nadai. Sin dependencias.
import { COLOR } from "./dibujo.js";
import { abrir, poli, linea, texto, flecha } from "./dibujo-placas.js";

const G = COLOR.linea, S = COLOR.suave, CUR = 'font-style="italic"', MED = 'text-anchor="middle"';

// Planta de la placa de Lévy con la franja que da la solución particular
export function figuraLevy() {
  const W = 640, H = 270, x0 = 70, y0 = 44, a = 210, b = 170, ym = y0 + b / 2;
  let s = abrir(W, H, 13, "Placa con dos bordes apoyados y franja biapoyada que da la solución particular");
  s += `<rect x="${x0}" y="${y0}" width="${a}" height="${b}" fill="${COLOR.elast}" stroke="${G}" stroke-width="1.5"/>`;
  for (const x of [x0 - 5, x0 + a + 5]) s += `<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0 + b}" stroke="${G}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
  s += `<rect x="${x0}" y="${ym - 11}" width="${a}" height="22" fill="${COLOR.compClaro}" stroke="${COLOR.comp}"/>`;
  s += flecha([[x0, ym], [x0 + a + 44, ym]], G, 1.2, 7) + texto(x0 + a + 48, ym + 5, "x", CUR) + flecha([[x0, y0 - 16], [x0, y0 + b + 34]], G, 1.2, 7) + texto(x0 - 14, y0 + b + 36, "y", CUR);
  s += texto(x0 - 12, ym - 34, "apoyado", `${MED} transform="rotate(-90 ${x0 - 12} ${ym - 34})"`) + texto(x0 + a + 20, ym - 40, "apoyado", `${MED} transform="rotate(-90 ${x0 + a + 20} ${ym - 40})"`);
  s += texto(x0 + a / 2, y0 - 9, "y = −b/2: borde cualquiera", MED) + texto(x0 + a / 2, y0 + b + 18, "y = +b/2: borde cualquiera", MED);
  s += texto(x0 + a / 2, ym + 28, "franja de ancho unidad", `${MED} font-size="12"`);
  // franja biapoyada
  const xf = 410, L = 180, yf = 120;
  s += texto(xf + L / 2, 58, "Solución particular w_p", `${MED} font-weight="600"`);
  for (let i = 0; i <= 8; i++) s += flecha([[xf + (i * L) / 8, yf - 32], [xf + (i * L) / 8, yf - 5]], COLOR.comp, 1.2, 6);
  s += linea([[xf, yf - 32], [xf + L, yf - 32]], `stroke="${COLOR.comp}"`) + texto(xf + L + 8, yf - 18, "q", CUR);
  s += `<line x1="${xf}" x2="${xf + L}" y1="${yf}" y2="${yf}" stroke="${G}" stroke-width="3"/>`;
  for (const x of [xf, xf + L]) s += poli([[x, yf + 2], [x - 8, yf + 15], [x + 8, yf + 15]], `fill="#fff" stroke="${G}" stroke-width="1.3"`) + `<line x1="${x - 12}" x2="${x + 12}" y1="${yf + 15}" y2="${yf + 15}" stroke="${G}"/>`;
  s += linea(Array.from({ length: 31 }, (_, i) => { const t = i / 30; return [xf + L * t, yf + 30 * (16 / 5) * (t ** 4 - 2 * t ** 3 + t)]; }), `stroke="${COLOR.trac}" stroke-width="1.8" stroke-dasharray="6 3"`);
  s += texto(xf + L / 2, yf + 58, "Viga de luz a y rigidez D", MED) + texto(xf + L / 2, yf + 78, "La solución homogénea corrige", `${MED} font-size="12"`) + texto(xf + L / 2, yf + 94, "lo que pasa cerca de y = ±b/2", `${MED} font-size="12"`);
  return s + "</svg>";
}

// Triángulo apoyado como mitad de un cuadrado con carga antimétrica
export function figuraNadai() {
  const W = 460, H = 270, x0 = 90, y0 = 36, a = 190, xi = 0.24, et = 0.36;
  const X = (t) => x0 + t * a, Y = (t) => y0 + t * a;
  let s = abrir(W, H, 13, "Triángulo rectángulo isósceles apoyado y su imagen, con cargas P y menos P simétricas respecto a la hipotenusa");
  s += poli([[X(1), Y(0)], [X(1), Y(1)], [X(0), Y(1)]], `fill="#fff" stroke="${S}" stroke-width="1.2" stroke-dasharray="5 4"`);
  s += poli([[X(0), Y(0)], [X(1), Y(0)], [X(0), Y(1)]], `fill="${COLOR.elast}" stroke="${G}" stroke-width="1.8"`);
  const p = [X(xi), Y(et)], q = [X(1 - et), Y(1 - xi)];
  s += linea([p, q], `stroke="${S}" stroke-dasharray="3 3"`);
  s += `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${COLOR.trac}"/>` + texto(p[0] - 19, p[1] + 18, "P", 'font-weight="600"');
  s += `<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="#fff" stroke="${COLOR.trac}" stroke-width="2.4"/>` + texto(q[0] - 6, q[1] + 21, "−P", 'font-weight="600"');
  s += `<line x1="${X(xi)}" x2="${X(xi)}" y1="${Y(0)}" y2="${p[1]}" stroke="${S}" stroke-dasharray="2 3"/><line x1="${X(0)}" x2="${p[0]}" y1="${p[1]}" y2="${p[1]}" stroke="${S}" stroke-dasharray="2 3"/>`;
  s += texto(X(xi), Y(0) - 8, "ξ", `${MED} ${CUR}`) + texto(X(0) - 13, p[1] + 5, "η", `${MED} ${CUR}`);
  s += flecha([[X(1), Y(0)], [X(1) + 38, Y(0)]], G, 1.2, 7) + texto(X(1) + 43, Y(0) + 5, "x", CUR) + flecha([[X(0), Y(1)], [X(0), Y(1) + 34]], G, 1.2, 7) + texto(X(0) - 14, Y(1) + 34, "y", CUR);
  s += texto(X(1) + 16, Y(0.42), "En la hipotenusa:") + texto(X(1) + 16, Y(0.42) + 19, "w = 0 y M_n = 0") + texto(X(1) + 16, Y(0.42) + 38, "por antimetría");
  return s + "</svg>";
}
