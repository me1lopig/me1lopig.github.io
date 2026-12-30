// Motor del Tema 5 de placas: lecho elástico de Winkler, placas gruesas (Mindlin) y
// diferencias finitas con cualquier combinación de bordes. Sin dependencias.
// Convenio del bloque: z, q y w hacia abajo; momento positivo si tracciona la cara inferior.

// ── Lecho elástico ─────────────────────────────────────────────────────────────
export const radioRigidez = (D, k) => (D / k) ** 0.25;            // ℓ
export const EULER = 0.5772156649015329;

// Funciones de Bessel J0 y J1 (aproximaciones racionales de Hart; error < 1e-7)
const pol = (c, x) => c.reduceRight((s, v) => s * x + v, 0);
export function J0(x) {
  const a = Math.abs(x);
  if (a < 8) { const y = x * x; return pol([57568490574, -13362590354, 651619640.7, -11214424.18, 77392.33017, -184.9052456], y) / pol([57568490411, 1029532985, 9494680.718, 59272.64853, 267.8532712, 1], y); }
  const z = 8 / a, y = z * z, u = a - 0.785398164;
  return Math.sqrt(0.636619772 / a) * (Math.cos(u) * pol([1, -0.1098628627e-2, 0.2734510407e-4, -0.2073370639e-5, 0.2093887211e-6], y) - z * Math.sin(u) * pol([-0.1562499995e-1, 0.1430488765e-3, -0.6911147651e-5, 0.7621095161e-6, -0.934935152e-7], y));
}
export function J1(x) {
  const a = Math.abs(x);
  if (a < 8) { const y = x * x; return (x * pol([72362614232, -7895059235, 242396853.1, -2972611.439, 15704.4826, -30.16036606], y)) / pol([144725228442, 2300535178, 18583304.74, 99447.43394, 376.9991397, 1], y); }
  const z = 8 / a, y = z * z, u = a - 2.356194491;
  const v = Math.sqrt(0.636619772 / a) * (Math.cos(u) * pol([1, 0.183105e-2, -0.3516396496e-4, 0.2457520174e-5, -0.240337019e-6], y) - z * Math.sin(u) * pol([0.04687499995, -0.2002690873e-3, 0.8449199096e-5, -0.88228987e-6, 0.105787412e-6], y));
  return x < 0 ? -v : v;
}

// Función de Kelvin kei(x) por su serie (x ≤ 9, suficiente para las gráficas y las pruebas)
export function kei(x) {
  if (x < 1e-9) return -Math.PI / 4;
  const y = (x * x) / 4, L = Math.log(x / 2) + EULER;
  let s = 0, t = 1, H = 0;                                        // t = y^m / (m!)²
  for (let m = 0; m < 60; m++) {
    if (m) { t *= y / (m * m); H += 1 / m; }
    // K0(x e^{iπ/4}) = Σ t·i^m·[H − L − iπ/4]; kei es la parte imaginaria
    const re = H - L, im = -Math.PI / 4, c = [1, 0, -1, 0][m % 4], d = [0, 1, 0, -1][m % 4];
    s += t * (c * im + d * re);
  }
  return s;
}

// Losa indefinida con una carga P repartida en un círculo de radio c. Integral de Hankel.
export function losaIndefinida({ D, k, nu, P, c }) {
  const l = radioRigidez(D, k), al = c / l, T = Math.max(60, 20 / al), n = Math.ceil(T / 0.05), h = T / n;
  // nodos en t = λℓ con los pesos de Simpson compuestos (n par)
  const N = n + (n % 2), t = [], g = [];
  for (let i = 1; i <= N; i++) { const s = i * h; t.push(s); g.push(((i === N ? 1 : i % 2 ? 4 : 2) * h / 3) * J1(s * al) / (s ** 4 + 1)); }
  const C = (P * l * l) / (Math.PI * al * D);
  const suma = (F) => { let s = 0; for (let i = 0; i < N; i++) s += g[i] * F(t[i]); return s; };
  const w = (r) => C * suma((s) => J0((s * r) / l));
  const curv = (r) => {                                           // w'' y w'/r
    if (r < 1e-9 * l) { const v = (-C / (2 * l * l)) * suma((s) => s * s); return [v, v]; }
    const x = r / l, a = (-C / (l * l)) * suma((s) => (s * J1(s * x)) / x), lap = (-C / (l * l)) * suma((s) => s * s * J0(s * x));
    return [lap - a, a];
  };
  return { l, w, Mr: (r) => { const [a, b] = curv(r); return -D * (a + nu * b); }, Mt: (r) => { const [a, b] = curv(r); return -D * (b + nu * a); }, p: (r) => k * w(r) };
}
// Fórmulas de Westergaard para el centro de la carga
export const flechaPuntual = (P, D, k) => P / (8 * Math.sqrt(k * D));
export const momentoWestergaard = (P, nu, c, l) => ((1 + nu) * P / (4 * Math.PI)) * (Math.log((2 * l) / c) + 0.5 - EULER) + (((1 + nu) * P) / 128) * (c / l) ** 2;

