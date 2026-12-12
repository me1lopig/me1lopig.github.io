// Motor de cálculo de secciones para el cálculo plástico (sin dependencias).
//
// Unidades: mm, N y MPa (N/mm²). Los momentos salen en N·mm.
// Ejes: y vertical medida desde la fibra inferior (y = 0) hasta la superior (y = h).
// Una sección es una pila de capas trapeciales {y0, y1, b0, b1}: el ancho varía
// linealmente dentro de cada capa, así que rectángulos, T, doble T, cajones y
// triángulos son exactos y las secciones curvas se aproximan con muchas capas.
//
// Convenio de signos: tracción positiva. Un momento M > 0 comprime la fibra
// superior (como en los apuntes). La deformación es ε(y) = ε0 − χ·(y − yG).

// ---------------------------------------------------------------------------
// Integración: Gauss-Legendre de 3 puntos, exacta para polinomios de grado 5
// ---------------------------------------------------------------------------
const GX = [-Math.sqrt(3 / 5), 0, Math.sqrt(3 / 5)];
const GW = [5 / 9, 8 / 9, 5 / 9];

const anchoCapa = (c, y) => c.b0 + ((c.b1 - c.b0) * (y - c.y0)) / (c.y1 - c.y0);

// ∫ f(y)·b(y) dy entre ya e yb. `cortes` son ordenadas donde f deja de ser
// polinómica (cambio de tramo elástico/plástico): se integra a trozos.
export function integrar(sec, f, ya = 0, yb = sec.h, cortes = []) {
  let total = 0;
  for (const c of sec.capas) {
    const a = Math.max(c.y0, ya), b = Math.min(c.y1, yb);
    if (b <= a) continue;
    const pts = [a, ...cortes.filter((y) => y > a && y < b).sort((p, q) => p - q), b];
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k], q = pts[k + 1], m = (p + q) / 2, r = (q - p) / 2;
      for (let g = 0; g < 3; g++) {
        const y = m + r * GX[g];
        total += GW[g] * r * f(y) * anchoCapa(c, y);
      }
    }
  }
  return total;
}

export function ancho(sec, y) {
  for (const c of sec.capas) if (y >= c.y0 - 1e-9 && y <= c.y1 + 1e-9) return anchoCapa(c, y);
  return 0;
}

// Área por debajo de la ordenada y
export const areaBajo = (sec, y) => integrar(sec, () => 1, 0, y);

// Ordenada que deja un área dada por debajo (bisección: el área es creciente)
export function ordenadaConArea(sec, area) {
  let a = 0, b = sec.h;
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (areaBajo(sec, m) < area) a = m; else b = m;
  }
  return (a + b) / 2;
}

// ---------------------------------------------------------------------------
// Catálogo de secciones (dimensiones en mm)
// ---------------------------------------------------------------------------
const rectCapa = (y0, y1, b) => ({ y0, y1, b0: b, b1: b });

function crear(tipo, nombre, dims, capas) {
  const h = Math.max(...capas.map((c) => c.y1));
  return { tipo, nombre, dims, capas, h };
}

export const rectangular = (b, h) => crear("rectangular", "Rectangular", { b, h }, [rectCapa(0, h, b)]);

// T con el ala arriba: ancho de ala B, espesor de ala tf, espesor de alma tw, canto total h
export const enT = (B, h, tf, tw) =>
  crear("T", "En T", { B, h, tf, tw }, [rectCapa(0, h - tf, tw), rectCapa(h - tf, h, B)]);

// T invertida (ala abajo)
export const enTinvertida = (B, h, tf, tw) =>
  crear("Tinv", "En T invertida", { B, h, tf, tw }, [rectCapa(0, tf, B), rectCapa(tf, h, tw)]);

// Doble T simétrica
export const dobleT = (B, h, tf, tw) =>
  crear("I", "Doble T", { B, h, tf, tw },
    [rectCapa(0, tf, B), rectCapa(tf, h - tf, tw), rectCapa(h - tf, h, B)]);

// Doble T con alas distintas (sección disimétrica): ala superior Bs×tfs, inferior Bi×tfi
export const dobleTdisimetrica = (Bs, tfs, Bi, tfi, h, tw) =>
  crear("Idis", "Doble T disimétrica", { Bs, tfs, Bi, tfi, h, tw },
    [rectCapa(0, tfi, Bi), rectCapa(tfi, h - tfs, tw), rectCapa(h - tfs, h, Bs)]);

