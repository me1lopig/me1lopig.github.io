// Motor del Tema 6 de placas: líneas de rotura (método de los trabajos virtuales). Sin dependencias.
// m: momento plástico por unidad de longitud con tracción en la cara inferior; m': en la superior.
// Losa de a × b con los bordes x = 0, x = a, y = 0, y = b.

// Solución cerrada de min (C + B/s)·6/(L(3L' − s)) en 0 < s ≤ tope, con C, B > 0
const optimo = (C, B, tres, tope) => Math.min(tope, C < 1e-12 ? tope : (-B + Math.sqrt(B * B + tres * B * C)) / C);
const raiz2 = (u, v) => (Math.sqrt(u) + Math.sqrt(v)) ** 2;

// mx, my: momentos plásticos positivos de la armadura en x y en y.
// neg: { x0, xa, y0, yb } momentos plásticos negativos en los bordes (0 si están apoyados).
// libre: true si el borde y = b no tiene apoyo.
// Devuelve los mecanismos posibles; cada uno depende de una sola variable s.
export function mecanismos({ a, b, mx, my, neg = {}, libre = false }) {
  const n = { x0: 0, xa: 0, y0: 0, yb: 0, ...neg };
  const Bx0 = (mx + n.x0) * b, Bxa = (mx + n.xa) * b, By0 = (my + n.y0) * a, Byb = (my + n.yb) * a;
  const Bx = raiz2(Bx0, Bxa), By = raiz2(By0, Byb), px = Math.sqrt(Bx0) / (Math.sqrt(Bx0) + Math.sqrt(Bxa)), py = Math.sqrt(By0) / (Math.sqrt(By0) + Math.sqrt(Byb));
  const L = (...p) => p, lista = [];
  const mec = (nombre, tope, C, B, lon, tres, geom) => {
    // q(s) = 6(C + B/s) / (lon(tres − s))
    const q = (s) => (6 * (C + B / s)) / (lon * (tres - s)), s0 = optimo(C, B, tres, tope);
    lista.push({ nombre, tope, q, s: s0, qs: q(s0), geom });
  };
  if (!libre) {
    // línea central paralela a x: s = x1 + (a − x2)
    mec("central paralela a x", a, By / b, Bx, b, 3 * a, (s) => {
      const x1 = px * s, x2 = a - (1 - px) * s, y = py * b;
      return { pos: [L([0, 0], [x1, y]), L([0, b], [x1, y]), L([a, 0], [x2, y]), L([a, b], [x2, y]), L([x1, y], [x2, y])], w: (X, Y) => Math.min(X / x1, (a - X) / (a - x2), Y / y, (b - Y) / (b - y)) };
    });
    mec("central paralela a y", b, Bx / a, By, a, 3 * b, (s) => {
      const y1 = py * s, y2 = b - (1 - py) * s, x = px * a;
      return { pos: [L([0, 0], [x, y1]), L([a, 0], [x, y1]), L([0, b], [x, y2]), L([a, b], [x, y2]), L([x, y1], [x, y2])], w: (X, Y) => Math.min(X / x, (a - X) / (a - x), Y / y1, (b - Y) / (b - y2)) };
    });
  } else {
    // línea central que llega al borde libre: s = altura del vértice
    mec("central hasta el borde libre", b, Bx / a, By0, a, 3 * b, (s) => {
      const x = px * a;
      return { pos: [L([0, 0], [x, s]), L([a, 0], [x, s]), L([x, s], [x, b])], w: (X, Y) => Math.min(X / x, (a - X) / (a - x), Y / s) };
    });
    // dos líneas inclinadas hasta el borde libre: s = x1 + (a − x2). 6(my·s/b + m'y·a/b + Bx/s)/(b(3a − s))
    const q = (s) => (6 * ((my * s) / b + (n.y0 * a) / b + Bx / s)) / (b * (3 * a - s));
    let lo = 1e-6 * a, hi = a; for (let i = 0; i < 200; i++) { const p = lo + 0.382 * (hi - lo), r = lo + 0.618 * (hi - lo); if (q(p) < q(r)) hi = r; else lo = p; }
    const s0 = (lo + hi) / 2;
    lista.push({ nombre: "dos líneas hasta el borde libre", tope: a, q, s: s0, qs: q(s0), geom: (s) => { const x1 = px * s, x2 = a - (1 - px) * s; return { pos: [L([0, 0], [x1, b]), L([a, 0], [x2, b])], w: (X, Y) => Math.min(X / x1, (a - X) / (a - x2), Y / b) }; } });
  }
  return lista;
}
export const pesimo = (lista) => lista.reduce((p, v) => (v.qs < p.qs ? v : p));

