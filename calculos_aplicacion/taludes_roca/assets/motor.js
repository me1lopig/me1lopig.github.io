/* Taludes en roca por equilibrio límite: análisis cinemático, rotura plana, rotura en cuña y vuelco de bloques,
   con anclajes.

   Unidades: kN, m, kPa y grados; la resistencia de la pared de la junta (JCS), en MPa.
   Orientaciones: buzamiento y dirección de buzamiento. Ejes: x al este, y al norte, z hacia arriba.
   La rotura plana y el vuelco se calculan por metro de talud; la cuña, entera, como cuerpo de caras planas.

   Los bloques son rígidos y las juntas, continuas. El coeficiente de seguridad es resistencia entre fuerza
   que empuja, en la dirección en que desliza el bloque. */
(raiz => {
'use strict';
const {sin, cos, tan, atan, atan2, asin, acos, sqrt, abs, max, min, hypot, log10, PI} = Math, G = PI / 180, GAMMA_W = 9.81, TOPE = 70;
const exige = (c, t) => { if (!c) throw new Error(t); }, norma360 = a => (a % 360 + 360) % 360, difer = (a, b) => abs((a - b + 540) % 360 - 180);
const mas = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], por = (a, k) => a.map(v => v * k);
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], modulo = a => hypot(...a), unitario = a => por(a, 1 / modulo(a));
const normal = (buz, dir) => [sin(buz * G) * sin(dir * G), sin(buz * G) * cos(dir * G), cos(buz * G)];      // hacia arriba
const recta = (inm, dir) => [cos(inm * G) * sin(dir * G), cos(inm * G) * cos(dir * G), -sin(inm * G)];     // inmersión hacia abajo
const orienta = v => { const u = unitario(v[2] > 0 ? por(v, -1) : v); return {inm: asin(min(1, max(-1, -u[2]))) / G, dir: norma360(atan2(u[0], u[1]) / G)}; };
const aparente = (buz, dir, hacia) => atan(tan(buz * G) * cos((hacia - dir) * G)) / G;                     // negativo si sube

/* ---------- Resistencia de las juntas ---------- */
function junta(j, i = 0) {
  const o = {nombre: 'Familia ' + (i + 1), modelo: 'mc', c: 0, phi: 30, jrc: 8, jcs: 50, phir: 28, ...j}, n = o.nombre + ': ';
  exige(o.buz >= 0 && o.buz <= 90 && Number.isFinite(o.dir), n + 'el buzamiento va de 0 a 90° y falta la dirección o no es válida');
  if (o.modelo === 'bb') { exige(o.phir > 0 && o.phir < 60 && o.jrc >= 0 && o.jrc <= 20 && o.jcs > 0, n + 'en Barton-Bandis, 0 < φr < 60°, JRC de 0 a 20 y JCS mayor que 0'); o.angulo = s => s >= o.jcs * 1e3 ? o.phir : s <= 0 ? TOPE : min(TOPE, o.phir + o.jrc * log10(o.jcs * 1e3 / s)); o.c = 0; }
  else { exige(o.c >= 0 && o.phi >= 0 && o.phi < 80, n + 'la cohesión no puede ser negativa y φ va de 0 a 80°'); o.angulo = () => o.phi; }
  return o;
}
const resiste = (j, N, A) => j.c * A + max(0, N) * tan(j.angulo(max(0, N) / A) * G);

