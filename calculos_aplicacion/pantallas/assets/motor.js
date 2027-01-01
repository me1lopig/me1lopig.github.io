/* Motor de cálculo de pantallas, sin interfaz. Es la versión en JavaScript de pantallas.py
   y movimientos.py: mismas hipótesis, mismo mallado y mismos nombres. tests/motor.test.cjs
   compara los dos con tests/referencia.json. Si cambias uno, cambia el otro.

   Unidades: kN y m, por metro de pantalla. z hacia abajo desde la cabeza; u positivo
   hacia la excavación; M positivo si tracciona el intradós; V = dM/dz. */
(() => {
'use strict';
const GAMMA_W = 9.81, SECO = Infinity, MARGEN = 1.5, rad = g => g * Math.PI / 180;
const {abs, sqrt, sin, cos, tan, max, min, PI} = Math, lim = (v, a, b) => max(a, min(b, v));

/* Coeficientes de Coulomb, componente horizontal. Ángulos en grados */
const kCoulomb = (phi, delta, s) => { const f = rad(phi), d = rad(delta); return cos(f) ** 2 / (1 + s * sqrt(sin(f + d) * sin(f) / cos(d))) ** 2; };
const kaCoulomb = (phi, delta = 0) => kCoulomb(phi, delta, 1), kpCoulomb = (phi, delta = 0) => kCoulomb(phi, delta, -1);

const EI = {
  continua: (canto, E) => E * canto ** 3 / 12,
  pilotes: (D, sep, E) => E * PI * D ** 4 / 64 / sep
};

function estrato(e) {
  const n = "Estrato '" + e.nombre + "': ", r = {delta_a: 0, delta_p: 0, k_min: 0, drenado: true, ...e};
  if (!(r.gamma > 0 && r.gamma <= r.gamma_sat)) throw Error(n + 'debe cumplirse 0 < γ ≤ γ saturado');
  if (!(r.phi >= 0 && r.phi < 50 && r.c >= 0 && r.kh > 0 && r.k_min >= 0)) throw Error(n + 'φ entre 0 y 50°, c no negativa y balasto positivo');
  if (!(r.delta_a >= 0 && r.delta_a <= r.phi && r.delta_p >= 0 && r.delta_p <= r.phi)) throw Error(n + 'δ activo y δ pasivo deben estar entre 0 y φ');
  if (!r.drenado && r.phi) throw Error(n + 'sin drenaje se calcula con φ = 0 y c = cᵤ');
  r.k0 ??= r.drenado ? 1 - sin(rad(r.phi)) : 1;
  r.ka ??= kaCoulomb(r.phi, r.delta_a);
  r.kp ??= kpCoulomb(r.phi, r.delta_p);
  if (!(r.ka > 0 && r.ka <= r.kp)) throw Error(n + 'debe cumplirse 0 < Ka ≤ Kp');
  return r;
}
function apoyo(a) {
  const r = {pretension: 0, inclinacion: 0, separacion: 1, bilateral: false, ...a};
  if (!(r.k > 0 && r.separacion > 0 && r.pretension >= 0 && r.inclinacion >= 0 && r.inclinacion < 90)) throw Error("Apoyo '" + r.nombre + "': datos no válidos");
  const c = cos(rad(r.inclinacion));
  r.k_h = r.k * c * c / r.separacion;            // rigidez y tesado horizontales, por metro
  r.p_h = r.pretension * c / r.separacion;
  r.axial = t => t * r.separacion / c;
  return r;
}

/* Matriz simétrica en banda: K[i][j - i], con semiancho m. Cholesky */
const banda = (n, m) => Array.from({length: n}, () => new Float64Array(m + 1));
function resolver(K, b) {
  const n = K.length, m = K[0].length - 1, L = K.map(f => f.slice()), x = b.slice();
  for (let i = 0; i < n; i++) {
    const f = L[i], p = f[0];
    if (!(p > 0)) return null;
    for (let j = 1; j <= m && i + j < n; j++) {
      const c = f[j] / p;
      if (c) for (let k = j; k <= m && i + k < n; k++) L[i + j][k - j] -= c * f[k];
    }
    for (let j = 1; j <= m && i + j < n; j++) x[i + j] -= f[j] / p * x[i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = 1; j <= m && i + j < n; j++) s -= L[i][j] * x[i + j];
    x[i] = s / L[i][0];
  }
  return x;
}
function porVector(K, a) {
  const n = K.length, m = K[0].length - 1, r = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    r[i] += K[i][0] * a[i];
    for (let j = 1; j <= m && i + j < n; j++) { r[i] += K[i][j] * a[i + j]; r[i + j] += K[i][j] * a[i]; }
  }
  return r;
}

/* Newton con búsqueda lineal. respuesta(a) da F y una función que suma la rigidez de los muelles a K */
function newton(K, respuesta, a, tol, diverge) {
  const resto = a => { const r = respuesta(a), Ka = porVector(K, a); return [r[0].map((f, i) => f - Ka[i]), r[1]]; };
  const mas = (a, s, d) => a.map((v, i) => v + s * d[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  let [R, tangente] = resto(a);
  for (let it = 1; it <= 200; it++) {
    const Kt = K.map(f => f.slice()); tangente(Kt);
    const d = resolver(Kt, R);
    if (!d) return [null, it];
    const g0 = dot(R, d);
    let s = 1, lo = 0, hi = 1, b;
    for (let j = 0; j < 40; j++) {
      b = mas(a, s, d); [R, tangente] = resto(b);
      const g = dot(R, d);
      if (g < -0.1 * g0) hi = s; else if (s < 1 && g > 0.1 * g0) lo = s; else break;
      s = (lo + hi) / 2;
    }
    a = b;
    if (diverge(a)) return [null, it];
    if (R.every((v, i) => abs(v) < tol(i))) return [a, it];
  }
  return [null, 200];
}

const unicos = v => [...new Set(v.map(x => +x.toFixed(6)))].sort((a, b) => a - b);

/* Mallado, propiedades y tensiones. Lo usan los cuatro cálculos */
function modelo({longitud, EI, estratos, fases, agua = SECO, dz = 0.1}) {
  const H = longitud;
  if (!(H > 0 && EI > 0)) throw Error('La longitud y la rigidez EI deben ser positivas');
  const capas = estratos.map(estrato).sort((a, b) => a.techo - b.techo);
  if (!capas.length || capas[0].techo !== 0) throw Error('El primer estrato debe empezar en z = 0');
  if (new Set(capas.map(e => e.techo)).size < capas.length) throw Error('Hay dos estratos que empiezan a la misma profundidad');
  if (!fases.length) throw Error('Falta definir al menos una fase');
  fases = fases.map(f => ({filtracion: false, retirar: [], ...f, instalar: (f.instalar || []).map(apoyo)}));
  let previa = 0; const activos = new Set(), usados = new Set(), num = v => String(+v.toFixed(2)).replace('.', ',');
  for (const f of fases) {
    if (!(f.excavacion >= previa && f.excavacion < H)) throw Error("Fase '" + f.nombre + "': la excavación debe estar entre " + num(previa) + ' m, la de la fase anterior, y el pie de la pantalla, a ' + num(H) + ' m');
    previa = f.excavacion;
    for (const n of f.retirar) if (!activos.delete(n)) throw Error("Fase '" + f.nombre + "': el apoyo '" + n + "' no está colocado");
    for (const a of f.instalar) {
      if (usados.has(a.nombre)) throw Error("Hay dos apoyos con el nombre '" + a.nombre + "'");
      if (!(a.z >= 0 && a.z <= f.excavacion)) throw Error("Apoyo '" + a.nombre + "': a " + num(a.z) + " m aún no se ha excavado en la fase '" + f.nombre + "'");
      activos.add(a.nombre); usados.add(a.nombre);
    }
    if (f.sobrecarga != null && !(f.sobrecarga >= 0)) throw Error("Fase '" + f.nombre + "': la sobrecarga no puede ser negativa");
  }
  const cortes = unicos([0, H, agua, ...capas.map(e => e.techo), ...fases.flatMap(f => [f.excavacion, f.agua_trasdos ?? 0, f.agua_excavacion ?? 0, ...f.instalar.map(a => a.z)])].filter(c => c >= 0 && c <= H));
  const z = [];
  for (let i = 0; i + 1 < cortes.length; i++) { const a = cortes[i], b = cortes[i + 1], n = Math.ceil((b - a) / dz - 1e-9); for (let j = 0; j < n; j++) z.push(a + (b - a) * j / n); }
  z.push(H);
  const ne = z.length - 1, L = z.slice(1).map((v, i) => v - z[i]), S = [(1 - 1 / sqrt(3)) / 2, (1 + 1 / sqrt(3)) / 2];
  const zg = L.flatMap((l, i) => S.map(s => z[i] + s * l)), wg = L.flatMap(l => [l / 2, l / 2]);
  const capaEn = v => { let i = 0; while (i + 1 < capas.length && capas[i + 1].techo <= v) i++; return i; };
  const capaG = zg.map(capaEn);
  const tension = (z, nivel, zw, q) => {        // vertical total con el terreno en «nivel»
    let s = q + GAMMA_W * max(nivel - zw, 0);
    capas.forEach((e, i) => { const a = max(e.techo, nivel), b = min(z, i + 1 < capas.length ? capas[i + 1].techo : Infinity), seco = max(min(b, zw) - a, 0); s += e.gamma * seco + e.gamma_sat * (max(b - a, 0) - seco); });
    return s;
  };
  const aguaExc = f => f.agua_excavacion ?? max(agua, f.excavacion);
  const nudo = v => { let m = 0; z.forEach((x, i) => { if (abs(x - v) < abs(z[m] - v)) m = i; }); return m; };
  return {H, EI, capas, fases, agua, z, L, S, zg, wg, ne, capaG, capaEn, tension, aguaExc, nudo};
}

function filtracion(m, f, zwt, zwe) {
  const entrada = max(zwe, f.excavacion);
  if (!f.filtracion || zwt >= m.H || entrada >= m.H || zwe <= zwt) return [() => 0, () => 0];
  const i = (zwe - zwt) / ((m.H - zwt) + (m.H - entrada));
  return [z => -i * GAMMA_W * max(z - zwt, 0), z => i * GAMMA_W * max(z - entrada, 0)];
}

/* Rotura del fondo por debajo del pie, sin drenaje: 5,14 su entre la diferencia de tensión total a los dos lados, al nivel
   del pie. Sin adherencia ni dimensiones de la excavación, del lado de la seguridad. null si el pie está en terreno con drenaje */
function roturaFondo(m, f, zwt, zwe, q) {
  const e = m.capas[m.capaEn(m.H)]; if (e.drenado || f.excavacion <= 0) return null;
  const neta = m.tension(m.H, 0, zwt, q) - m.tension(m.H, f.excavacion, zwe, 0); return neta > 0 ? (PI + 2) * e.c / neta : null;
}
/* Peso sumergido del terreno bajo la excavación entre la presión del flujo. La menor con la profundidad; null sin filtración */
function sifonamiento(m, f, zwe, extra) {
  let F = null; m.zg.forEach((v, g) => { const x = extra(v); if (!(x > 0) || v <= f.excavacion || !m.capas[m.capaG[g]].drenado) return; F = min(F ?? Infinity, (m.tension(v, f.excavacion, zwe, 0) - GAMMA_W * max(v - zwe, 0)) / x); }); return F;
}
const coma = x => (Math.floor(x * 100 + 1e-7) / 100).toFixed(2).replace('.', ',');      // sin redondear hacia arriba

/* Esfuerzos y deformada por fases */
function calcular(datos) {
  const m = modelo(datos), {H, z, L, S, zg, wg, ne} = m, n = z.length, ng = zg.length, P = m.capaG.map(i => m.capas[i]);
  const K = banda(2 * n, 3), B = [];
  L.forEach((l, i) => {
    const c = m.EI / l ** 3, ke = [[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]];
    for (let a = 0; a < 4; a++) for (let b = a; b < 4; b++) K[2 * i + a][b - a] += c * ke[a][b];
    for (const s of S) B.push([1 - 3 * s ** 2 + 2 * s ** 3, l * (s - 2 * s ** 2 + s ** 3), 3 * s ** 2 - 2 * s ** 3, l * (s ** 3 - s ** 2)]);
  });
  const enGauss = a => B.map((b, g) => { const i = 2 * (g >> 1); return b[0] * a[i] + b[1] * a[i + 1] + b[2] * a[i + 2] + b[3] * a[i + 3]; });

  const lado = sentido => ({sentido, u0: new Array(ng).fill(0)});
  const cargar = (l, nivel, zw, q, extra) => {
    let sifon = false;
    l.contacto = zg.map(v => v > nivel); l.agua = []; l.pa = []; l.pp = [];
    const sv = zg.map((v, g) => {
      const e = P[g], total = m.tension(v, nivel, zw, q), u = GAMMA_W * max(v - zw, 0) + extra(v);
      let s = e.drenado ? total - u : total;
      if (l.contacto[g] && s < -1e-6) sifon = true;
      s = l.contacto[g] ? max(s, 0) : 0;
      l.agua.push(l.contacto[g] && !e.drenado ? 0 : u);
      const pa = l.contacto[g] ? max(e.ka * s - 2 * e.c * sqrt(e.ka), e.k_min * s, 0) : 0;
      l.pa.push(pa); l.pp.push(l.contacto[g] ? max(e.kp * s + 2 * e.c * sqrt(e.kp), pa) : 0);
      return s;
    });
    return [sv, sifon];
  };
  const empuje = (l, u) => {
    const p = [], k = [];
    for (let g = 0; g < ng; g++) { const v = l.base[g] + l.sentido * P[g].kh * (u[g] - l.u0[g]); p.push(lim(v, l.pa[g], l.pp[g])); k.push(l.contacto[g] && v > l.pa[g] && v < l.pp[g] ? P[g].kh : 0); }
    return [p, k];
  };
  const T = lado(-1), X = lado(1);
  for (const l of [T, X]) { const [sv] = cargar(l, 0, m.agua, 0, () => 0); l.sv = sv; l.p = sv.map((s, g) => lim(P[g].k0 * s, l.pa[g], l.pp[g])); }
  const nueva = (l, nivel, zw, q, extra) => { const [sv, sifon] = cargar(l, nivel, zw, q, extra); l.base = l.p.map((p, g) => p + P[g].k0 * (sv[g] - l.sv[g])); l.sv = sv; return sifon; };
  const guardar = a => { const u = enGauss(a); for (const l of [T, X]) { l.p = empuje(l, u)[0]; l.base = l.p; l.u0 = u; } };

  let apoyos = [], a = new Array(2 * n).fill(0);
  const cargaApoyo = (p, u) => { if (p.fija) return [p.a.p_h, 0]; const t = p.a.p_h + p.a.k_h * (u - p.ref); return t > 0 || p.a.bilateral ? [t, p.a.k_h] : [0, 0]; };
  const equilibrar = nombre => {
    const respuesta = a => {
      const u = enGauss(a), [pt, kt] = empuje(T, u), [pe, ke] = empuje(X, u), F = new Array(2 * n).fill(0), kn = [];
      for (let g = 0; g < ng; g++) { const f = wg[g] * (pt[g] + T.agua[g] - pe[g] - X.agua[g]), i = 2 * (g >> 1); for (let b = 0; b < 4; b++) F[i + b] += B[g][b] * f; }
      for (const p of apoyos) { const [t, k] = cargaApoyo(p, a[2 * p.i]); F[2 * p.i] -= t; kn.push([2 * p.i, k]); }
      return [F, Kt => {
        for (let g = 0; g < ng; g++) {     // el término 1e-6 evita una matriz singular si todo está plastificado
          const k = wg[g] * (kt[g] + ke[g] + 1e-6 * P[g].kh * (T.contacto[g] + X.contacto[g])), i = 2 * (g >> 1), N = B[g];
          for (let r = 0; r < 4; r++) for (let c = r; c < 4; c++) Kt[i + r][c - r] += k * N[r] * N[c];
        }
        for (const [i, k] of kn) Kt[i][0] += k;
      }];
    };
    const p0 = empuje(T, enGauss(a))[0];
    const escala = max(wg.reduce((s, w, g) => s + w * (p0[g] + T.agua[g] + X.agua[g]), 0), apoyos.reduce((s, p) => s + p.a.p_h, 0), 1e-3);
    const [b, it] = newton(K, respuesta, a, i => 1e-8 * escala * (i % 2 ? H : 1), a => { for (let i = 0; i < a.length; i += 2) if (!(abs(a[i]) <= H)) return true; return false; });
    if (!b) throw Error("Fase '" + nombre + "': no hay equilibrio. Falta empotramiento o apoyos");
    a = b; guardar(a);
    return it;
  };
  const salida = [];
  const anotar = (nombre, fase, it, avisos, fondo, flujo) => {
    const u = enGauss(a), pt = empuje(T, u)[0], pe = empuje(X, u)[0], carga = wg.map((w, g) => w * (pt[g] + T.agua[g] - pe[g] - X.agua[g]));
    const t = new Array(n).fill(0), cargas = {}, axiles = {}; avisos = [...avisos];
    for (const p of apoyos) {
      const [v] = cargaApoyo(p, a[2 * p.i]); t[p.i] += v; cargas[p.a.nombre] = v; axiles[p.a.nombre] = p.a.axial(v);
      if (v === 0 && !p.fija && p.a.k_h * abs(a[2 * p.i] - p.ref) + p.a.p_h > 1e-3) avisos.push("El apoyo '" + p.a.nombre + "' se ha descargado");
    }
    const V = new Array(n).fill(0), V_inf = new Array(n).fill(0), M = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      V_inf[i] = V[i] + t[i];
      if (i < n - 1) {
        const g = 2 * i, c1 = carga[g], c2 = carga[g + 1];
        V[i + 1] = V_inf[i] - c1 - c2;
        M[i + 1] = M[i] + V_inf[i] * L[i] - c1 * (z[i + 1] - zg[g]) - c2 * (z[i + 1] - zg[g + 1]);
      }
    }
    const sum = v => v.reduce((s, x, g) => s + wg[g] * x, 0), disp = sum(X.pp), movil = disp > 0 ? sum(pe) / disp : 1;
    // En arcilla el reposo ya es buena parte del pasivo: se pide además que se haya gastado la mitad de lo que queda
    const reposo = sum(X.sv.map((s, g) => min(P[g].k0 * s, X.pp[g])));
    if (m.fases[fase].excavacion > 0 && movil > 1 / MARGEN && sum(pe) - reposo > .5 * (disp - reposo)) avisos.push('Se moviliza el ' + (100 * movil).toFixed(0) + ' % del pasivo: queda poco margen antes de que ceda el pie. Más empotramiento, o un apoyo más bajo, lo aumentan');
    salida.push({nombre, fase, excavacion: m.fases[fase].excavacion, agua_t: m.zwt, agua_e: m.zwe, sobrecarga: m.q, u: z.map((_, i) => a[2 * i]), V, V_inf, M,
      empuje_trasdos: pt, empuje_excavacion: pe, agua_trasdos: T.agua, agua_excavacion: X.agua, activo_trasdos: T.pa, pasivo_excavacion: X.pp,
      apoyos: cargas, axiles, pasivo_movilizado: movil, fondo, sifonamiento: flujo, iteraciones: it, avisos});
  };
  let zwt = m.agua, q = 0;
  m.fases.forEach((f, j) => {
    zwt = f.agua_trasdos ?? zwt; q = f.sobrecarga ?? q;
    const zwe = m.aguaExc(f), [et, ee] = filtracion(m, f, zwt, zwe);
    Object.assign(m, {zwt, zwe, q});
    apoyos = apoyos.filter(p => !f.retirar.includes(p.a.nombre));
    nueva(T, 0, zwt, q, et);
    const nula = nueva(X, f.excavacion, zwe, 0, ee), avisos = nula ? ['Tensión efectiva nula bajo la excavación: riesgo de sifonamiento'] : [], fondo = roturaFondo(m, f, zwt, zwe, q), flujo = sifonamiento(m, f, zwe, ee);
    if (flujo !== null && flujo < MARGEN && !nula) avisos.push('Poco margen frente al sifonamiento: coeficiente ' + coma(flujo) + ', y suele pedirse ' + coma(MARGEN));
    if (fondo !== null && fondo < MARGEN) avisos.push('Poco margen frente a la rotura del fondo: coeficiente ' + coma(fondo) + ', y suele pedirse ' + coma(MARGEN) + '. Es una estimación simplificada: compruébala aparte');
    anotar(f.nombre, j, equilibrar(f.nombre), avisos, fondo, flujo);
    if (f.instalar.length) {
      const nuevos = f.instalar.map(p => { const i = m.nudo(p.z); return {a: p, i, ref: a[2 * i], fija: p.pretension > 0}; });
      apoyos = [...apoyos, ...nuevos];
      const tesar = nuevos.filter(p => p.fija);
      if (tesar.length) {
        const nombre = f.nombre + ' + tesado';
        anotar(nombre, j, equilibrar(nombre), avisos, fondo, flujo);
        for (const p of tesar) { p.fija = false; p.ref = a[2 * p.i]; }   // se bloquea y actúa su rigidez
      }
    }
  });
  return {modelo: m, z, zg, fases: salida};
}

/* true si, con la clava dividida por `factor`, alguna fase se queda sin equilibrio. Hace falta sobre todo en voladizo: el pie
   gira, trabaja hacia los dos lados y el pasivo movilizado, que es una media, no avisa aunque esté cerca del límite */
function clavaJusta(datos, factor = 1.2) {
  const e = max(...datos.fases.map(f => f.excavacion));
  try { calcular({...datos, longitud: e + (datos.longitud - e) / factor}); } catch (x) { if (/no hay equilibrio/.test(x.message)) return true; throw x; } return false;
}

/* Mínimo y máximo por nudo de M, V o u entre todas las fases */
function envolvente(r, que) {
  const v = r.fases.flatMap(f => que === 'V' ? [f.V, f.V_inf] : [f[que]]);
  return [r.z.map((_, i) => min(...v.map(x => x[i]))), r.z.map((_, i) => max(...v.map(x => x[i])))];
}
function cargaMaximaApoyos(r) {
  const o = {}; for (const f of r.fases) for (const [n, t] of Object.entries(f.apoyos)) o[n] = max(o[n] ?? t, t); return o;
}

/* Interpolación lineal, constante fuera del intervalo */
function interp(x, X, Y) {
  if (x <= X[0]) return Y[0];
  for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]);
  return Y.at(-1);
}

