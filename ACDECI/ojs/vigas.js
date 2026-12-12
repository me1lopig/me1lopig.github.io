// Cálculo plástico de vigas de un vano: método cinemático (trabajos virtuales),
// comprobación estática (teorema de unicidad) y cálculo elástico de la primera plastificación.
//
// Viga de luz L con x desde el extremo izquierdo A hasta el derecho B.
// Apoyos: "biapoyada", "empotrada-apoyada" (empotrada en A), "biempotrada", "mensula" (empotrada en A).
// Cargas proporcionales a un factor λ: puntuales {x, P} hacia abajo y una carga repartida q en toda la luz.
// Flectores: positivos si comprimen la fibra superior (centro de vano en una biapoyada).

export const APOYOS = {
  "biapoyada": { nombre: "Biapoyada", empA: false, empB: false, apoyoB: true, h: 0 },
  "empotrada-apoyada": { nombre: "Empotrada-apoyada", empA: true, empB: false, apoyoB: true, h: 1 },
  "biempotrada": { nombre: "Biempotrada", empA: true, empB: true, apoyoB: true, h: 2 },
  "mensula": { nombre: "Ménsula", empA: true, empB: false, apoyoB: false, h: 0 },
};

// --- álgebra mínima: núcleo de una matriz por eliminación gaussiana --------
function nucleo(Mtx, n, tol = 1e-10) {
  const A = Mtx.map((r) => r.slice());
  const piv = [];
  let fila = 0;
  for (let col = 0; col < n && fila < A.length; col++) {
    let mejor = fila;
    for (let i = fila + 1; i < A.length; i++) if (Math.abs(A[i][col]) > Math.abs(A[mejor][col])) mejor = i;
    if (Math.abs(A[mejor][col]) < tol) continue;
    [A[fila], A[mejor]] = [A[mejor], A[fila]];
    const p = A[fila][col];
    for (let j = 0; j < n; j++) A[fila][j] /= p;
    for (let i = 0; i < A.length; i++) {
      if (i === fila) continue;
      const f = A[i][col];
      if (f !== 0) for (let j = 0; j < n; j++) A[i][j] -= f * A[fila][j];
    }
    piv.push(col);
    fila++;
  }
  const libres = [...Array(n).keys()].filter((c) => !piv.includes(c));
  return libres.map((lib) => {
    const v = new Array(n).fill(0);
    v[lib] = 1;
    piv.forEach((c, i) => { v[c] = -A[i][lib]; });
    return v;
  });
}

// Desplazamiento de la viga (lineal a trozos) en x
function interp(xs, vs, x) {
  for (let i = 0; i < xs.length - 1; i++) {
    if (x >= xs[i] - 1e-12 && x <= xs[i + 1] + 1e-12) {
      const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
      return vs[i] + t * (vs[i + 1] - vs[i]);
    }
  }
  return 0;
}

