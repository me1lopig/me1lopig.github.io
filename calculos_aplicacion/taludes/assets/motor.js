/* Estabilidad de taludes por equilibrio límite, con superficies circulares y rebanadas.
   Fellenius, Bishop simplificado, Janbu simplificado, Spencer y Morgenstern-Price.

   Unidades: kN, m, kPa y grados, por metro de ancho. x en horizontal e y hacia arriba.
   Las líneas (terreno, techos de capa, agua) son listas de puntos [x, y] con x creciente.

   Cada círculo se corta con el terreno y se divide en rebanadas de base recta. Se trabaja siempre como si
   la masa deslizara hacia la izquierda: si lo hace hacia la derecha, se cambia el signo de las inclinaciones.
   Los convenios son los de xslope (N. L. Jones, https://xslope.org), con el que se comparan los resultados. */
(raiz => {
'use strict';
const {sin, cos, tan, atan, atan2, sqrt, abs, max, min, hypot, PI} = Math, rad = g => g * PI / 180, GAMMA_W = 9.81;
const M_ALFA_MIN = .05, TRACCION_MAX = .5;     // como xslope: se descarta el círculo si se incumplen
const TRACCION_PIE = .1;                         // tracción entre rebanadas admitida en el pie, en tanto por uno de la mayor compresión
const METODOS = {fellenius: 'Fellenius', bishop: 'Bishop simplificado', janbu: 'Janbu simplificado', spencer: 'Spencer', mp: 'Morgenstern-Price'};
const exige = (c, t) => { if (!c) throw new Error(t); };

/* ---------- Modelo ---------- */
function altura(L, x) {     // ordenada de una línea; null fuera de ella
  const n = L.length; if (x < L[0][0] - 1e-9 || x > L[n - 1][0] + 1e-9) return null;
  let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m][0] <= x) a = m; else b = m; }
  const p = L[a], q = L[b]; return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
}
function linea(L, nombre) {
  exige(Array.isArray(L) && L.length >= 2, nombre + ': hacen falta al menos dos puntos');
  for (const p of L) exige(p.length === 2 && p.every(Number.isFinite), nombre + ': hay un punto sin coordenadas');
  for (let i = 1; i < L.length; i++) exige(L[i][0] > L[i - 1][0] + 1e-9, nombre + ': las x deben ir en aumento. Para un corte vertical, separa los puntos 1 cm');
  return L.map(p => [p[0], p[1]]);
}
function cortes(A, B) {     // abscisas en que se cruzan dos líneas
  const out = [];
  for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < B.length; j++) {
    const x0 = max(A[i][0], B[j][0]), x1 = min(A[i + 1][0], B[j + 1][0]); if (x1 <= x0) continue;
    const f = x => altura([A[i], A[i + 1]], x) - altura([B[j], B[j + 1]], x), a = f(x0), b = f(x1); if (a * b < 0) out.push(x0 + (x1 - x0) * a / (a - b));
  }
  return out;
}
function crearModelo(d) {
  const terreno = linea(d.terreno, 'Terreno'), ys = terreno.map(p => p[1]), H = max(...ys) - min(...ys); exige(H > 0, 'Terreno: el perfil es horizontal, no hay talud');
  exige(Array.isArray(d.capas) && d.capas.length, 'Falta definir al menos una capa');
  const capas = d.capas.map((e, i) => {
    const c = {gamma_sat: null, c: 0, phi: 0, drenada: true, ru: null, poros: true, ...e}, n = c.nombre || 'Capa ' + (i + 1);
    c.gamma_sat ??= c.gamma; exige(c.gamma > 0 && c.gamma_sat >= c.gamma, n + ': debe cumplirse 0 < γ ≤ γ saturado');
    exige(c.c >= 0 && c.phi >= 0 && c.phi < 60, n + ': cohesión no negativa y φ entre 0 y 60 grados'); if (!c.drenada) c.phi = 0;
    exige(c.c > 0 || c.phi > 0 || c.envolvente, n + ': hace falta rozamiento o cohesión'); exige(c.ru === null || c.ru >= 0 && c.ru < 1, n + ': rᵤ debe estar entre 0 y 1');
    return {...c, nombre: n, tan: tan(rad(c.phi)), linea: e.techo ? linea(e.techo, n + ', techo') : terreno};
  });
  exige(capas.some(c => c.linea === terreno || c.linea[0][0] <= terreno[0][0] + 1e-6 && c.linea.at(-1)[0] >= terreno.at(-1)[0] - 1e-6), 'La primera capa debe empezar en el terreno');
  const agua = d.agua && d.agua.length ? linea(d.agua, 'Nivel freático') : null, gw = d.gamma_agua ?? GAMMA_W;
  const cargas = (d.sobrecargas ?? []).map(q => { exige(q.x2 > q.x1 && q.q >= 0, 'Sobrecarga: debe acabar después de donde empieza y no ser negativa'); return {...q}; });
  const kh = d.kh ?? 0, kv = d.kv ?? 0, grieta = d.grieta ?? 0, agua_grieta = d.agua_grieta ?? 0, n = d.rebanadas ?? 30;
  exige(kh >= 0 && kh < 1 && kv >= 0 && kv < 1, 'Sismo: los coeficientes deben estar entre 0 y 1'); exige(grieta >= 0 && agua_grieta >= 0 && agua_grieta <= grieta, 'Grieta: el agua no puede superar su profundidad');
  exige(n >= 5 && n <= 200, 'Las rebanadas deben ser entre 5 y 200');
  const fondo = d.fondo ?? min(...ys) - 1.5 * H; exige(fondo < max(...ys), 'La base del modelo debe quedar por debajo del terreno');
  const espesor = d.espesor_min ?? .05 * H, zona = d.zona ?? [null, null], xs = [terreno[0][0], terreno.at(-1)[0]];
  const lineas = [terreno, ...capas.filter(c => c.linea !== terreno).map(c => c.linea), ...(agua ? [agua] : [])], q = new Set();
  lineas.forEach((L, i) => { for (const p of L) q.add(p[0]); for (let j = i + 1; j < lineas.length; j++) for (const x of cortes(L, lineas[j])) q.add(x); });
  for (const s of cargas) { q.add(s.x1); q.add(s.x2); }
  return {terreno, capas, agua, gw, cargas, kh, kv, grieta, agua_grieta, n, fondo, espesor, H, xs, zona: [max(zona[0] ?? xs[0], xs[0]), min(zona[1] ?? xs[1], xs[1])], quiebros: [...q].sort((a, b) => a - b), ys: [min(...ys), max(...ys)]};
}