/* ---------- Análisis cinemático ---------- */
function cinematica(d) {
  const {beta, alfa, sup = 0, supDir = alfa, H, gamma, lateral = 20, lateral_vuelco = 30} = d, ref = gamma * H / 4;
  const J = d.juntas.map(junta), fam = J.map(j => {
    const phi = j.angulo(ref), des = difer(j.dir, alfa), cara = aparente(beta, alfa, j.dir), arriba = aparente(sup, supDir ?? alfa, j.dir), desV = difer(j.dir, alfa + 180), no = [], noV = [];
    if (des > 90) no.push('buza hacia dentro del talud'); else if (des > lateral) no.push('su dirección se aparta ' + des.toFixed(0) + '° de la del talud'); else if (j.buz >= cara) no.push('no aflora en el talud'); else if (j.buz <= arriba) no.push('no llega a cortar la parte alta'); if (j.buz <= phi) no.push('buza menos que el rozamiento');
    if (desV > lateral_vuelco) noV.push('no buza hacia dentro del talud'); else if (90 - j.buz > beta - phi) noV.push('las capas no pueden deslizar entre sí');
    return {...j, phi_ref: phi, desvio: des, plana: !no.length, no, vuelco: !noV.length, noV};
  });
  const pares = [];
  for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) {
    const c = cruz(normal(J[a].buz, J[a].dir), normal(J[b].buz, J[b].dir)), p = {a, b, posible: false}; pares.push(p); if (modulo(c) < 1e-6) { p.no = 'son paralelas'; continue; }
    const {inm, dir} = orienta(c), cara = aparente(beta, alfa, dir), arriba = aparente(sup, supDir ?? alfa, dir), phi = min(fam[a].phi_ref, fam[b].phi_ref); Object.assign(p, {inm, dir, cara});
    if (cara <= 0 || inm >= cara) p.no = 'la arista no aflora en el talud'; else if (inm <= arriba) p.no = 'la arista no llega a cortar la parte alta'; else if (inm <= phi) p.no = 'la arista buza menos que el rozamiento'; else p.posible = true;
    if (cara > 0 && inm < cara && inm > arriba) p.aflora = true;
  }
  return {juntas: fam, pares, phi_min: min(...fam.map(f => f.phi_ref)), tension: ref, lateral, lateral_vuelco};
}

/* ---------- Anclajes: T de tracción, hacia dentro del macizo ---------- */
/* Activo: el tensado descarga el plano desde el principio. Pasivo: solo se moviliza al moverse el bloque, y suma como resistencia */
function coeficiente(j, A, N, S, Tn, Ts, pasivo) {       // Tn aprieta contra el plano y Ts se opone al movimiento
  const n = N + Tn, R = (Array.isArray(j) ? j.reduce((q, x, i) => q + resiste(x, N[i] + Tn[i], A[i]), 0) : resiste(j, n, A)) + (pasivo ? Ts : 0), E = pasivo ? S : S - Ts; return {R, E, F: E <= 0 ? Infinity : R / E};
}
function busca(f, objetivo) {        // menor T con F ≥ objetivo; null si no se alcanza
  if (f(0) >= objetivo) return 0; let a = 0, b = 1; while (f(b) < objetivo) { a = b; b *= 2; if (b > 1e8) return null; } for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) >= objetivo) b = m; else a = m; } return b;
}