// Placa apoyada en su contorno y además sobre lecho elástico (Navier).
// w en un punto con carga uniforme q
export function navierLecho(a, b, D, k, q, x, y, N = 99) {
  let s = 0;
  for (let m = 1; m <= N; m += 2) for (let n = 1; n <= N; n += 2) s += ((16 * q) / (Math.PI ** 2 * m * n)) * Math.sin((m * Math.PI * x) / a) * Math.sin((n * Math.PI * y) / b) / (D * Math.PI ** 4 * ((m / a) ** 2 + (n / b) ** 2) ** 2 + k);
  return s;
}

// ── Placas gruesas (Mindlin) ───────────────────────────────────────────────────
export const rigidezCortante = (E, h, nu, kappa = 5 / 6) => (kappa * E * h) / (2 * (1 + nu));   // κGh
// D/(κGh) en función de h: h²/(6κ(1−ν))
export const relacionCortante = (h, nu, kappa = 5 / 6) => h ** 2 / (6 * kappa * (1 - nu));
// Flecha adimensional w·D/(q a⁴) de Kirchhoff y de Mindlin. t = posición de −1 a 1 en el diámetro o en la línea central
export function gruesa(forma, hSobreA, nu, kappa = 5 / 6, N = 59) {
  const s = relacionCortante(hSobreA, nu, kappa);
  if (forma === "cuadrada") {                                     // lado a, apoyada
    const fila = [];
    for (let m = 1; m <= N; m += 2) { let k0 = 0, k1 = 0; for (let n = 1; n <= N; n += 2) { const F = m * m + n * n, c = (16 / (Math.PI ** 6 * m * n)) * Math.sin((n * Math.PI) / 2); k0 += c / F ** 2; k1 += (c * Math.PI ** 2) / F; } fila.push([m, k0, k1]); }
    const S = (t, i) => fila.reduce((v, f) => v + f[i] * Math.sin((f[0] * Math.PI * (1 + t)) / 2), 0);
    return { K: (t) => S(t, 1), M: (t) => S(t, 1) + s * S(t, 2) };
  }
  // circular de radio a
  const K = forma === "empotrada" ? (t) => (1 - t * t) ** 2 / 64 : (t) => ((1 - t * t) * ((5 + nu) / (1 + nu) - t * t)) / 64;
  return { K, M: (t) => K(t) + (s * (1 - t * t)) / 4 };
}

// ── Diferencias finitas ────────────────────────────────────────────────────────
// Integral de la función de forma lineal de cada nodo en el intervalo [s0, s1], dividida por su longitud.
// Conserva la resultante y el momento de la carga.
function reparto(s0, s1, L, n) {
  const d = L / n, v = new Float64Array(n + 1);
  if (s1 - s0 < 1e-9 * L) { const i = Math.min(n - 1, Math.max(0, Math.floor(s0 / d))), t = s0 / d - i; v[i] = 1 - t; v[i + 1] = t; return v; }
  for (let i = 0; i < n; i++) {
    const p = Math.max(s0, i * d), q = Math.min(s1, (i + 1) * d);
    if (q <= p) continue;
    const m = ((p + q) / 2) / d - i, l = (q - p) / (s1 - s0); v[i] += l * (1 - m); v[i + 1] += l * m;
  }
  return v;
}