/* Capas atravesadas en una vertical, de arriba abajo: [capa, techo] */
function columna(m, x) {
  const g = altura(m.terreno, x), v = [];
  m.capas.forEach((c, i) => { const t = altura(c.linea, x); if (t !== null) v.push([c, min(t, g), i]); });
  return v.sort((a, b) => b[1] - a[1] || a[2] - b[2]);
}

/* ---------- Círculo y rebanadas ---------- */
function extremos(m, xc, yc, R) {       // tramo del terreno que queda dentro del círculo: el de mayor desnivel
  const T = m.terreno, xs = [];
  for (let i = 0; i + 1 < T.length; i++) {
    const [p, q] = [T[i], T[i + 1]], k = (q[1] - p[1]) / (q[0] - p[0]), h = p[1] - k * p[0] - yc, A = 1 + k * k, B = k * h - xc, D = B * B - A * (xc * xc + h * h - R * R); if (D <= 0) continue;
    for (const s of [-1, 1]) { const x = (-B + s * sqrt(D)) / A; if (x >= p[0] - 1e-9 && (x < q[0] - 1e-9 || i + 2 === T.length && x <= q[0] + 1e-9)) xs.push(min(max(x, p[0]), q[0])); }
  }
  xs.sort((a, b) => a - b); let mejor = null;
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]], x = (a + b) / 2, d2 = R * R - (x - xc) ** 2; if (b - a < 1e-6 || d2 <= 0 || altura(T, x) <= yc - sqrt(d2)) continue;
    const ya = altura(T, a), yb = altura(T, b); if (ya > yc + 1e-9 || yb > yc + 1e-9) continue;       // el arco pasaría de la vertical
    const s = abs(yb - ya); if (!mejor || s > mejor.salto) mejor = {a, b, salto: s, izquierda: ya <= yb};
  }
  return mejor;
}
function rebanadas(m, [xc, yc, R], signoKv = 1, n = m.n) {
  if (!(R > 0)) return null;
  const e = extremos(m, xc, yc, R); if (!e) return null;
  const s = e.izquierda ? 1 : -1, arco = x => yc - sqrt(max(0, R * R - (x - xc) ** 2)); let {a, b} = e, grieta = false;
  // La base del modelo limita el arco que corta el terreno, no el círculo entero: su punto más bajo puede quedar fuera del talud
  const hondo = arco(min(max(xc, a), b)); if (hondo < m.fondo - 1e-6) return null;
  if (m.grieta > 0) {       // la superficie acaba en la grieta, por el lado alto
    const f = x => altura(m.terreno, x) - arco(x) - m.grieta; let alto = s > 0 ? b : a, bajo = null;
    for (let i = 1; i <= 60; i++) { const x = alto + (s > 0 ? a - b : b - a) * i / 60; if (f(x) >= 0) { bajo = x; break; } } if (bajo === null) return null;
    let p = s > 0 ? min(b, bajo + (b - a) / 60) : max(a, bajo - (b - a) / 60); for (let i = 0; i < 40; i++) { const q = (p + bajo) / 2; if (f(q) >= 0) bajo = q; else p = q; }
    if (s > 0) b = bajo; else a = bajo; grieta = true; if (b - a < 1e-6) return null;
  }
  const xs = [a, b]; for (const x of m.quiebros) if (x > a && x < b) xs.push(x);
  const corta = L => { for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1]; if (q[0] < a || p[0] > b) continue; const k = (q[1] - p[1]) / (q[0] - p[0]), h = p[1] - k * p[0] - yc, A = 1 + k * k, B = k * h - xc, D = B * B - A * (xc * xc + h * h - R * R); if (D > 0) for (const g of [-1, 1]) { const x = (-B + g * sqrt(D)) / A; if (x > a && x < b && x >= p[0] && x <= q[0] && k * x + h <= 0) xs.push(x); } } };
  for (const c of m.capas) if (c.linea !== m.terreno) corta(c.linea); if (m.agua) corta(m.agua);
  xs.sort((p, q) => p - q); const e2 = xs.filter((x, i) => !i || x - xs[i - 1] > 1e-7 * (b - a) || i === xs.length - 1), out = [], kv = 1 - signoKv * m.kv;
  let espesor = 0;
  for (let i = 0; i + 1 < e2.length; i++) {
    const L = e2[i + 1] - e2[i], k = max(1, Math.round(n * L / (b - a)));
    for (let j = 0; j < k; j++) {
      const x1 = e2[i] + L * j / k, x2 = e2[i] + L * (j + 1) / k, w = x2 - x1; if (w <= 0) continue;
      const x = (x1 + x2) / 2, y1 = arco(x1), y2 = arco(x2), yb = (y1 + y2) / 2, ya = arco(x), col = columna(m, x), yt = altura(m.terreno, x), yw = m.agua ? altura(m.agua, x) : null;
      let W = 0, My = 0, capa = col[0][0];     // la capa de la base es la que atraviesa el arco, no la cuerda
      for (let q = 0; q < col.length; q++) {
        const [c, t] = col[q]; if (t <= ya && q) break; capa = c; const f = max(q + 1 < col.length ? col[q + 1][1] : -Infinity, yb); if (f >= t) continue;
        const z = yw === null ? f : min(max(yw, f), t), p1 = c.gamma * (t - z) * w, p2 = c.gamma_sat * (z - f) * w; W += p1 + p2; My += p1 * (t + z) / 2 + p2 * (z + f) / 2;
      }
      const u = !capa.drenada || !capa.poros ? 0 : capa.ru !== null ? capa.ru * W / w : yw === null ? 0 : m.gw * max(0, yw - yb), al = s * atan2(y2 - y1, w);
      let Q = 0; for (const q of m.cargas) if (x > q.x1 && x < q.x2) Q += q.q * w;
      let H = 0, MH = 0; if (yw !== null && yw > yt + 1e-9) { const g = altura(m.terreno, x2) - altura(m.terreno, x1), p = m.gw * (yw - yt); Q += p * w; H = -s * p * g; MH = H * (yc - yt); }     // agua libre sobre el terreno
      const yg = W > 0 ? My / W : yb, Kh = m.kh * W; H += Kh; MH += Kh * (yc - yg); espesor = max(espesor, yt - yb);
      const l = w / cos(al), bx = s * (x - xc);
      out.push({x1, x2, x, y1, y2, yb, yt, b: w, l, al, sa: sin(al), ca: cos(al), W, V: W * kv + Q, Q, H, MH, u, c: capa.c, t: capa.tan, capa, bx, d: bx * sin(al) + (yc - yb) * cos(al)});
    }
  }
  if (s < 0) out.reverse(); if (!out.length) return null;
  if (grieta && m.agua_grieta > 0) { const r = out.at(-1), T = m.gw * m.agua_grieta ** 2 / 2, y = (s > 0 ? r.y2 : r.y1) + m.agua_grieta / 3; r.H += T; r.MH += T * (yc - y); r.T = T; }
  out.izquierda = s > 0; out.a = a; out.b = b; out.hondo = hondo; out.espesor = espesor; out.volcador = out.reduce((q, r) => q + r.V * r.bx + r.MH, 0); out.circulo = [xc, yc, R]; out.grieta = grieta;
  return out;
}