/* Asientos del trasdós: perfil de Hsieh y Ou (1998) */
function perfilAsiento(d, He, forma) {
  const r = d / He;
  return forma === 'concavo' ? interp(r, [0, .5, 2, 4], [.5, 1, .1, 0]) : interp(sqrt(r), [0, sqrt(2), 2], [1, .1, 0]);
}
function asientosTrasdos(r, relacion = 1, forma = 'auto') {
  if (!(relacion > 0)) throw Error('La relación debe ser positiva');
  const X = 4 * max(r.fases.at(-1).excavacion, 1e-3), x = Array.from({length: 401}, (_, i) => X * i / 400);
  let Ac = 0;
  const fases = r.fases.map(f => {
    const u = f.u.map(v => max(v, 0)), apoyada = Object.keys(f.apoyos).length > 0;
    let area = 0; for (let i = 1; i < u.length; i++) area += (u[i] + u[i - 1]) / 2 * (r.z[i] - r.z[i - 1]);
    if (!apoyada) Ac = max(Ac, area);
    const tipo = forma === 'auto' ? apoyada && area - Ac >= 1.6 * Ac ? 'concavo' : 'voladizo' : forma, um = max(...u);
    return {nombre: f.nombre, forma: tipo, s: x.map(d => f.excavacion > 0 ? relacion * um * perfilAsiento(d, f.excavacion, tipo) : 0)};
  });
  const env = x.map((_, i) => max(...fases.map(f => f.s[i])));
  return {x, fases, envolvente: env, edificio(x1, x2) {
    if (!(x1 >= 0 && x1 < x2)) throw Error('El edificio debe empezar a una distancia de 0 o más y acabar más lejos');
    return {s1: interp(x1, x, env), s2: interp(x2, x, env), distorsion: max(...fases.map(f => abs(interp(x1, x, f.s) - interp(x2, x, f.s)))) / (x2 - x1)};
  }};
}

