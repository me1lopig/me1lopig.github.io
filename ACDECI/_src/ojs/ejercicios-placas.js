// Generadores de ejercicios del Bloque II con datos aleatorios: resolución con fórmulas
// cerradas y contraste independiente con el motor numérico.
import * as P from "./placas.js";
import * as C from "./placas-circulares.js";
import * as A from "./placas-ampliacion.js";
import * as R from "./lineas-rotura.js";

const entero = (rng, min, max, paso = 1) => min + paso * Math.floor(rng() * (Math.floor((max - min) / paso) + 1));
const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];
const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// Tema 1 · Placa apoyada cuya deformada es w = w0 sen(πx/a) sen(πy/b). Unidades: kN y m
export function ejercicioPlaca(rng = Math.random) {
  const acero = rng() < 0.6;
  const mat = acero ? { nombre: "acero", E: 210, nu: 0.3 } : { nombre: "hormigón", E: 30, nu: 0.2 };
  const hmm = acero ? entero(rng, 6, 15) : entero(rng, 12, 30, 2) * 10, h = hmm / 1000;   // mm y m
  const a = acero ? entero(rng, 4, 10) / 4 : entero(rng, 6, 12) / 2;                      // m
  const b = a * elegir(rng, [1, 1.25, 1.5, 2]);
  // acero: flecha como fracción del espesor; hormigón: la que da de 1 a 3 MPa de tracción
  const bruta = acero ? hmm * elegir(rng, [0.05, 0.08, 0.2, 0.4])
    : elegir(rng, [1, 2, 3]) * 1e6 * (2 * (1 - mat.nu ** 2) * a ** 2) / (mat.E * 1e6 * h * Math.PI ** 2);
  const w0mm = Math.max(0.1, Math.round(bruta * 10) / 10), w0 = w0mm / 1000;
  const E = mat.E * 1e6, nu = mat.nu;                         // kN/m²
  const D = P.rigidez(E, h, nu);
  const A = (Math.PI / a) ** 2, B = (Math.PI / b) ** 2;
  const q0 = D * w0 * (A + B) ** 2;                           // carga en el centro
  const Mx = D * w0 * (A + nu * B), My = D * w0 * (B + nu * A);
  const Mxy = -D * (1 - nu) * w0 * Math.sqrt(A * B);          // en la esquina (0, 0)
  const sx = (6 * Mx) / h ** 2 / 1000, sy = (6 * My) / h ** 2 / 1000;   // MPa
  // contraste: motor numérico y equilibrio global (carga total = reacciones de los bordes + esquinas)
  const fl = P.FLECHAS.dobleSeno(w0, a, b), v = (m, x, y) => P.valor(fl, m, D, nu, x, y);
  const total = q0 * (4 * a * b) / Math.PI ** 2;
  const n = 400; let Qb = 0;                                  // cortantes en el contorno
  for (let i = 0; i < n; i++) {
    Qb += 2 * v("Qx", 0, ((i + 0.5) * b) / n) * (b / n) + 2 * v("Qy", ((i + 0.5) * a) / n, 0) * (a / n);
  }
  const ok = cerca(v("q", a / 2, b / 2), q0) && cerca(v("Mx", a / 2, b / 2), Mx) && cerca(v("My", a / 2, b / 2), My)
    && cerca(v("Mxy", 0, 0), Mxy) && cerca(Qb, total, 1e-4);
  return { material: mat.nombre, EG: mat.E, nu, hmm, h, a, b, w0mm, w0, D, A, B, q0, Mx, My, Mxy, sx, sy,
           wh: w0 / h, ha: h / a, valida: w0 / h <= 0.1 + 1e-9, ok };
}