/* ---------- Métodos ---------- */
const nulo = motivo => ({F: null, motivo});
function admisible(r, N, F) {       // N efectivas; m_alfa solo en los métodos que dividen por él
  if (F !== null) for (const s of r) if (s.ca + s.sa * s.t / F < M_ALFA_MIN) return 'la base de alguna rebanada es demasiado inclinada en el pie';
  return N.reduce((n, x) => n + (x < 0), 0) > TRACCION_MAX * r.length ? 'más de la mitad de las bases quedan en tracción' : null;
}
function fellenius(r) {
  if (r.volcador <= 0) return nulo('la masa no tiende a deslizar');
  const N = r.map(s => s.V * s.ca - s.H * s.sa - s.u * s.l), F = r.reduce((q, s, i) => q + (s.c * s.l + N[i] * s.t) * s.d, 0) / r.volcador, e = admisible(r, N, null);
  return e || !(F > 0) ? nulo(e ?? 'no hay resistencia') : {F, N};
}
const normalV = (s, F) => (s.V - s.u * s.l * s.ca - s.c * s.l * s.sa / F) / (s.ca + s.sa * s.t / F);
function itera(f) {      // punto fijo con aceleración
  let F = 1; for (let i = 0; i < 200; i++) { const G = f(F); if (!(G > 0) || !Number.isFinite(G)) return null; if (abs(G - F) < 1e-9 * G) return G; F = i > 40 ? (F + G) / 2 : G; } return null;
}
function bishop(r) {
  if (r.volcador <= 0) return nulo('la masa no tiende a deslizar');
  const F = itera(F => r.reduce((q, s) => q + (s.c * s.l + normalV(s, F) * s.t) * s.d, 0) / r.volcador); if (F === null) return nulo('no converge');
  const N = r.map(s => normalV(s, F)), e = admisible(r, N, F); return e ? nulo(e) : {F, N};
}
function janbu(r) {
  const F0 = itera(F => { let R = 0, A = 0; for (const s of r) { const N = normalV(s, F); R += (s.c * s.l + N * s.t) * s.ca; A += (N + s.u * s.l) * s.sa + s.H; } return A > 0 ? R / A : NaN; }); if (F0 === null) return nulo('no converge');
  const N = r.map(s => normalV(s, F0)), e = admisible(r, N, F0); if (e) return nulo(e);
  const p = r[0], q = r.at(-1), iz = r.izquierda, A = iz ? [p.x1, p.y1] : [p.x2, p.y2], B = iz ? [q.x2, q.y2] : [q.x1, q.y1], L = hypot(B[0] - A[0], B[1] - A[1]);
  const d = max(...r.map(s => abs((B[1] - A[1]) * (s.x - A[0]) - (B[0] - A[0]) * (s.yb - A[1])) / L)), k = r.every(s => s.t === 0) ? .67 : r.every(s => s.c === 0) ? .31 : .5, w = min(d / L, 1 / 2.8), f0 = 1 + k * (w - 1.4 * w * w);
  return {F: F0 * f0, F0, f0, N};
}
/* Equilibrio completo con X = lambda f(x) E entre rebanadas. Devuelve los residuos de fuerzas y de momentos */
function marcha(r, f, F, lam, guarda) {
  let E = 0, M = 0; const N = guarda && [], Es = guarda && [0];
  for (let i = 0; i < r.length; i++) {
    const s = r[i], m = s.ca + s.sa * s.t / F, X = lam * f[i] * E, A = s.V - X - s.u * s.l * s.ca - s.c * s.l * s.sa / F, g = (s.t * s.ca / F - s.sa) / m, q = 1 - g * lam * f[i + 1];
    if (abs(q) < 1e-9 || m < 1e-9) return null;
    E = (E - s.H - s.u * s.l * s.sa + s.c * s.l * s.ca / F + g * A) / q; const n = (A + lam * f[i + 1] * E) / m; M += (s.c * s.l + n * s.t) / F * s.d; if (guarda) { N.push(n); Es.push(E); }
  }
  return guarda ? {N, E: Es} : [E, M - r.volcador];
}
function completo(r, seno, semilla) {
  const b = semilla ?? bishop(r); if (b.F === null) return b;
  const a = r.izquierda ? r[0].x1 : r[0].x2, z = r.izquierda ? r.at(-1).x2 : r.at(-1).x1, f = [0, ...r.map(s => ((r.izquierda ? s.x2 : s.x1) - a) / (z - a))].map(q => seno ? sin(PI * min(1, q)) : 1);
  const eF = r.reduce((q, s) => q + s.V * abs(s.sa) + abs(s.H), 0) || 1, eM = r.volcador; let mejor = null, motivo = 'no hay equilibrio con esta hipótesis';
  for (const l0 of [.25, 0, .6, -.3, 1]) {
    let F = b.F, l = l0, ok = false;
    for (let i = 0; i < 40; i++) {
      const p = marcha(r, f, F, l); if (!p) break; if (abs(p[0]) < 1e-10 * eF && abs(p[1]) < 1e-10 * eM) { ok = true; break; }
      const h = 1e-6, p1 = marcha(r, f, F + h, l), p2 = marcha(r, f, F, l + h); if (!p1 || !p2) break;
      const A = (p1[0] - p[0]) / h, B = (p2[0] - p[0]) / h, C = (p1[1] - p[1]) / h, D = (p2[1] - p[1]) / h, J = A * D - B * C; if (!J || !Number.isFinite(J)) break;
      let dF = (B * p[1] - D * p[0]) / J, dl = (C * p[0] - A * p[1]) / J; const k = min(1, .4 * F / abs(dF), .5 / abs(dl)); F += k * dF; l += k * dl; if (!(F > .02) || abs(l) > 5) break;
      if (abs(dF) < 1e-10 * F && abs(dl) < 1e-9) { ok = true; break; }
    }
    if (!ok) continue; const g = marcha(r, f, F, l, true); if (!g) continue; const e = admisible(r, g.N, F) ?? (abs(l) > 2 ? motivo : null); if (e) { motivo = e; continue; }
    // Puede haber más de una solución. La tracción en la coronación es física; en el pie delata una raíz espuria
    const C = max(1e-9, ...g.E), tr = max(0, -min(...g.E)) / C, pie = max(0, -min(...g.E.slice(0, g.E.length >> 1))) / C, nota = 10 * pie + tr;
    if (pie > TRACCION_PIE) { motivo = 'el equilibrio exige tracciones entre rebanadas en el pie'; continue; }
    if (!mejor || nota < mejor.nota - 1e-6) mejor = {F, lambda: l, theta: atan(l) * 180 / PI, traccion: tr, nota, ...g, X: g.E.map((E, i) => l * f[i] * E)}; if (pie < 1e-3) break;
  }
  // Con φ = 0 el equilibrio de momentos ya da F, aunque ninguna inclinación cierre las fuerzas
  return mejor ?? (r.every(s => s.t === 0) ? {F: b.F, N: b.N, soloMomentos: true} : nulo(motivo));
}
const RESUELVE = {fellenius, bishop, janbu, spencer: r => completo(r, false), mp: r => completo(r, true)};