/* Levantamiento elástico del fondo: descarga de Boussinesq bajo la esquina de un rectángulo b × l */
function influenciaEsquina(b, l, z) {
  const r3 = sqrt(l * l + b * b + z * z);
  return (Math.atan2(l * b, z * r3) + l * b * z / r3 * (1 / (l * l + z * z) + 1 / (b * b + z * z))) / (2 * PI);
}
function levantamientoFondo(r, {ancho, largo = null, base = null, modulos}) {
  const m = r.modelo;
  if (!(ancho > 0 && (largo == null || largo > 0))) throw Error('Las dimensiones de la excavación deben ser positivas');
  if (!modulos.every(E => E > 0)) throw Error('Los módulos de descarga deben ser positivos');
  const L2 = largo == null ? 1e4 * ancho : largo / 2, x = Array.from({length: 41}, (_, i) => ancho * i / 40), techos = m.capas.map(e => e.techo);
  const fases = m.fases.map(f => {
    const h = f.excavacion;
    if (h === 0) return {nombre: f.nombre, h: x.map(() => 0), profundidad: 0};
    const q = m.tension(h, 0, m.agua, 0) - GAMMA_W * max(h - m.aguaExc(f), 0), fin = base ?? h + 10 * ancho;
    if (fin <= h) throw Error("Fase '" + f.nombre + "': la base rígida queda por encima del fondo");
    const c = [...new Set([...Array.from({length: 1501}, (_, i) => h + (fin - h) * (i / 1500) ** 2), ...techos.filter(t => t > h && t < fin)])].sort((a, b) => a - b);
    const desc = (x, z) => 2 * q * (influenciaEsquina(x, L2, z) + influenciaEsquina(ancho - x, L2, z));
    const s = x.map(() => 0); let prof = h;
    for (let i = 1; i < c.length; i++) {
      const z = (c[i] + c[i - 1]) / 2, dz = c[i] - c[i - 1];
      if (base == null && desc(ancho / 2, z) < 0.2 * (m.tension(z, 0, m.agua, 0) - GAMMA_W * max(z - m.agua, 0))) break;
      const E = modulos[m.capaEn(z)];
      x.forEach((v, j) => { s[j] += desc(v, z) / E * dz; }); prof = c[i];
    }
    return {nombre: f.nombre, h: s, profundidad: prof};
  });
  return {x, fases};
}