/* ---------- Rotura plana ---------- */
function comun(d) {
  const o = {sup: 0, gamma: 26, gw: GAMMA_W, agua: 0, kh: 0, kv: 0, q: 0, ...d};
  exige(o.H > 0 && o.beta > 0 && o.beta <= 90, 'Talud: la altura debe ser mayor que 0 y el ángulo, de hasta 90°'); exige(o.sup >= 0 && o.sup < o.beta, 'La parte alta debe subir hacia atrás con menos pendiente que el talud'); exige(o.gamma > 0, 'El peso de la roca debe ser mayor que 0');
  exige(o.agua >= 0 && o.agua <= 1, 'El agua va del 0 al 100 %'); exige(o.kh >= 0 && o.kh < 1 && o.kv >= 0 && o.kv < 1, 'Sismo: los coeficientes van de 0 a 1'); exige(o.q >= 0, 'La sobrecarga no puede ser negativa'); return o;
}
function planaEn(o, j, b, kv) {
  const p = j.buz * G, tp = tan(p), xc = o.H / tan(o.beta * G), ts = tan(o.sup * G), suelo = x => x <= xc ? (xc < 1e-9 ? o.H : x * o.H / xc) : o.H + (x - xc) * ts, xe = (o.H - xc * ts) / (tp - ts);
  const hay = b !== null, x = hay ? xc + b : xe, z = hay ? suelo(x) - x * tp : 0, V0 = [[0, 0]]; if (x > xc) V0.push([xc, o.H]); V0.push([x, suelo(x)]); if (hay) V0.push([x, x * tp]);
  let area = 0; for (let i = 0; i < V0.length; i++) { const a = V0[i], c = V0[(i + 1) % V0.length]; area += (c[0] - a[0]) * (c[1] + a[1]) / 2; }
  const A = x / cos(p), W = area * o.gamma, Q = o.q * max(0, x - xc), zw = o.agua * z, hw = hay ? 0 : o.agua * x * tp, U = hay ? o.gw * zw * A / 2 : o.gw * hw * hw / (4 * sin(p)), V = o.gw * zw * zw / 2;
  const P = W * (1 - kv) + Q, K = W * o.kh, N = P * cos(p) - K * sin(p) - U - V * sin(p), S = P * sin(p) + K * cos(p) + V * cos(p), t = o.ancla ?? {T: 0, delta: 0}, f = (T, delta) => coeficiente(j, A, N, S, T * sin(delta * G + p), T * cos(delta * G + p), t.pasivo), r = f(t.T, t.delta);
  const Nt = N + t.T * sin(t.delta * G + p), s = max(0, Nt) / A;
  return {...r, W, Q, A, U, V, N, S, Nt, sigma: s, phi: j.angulo(s), z, zw, hw, b: hay ? b : null, x, xc, contorno: V0, despega: Nt <= 0, kv, f, psi: j.buz, salida: x * tp, prueba: suelo};
}
function plana(d) {
  const o = comun(d), j = junta(d.junta); exige(j.buz < o.beta, 'La junta no aflora en el talud: buza tanto como él o más'); exige(j.buz > o.sup, 'La junta no llega a cortar la parte alta del talud');
  const xc = o.H / tan(o.beta * G), tp = tan(j.buz * G), ts = tan(o.sup * G), xe = (o.H - xc * ts) / (tp - ts), g = o.grieta ?? {tipo: 'no'}, uno = b => { const v = (o.kv > 0 ? [o.kv, -o.kv] : [0]).map(k => planaEn(o, j, b, k)); return v.reduce((a, c) => c.F < a.F ? c : a); };
  if (g.tipo === 'no') return uno(null);
  if (g.tipo === 'distancia') { exige(g.b > -xc && g.b < xe - xc - 1e-9, 'La grieta debe quedar entre el pie y el punto donde la junta sale arriba, a ' + (xe - xc).toFixed(2) + ' m de la coronación'); return uno(g.b); }
  const L = xe - xc, seca = min(.98, max(0, (sqrt(xc * o.H / tp) - xc) / L)); let m = uno(seca * L), k = seca, h = .02;       // la de menor coeficiente, con el agua y las cargas que haya
  for (let i = 0; i <= 98; i++) { const r = uno(i / 100 * L); if (r.F < m.F - 1e-9) { m = r; k = i / 100; } } while (h > 1e-6) { let q = false; for (const c of [k - h, k + h]) if (c >= 0 && c < .985) { const r = uno(c * L); if (r.F < m.F - 1e-10) { m = r; k = c; q = true; } } if (!q) h /= 2; }
  return m;
}
/* Fuerza de anclaje que hace falta por metro de talud, con la inclinación dada y con la mejor entre 0 y 90° */
function anclarPlana(d, objetivo) {
  const con = (T, delta) => plana({...d, ancla: {T, delta, pasivo: d.ancla?.pasivo}}).F, dada = busca(T => con(T, d.ancla?.delta ?? 15), objetivo); if (dada === 0) return {T: 0, mejor: null};
  let mejor = null; for (let q = 0; q <= 90; q += 5) { const T = busca(t => con(t, q), objetivo); if (T !== null && (!mejor || T < mejor.T)) mejor = {T, delta: q}; }
  if (mejor) for (let q = max(0, mejor.delta - 4); q <= mejor.delta + 4 && q <= 90; q++) { const T = busca(t => con(t, q), objetivo); if (T !== null && T < mejor.T) mejor = {T, delta: q}; } return {T: dada, mejor};
}