/* Resistencia que no es una recta: `envolvente(sigma)` de la capa da la cohesión y la tangente en esa tensión normal
   efectiva. Se resuelve con las tangentes de cada base, se recalculan las normales y se repite hasta que F no cambia */
function resuelve(r, metodo) {
  const v = r.filter(s => s.capa.envolvente); if (!v.length) return RESUELVE[metodo](r);
  const pon = N => r.forEach((s, i) => { if (s.capa.envolvente) [s.c, s.t] = s.capa.envolvente(max(0, N[i] / s.l)); }); pon(r.map(s => s.V * s.ca - s.H * s.sa - s.u * s.l));
  let x, F = 0; for (let i = 0; i < 60; i++) { x = RESUELVE[metodo](r); if (x.F === null || abs(x.F - F) < 1e-6 * x.F) return x; F = x.F; pon(x.N); } return nulo('la envolvente de resistencia no converge');
}

/* Un círculo con un método. Con sismo vertical se da el peor de los dos sentidos */
function evalua(m, circulo, metodo, n) {
  let mejor = null;
  for (const s of m.kv > 0 ? [1, -1] : [1]) {
    const r = rebanadas(m, circulo, s, n); if (!r) return {F: null, motivo: 'el círculo no corta bien el terreno'}; const x = resuelve(r, metodo); x.rebanadas = r; x.kv = m.kv > 0 ? s : 0; if (x.F === null) return x;
    if (!mejor || x.F < mejor.F) mejor = x;
  }
  return mejor;
}