// Mecanismo con rótulas en las abscisas `rotulas` (una rótula en x = 0 o x = L
// solo tiene sentido si ese extremo está empotrado). Devuelve null si no es un mecanismo
// de un grado de libertad o si las cargas no producen trabajo positivo.
export function mecanismo(viga, rotulas) {
  const { L, apoyo, cargas = [], q = 0, Mp = 1 } = viga;
  const ap = APOYOS[apoyo];
  const internas = rotulas.filter((x) => x > 1e-9 && x < L - 1e-9).sort((a, b) => a - b);
  const enA = rotulas.some((x) => x <= 1e-9), enB = rotulas.some((x) => x >= L - 1e-9);
  if ((enA && !ap.empA) || (enB && !ap.empB)) return null;
  const xs = [0, ...internas, L];
  const n = xs.length;
  const C = [];
  const fila = () => new Array(n).fill(0);
  let r = fila(); r[0] = 1; C.push(r);                                     // v(A) = 0
  if (ap.apoyoB) { r = fila(); r[n - 1] = 1; C.push(r); }                  // v(B) = 0
  if (ap.empA && !enA) { r = fila(); r[0] = -1; r[1] = 1; C.push(r); }     // giro nulo en A
  if (ap.empB && !enB) { r = fila(); r[n - 2] = -1; r[n - 1] = 1; C.push(r); } // giro nulo en B
  const N = nucleo(C, n);
  if (N.length !== 1) return null;
  let v = N[0];
  const pend = (i) => (v[i + 1] - v[i]) / (xs[i + 1] - xs[i]);
  const trabajoExt = (vv) => {
    let w = 0;
    for (const c of cargas) w += c.P * interp(xs, vv, c.x);
    for (let i = 0; i < n - 1; i++) w += (q * (vv[i] + vv[i + 1]) * (xs[i + 1] - xs[i])) / 2;
    return w;
  };
  let We = trabajoExt(v);
  if (Math.abs(We) < 1e-12) return null;
  if (We < 0) { v = v.map((x) => -x); We = -We; }
  // giros en las rótulas y signo del flector que se desarrolla en cada una
  const giros = [];
  if (enA) { const t = pend(0); giros.push({ x: 0, theta: t, M: -Math.sign(t) * Mp }); }
  for (let i = 1; i < n - 1; i++) {
    const t = pend(i) - pend(i - 1);
    giros.push({ x: xs[i], theta: t, M: -Math.sign(t) * Mp });
  }
  if (enB) { const t = pend(n - 2); giros.push({ x: L, theta: -t, M: Math.sign(t) * Mp }); }
  if (giros.some((g) => Math.abs(g.theta) < 1e-12)) return null;  // rótula que no gira: sobra
  const Wi = giros.reduce((s, g) => s + Mp * Math.abs(g.theta), 0);
  return { rotulas: giros.map((g) => g.x), giros, xs, v, We, Wi, lambda: Wi / We };
}

// Ley de flectores para un factor de carga λ y momentos de empotramiento MA, MB
export function flector(viga, lambda, MA = 0, MB = 0) {
  const { L, apoyo, cargas = [], q = 0 } = viga;
  if (apoyo === "mensula") {
    // empotrada en A, libre en B: equilibrio del trozo a la derecha de x
    return (x) => -lambda * (cargas.reduce((s, c) => s + (c.x > x ? c.P * (c.x - x) : 0), 0) + (q * (L - x) ** 2) / 2);
  }
  // flector isostático de la viga biapoyada más la recta de los momentos de extremo
  return (x) => {
    let M0 = (q * x * (L - x)) / 2;
    for (const c of cargas) M0 += c.x >= x ? (c.P * (L - c.x) * x) / L : (c.P * c.x * (L - x)) / L;
    return lambda * M0 + MA * (1 - x / L) + MB * (x / L);
  };
}

// Puntos donde conviene evaluar el flector (cargas, extremos y una malla fina)
function puntosControl(viga, n = 400) {
  const s = new Set([0, viga.L, ...(viga.cargas || []).map((c) => c.x)]);
  for (let i = 1; i < n; i++) s.add((viga.L * i) / n);
  return [...s].sort((a, b) => a - b);
}