// Tema 2 · Momentos principales y momentos en una dirección. Unidades: kN·m/m, mm y MPa
export function ejercicioMohrPlaca(rng = Math.random) {
  const Mx = entero(rng, -20, 60), My = entero(rng, -20, 60);
  let Mxy = entero(rng, 4, 30); if (rng() < 0.5) Mxy = -Mxy;
  const h = entero(rng, 15, 40, 5) * 10, gr = elegir(rng, [30, 45, 60, 120, 135, 150]);
  const al = (gr * Math.PI) / 180, c = Math.cos(al), s = Math.sin(al);
  const Mn = Mx * c * c + My * s * s + 2 * Mxy * s * c, Mnt = -(Mx - My) * s * c + Mxy * (c * c - s * s);
  const centro = (Mx + My) / 2, R = Math.hypot((Mx - My) / 2, Mxy), M1 = centro + R, M2 = centro - R;
  const p = P.momentosPrincipales({ Mx, My, Mxy }), g = P.momentosGirados({ Mx, My, Mxy }, al);
  const alfa1 = (p.alfa * 180) / Math.PI, Mabs = Math.max(Math.abs(M1), Math.abs(M2)), sMax = (6 * Mabs * 1000) / h ** 2;
  // contraste: motor, invariantes y máximo buscado recorriendo todas las direcciones
  let mayor = -Infinity;
  for (let i = 0; i < 3600; i++) mayor = Math.max(mayor, P.momentosGirados({ Mx, My, Mxy }, (i * Math.PI) / 3600).Mn);
  const e = P.momentosGirados({ Mx, My, Mxy }, p.alfa);
  const ok = cerca(g.Mn, Mn) && cerca(g.Mnt, Mnt) && cerca(M1 + M2, Mx + My) && cerca(M1 * M2, Mx * My - Mxy ** 2)
    && cerca(e.Mn, M1) && Math.abs(e.Mnt) < 1e-9 && cerca(mayor, M1, 1e-4);
  return { Mx, My, Mxy, h, gr, Mn, Mnt, centro, R, M1, M2, alfa1, Mabs, sMax, ok };
}

// Tema 3 · Losa apoyada con carga uniforme: serie de Navier con 1 y con 4 términos. kN y m
export function ejercicioNavier(rng = Math.random) {
  const a = entero(rng, 6, 12) / 2, b = a * elegir(rng, [1, 1.2, 1.25, 1.5, 2]), hcm = Math.max(12, Math.round((a * 100) / elegir(rng, [22, 25, 28])));
  const h = hcm / 100, E = 30e6, nu = 0.2, q = entero(rng, 5, 15), D = P.rigidez(E, h, nu), pi = Math.PI;
  const terminos = [[1, 1], [1, 3], [3, 1], [3, 3]].map(([m, n]) => {
    const qmn = (16 * q) / (pi ** 2 * m * n), F = (m / a) ** 2 + (n / b) ** 2, s = Math.sin((m * pi) / 2) * Math.sin((n * pi) / 2);
    return { m, n, qmn, F, s, w: (s * qmn) / (D * pi ** 4 * F ** 2), Mx: (s * qmn * ((m / a) ** 2 + nu * (n / b) ** 2)) / (pi ** 2 * F ** 2) };
  });
  const suma = (k, N) => terminos.slice(0, N).reduce((t, v) => t + v[k], 0);
  const w1 = suma("w", 1), w4 = suma("w", 4), M1 = suma("Mx", 1), M4 = suma("Mx", 4);
  // contraste: motor de Navier hasta (3, 3) y valor «exacto» con la serie de Lévy
  const f = P.navier(a, b, D, P.CARGAS.uniforme(q), 3), ap = { tipo: "apoyado" }, g = P.levy(a, b, D, nu, q, ap, ap, 40);
  const v = (fl, m) => P.valor(fl, m, D, nu, a / 2, b / 2), wE = v(g, "w"), ME = v(g, "Mx");
  const ok = cerca(v(f, "w") * 1e3, w4 * 1e3, 1e-9) && cerca(v(f, "Mx"), M4, 1e-9) && Math.abs(w4 / wE - 1) < 0.01 && Math.abs(M4 / ME - 1) < 0.06;
  return { a, b, hcm, h, nu, q, D, terminos, w1, w4, M1, M4, wE, ME, ok };
}

