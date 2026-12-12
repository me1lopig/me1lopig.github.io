// Estado plano de tensiones (Tema 2). Ángulos en grados salvo que se indique.

const rad = (g) => (g * Math.PI) / 180;
const grad = (r) => (r * 180) / Math.PI;

// Componentes intrínsecas en el plano de normal n = (cos θ, sen θ): (2.7), (2.8), (2.9)
export function intrinsecas2D(sx, sy, txy, thetaGrados) {
  const t = rad(thetaGrados);
  const sn = sx * Math.cos(t) ** 2 + txy * Math.sin(2 * t) + sy * Math.sin(t) ** 2;
  const tn = ((sy - sx) / 2) * Math.sin(2 * t) + txy * Math.cos(2 * t);
  const snPerp = sx * Math.sin(t) ** 2 - txy * Math.sin(2 * t) + sy * Math.cos(t) ** 2;
  // vector tensión (2.3)
  const s = [sx * Math.cos(t) + txy * Math.sin(t), txy * Math.cos(t) + sy * Math.sin(t)];
  return { sn, tn, snPerp, s };
}

// Tensiones principales (2.19), ángulo de σ1 (2.21) y datos de la circunferencia de Mohr (2.25)
export function principales2D(sx, sy, txy) {
  const C = (sx + sy) / 2;
  const R = Math.sqrt(((sx - sy) / 2) ** 2 + txy ** 2);
  const s1 = C + R, s2 = C - R;
  // atan2 elige la raíz de tag 2θ = 2τxy/(σx−σy) que corresponde a σ1
  const th1 = grad(0.5 * Math.atan2(2 * txy, sx - sy));
  const th2 = th1 + 90;
  return { C, R, s1, s2, th1, th2, tmax: R };
}

// Ejercicio aleatorio del Tema 2
const entero = (rng, min, max, paso = 1) => min + paso * Math.floor(rng() * (Math.floor((max - min) / paso) + 1));
export function ejercicioPlano(rng = Math.random) {
  const sx = entero(rng, -80, 120, 10), sy = entero(rng, -80, 120, 10);
  let txy;
  do { txy = entero(rng, -60, 60, 10); } while (txy === 0);
  const th = [15, 30, 45, 60, 75, -30, -45, -60, 120, 135][Math.floor(rng() * 10)];
  const i = intrinsecas2D(sx, sy, txy, th);
  const p = principales2D(sx, sy, txy);
  // Comprobación con el sistema homogéneo (2.17): residuo para σ1 y su dirección
  const t1 = rad(p.th1);
  const res = Math.hypot((sx - p.s1) * Math.cos(t1) + txy * Math.sin(t1), txy * Math.cos(t1) + (sy - p.s1) * Math.sin(t1));
  return { sx, sy, txy, th, ...i, ...p, residuo: res };
}