/* ---------- Cuerpo de caras planas ---------- */
function caja(L) { const v = [[-L, -L, -L], [L, -L, -L], [L, L, -L], [-L, L, -L], [-L, -L, L], [L, -L, L], [L, L, L], [-L, L, L]]; return [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].map(c => ({cara: 'caja', v: c.map(i => v[i])})); }
function corta(cuerpo, n, c, cara, eps) {      // se queda con n·x ≤ c; las caras van en sentido antihorario vistas desde fuera
  const out = [], borde = [];
  for (const f of cuerpo) {
    const v = [], s = f.v.map(p => { const q = punto(n, p) - c; return abs(q) < eps ? 0 : q; });
    f.v.forEach((p, i) => { const k = (i + 1) % f.v.length; if (s[i] <= 0) { v.push(p); if (s[i] === 0) borde.push(p); } if (s[i] * s[k] < 0) { const t = s[i] / (s[i] - s[k]), q = p.map((x, m) => x + t * (f.v[k][m] - x)); v.push(q); borde.push(q); } });
    if (v.length > 2 && modulo(areaV(v)) > eps * eps) out.push({cara: f.cara, v});
  }
  const u = []; for (const p of borde) if (!u.some(q => modulo(mas(p, q, -1)) < 4 * eps)) u.push(p);
  if (u.length > 2 && !out.some(f => u.every(p => f.v.some(q => modulo(mas(p, q, -1)) < 4 * eps)) && f.v.length === u.length && punto(unitario(areaV(f.v)), n) > .999)) { const m = por(u.reduce((a, b) => mas(a, b)), 1 / u.length), e = unitario(mas(u[0], m, -1)), g = cruz(n, e); u.sort((p, q) => atan2(punto(mas(p, m, -1), g), punto(mas(p, m, -1), e)) - atan2(punto(mas(q, m, -1), g), punto(mas(q, m, -1), e))); if (modulo(areaV(u)) > eps * eps) out.push({cara, v: u}); }
  return out;
}
function areaV(v) { let a = [0, 0, 0]; for (let i = 1; i + 1 < v.length; i++) a = mas(a, cruz(mas(v[i], v[0], -1), mas(v[i + 1], v[0], -1)), .5); return a; }
const volumen = c => c.reduce((q, f) => { let s = 0; for (let i = 1; i + 1 < f.v.length; i++) s += punto(f.v[0], cruz(f.v[i], f.v[i + 1])); return q + s / 6; }, 0);

