// Motor de cálculo del tema 2: orientación, espaciado y tamaño de bloque (sin dependencias).
// Un plano se da como { db, b }: dirección de buzamiento y buzamiento, en grados. Una recta, como { t, p }: rumbo e inmersión.
// Ejes: x al este, y al norte, z hacia arriba. Espaciados en m, aberturas en mm.
const G = Math.PI / 180;
export const sen = (a) => Math.sin(a * G), cos = (a) => Math.cos(a * G);
export const norma360 = (a) => ((a % 360) + 360) % 360;
export const escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vectorial = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mod = (a) => Math.sqrt(escalar(a, a));

// ---------- Orientación ----------
export const normal = ({ db, b }) => [sen(b) * sen(db), sen(b) * cos(db), cos(b)];       // (2.2), hacia arriba
export const recta = ({ t, p }) => [cos(p) * sen(t), cos(p) * cos(t), -sen(p)];          // vector hacia abajo
export function aRecta(v) {                                                               // vector → rumbo e inmersión (hacia abajo)
  const m = mod(v), s = v[2] > 0 ? -1 : 1, [x, y, z] = v.map((c) => (s * c) / m);
  return { t: norma360(Math.atan2(x, y) / G), p: Math.asin(Math.min(1, -z)) / G };
}
export const polo = ({ db, b }) => ({ t: norma360(db + 180), p: 90 - b });               // (2.1)
export const dePolo = ({ t, p }) => ({ db: norma360(t + 180), b: 90 - p });
export function notacion({ db, b }) {
  const d = norma360(db - 90) % 180, e = (x) => String(Math.round(x));                    // dirección entre 0 y 180
  const dir = d <= 90 ? `N${e(d)}E` : `N${e(180 - d)}W`;
  const q = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(db / 45) % 8];
  return { direccion: d, clasica: `${dir}/${e(b)}${q}`, vector: `${e(db).padStart(3, "0")}/${e(b).padStart(2, "0")}` };
}
export const buzamientoAparente = ({ db, b }, rumbo) => Math.atan(Math.tan(b * G) * Math.abs(cos(rumbo - db))) / G;   // (2.4)

// Proyección en el hemisferio inferior, con radio 1. area: equiareal (Schmidt); si no, conforme (Wulff)
export function proyecta({ t, p }, area = true) {
  const r = area ? Math.SQRT2 * sen((90 - p) / 2) : Math.tan(((90 - p) / 2) * G);         // (2.3)
  return [r * sen(t), r * cos(t)];
}
export function ciclografica({ db, b }, area = true, n = 60) {
  const s = [-cos(db), sen(db), 0], d = recta({ t: db, p: b }), v = [];
  for (let i = 0; i <= n; i++) { const a = (180 * i) / n; v.push(proyecta(aRectaFija(s.map((c, k) => c * cos(a) + d[k] * sen(a))), area)); }
  return v;
}
const aRectaFija = ([x, y, z]) => ({ t: norma360(Math.atan2(x, y) / G), p: Math.asin(Math.min(1, Math.max(0, -z))) / G });

export const angulo = (p1, p2) => Math.acos(Math.min(1, Math.abs(escalar(normal(p1), normal(p2))))) / G;
export const interseccion = (p1, p2) => aRecta(vectorial(normal(p1), normal(p2)));        // (2.5)