/* ---------- Búsqueda del círculo crítico ---------- */
/* Círculo por dos puntos del terreno, con una flecha dada en tanto por uno de la cuerda */
function porPuntos(m, x1, x2, k) {
  let y1 = altura(m.terreno, x1), y2 = altura(m.terreno, x2); if (y1 === null || y2 === null) return null;
  if (m.grieta > 0) { if (y1 <= y2) y2 -= m.grieta; else y1 -= m.grieta; if (abs(y1 - y2) < 1e-9) return null; }
  const c = hypot(x2 - x1, y2 - y1), h = k * c, R = (c * c / 4 + h * h) / (2 * h), ux = (x2 - x1) / c, uy = (y2 - y1) / c, d = R - h, xc = (x1 + x2) / 2 - uy * d, yc = (y1 + y2) / 2 + ux * d;
  return max(y1, y2) > yc ? null : [xc, yc, R];
}
const cotasDe = (m, a, b) => {      // cotas de la base y de los techos de capa, para probar círculos tangentes a ellas
  const v = []; for (const y of [m.fondo, ...m.capas.filter(c => c.linea !== m.terreno).flatMap(c => c.linea.filter(p => p[0] >= a && p[0] <= b).map(p => p[1]))]) if (y >= m.fondo && y < m.ys[1] - .05 * m.H && v.length < 10 && v.every(z => abs(y - z) > .02 * m.H)) v.push(y); return v;
};
const ejes = n => { const v = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) if ((i || j || k) && abs(i) + abs(j) + abs(k) <= n) v.push([i, j, k]); return v; }, MOV = ejes(2);
/* Búsqueda por patrón: se mueve a la mejor posición vecina y, si no la hay, reduce el paso */
function patron(valor, p, F, d, mueve, tol) {
  let g = 0;
  while (max(...d) > tol && g++ < 300) {
    let q = p, G = F; for (const v of MOV) { const t = mueve(p, v, d), f = valor(t); if (f < G - 1e-9) { G = f; q = t; } }
    if (q === p) d = d.map(x => x / 2); else { p = q; F = G; }
  }
  return [F, p];
}
/* Dos familias de círculos: por dos puntos del terreno, y tangentes a una cota. La segunda hace falta cuando
   el mínimo se apoya en el contacto con una capa más resistente. `semillas` son círculos [xc, yc, R] de partida, y
   `filtro(rebanadas)` descarta los círculos que no interesan */