/* ---------- Rotura en cuña ---------- */
/* El pie de la arista es el origen y la coronación queda a la altura H. La cuña está encima de las dos juntas */
function formaCuna(o, J) {
  const N = J.map(j => normal(j.buz, j.dir)), c = cruz(...N); exige(modulo(c) > 1e-6, 'Las dos juntas son paralelas: no forman cuña');
  const arista = orienta(c), nt = normal(o.beta, o.alfa), ns = normal(o.sup, o.supDir ?? o.alfa), fuera = [sin(o.alfa * G), cos(o.alfa * G), 0], cor = mas([0, 0, o.H], fuera, -o.H / tan(o.beta * G)), e = recta(arista.inm, arista.dir);
  exige(punto(nt, e) > 1e-9, 'La arista entre las dos juntas no aflora en el talud: no hay cuña que pueda salir'); exige(punto(ns, e) < -1e-9 || punto(ns, por(e, -1)) > 1e-9, 'La arista no llega a cortar la parte alta del talud');
  const L = 400 * o.H, eps = 1e-7 * o.H; let k = caja(L); k = corta(k, nt, 0, 'talud', eps); k = corta(k, ns, punto(ns, cor), 'sup', eps); k = corta(k, por(N[0], -1), 0, 'j1', eps); k = corta(k, por(N[1], -1), 0, 'j2', eps);
  exige(k.length >= 4, 'Las juntas no forman una cuña con este talud'); exige(!k.some(f => f.cara === 'caja'), 'Las juntas no se cierran en la parte alta: no forman una cuña con este talud');
  const sinGrieta = k; let ng = null;
  if (o.grieta && o.grieta.tipo !== 'no') { const g = {buz: 90, dir: o.alfa, ...o.grieta}; ng = normal(g.buz, g.dir); if (punto(ng, fuera) < 0) ng = por(ng, -1); const q = g.punto ?? (() => { const p = mas(cor, fuera, -g.b); return [p[0], p[1], cor[2] + (punto(ns, cor) - punto(ns, [p[0], p[1], cor[2]])) / ns[2]]; })(); const antes = volumen(k); k = corta(k, por(ng, -1), -punto(ng, q), 'grieta', eps); exige(k.length >= 4 && volumen(k) > 1e-9 * o.H ** 3, 'La grieta queda por delante de la cuña: aléjala de la coronación'); if (volumen(k) > antes * (1 - 1e-9)) ng = null; }
  const areas = {}; for (const f of k) areas[f.cara] = (areas[f.cara] ?? 0) + modulo(areaV(f.v)); return {cuerpo: k, sinGrieta, areas, V: volumen(k), N, e, arista, ng, ns, nt, cor, fuera, L};
}
function cuna(d) {
  if (d.grieta?.tipo === 'critica') {       // la grieta paralela al talud que da el menor coeficiente
    const s = cuna({...d, grieta: null}), f = s.forma, L = max(...f.cuerpo.flatMap(c => c.v).map(p => -punto(mas(p, f.cor, -1), f.fuera))), uno = b => { try { return cuna({...d, grieta: {b}}); } catch (e) { return null; } }; let m = s, b = L, h = L / 40; m.b = null;
    for (let i = 0; i < 40; i++) { const r = uno(i * h); if (r && r.F < m.F - 1e-9) { m = r; b = i * h; m.b = b; } } if (m.b !== null) while (h > 1e-4 * L) { let q = false; for (const c of [b - h, b + h]) { const r = c >= 0 && uno(c); if (r && r.F < m.F - 1e-10) { m = r; b = c; m.b = c; q = true; } } if (!q) h /= 2; } return m;
  }
  const o = comun(d), J = [junta(d.j1, 0), junta(d.j2, 1)], g = formaCuna(o, J), {areas, N, e, ng} = g, A = [areas.j1 ?? 0, areas.j2 ?? 0], W = g.V * o.gamma, todos = g.cuerpo.flatMap(f => f.v), alto = max(...todos.map(p => p[2])); exige(A[0] > 0 && A[1] > 0, 'La grieta separa la cuña de una de las juntas');
  // Agua: máxima en el fondo de la grieta o, sin ella, a media altura de la arista, y nula en los bordes: la media es un tercio
  let p = 0, zw = 0, z = 0, Hw = o.agua * alto, fondo = null, u = [0, 0], U5 = 0; const s = o.agua;
  if (ng) { fondo = g.cuerpo.find(f => f.cara === 'grieta').v.reduce((a, b) => b[2] < a[2] ? b : a); z = (punto(g.ns, g.cor) - punto(g.ns, fondo)) / g.ns[2]; zw = s * z; p = o.gw * zw; u = [p / 3, p / 3]; U5 = p / 3 * areas.grieta * s * s; } else { p = o.gw * Hw / 2; u = [p / 3 * s * s, p / 3 * s * s]; }
  if (o.u) u = o.u; const U = [u[0] * A[0], u[1] * A[1]], Aq = o.q > 0 ? (areas.sup ?? 0) * g.ns[2] : 0;
  const equilibrio = (R0, T, pasivo) => {       // R0: todas las fuerzas menos las normales efectivas y el anclaje; T: vector
    const R = pasivo ? R0 : mas(R0, T), det = v => { const a = punto(N[0], N[1]), b1 = -punto(v, N[0]), b2 = -punto(v, N[1]), q = 1 - a * a; return [(b1 - a * b2) / q, (b2 - a * b1) / q]; }, n = det(mas(R, e, -punto(R, e)));
    if (n[0] >= 0 && n[1] >= 0) { let dir = e; const S = punto(R, e), nt = pasivo ? det(mas(T, e, -punto(T, e))) : [0, 0], r = resiste(J[0], n[0] + nt[0], A[0]) + resiste(J[1], n[1] + nt[1], A[1]) + (pasivo ? -punto(T, e) : 0); return {modo: 'arista', dir, N: [n[0] + nt[0], n[1] + nt[1]], S, R: r, F: S <= 0 ? Infinity : r / S}; }
    const op = [];
    for (const i of [0, 1]) { const m = -punto(R, N[i]); if (m < 0) continue; const t = mas(R, N[i], m), S = modulo(t); if (S < 1e-12 || punto(t, N[1 - i]) < -1e-9 * S) continue; const dir = por(t, 1 / S), nt = pasivo ? -punto(T, N[i]) : 0, r = resiste(J[i], m + nt, A[i]) + (pasivo ? -punto(T, dir) : 0), v = [0, 0]; v[i] = m + nt; op.push({modo: i ? 'j2' : 'j1', dir, N: v, S, R: r, F: r / S}); }
    if (op.length) return op.reduce((a, b) => b.F < a.F ? b : a); return {modo: 'levanta', dir: unitario(R), N: [0, 0], S: modulo(R), R: 0, F: 0};
  };
  const fuerzas = (kv, h) => { let R = [0, 0, -W * (1 - kv) - o.q * Aq]; R = mas(R, N[0], U[0]); R = mas(R, N[1], U[1]); if (ng) R = mas(R, ng, U5); return mas(R, h, W * o.kh); };
  const t = o.ancla ?? {T: 0, dir: 0, inm: 0}, vT = (T, dir, inm) => por(recta(inm, dir), T);
  const con = (T, dir, inm) => { const est = equilibrio(fuerzas(0, [0, 0, 0]), vT(T, dir, inm), t.pasivo), h = est.dir && hypot(est.dir[0], est.dir[1]) > 1e-9 ? unitario([est.dir[0], est.dir[1], 0]) : g.fuera; return (o.kv > 0 ? [o.kv, -o.kv] : [0]).map(k => ({...equilibrio(fuerzas(k, h), vT(T, dir, inm), t.pasivo), kv: k})).reduce((a, b) => b.F < a.F ? b : a); };
  const r = con(t.T, t.dir, t.inm), sig = r.N.map((n, i) => max(0, n) / A[i]);
  return {...r, b: ng ? o.grieta.b ?? null : null, W, V: g.V, A, U, U5, u, p, z, zw, Hw: ng ? 0 : Hw, alto, sigma: sig, phi: sig.map((q, i) => J[i].angulo(q)), arista: g.arista, forma: g, movimiento: orienta(r.dir[2] > 0 ? por(r.dir, -1) : r.dir), con, areas, juntas: J};
}
/* Fuerza total de anclaje sobre la cuña, con la dirección dada y con la mejor hacia dentro del talud */
function anclarCuna(d, objetivo) {
  const s = cuna({...d, ancla: null}), c = cuna({...d, grieta: d.grieta?.tipo === 'critica' ? s.b === null ? null : {b: s.b} : d.grieta, ancla: {T: 0, dir: 0, inm: 0, pasivo: d.ancla?.pasivo}}), t = d.ancla ?? {}, dada = busca(T => c.con(T, t.dir ?? norma360(d.alfa + 180), t.inm ?? 15).F, objetivo); if (dada === 0) return {T: 0, mejor: null};
  let mejor = null; const prueba = (dir, inm) => { if (inm < 0 || inm > 90) return; const T = busca(q => c.con(q, dir, inm).F, objetivo); if (T !== null && (!mejor || T < mejor.T)) mejor = {T, dir: norma360(dir), inm}; };
  for (let a = -75; a <= 75; a += 15) for (let q = 0; q <= 75; q += 15) prueba(d.alfa + 180 + a, q); if (mejor) for (const h of [7, 3, 1]) { const {dir, inm} = mejor; for (const a of [-h, 0, h]) for (const q of [-h, 0, h]) if (a || q) prueba(dir + a, inm + q); } return {T: dada, mejor};
}
/* Coeficiente con solo rozamiento, en seco: no depende del tamaño de la cuña */
function cunaRozamiento(d) { try { return cuna({...d, agua: 0, kh: 0, kv: 0, q: 0, grieta: null, ancla: null, u: null, j1: {...d.j1, c: 0}, j2: {...d.j2, c: 0}}).F; } catch (e) { return null; } }