// Media de una familia de polos y concentración de Fisher
export function familia(planos) {
  let v = planos.map((p) => recta(polo(p))), m = v[0];
  for (let i = 0; i < 6; i++) { v = v.map((u) => (escalar(u, m) < 0 ? u.map((c) => -c) : u)); const s = v.reduce((a, u) => a.map((c, k) => c + u[k]), [0, 0, 0]); m = s.map((c) => c / mod(s)); }
  const R = mod(v.reduce((a, u) => a.map((c, k) => c + u[k]), [0, 0, 0])), N = v.length;
  return { ...dePolo(aRecta(m)), R, K: N > 1 ? (N - 1) / (N - R) : Infinity };
}
export function muestraFisher(plano, K, N, rng = Math.random) {
  const c = recta(polo(plano)), a = Math.abs(c[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; let e1 = vectorial(c, a); const m = mod(e1); e1 = e1.map((x) => x / m); const e2 = vectorial(c, e1);
  return Array.from({ length: N }, () => { const ct = 1 + Math.log(1 - rng() * (1 - Math.exp(-2 * K))) / K, st = Math.sqrt(Math.max(0, 1 - ct * ct)), f = 2 * Math.PI * rng();
    return dePolo(aRecta(c.map((x, k) => ct * x + st * (Math.cos(f) * e1[k] + Math.sin(f) * e2[k])))); });
}

// ---------- Espaciado y tamaño de bloque ----------
export const anguloLinea = (plano, linea) => Math.asin(Math.min(1, Math.abs(escalar(normal(plano), recta(linea))))) / G;   // entre recta y plano
export const espaciadoReal = (d, alfa) => d * sen(alfa);                                  // (2.6)
export const jv = (s, Nr = 0) => s.reduce((a, x) => a + 1 / x, 0) + Nr / 5;               // (2.7)
// Bloque limitado por tres familias { db, b, s }: volumen del paralelepípedo
export const determinante = (f) => Math.abs(escalar(normal(f[0]), vectorial(normal(f[1]), normal(f[2]))));
export const volumenBloque = (f) => (f[0].s * f[1].s * f[2].s) / determinante(f);         // (2.8)
const clase = (tabla) => (x) => tabla.find(([lim]) => x < lim)[1];
export const claseEspaciado = clase([[0.02, "extremadamente junto"], [0.06, "muy junto"], [0.2, "junto"], [0.6, "moderadamente junto"], [2, "separado"], [6, "muy separado"], [Infinity, "extremadamente separado"]]);
export const claseAbertura = clase([[0.1, "muy cerrada"], [0.25, "cerrada"], [0.5, "parcialmente abierta"], [2.5, "abierta"], [10, "moderadamente ancha"], [100, "muy ancha"], [1000, "extremadamente ancha"], [Infinity, "cavernosa"]]);

// Permeabilidad de una familia de juntas lisas y paralelas. e en mm, s en m; resultado en m/s
export const NU_AGUA = 1e-6, GRAV = 9.81;
export const permeabilidadJuntas = (e, s) => (GRAV * (e / 1000) ** 3) / (12 * NU_AGUA * s);   // (2.9)

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioNotacion(rng = Math.random) {
  const db = entre(rng, 5, 355, 5), b = entre(rng, 25, 80, 5), dif = entre(rng, 20, 70, 5) * (rng() < 0.5 ? -1 : 1), rumbo = norma360(db + dif), p = { db, b };
  const ap = buzamientoAparente(p, rumbo), r = aRecta(vectorial(normal(p), [cos(rumbo), -sen(rumbo), 0]));   // comprobación: corte con el plano vertical
  return { ...p, dif: Math.abs(dif), rumbo, ...notacion(p), polo: polo(p), ap, ok: Math.abs(r.p - ap) < 1e-6 && ap < b };
}
export function ejercicioInterseccion(rng = Math.random) {
  let p1, p2, r, a; do { p1 = { db: entre(rng, 90, 170, 5), b: entre(rng, 40, 75, 5) }; p2 = { db: entre(rng, 190, 280, 5), b: entre(rng, 40, 80, 5) }; r = interseccion(p1, p2); a = angulo(p1, p2); } while (r.p < 15 || a < 35);
  const n1 = normal(p1), n2 = normal(p2), v = vectorial(n1, n2), u = recta(r);
  return { p1, p2, n1, n2, v, ...r, ang: a, ok: Math.abs(escalar(u, n1)) < 1e-9 && Math.abs(escalar(u, n2)) < 1e-9 && r.p <= Math.min(p1.b, p2.b) + 1e-9 };
}
export function ejercicioBloque(rng = Math.random) {
  const L = entre(rng, 10, 20, 2), N = [0, 0, 0].map(() => entre(rng, 6, 24, 1)), alfa = [entre(rng, 40, 90, 5), entre(rng, 35, 90, 5), entre(rng, 45, 90, 5)];
  const d = N.map((n) => L / n), s = d.map((x, i) => espaciadoReal(x, alfa[i])), J = jv(s), V = s[0] * s[1] * s[2];
  return { L, N, alfa, d, s, J, V, clases: s.map(claseEspaciado), ok: s.every((x, i) => x <= d[i] + 1e-12) && J > 0 };
}