function buscar(m, metodo, {n = 20, malla = 26, flechas = 9, semillas = [], filtro = null} = {}) {
  const [a, b] = m.zona, H = m.H; exige(b > a, 'La zona de búsqueda está vacía'); let total = 0, validos = 0;
  const valor = c => {
    if (!c || !(c[2] > 0)) return Infinity; total++; const x = evalua(m, c, metodo, n), r = x.rebanadas; if (x.F === null || r.espesor < m.espesor || r.a < a - 1e-9 || r.b > b + 1e-9 || filtro && !filtro(r)) return Infinity;
    if (abs(altura(m.terreno, r.a) - altura(m.terreno, r.b)) < .05 * H) return Infinity; validos++; return x.F;
  };
  const porP = p => p[0] < a || p[1] > b || p[1] - p[0] < 1e-3 * H || p[2] < .005 || p[2] > 1.2 ? Infinity : valor(porPuntos(m, ...p)), porT = p => valor([p[0], p[1], p[1] - p[2]]);
  const separa = (L, cerca, max) => { L.sort((p, q) => p[0] - q[0]); const v = []; for (const x of L) { if (v.length >= max || x[0] === Infinity) break; if (!v.some(y => cerca(x[1], y[1]))) v.push(x); } return v; };
  const xs = []; for (let i = 0; i <= malla; i++) xs.push(a + (b - a) * i / malla); for (const p of m.terreno) if (p[0] > a && p[0] < b) xs.push(p[0]); xs.sort((p, q) => p - q);
  const paso = (b - a) / malla, L = [], T = [], finales = [];
  for (const p of xs) for (const q of xs) if (q - p > .2 * paso && abs(altura(m.terreno, q) - altura(m.terreno, p)) >= .05 * H) for (let k = 0; k < flechas; k++) { const s = [p, q, .03 * 17 ** (k / (flechas - 1))]; L.push([porP(s), s]); }
  const cotas = cotasDe(m, a, b);
  for (const y of cotas) { const t = y + 1e-7 * H; for (let i = 1; i < 12; i++) for (let j = 0; j < 8; j++) { const s = [a + (b - a) * i / 12, m.ys[1] + H * .06 * 1.75 ** j, t]; T.push([porT(s), s]); } }
  for (const [F, p] of separa(L, (p, q) => abs(p[0] - q[0]) <= 1.5 * paso && abs(p[1] - q[1]) <= 1.5 * paso && max(p[2] / q[2], q[2] / p[2]) <= 2.2, 7)) {
    const [G, q] = patron(porP, p, F, [paso / 2, paso / 2, .25 * H], (p, v, d) => [p[0] + v[0] * d[0], p[1] + v[1] * d[1], p[2] * (1 + v[2] * d[2] / H)], 2e-4 * H); finales.push([G, porPuntos(m, ...q)]);
  }
  for (const c of semillas) finales.push([valor(c), c]);
  const tang = [...separa(finales.map(([F, c]) => [F, [c[0], c[1], c[1] - c[2]]]), () => false, 3), ...separa(T, (p, q) => abs(p[2] - q[2]) < .01 * H && hypot(p[0] - q[0], p[1] - q[1]) < 2.5 * paso, 5)];
  for (const [F, p] of tang) { const [G, q] = patron(porT, p, F, [paso / 2, paso / 2, .02 * H], (p, v, d) => [p[0] + v[0] * d[0], p[1] + v[1] * d[1], p[2] + v[2] * d[2]], 2e-4 * H); finales.push([G, [q[0], q[1], q[1] - q[2]]]); }
  finales.sort((p, q) => p[0] - q[0]); const minimos = [];      // los mejores, ya con todas las rebanadas: alguno puede dejar de ser admisible
  for (const [F, c] of finales) if (F < Infinity && minimos.length < 8 && !minimos.some(q => hypot(q.circulo[0] - c[0], q.circulo[1] - c[1], q.circulo[2] - c[2]) < .002 * H)) { const x = evalua(m, c, metodo); if (x.F !== null) minimos.push({...x, circulo: c}); }
  if (!minimos.length && n !== m.n) return buscar(m, metodo, {n: m.n, malla, flechas, semillas, filtro});
  exige(minimos.length, 'No hay ningún círculo válido: revisa la zona de búsqueda, la base del modelo y el espesor mínimo');
  minimos.sort((p, q) => p.F - q.F); return {...minimos[0], total, validos, minimos: minimos.map(({F, circulo}) => ({F, circulo}))};
}