// Cajón rectangular hueco de espesor constante t
export const cajon = (B, H, t) =>
  crear("cajon", "Cajón", { B, H, t },
    [rectCapa(0, t, B), rectCapa(t, H - t, 2 * t), rectCapa(H - t, H, B)]);

// Sección circular maciza de diámetro D (n capas trapeciales)
export function circular(D, n = 160) {
  const capas = [];
  const R = D / 2;
  for (let i = 0; i < n; i++) {
    // capas más finas cerca de los bordes, donde el ancho cambia deprisa
    const t0 = Math.PI * (1 - i / n), t1 = Math.PI * (1 - (i + 1) / n);
    const y0 = R + R * Math.cos(t0), y1 = R + R * Math.cos(t1);
    capas.push({ y0, y1, b0: 2 * R * Math.sin(t0), b1: 2 * R * Math.sin(t1) });
  }
  return crear("circular", "Circular", { D }, capas);
}

// Tubo circular de diámetro exterior D y espesor t
export function tubo(D, t, n = 200) {
  const R = D / 2, r = R - t;
  const cuerda = (rad, y) => (Math.abs(y - R) < rad ? 2 * Math.sqrt(rad * rad - (y - R) ** 2) : 0);
  const ys = new Set();
  for (let i = 0; i <= n; i++) {
    ys.add(R + R * Math.cos(Math.PI * (1 - i / n)));
    ys.add(R + r * Math.cos(Math.PI * (1 - i / n)));
  }
  const ord = [...ys].sort((a, b) => a - b);
  const capas = [];
  for (let i = 0; i < ord.length - 1; i++) {
    const y0 = ord[i], y1 = ord[i + 1];
    if (y1 - y0 < 1e-9) continue;
    capas.push({ y0, y1, b0: cuerda(R, y0) - cuerda(r, y0), b1: cuerda(R, y1) - cuerda(r, y1) });
  }
  return crear("tubo", "Tubo circular", { D, t }, capas);
}

// Triángulo isósceles con el vértice arriba (base b, altura h)
export const triangular = (b, h) => crear("triangular", "Triangular", { b, h }, [{ y0: 0, y1: h, b0: b, b1: 0 }]);

// Rombo (diagonales b horizontal y h vertical)
export const rombo = (b, h) =>
  crear("rombo", "Rombo", { b, h }, [{ y0: 0, y1: h / 2, b0: 0, b1: b }, { y0: h / 2, y1: h, b0: b, b1: 0 }]);

// Sección formada por rectángulos apilados [[b, h], ...] de abajo arriba
export function apilada(rects) {
  let y = 0;
  const capas = rects.map(([b, h]) => { const c = rectCapa(y, y + h, b); y += h; return c; });
  return crear("apilada", "Rectángulos apilados", { rects }, capas);
}

// ---------------------------------------------------------------------------
// Propiedades geométricas, elásticas y plásticas
// ---------------------------------------------------------------------------
export function propiedades(sec) {
  const A = integrar(sec, () => 1);
  const yG = integrar(sec, (y) => y) / A;
  const I = integrar(sec, (y) => (y - yG) ** 2);
  const cSup = sec.h - yG, cInf = yG;
  const cMax = Math.max(cSup, cInf);
  const Wel = I / cMax;                      // módulo resistente elástico
  const yP = ordenadaConArea(sec, A / 2);    // fibra neutra plástica: divide el área en dos mitades
  const mSup = integrar(sec, (y) => y - yP, yP, sec.h);   // momentos estáticos respecto a la f.n. plástica
  const mInf = integrar(sec, (y) => yP - y, 0, yP);
  const Wpl = mSup + mInf;                   // módulo resistente plástico
  return {
    A, yG, I, cSup, cInf, cMax, Wel, Wsup: I / cSup, Winf: I / cInf,
    yP, mSup, mInf, Wpl, lambda: Wpl / Wel,
    // núcleo central (flexión en el plano vertical): excentricidades límite
    nucleoSup: I / (A * cInf), nucleoInf: I / (A * cSup),
  };
}