// Comprobación estática de un mecanismo: momentos de extremo que dan ±Mp en las rótulas
// (mínimos cuadrados) y máximo |M|/Mp a lo largo de la viga.
export function comprobacionEstatica(viga, mec) {
  const ap = APOYOS[viga.apoyo];
  let MA = 0, MB = 0;
  const incog = [];
  if (viga.apoyo !== "mensula") { if (ap.empA) incog.push("A"); if (ap.empB) incog.push("B"); }
  if (incog.length) {
    const M0 = flector(viga, mec.lambda, 0, 0);
    // ecuaciones: M0(x) + MA(1 − x/L) + MB·x/L = M_rótula
    const filas = mec.giros.map((g) => {
      const coef = incog.map((k) => (k === "A" ? 1 - g.x / viga.L : g.x / viga.L));
      return { coef, rhs: g.M - M0(g.x) };
    });
    const m = incog.length;
    const AtA = Array.from({ length: m }, () => new Array(m).fill(0));
    const Atb = new Array(m).fill(0);
    for (const f of filas) for (let i = 0; i < m; i++) {
      Atb[i] += f.coef[i] * f.rhs;
      for (let j = 0; j < m; j++) AtA[i][j] += f.coef[i] * f.coef[j];
    }
    let sol;
    if (m === 1) sol = [Atb[0] / AtA[0][0]];
    else {
      const det = AtA[0][0] * AtA[1][1] - AtA[0][1] * AtA[1][0];
      sol = [(Atb[0] * AtA[1][1] - AtA[0][1] * Atb[1]) / det, (AtA[0][0] * Atb[1] - AtA[1][0] * Atb[0]) / det];
    }
    incog.forEach((k, i) => { if (k === "A") MA = sol[i]; else MB = sol[i]; });
  }
  const M = flector(viga, mec.lambda, MA, MB);
  let max = 0, xMax = 0;
  for (const x of puntosControl(viga)) { const r = Math.abs(M(x)) / viga.Mp; if (r > max) { max = r; xMax = x; } }
  return { MA, MB, M, maxRel: max, xMax, cumple: max <= 1 + 1e-4 };
}

// Combinaciones de k elementos
function combinaciones(lista, k) {
  if (k === 0) return [[]];
  if (lista.length < k) return [];
  const [p, ...resto] = lista;
  return [...combinaciones(resto, k - 1).map((c) => [p, ...c]), ...combinaciones(resto, k)];
}

// Secciones donde puede formarse una rótula: empotramientos y puntos de carga.
// Con carga repartida, además una rótula de posición variable en el vano.
export function seccionesCriticas(viga) {
  const ap = APOYOS[viga.apoyo];
  const s = [];
  if (ap.empA) s.push({ x: 0, etiqueta: "A" });
  (viga.cargas || []).forEach((c, i) => s.push({ x: c.x, etiqueta: `C${(viga.cargas.length > 1 ? i + 1 : "")}` }));
  if (ap.empB) s.push({ x: viga.L, etiqueta: "B" });
  return s.filter((p, i, arr) => arr.findIndex((o) => Math.abs(o.x - p.x) < 1e-9) === i).sort((a, b) => a.x - b.x);
}

// Busca la posición de una rótula variable en (a, b) que minimiza λ
function optimizarRotula(viga, fijas, a, b) {
  const f = (x) => { const m = mecanismo(viga, [...fijas, x]); return m ? m.lambda : Infinity; };
  let mejor = { x: null, l: Infinity };
  const n = 60;
  for (let i = 1; i < n; i++) {
    const x = a + ((b - a) * i) / n, l = f(x);
    if (l < mejor.l) mejor = { x, l };
  }
  if (mejor.x === null) return null;
  let lo = Math.max(a, mejor.x - (b - a) / n), hi = Math.min(b, mejor.x + (b - a) / n);
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 60; i++) {
    const x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo);
    if (f(x1) < f(x2)) hi = x2; else lo = x1;
  }
  const x = (lo + hi) / 2;
  return mecanismo(viga, [...fijas, x]);
}