/* Coeficiente mínimo para cada centro de una malla, variando el radio */
function mapa(m, metodo, [x0, x1], [y0, y1], nx = 25, ny = 19, radios = 14) {
  const z = [], [ymin] = m.ys, cotas = cotasDe(m, ...m.zona);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; let F = Infinity, R = null, d = Infinity; for (let k = 0; k + 1 < m.terreno.length; k++) { const [p, q] = [m.terreno[k], m.terreno[k + 1]], t = max(0, min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2))); d = min(d, hypot(p[0] + t * (q[0] - p[0]) - x, p[1] + t * (q[1] - p[1]) - y)); }
    const r1 = y - m.fondo, rs = [...cotas.map(c => y - c - 1e-7 * m.H), ...m.terreno.map(p => hypot(p[0] - x, p[1] - y) * (1 + 1e-7))].filter(r => r > d); if (r1 > d) for (let k = 1; k < radios; k++) rs.push(d + (r1 - d) * (k / radios) ** 1.3);
    for (const r of rs) { const e = evalua(m, [x, y, r], metodo, 14); if (e.F !== null && e.F < F && e.rebanadas.espesor >= m.espesor && e.rebanadas.a >= m.zona[0] && e.rebanadas.b <= m.zona[1]) { F = e.F; R = r; } }
    z.push({x, y, F: F === Infinity ? null : F, R});
  }
  return {nx, ny, z, ymin};
}

const API = {GAMMA_W, METODOS, crearModelo, altura, columna, rebanadas, evalua, buscar, mapa, porPuntos};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.TALUDES = API;
})(typeof window === 'undefined' ? globalThis : window);