// Tema 4 · Tapa circular de acero con presión uniforme, empotrada o apoyada. kN y m
export function ejercicioTapa(rng = Math.random) {
  const amm = entero(rng, 6, 20) * 50, a = amm / 1000, E = 210e6, nu = 0.3, emp = rng() < 0.5;
  const p = entero(rng, 2, 20) * 10;                                          // kN/m²
  // espesor comercial que deja la tensión entre 40 y 200 MPa, aproximadamente
  const k = emp ? 0.75 : (3 * (3 + nu)) / 8, hEst = a * Math.sqrt((k * p) / (entero(rng, 60, 160) * 1000)) * 1000;
  const hmm = [4, 5, 6, 8, 10, 12, 15, 18, 20, 25, 30].reduce((m, v) => (Math.abs(v - hEst) < Math.abs(m - hEst) ? v : m)), h = hmm / 1000;
  const D = P.rigidez(E, h, nu), w0 = ((emp ? 1 : (5 + nu) / (1 + nu)) * p * a ** 4) / (64 * D);
  const Mc = ((emp ? 1 + nu : 3 + nu) * p * a * a) / 16, Mb = emp ? (-p * a * a) / 8 : 0;
  const Mmax = Math.max(Mc, Math.abs(Mb)), sig = (6 * Mmax) / h ** 2 / 1000;
  const f = C.axisimetrica({ a, D, nu, q: p, ext: emp ? "empotrado" : "apoyado" });
  const ok = cerca(f.w(0) * 1e3, w0 * 1e3, 1e-8) && cerca(f.Mr(0), Mc, 1e-8) && Math.abs(f.Mr(a) - Mb) < 1e-8 && cerca(-f.Qr(a) * 2 * Math.PI * a, p * Math.PI * a * a, 1e-8);
  return { amm, a, p, emp, nu, hmm, h, D, w0, Mc, Mb, Mmax, sig, wh: w0 / h, ha: h / a, valida: w0 / h <= 0.1, ok };
}

// Tema 5 · Solera de hormigón con una carga concentrada en el interior (Westergaard). kN y m
export function ejercicioSolera(rng = Math.random) {
  const P0 = entero(rng, 6, 24) * 5, ccm = elegir(rng, [10, 12, 15, 20]), c = ccm / 100, hcm = entero(rng, 15, 30), h = hcm / 100;
  const k = entero(rng, 2, 10) * 10000, E = 30e6, nu = 0.2, D = P.rigidez(E, h, nu), l = A.radioRigidez(D, k);
  const w0 = A.flechaPuntual(P0, D, k), p0 = k * w0, M = A.momentoWestergaard(P0, nu, c, l), sig = (6 * M) / h ** 2 / 1000;
  // contraste: integral de Hankel de la losa indefinida, con carga casi puntual y con la carga repartida
  const f = A.losaIndefinida({ D, k, nu, P: P0, c }), g = A.losaIndefinida({ D, k, nu, P: P0, c: 0.03 * l });
  const ok = cerca(g.w(0) * 1e3, w0 * 1e3, 2e-3) && cerca(f.Mr(0), M, 5e-3);
  return { P: P0, ccm, c, hcm, h, k, E, nu, D, l, w0, p0, M, sig, despega: 3.915 * l, ok };
}

// Tema 6 · Losa rectangular isótropa por líneas de rotura (m' = m en los bordes continuos). kN y m
export function ejercicioRotura(rng = Math.random) {
  const a = entero(rng, 8, 14) / 2, b = Math.round(a * elegir(rng, [1, 1.2, 1.25, 1.5, 1.6]) * 20) / 20, q = entero(rng, 8, 20), c = () => (rng() < 0.5 ? 1 : 0);
  const i = { x0: c(), xa: c(), y0: c(), yb: c() }, r = (u, v) => Math.sqrt(1 + u) + Math.sqrt(1 + v);
  const ar = (2 * a) / r(i.x0, i.xa), br = (2 * b) / r(i.y0, i.yb), L1 = Math.min(ar, br), L2 = Math.max(ar, br), t = L1 / L2;
  const m = ((q * L1 ** 2) / 24) * (Math.sqrt(3 + t * t) - t) ** 2, md = 1.1 * m;
  const hcm = Math.max(16, Math.ceil((a * 100) / (i.x0 || i.xa || i.y0 || i.yb ? 32 : 26))), d = (hcm - 3) / 100, fyd = 435, fcd = 16.7, s = R.armadura(md, d, fyd, fcd);
  const P0 = { a, b, mx: m, my: m, neg: { x0: m * i.x0, xa: m * i.xa, y0: m * i.y0, yb: m * i.yb } }, k = R.pesimo(R.mecanismos(P0)), w = R.trabajos(P0, k.geom(k.s), 200);
  const ok = cerca(k.qs, q, 1e-9) && cerca(w.q, q, 2e-3) && cerca(R.momentoUltimo(s.As, d, fyd, fcd).m, md, 1e-9);
  return { a, b, q, i, ar, br, L1, L2, t, m, md, hcm, d, fyd, fcd, As: s.As, xd: s.xd, pos: k.geom(k.s).pos, ok };
}