// Cholesky en banda de una matriz simétrica definida positiva. A[i*(B+1)+j] = a(i, i−j)
function cholesky(A, n, B, f) {
  const W = B + 1;
  for (let i = 0; i < n; i++) {
    const j0 = Math.max(0, i - B);
    for (let j = j0; j <= i; j++) {
      let s = A[i * W + i - j]; const p0 = Math.max(j0, j - B);
      for (let p = p0; p < j; p++) s -= A[i * W + i - p] * A[j * W + j - p];
      if (i === j) { if (s <= 1e-13 * Math.abs(A[i * W])) return null; A[i * W] = Math.sqrt(s); } else A[i * W + i - j] = s / A[j * W];
    }
  }
  const x = Float64Array.from(f);
  for (let i = 0; i < n; i++) { for (let j = Math.max(0, i - B); j < i; j++) x[i] -= A[i * W + i - j] * x[j]; x[i] /= A[i * W]; }
  for (let i = n - 1; i >= 0; i--) { x[i] /= A[i * W]; for (let j = Math.max(0, i - B); j < i; j++) x[j] -= A[i * W + i - j] * x[i]; }
  return x;
}

// Placa rectangular a × b en una malla de nx × ny. bordes: { x0, xa, y0, yb } = "apoyado" | "empotrado" | "libre".
// q: carga uniforme; cargas: [{ x, y, P, u, v }] con P repartida en u × v; k: balasto.
// despegue: si es true, el terreno no tracciona (k = 0 donde w < 0).
// Se minimiza la energía discreta, así que las condiciones de borde libre salen solas; en los
// nodos interiores resulta la molécula clásica de 13 puntos.
export function diferencias({ a, b, nx, ny, D, nu, k = 0, q = 0, cargas = [], bordes, despegue = false }) {
  // sin lecho hace falta un borde empotrado o dos apoyados
  const lados = [bordes.x0, bordes.xa, bordes.y0, bordes.yb];
  if (!k && !lados.includes("empotrado") && lados.filter((t) => t === "apoyado").length < 2) return null;
  const dx = a / nx, dy = b / ny, rapidoX = nx <= ny, n = (nx + 1) * (ny + 1), id = rapidoX ? (i, j) => j * (nx + 1) + i : (i, j) => i * (ny + 1) + j;
  const B = 2 * (Math.min(nx, ny) + 1), W = B + 1;
  const tx = (i) => (i === 0 ? bordes.x0 : i === nx ? bordes.xa : null), ty = (j) => (j === 0 ? bordes.y0 : j === ny ? bordes.yb : null);
  const fijo = (i, j) => [tx(i), ty(j)].some((t) => t && t !== "libre");
  // derivada segunda en una dirección: lista de [desplazamiento, coeficiente] o null si el momento es nulo
  const seg = (t, i, m, d) => (t === null ? [[-1, 1 / d ** 2], [0, -2 / d ** 2], [1, 1 / d ** 2]] : t === "empotrado" ? [[i === 0 ? 1 : -1, 2 / d ** 2], [0, -2 / d ** 2]] : null);
  const area = (i, j) => dx * dy * (tx(i) ? 0.5 : 1) * (ty(j) ? 0.5 : 1);
  const F = new Float64Array(n), base = new Float64Array(n * W), Ar = new Float64Array(n);
  const mete = (A, ps, qs, c) => { for (const [p, u] of ps) for (const [r, v] of qs) if (p >= r) A[p * W + p - r] += c * u * v; };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const Aij = area(i, j), X = seg(tx(i), i, nx, dx), Y = seg(ty(j), j, ny, dy), e = id(i, j);
    Ar[e] = Aij; F[e] += q * Aij;
    const px = X && X.map(([s, c]) => [id(i + s, j), c]), py = Y && Y.map(([s, c]) => [id(i, j + s), c]);
    if (px && py) { mete(base, px, px, D * Aij); mete(base, py, py, D * Aij); mete(base, px, py, D * nu * Aij); mete(base, py, px, D * nu * Aij); }
    else if (px || py) mete(base, px || py, px || py, D * (1 - nu * nu) * Aij);
    if (i < nx && j < ny) { const c = 1 / (dx * dy), z = [[id(i, j), c], [id(i + 1, j), -c], [id(i, j + 1), -c], [id(i + 1, j + 1), c]]; mete(base, z, z, 2 * D * (1 - nu) * dx * dy); }
  }
  for (const c of cargas) {
    const u = c.u || 0, v = c.v || 0, X = reparto(Math.max(0, c.x - u / 2), Math.min(a, c.x + u / 2), a, nx), Y = reparto(Math.max(0, c.y - v / 2), Math.min(b, c.y + v / 2), b, ny);
    for (let i = 0; i <= nx; i++) if (X[i]) for (let j = 0; j <= ny; j++) if (Y[j]) F[id(i, j)] += c.P * X[i] * Y[j];
  }
  const fij = new Uint8Array(n); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) if (fijo(i, j)) fij[id(i, j)] = 1;
  let activo = new Uint8Array(n).fill(1), x = null, vueltas = 0;
  for (; vueltas < 30; vueltas++) {
    const A = Float64Array.from(base), f = Float64Array.from(F);
    for (let e = 0; e < n; e++) { if (activo[e]) A[e * W] += k * Ar[e]; }
    for (let e = 0; e < n; e++) if (fij[e]) { for (let s = 1; s <= B; s++) { if (e - s >= 0) A[e * W + s] = 0; if (e + s < n) A[(e + s) * W + s] = 0; } A[e * W] = 1; f[e] = 0; }
    x = cholesky(A, n, B, f);
    if (!x) return null;                                          // sin apoyos suficientes
    if (!despegue || !k) break;
    const nuevo = Uint8Array.from(x, (v) => (v >= 0 ? 1 : 0));
    if (nuevo.every((v, e) => v === activo[e])) break;
    activo = nuevo;
  }
  const w = [], Mx = [], My = [], Mxy = [], p = [], V = (i, j) => x[id(i, j)];
  const tor = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? null : (-D * (1 - nu) * (V(i + 1, j + 1) - V(i + 1, j) - V(i, j + 1) + V(i, j))) / (dx * dy));
  let R = 0;
  for (let j = 0; j <= ny; j++) {
    const f = [[], [], [], [], []];
    for (let i = 0; i <= nx; i++) {
      const X = seg(tx(i), i, nx, dx), Y = seg(ty(j), j, ny, dy), kx = X && X.reduce((s, [d, c]) => s + c * V(i + d, j), 0), ky = Y && Y.reduce((s, [d, c]) => s + c * V(i, j + d), 0);
      const m = [tor(i - 1, j - 1), tor(i, j - 1), tor(i - 1, j), tor(i, j)].filter((v) => v !== null), pr = k && activo[id(i, j)] ? k * V(i, j) : 0;
      f[0].push(V(i, j)); f[1].push(X ? -D * (Y ? kx + nu * ky : (1 - nu * nu) * kx) : 0); f[2].push(Y ? -D * (X ? ky + nu * kx : (1 - nu * nu) * ky) : 0);
      f[3].push(m.reduce((s, v) => s + v, 0) / m.length); f[4].push(pr); R += pr * area(i, j);
    }
    [w, Mx, My, Mxy, p].forEach((M, e) => M.push(f[e]));
  }
  return { w, Mx, My, Mxy, p, reaccionTerreno: R, cargaTotal: q * a * b + cargas.reduce((s, c) => s + c.P, 0), n, incognitas: n - fij.reduce((s, v) => s + v, 0), vueltas };
}

// Presiones de una losa rígida con las cargas dadas: p(x, y) = N/A + momentos
export function losaRigida(a, b, q, cargas) {
  const N = q * a * b + cargas.reduce((s, c) => s + c.P, 0), Myy = cargas.reduce((s, c) => s + c.P * (c.x - a / 2), 0), Mxx = cargas.reduce((s, c) => s + c.P * (c.y - b / 2), 0);
  return (x, y) => N / (a * b) + (12 * Myy * (x - a / 2)) / (a ** 3 * b) + (12 * Mxx * (y - b / 2)) / (a * b ** 3);
}