// Todos los mecanismos completos (h + 1 rótulas) y la carga de colapso (la menor)
export function analisisPlastico(viga) {
  const ap = APOYOS[viga.apoyo];
  const nrc = ap.h + 1;
  const crit = seccionesCriticas(viga);
  const lista = [];
  const etiqueta = (x) => crit.find((c) => Math.abs(c.x - x) < 1e-9)?.etiqueta ?? `x = ${x.toFixed(3)}`;
  for (const comb of combinaciones(crit, nrc)) {
    const m = mecanismo(viga, comb.map((c) => c.x));
    if (m) lista.push({ ...m, nombres: comb.map((c) => c.etiqueta), variable: false });
  }
  if ((viga.q || 0) > 0) {
    const bordes = [0, ...crit.map((c) => c.x), viga.L].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a - b);
    for (const comb of combinaciones(crit, nrc - 1)) {
      for (let i = 0; i < bordes.length - 1; i++) {
        const m = optimizarRotula(viga, comb.map((c) => c.x), bordes[i], bordes[i + 1]);
        if (m) {
          const xv = m.rotulas.find((x) => !comb.some((c) => Math.abs(c.x - x) < 1e-9));
          lista.push({ ...m, nombres: [...comb.map((c) => c.etiqueta), `D (x = ${(xv / viga.L).toFixed(3)}·L)`], variable: true, xVariable: xv });
        }
      }
    }
  }
  lista.sort((a, b) => a.lambda - b.lambda);
  // quitar duplicados con las mismas rótulas
  const unicos = lista.filter((m, i) => lista.findIndex((o) => o.rotulas.length === m.rotulas.length &&
    o.rotulas.every((x, k) => Math.abs(x - m.rotulas[k]) < 1e-6)) === i);
  unicos.forEach((m) => { m.estatica = comprobacionEstatica(viga, m); m.etiquetas = m.rotulas.map(etiqueta); });
  const colapso = unicos[0] || null;
  return { nrp: crit.length, nrc, posibles: combinaciones(crit, nrc).length, criticas: crit, mecanismos: unicos, colapso };
}

// ---------------------------------------------------------------------------
// Cálculo elástico: momentos de empotramiento y carga de primera plastificación
// ---------------------------------------------------------------------------
export function momentosEmpotramiento(viga) {
  const { L, apoyo, cargas = [], q = 0 } = viga;
  let MA = 0, MB = 0;
  if (apoyo === "biempotrada") {
    for (const c of cargas) { const a = c.x, b = L - c.x; MA -= (c.P * a * b * b) / (L * L); MB -= (c.P * a * a * b) / (L * L); }
    MA -= (q * L * L) / 12; MB -= (q * L * L) / 12;
  } else if (apoyo === "empotrada-apoyada") {
    for (const c of cargas) { const a = c.x, b = L - c.x; MA -= (c.P * a * b * (L + b)) / (2 * L * L); }
    MA -= (q * L * L) / 8;
  }
  return { MA, MB };
}

export function analisisElastico(viga, Me) {
  const { MA, MB } = momentosEmpotramiento(viga);
  const M = flector(viga, 1, MA, MB);
  let max = 0, xMax = 0;
  for (const x of puntosControl(viga)) { const r = Math.abs(M(x)); if (r > max) { max = r; xMax = x; } }
  return { MA, MB, M, Mmax: max, xMax, lambdaE: Me / max };
}

// ---------------------------------------------------------------------------
// Vigas continuas con carga repartida: colapso vano a vano (mecanismo de viga)
// Un vano de luz L con capacidades M1 y M2 en los apoyos (0 si es apoyo extremo)
// y Ms en el vano: q = 2(√(M1 + Ms) + √(Ms + M2))² / L², con la rótula en
// x = L·√(M1 + Ms) / (√(M1 + Ms) + √(Ms + M2)) desde el apoyo izquierdo.
// ---------------------------------------------------------------------------
export function colapsoVano(L, M1, Ms, M2) {
  const a = Math.sqrt(M1 + Ms), b = Math.sqrt(Ms + M2);
  return { q: (2 * (a + b) ** 2) / (L * L), x: (L * a) / (a + b) };
}

// vanos: [{L, Mp, q}] (q relativa); la rótula de apoyo se forma en el lado de menor Mp
export function vigaContinua(vanos) {
  const n = vanos.length;
  return vanos.map((v, i) => {
    const M1 = i === 0 ? 0 : Math.min(vanos[i - 1].Mp, v.Mp);
    const M2 = i === n - 1 ? 0 : Math.min(vanos[i + 1].Mp, v.Mp);
    const c = colapsoVano(v.L, M1, v.Mp, M2);
    return { ...v, M1, M2, qColapso: c.q, x: c.x, lambda: c.q / (v.q || 1) };
  });
}