// Momento estático, respecto a G, del área situada por encima de y (para τ de Collignon)
export function momentoEstaticoSobre(sec, y, yG) {
  return integrar(sec, (t) => t - yG, y, sec.h);
}

// ---------------------------------------------------------------------------
// Material elastoplástico perfecto
// ---------------------------------------------------------------------------
export const ACERO = { E: 210000, fy: 275 };

export function tension(mat, eps) {
  const s = mat.E * eps;
  return Math.max(-mat.fy, Math.min(mat.fy, s));
}

// Esfuerzos N y M (respecto a G) para el plano de deformaciones ε(y) = ε0 − χ(y − yG)
export function esfuerzos(sec, mat, eps0, chi, yG) {
  const ef = mat.fy / mat.E;
  const cortes = [];
  if (Math.abs(chi) > 1e-18) {
    cortes.push(yG + (eps0 - ef) / chi, yG + (eps0 + ef) / chi);
  }
  const eps = (y) => eps0 - chi * (y - yG);
  const N = integrar(sec, (y) => tension(mat, eps(y)), 0, sec.h, cortes);
  const M = -integrar(sec, (y) => tension(mat, eps(y)) * (y - yG), 0, sec.h, cortes);
  return { N, M };
}

// ε0 que da un axil N con curvatura χ (N crece con ε0)
export function eps0ParaAxil(sec, mat, chi, N, yG) {
  const ef = mat.fy / mat.E;
  let a = -ef - Math.abs(chi) * sec.h - 1e-9, b = ef + Math.abs(chi) * sec.h + 1e-9;
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2;
    if (esfuerzos(sec, mat, m, chi, yG).N < N) a = m; else b = m;
  }
  return (a + b) / 2;
}

// Curvatura elástica de referencia: la que plastifica la fibra extrema en flexión pura
export const chiElastica = (sec, mat, p = propiedades(sec)) => mat.fy / mat.E / p.cMax;

// Estado de la sección para un axil N y un momento M dados.
// Devuelve la ley de deformaciones, la fibra neutra, las zonas plásticas y la fase.
export function estado(sec, mat, M, N = 0, p = propiedades(sec)) {
  const ef = mat.fy / mat.E;
  const Np = mat.fy * p.A;
  if (Math.abs(N) >= Np) return { fase: "agotada", N, M };
  const signoM = M < 0 ? -1 : 1;
  const Mabs = Math.abs(M);
  const chiE = chiElastica(sec, mat, p);
  const Mde = (chi) => signoM * esfuerzos(sec, mat, eps0ParaAxil(sec, mat, signoM * chi, N, p.yG), signoM * chi, p.yG).M;
  const chiMax = 2000 * chiE;
  const Mlim = Mde(chiMax);
  let chi;
  if (Mabs >= Mlim * (1 - 1e-9)) {
    chi = chiMax;
  } else {
    let a = 0, b = chiMax;
    for (let i = 0; i < 100; i++) {
      const m = (a + b) / 2;
      if (Mde(m) < Mabs) a = m; else b = m;
    }
    chi = (a + b) / 2;
  }
  const chiS = signoM * chi;
  const eps0 = eps0ParaAxil(sec, mat, chiS, N, p.yG);
  const eps = (y) => eps0 - chiS * (y - p.yG);
  const sigma = (y) => tension(mat, eps(y));
  // fibra neutra (ε = 0), puede caer fuera de la sección
  const yn = Math.abs(chiS) > 1e-18 ? p.yG + eps0 / chiS : null;
  // zonas plásticas: |ε| ≥ εf
  const epsSup = eps(sec.h), epsInf = eps(0);
  const plastSup = Math.abs(epsSup) > ef * (1 + 1e-9);
  const plastInf = Math.abs(epsInf) > ef * (1 + 1e-9);
  let fase;
  if (Mabs >= Mlim * (1 - 1e-9)) fase = "plástica";
  else if (plastSup || plastInf) fase = "elastoplástica";
  else fase = "elástica";
  // límites de las zonas plásticas (ordenadas donde |ε| = εf)
  const yLim = Math.abs(chiS) > 1e-18
    ? [p.yG + (eps0 - ef) / chiS, p.yG + (eps0 + ef) / chiS].sort((x, y) => x - y)
    : [null, null];
  return { fase, N, M, chi: chiS, chiRel: chi / chiE, eps0, eps, sigma, yn, yLim, epsSup, epsInf, p };
}