/* ---------- Vuelco de bloques: Goodman y Bray (1976), con base escalonada ---------- */
/* Bloques de espesor t numerados desde el pie. psi: inclinación de sus bases, 90° − buzamiento; base: la del conjunto.
   El rozamiento se moviliza en las caras y en la base, sin cohesión. T: anclaje que cruza el bloque del pie a media altura */
function formaVuelco(o) {
  const psi = 90 - o.junta.buz, base = o.base ?? min(psi + 10, (psi + o.beta) / 2), t = o.t; exige(t > 0, 'El espesor de los bloques debe ser mayor que 0'); exige(psi < o.beta - .5, 'Las bases de los bloques no afloran en el talud: no puede haber vuelco hacia fuera');
  exige(base >= psi - 1e-9 && base < o.beta - .1, 'La inclinación de la base del conjunto debe ir de ' + psi.toFixed(0) + '° (perpendicular a las capas) a menos que la cara del talud'); exige(o.sup < base, 'La parte alta debe tener menos pendiente que la base del conjunto');
  const a1 = t * tan((o.beta - psi) * G), a2 = t * tan((psi - o.sup) * G), b = t * tan((base - psi) * G), nc = o.nc ?? max(1, Math.round(o.H * cos((o.beta - psi) * G) / (t * sin(o.beta * G)))), y = []; for (let i = 1; i <= nc; i++) y.push(i * (a1 - b)); for (let h = y.at(-1) - a2 - b; h > 1e-9 && y.length < 2000; h -= a2 + b) y.push(h);
  exige(y.length < 2000, 'Salen demasiados bloques: usa un espesor mayor o una base menos paralela a la parte alta');
  return {psi, base, t, a1, a2, b, nc, bloques: y.map((h, i) => ({n: i + 1, y: h, M: i + 1 < nc ? h : max(0, h - a2), L: i + 1 <= nc ? h - a1 : h, alto: i + 1 > nc}))};      // M y L: alturas de contacto con el bloque de arriba y con el de abajo
}
/* Fuerzas bloque a bloque con el rozamiento dividido por F. Devuelve el anclaje que haría falta en el pie */
function fuerzasVuelco(o, f, F, kv) {
  const p = f.psi * G, s = sin(p), c = cos(p), {t} = f, tb = tan(o.phib * G) / F, td = tan(o.phid * G) / F, k = 1 - tb * td, gc = o.gw * c, B = f.bloques, out = []; let P = 0, T = 0;
  for (let i = B.length - 1; i >= 0; i--) {
    const q = B[i], W = o.gamma * q.y * t, arriba = i + 1 < B.length, zu = arriba ? o.agua * q.M : 0, zd = i ? o.agua * max(0, q.L) : 0, V1 = gc * zu * zu / 2, V3 = gc * zd * zd / 2, V2 = gc * (zu + zd) * t / 2, Q = q.alto || i + 1 === f.nc ? o.q * t * cos(o.sup * G) / cos((f.psi - o.sup) * G) * (i + 1 === f.nc ? .5 : 1) : 0;
    // Paralela y normal a la base, y momento de vuelco respecto a la arista de abajo
    const X = (W * (1 - kv) + Q) * s + o.kh * W * c + V1 - V3, Y = (W * (1 - kv) + Q) * c - o.kh * W * s - V2, mom = W * (1 - kv) * (q.y * s - t * c) / 2 + o.kh * W * (q.y * c + t * s) / 2 + Q * (q.y * s - t * c / 2) + V1 * zu / 3 - V3 * zd / 3 + gc * t * t * (zd + 2 * zu) / 6;
    const Qu = arriba && P > 0 ? P * td : 0, vuelca = P * q.M - Qu * t + mom, desliza = P + X - (Y + Qu) * tb; let Pt, Ps, r = {n: q.n, y: q.y, W, P, arriba: Qu, V1, V2, V3};      // Y + Qu − Qd es la normal en la base
    if (i) { Pt = q.L > 1e-9 ? vuelca / q.L : vuelca > 1e-9 ? Infinity : 0; Ps = k > 1e-9 ? desliza / k : desliza > 1e-9 ? Infinity : 0; const N = max(0, Pt, Ps), Qd = N * td; Object.assign(r, {Pt, Ps, modo: N <= 1e-9 ? 'estable' : Pt >= Ps ? 'vuelca' : 'desliza', abajo: N, R: Y + Qu - Qd, S: P + X - N}); P = N; }
    else { const d = (o.delta ?? 0) * G, brazo = q.y / 2 * cos(p + d), Tt = vuelca <= 0 ? 0 : brazo > 1e-9 ? vuelca / brazo : Infinity, Ts = desliza <= 0 ? 0 : desliza / max(1e-9, cos(p + d) + sin(p + d) * tb); T = max(Tt, Ts); Object.assign(r, {Tt, Ts, modo: T <= 1e-9 ? P > 1e-9 || mom > 0 ? 'aguanta' : 'estable' : Tt >= Ts ? 'vuelca' : 'desliza', R: Y + Qu + T * sin(p + d), S: P + X - T * cos(p + d), abajo: 0}); }
    out.unshift(r);
  }
  return {T, bloques: out};
}
function vuelco(d) {
  const o = comun(d), j = junta(d.junta); exige(j.buz > 0 && j.buz < 90, 'Vuelco: el buzamiento de las capas debe estar entre 0 y 90°'); o.phid = d.phid ?? j.angulo(o.gamma * o.H / 4); o.phib = d.phib ?? o.phid; exige(o.phid > 0 && o.phid < 80 && o.phib > 0 && o.phib < 80, 'Vuelco: el rozamiento debe estar entre 0 y 80°'); o.junta = j; o.T = d.T ?? 0;
  const f = formaVuelco(o), hace = F => (o.kv > 0 ? [o.kv, -o.kv] : [0]).map(k => fuerzasVuelco(o, f, F, k)).reduce((a, b) => b.T > a.T ? b : a), cae = F => hace(F).T > o.T + 1e-9;
  let F = Infinity, q = .02; if (cae(q)) F = q; else for (let i = 1; i <= 160; i++) {      // el menor F con el que el pie ya no aguanta
    const r = .02 * 1.045 ** i; if (!cae(r)) { q = r; continue; } let u = q, v = r; for (let k = 0; k < 50; k++) { const m = (u + v) / 2; if (cae(m)) v = m; else u = m; } F = (u + v) / 2; break;
  }
  const r = hace(1), alza = v => v.filter(b => b.R < -1e-6 * b.W).map(b => b.n); return {F, levantan: alza(r.bloques), levantan_F: F < Infinity ? alza(hace(F).bloques) : [], ...f, H: f.nc * f.t * sin(o.beta * G) / cos((o.beta - f.psi) * G), phid: o.phid, phib: o.phib, estado: r.bloques, T: r.T, W: r.bloques.reduce((q, b) => q + b.W, 0), necesaria: G => hace(G).T, vuelcan: r.bloques.filter(b => b.modo === 'vuelca').length, deslizan: r.bloques.filter(b => b.modo === 'desliza').length};
}
/* Fuerza en el pie, por metro de talud, con la inclinación dada y con la mejor entre 0 y 90° */
function anclarVuelco(d, objetivo) {
  const con = delta => vuelco({...d, T: 0, delta}).necesaria(objetivo), dada = con(d.delta ?? 15); if (dada <= 1e-9) return {T: 0, mejor: null}; let mejor = null; for (let q = 0; q <= 90; q++) { const T = con(q); if (Number.isFinite(T) && T < 1e8 && (!mejor || T < mejor.T - 1e-9)) mejor = {T, delta: q}; } return {T: Number.isFinite(dada) && dada < 1e8 ? dada : null, mejor};
}

const API = {vuelco, anclarVuelco, GAMMA_W, TOPE, normal, recta, orienta, aparente, difer, norma360, junta, resiste, cinematica, plana, anclarPlana, cuna, anclarCuna, cunaRozamiento, volumen, areaV};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ROCA = API;
})(typeof window === 'undefined' ? globalThis : window);
