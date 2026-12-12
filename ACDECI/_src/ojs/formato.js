// Formato de números en español (coma decimal). Sin dependencias.

// Texto normal: 1234,5 → "1234,5"; quita los ceros de un entero
export function nc(x, d = 2) {
  if (x === null || x === undefined || Number.isNaN(x)) return "—";
  if (!Number.isFinite(x)) return x > 0 ? "∞" : "−∞";
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  const s = Number.isInteger(Math.round(v * 1e9) / 1e9) ? String(Math.round(v)) : v.toFixed(d);
  return s.replace("-", "−").replace(".", ",");
}

// Para TeX: la coma decimal va entre llaves para que no deje espacio
export function nt(x, d = 2) {
  if (x === null || x === undefined || Number.isNaN(x)) return "\\text{—}";
  if (!Number.isFinite(x)) return x > 0 ? "\\infty" : "-\\infty";
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  const s = Number.isInteger(Math.round(v * 1e9) / 1e9) ? String(Math.round(v)) : v.toFixed(d);
  return s.replace(".", "{,}");
}

// Entre paréntesis si es negativo (para sustituir en fórmulas)
export const np = (x, d = 2) => (x < 0 && Math.abs(x) >= 0.5 * 10 ** -d ? `(${nt(x, d)})` : nt(x, d));

// Unidades: N·mm → kN·m y N → kN
export const kNm = (M) => M / 1e6;
export const kN = (N) => N / 1e3;

// Marca de comprobación
export const ok = (c) => (c ? "✓" : "✗");