// Trabajos virtuales calculados a partir de la geometría, para contrastar las fórmulas:
// trabajo interior con las longitudes proyectadas y los giros, exterior con la integral de la flecha
export function trabajos({ a, b, mx, my, neg = {}, libre = false }, geom, N = 400) {
  const { pos, w } = geom, e = 1e-6 * Math.min(a, b);
  let ext = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) ext += w(((i + 0.5) * a) / N, ((j + 0.5) * b) / N) * ((a * b) / N ** 2);
  const grad = (x, y) => [(w(x + e, y) - w(x - e, y)) / (2 * e), (w(x, y + e) - w(x, y - e)) / (2 * e)];
  let int = 0;
  for (const [p, r] of pos) {
    const dx = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dx, dy); if (l < 1e-9) continue;
    const nx = -dy / l, ny = dx / l, c = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], h = 50 * e;
    const g1 = grad(c[0] + h * nx, c[1] + h * ny), g0 = grad(c[0] - h * nx, c[1] - h * ny), giro = Math.abs((g1[0] - g0[0]) * nx + (g1[1] - g0[1]) * ny);
    int += (mx * nx * nx + my * ny * ny) * l * giro;                  // criterio de Johansen
  }
  const n = { x0: 0, xa: 0, y0: 0, yb: 0, ...neg }, k = 10 * e;
  int += n.x0 * b * Math.abs(grad(k, b / 2)[0]) + n.xa * b * Math.abs(grad(a - k, b / 2)[0]) + n.y0 * a * Math.abs(grad(a / 2, k)[1]) + (libre ? 0 : n.yb * a * Math.abs(grad(a / 2, b - k)[1]));
  return { int, ext, q: int / ext };
}

// Losa isótropa apoyada: cota inferior con Mx, My parabólicos y Mxy bilineal
export const cotaInferior = (a, b, m) => 8 * m * (1 / a ** 2 + 1 / b ** 2 + 1 / (a * b));

// Polígono regular de n lados circunscrito a un círculo de radio r (n = Infinity: círculo). i = m'/m en el contorno
export const cargaPoligono = (r, m, i = 0) => (6 * m * (1 + i)) / r ** 2;
export const puntualPiramide = (n, m, i = 0) => 2 * m * (1 + i) * (n === Infinity ? Math.PI : n * Math.tan(Math.PI / n));
export const puntualAbanico = (m, mneg) => 2 * Math.PI * (m + mneg);

// Momento último de una sección de losa (bloque rectangular). As en cm²/m, d en m, fyd y fcd en MPa → kN·m/m
export function momentoUltimo(As, d, fyd, fcd) {
  const T = (As * fyd) / 10, y = T / (fcd * 1000);                    // kN/m y m
  return { T, y, x: y / 0.8, xd: y / 0.8 / d, m: T * (d - y / 2) };
}
export function armadura(m, d, fyd, fcd) {
  const y = d * (1 - Math.sqrt(1 - (2 * m) / (fcd * 1000 * d * d)));
  return { As: (10 * y * fcd * 1000) / fyd, y, xd: y / 0.8 / d };
}