/* Movimiento vertical: barra sobre muelles elastoplásticos de fuste y punta */
function movimientoVertical(r, {area, E, fuste, punta, gamma = 25, cargas = {}}) {
  const m = r.modelo, {z, L, S, zg, wg} = m, n = z.length, ng = zg.length;
  if (!(area > 0 && E > 0 && gamma >= 0)) throw Error('La sección y el módulo de la pantalla deben ser positivos');
  if (!(fuste.every(([k, t]) => k > 0 && t >= 0) && punta[0] > 0 && punta[1] >= 0)) throw Error('Las rigideces de fuste y punta deben ser positivas y las resistencias no negativas');
  const kz = m.capaG.map(i => fuste[i][0]), tau = m.capaG.map(i => fuste[i][1]), K = banda(n, 1), peso = new Array(n).fill(0);
  L.forEach((l, i) => { const k = E * area / l; K[i][0] += k; K[i][1] -= k; K[i + 1][0] += k; peso[i] += gamma * area * l / 2; peso[i + 1] += gamma * area * l / 2; });
  const N = g => { const s = S[g % 2]; return [1 - s, s]; }, ap = {};
  for (const f of m.fases) for (const a of f.instalar) ap[a.nombre] = {i: m.nudo(a.z), t: tan(rad(a.inclinacion))};
  let w = new Array(n).fill(0), w0, t = [new Array(ng).fill(0), new Array(ng).fill(0)], qp = 0, P = 0; const salida = [];
  for (const f of [{nombre: null, excavacion: 0, apoyos: {}}, ...r.fases]) {
    P = cargas[f.nombre] ?? P;
    const ext = peso.slice(); ext[0] += P;
    for (const [a, T] of Object.entries(f.apoyos)) ext[ap[a].i] += T * ap[a].t;
    const toca = [zg.map(() => 1), zg.map(v => +(v > f.excavacion))], limite = toca.map(c => c.map((v, g) => v * tau[g])), wa = w, ta = t, qa = qp;
    const resistencia = v => {
      const k = new Array(ng).fill(0), tr = toca.map((c, j) => c.map((con, g) => {
        const i = g >> 1, [a, b] = N(g), x = ta[j][g] + kz[g] * (a * (v[i] - wa[i]) + b * (v[i + 1] - wa[i + 1])) * con;
        if (con && abs(x) < limite[j][g]) k[g] += kz[g];
        return lim(x, -limite[j][g], limite[j][g]);
      })), q = qa + punta[0] * (v[n - 1] - wa[n - 1]);
      return {tr, k, q: lim(q, 0, punta[1]), kq: q > 0 && q < punta[1] ? punta[0] : 0};
    };
    const respuesta = v => {
      const x = resistencia(v), F = ext.slice();
      for (let g = 0; g < ng; g++) { const i = g >> 1, [a, b] = N(g), c = wg[g] * (x.tr[0][g] + x.tr[1][g]); F[i] -= a * c; F[i + 1] -= b * c; }
      F[n - 1] -= x.q * area;
      return [F, Kt => {
        for (let g = 0; g < ng; g++) { const i = g >> 1, [a, b] = N(g), k = wg[g] * (x.k[g] + 1e-6 * kz[g]); Kt[i][0] += k * a * a; Kt[i][1] += k * a * b; Kt[i + 1][0] += k * b * b; }
        Kt[n - 1][0] += area * (x.kq + 1e-6 * punta[0]);
      }];
    };
    const total = ext.reduce((a, b) => a + b, 0), cap = limite.reduce((s, c) => s + c.reduce((a, v, g) => a + wg[g] * v, 0), 0) + punta[1] * area;
    const [b] = newton(K, respuesta, w, () => 1e-8 * total + 1e-12, v => v.some(x => !(abs(x) <= m.H)));
    if (!b) throw Error("Fase '" + (f.nombre ?? 'inicial') + "': la pantalla se hunde. La carga vertical, " + total.toFixed(0) + ' kN/m, supera la resistencia de fuste y punta, ' + cap.toFixed(0) + ' kN/m');
    const x = resistencia(b); t = x.tr; qp = x.q; w = b;
    if (f.nombre === null) { w0 = w; continue; }
    salida.push({nombre: f.nombre, w: w.map((v, i) => v - w0[i]), fuste: t.reduce((s, c) => s + c.reduce((a, v, g) => a + wg[g] * v, 0), 0), punta: qp * area, utilizacion: total / cap});
  }
  return salida;
}

const API = {GAMMA_W, SECO, EI, kaCoulomb, kpCoulomb, calcular, clavaJusta, envolvente, cargaMaximaApoyos, interp, perfilAsiento, asientosTrasdos, influenciaEsquina, levantamientoFondo, movimientoVertical};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.PANTALLAS = API;
})();