// Curva momento-curvatura para un axil constante N. Devuelve puntos {chiRel, M}.
export function curvaMomentoCurvatura(sec, mat, N = 0, chiRelMax = 10, n = 120, p = propiedades(sec)) {
  const chiE = chiElastica(sec, mat, p);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const r = (chiRelMax * i) / n;
    const chi = r * chiE;
    const e0 = eps0ParaAxil(sec, mat, chi, N, p.yG);
    pts.push({ chiRel: r, M: esfuerzos(sec, mat, e0, chi, p.yG).M });
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Agotamiento plástico con axil: diagrama de interacción N–M
// ---------------------------------------------------------------------------

// Bloque plástico con la fibra neutra en yn: compresión por encima, tracción por debajo
export function bloquePlastico(sec, fy, yn, p = propiedades(sec)) {
  const Ainf = areaBajo(sec, yn), Asup = p.A - Ainf;
  const N = fy * (Ainf - Asup);
  const M = fy * (integrar(sec, (y) => y - p.yG, yn, sec.h) - integrar(sec, (y) => y - p.yG, 0, yn));
  return { yn, N, M, Ainf, Asup };
}

// Momento plástico reducido por un axil N (|N| < Np)
export function momentoPlasticoReducido(sec, fy, N, p = propiedades(sec)) {
  const Np = fy * p.A;
  if (Math.abs(N) >= Np) return { yn: null, N, M: 0 };
  const yn = ordenadaConArea(sec, (N / fy + p.A) / 2);
  return bloquePlastico(sec, fy, yn, p);
}

// Curva de interacción plástica (rama M ≥ 0) barriendo la fibra neutra
export function curvaInteraccionPlastica(sec, fy, n = 100, p = propiedades(sec)) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const A = (p.A * i) / n;                       // área traccionada (por debajo)
    const yn = ordenadaConArea(sec, A);
    pts.push(bloquePlastico(sec, fy, yn, p));
  }
  return pts;
}

// Curva de inicio de plastificación (límite elástico): |N/A ∓ M c/I| = fy en la fibra pésima.
// Rama M ≥ 0: para cada N, el mayor M que no plastifica ninguna fibra.
export function momentoElasticoConAxil(fy, N, p) {
  // fibra superior: N/A − M·cSup/I ≥ −fy ; fibra inferior: N/A + M·cInf/I ≤ fy
  const s0 = N / p.A;
  const Msup = ((fy + s0) * p.I) / p.cSup;
  const Minf = ((fy - s0) * p.I) / p.cInf;
  return Math.max(0, Math.min(Msup, Minf));
}

// Tensiones elásticas en las fibras extremas para (N, M)
export function tensionesElasticas(N, M, p) {
  return { sSup: N / p.A - (M * p.cSup) / p.I, sInf: N / p.A + (M * p.cInf) / p.I };
}

// ---------------------------------------------------------------------------
// Flexión simple: tensiones normales y tangenciales elásticas y tensión de comparación
// ---------------------------------------------------------------------------
export function flexionSimple(sec, M, V, n = 200, k = 3, p = propiedades(sec)) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const y = (sec.h * i) / n;
    const s = (-M * (y - p.yG)) / p.I;
    const b = ancho(sec, y);
    const t = b > 1e-9 ? (V * momentoEstaticoSobre(sec, y, p.yG)) / (b * p.I) : 0;
    pts.push({ y, s, t, sco: Math.sqrt(s * s + k * t * t) });
  }
  const max = pts.reduce((a, q) => (q.sco > a.sco ? q : a), pts[0]);
  return { pts, max };
}

// Interacción M–V plástica en la sección rectangular (Von Mises, Horne):
// Mpr/Mp = 1 − ¾ (V/Vp)², válida para V/Vp ≤ 2/3, con Vp = b·h·fy/√3
export function momentoReducidoCortanteRect(v) {
  return v <= 2 / 3 ? 1 - 0.75 * v * v : NaN;
}

// Eurocódigo 3, 6.2.8: si V > Vpl/2 se reduce fy en el área de cortante con ρ = (2V/Vpl − 1)²
export function rhoCortanteEC3(V, Vpl) {
  return V <= Vpl / 2 ? 0 : (2 * V / Vpl - 1) ** 2;
}
