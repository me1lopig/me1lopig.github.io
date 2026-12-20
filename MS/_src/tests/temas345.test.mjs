import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../ojs/compactacion.js";
import * as T from "../ojs/tensiones.js";
import * as A from "../ojs/consolidacion.js";
import { estado } from "../ojs/suelos.js";
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
test("T3: saturación, energía y parábola", () => {
  const e = estado(2.7, 0.6, 0.8); cerca(C.gdSaturacion(e.w, 2.7, 0.8), e.gd); cerca(C.saturacion(e.w, e.gd, 2.7), 0.8);
  cerca(C.energia(2.5, 0.305, 26, 3, 1000), 0.583, 2e-3); cerca(C.energia(4.535, 0.457, 60, 5, 2320), 2.63, 2e-3);
  const p = C.parabola([1, 2, 4, 7, 9].map((x) => [x, 20 - 0.1 * (x - 5) ** 2])); cerca(p.x, 5); cerca(p.y, 20); assert.ok(p.concava);
});
test("T3: los suelos de ejemplo quedan bajo la curva de saturación", () => {
  for (const s of Object.values(C.SUELOS_PROCTOR)) { const n = C.parabola(s.PN), m = C.parabola(s.PM); assert.ok(m.y > n.y && m.x < n.x);
    for (const [w, gd] of [...s.PN, ...s.PM]) assert.ok(C.saturacion(w / 100, gd, s.G) < 0.97, `${w} ${gd}`);
    for (const p of [n, m]) { const S = C.saturacion(p.x / 100, p.y, s.G); assert.ok(S > 0.7 && S < 0.95, "Sr " + S); } } });
test("T3: CBR y ejercicios", () => {
  cerca(C.cbr(1.32, 2.4).a, 10); cerca(C.cbr(1.32, 2.4).CBR, 12); cerca(C.moduloPlaca(300, 0.1, 0.5), 45); const r = azar(3);
  for (let i = 0; i < 2000; i++) { const p = C.ejercicioProctor(r), a = C.ejercicioArena(r), c = C.ejercicioCBR(r); assert.ok(p.Sr > 0.7 && p.Sr < 0.95 && p.filas.every((f) => C.saturacion(f.w / 100, f.gd, p.G) < 1), "Sr " + p.Sr); assert.ok(a.gc > 92 && a.gc < 104 && C.saturacion(a.w, a.gd, 2.7) < 1.0, `${a.gc} ${C.saturacion(a.w, a.gd, 2.7)}`); assert.ok(c.CBR > 3 && c.hin < 3.1); }
});
test("T4: perfiles", () => {
  const p = T.perfil([{ h: 5, g: 18, gs: 20 }], 2).at(-1); cerca(p.s, 96); cerca(p.u, 29.43); cerca(p.se, 18 * 2 + 10.19 * 3);
  const s = T.perfil([{ h: 5, g: 18, gs: 20 }], -3).at(-1), t = T.perfil([{ h: 5, g: 18, gs: 20 }], 0).at(-1); cerca(s.se, t.se);      // agua por encima del terreno
  const c = T.perfil([{ h: 5, g: 17, gs: 20 }], 3, 0, 1); cerca(c.find((x) => x.z === 2 && x.u < 0).u, -9.81); cerca(c.at(-1).s, 34 + 60);
  cerca(T.k0(30), 0.5); cerca(T.k0(30, 4), 1);
});
test("T4: Boussinesq", () => {
  cerca(T.esquina(2, 2, 2), 0.1752, 1e-3); cerca(T.esquina(50, 50, 1), 0.25, 1e-3); cerca(T.rectangulo(1, 2, 200, 0, 0, 2), T.faja(1, 2, 0, 2), 1e-4); cerca(T.faja(1, 2, 3, 2), T.rectangulo(1, 2, 400, 3, 0, 2), 1e-4);
  let s = 0; const N = 200, B = 2, L = 3; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s += T.puntual(B * L / N / N, Math.hypot((i + .5) / N * B, (j + .5) / N * L), 1.5); cerca(s, T.esquina(B, L, 1.5), 1e-4);
  let t = 0; for (let i = 0; i < 4000; i++) { const x = -5 + (i + .5) / 400, q = Math.min(1, (5 - Math.abs(x)) / 3); t += q * 2 / Math.PI * 27 / (x * x + 9) ** 2 / 400; } cerca(2 * T.terraplen(1, 2, 3, 3), t, 1e-5);
  cerca(T.circular(1, 1, 1), 1 - 1 / 2 ** 1.5); cerca(T.rectangulo(1, 2, 2, 5, 0, 1e-4), 0, 1e-4);
  const r = azar(9); for (let i = 0; i < 1000; i++) { const z = T.ejercicioZapata(r), p = T.ejercicioPerfil(r), d = T.ejercicioRebaja(r); assert.ok(z.c > z.e && z.c < z.q * 1.0001); cerca(p.s, p.se + p.u); cerca(d.d, (d.z2 - d.z1) * (d.g - d.gs + 9.81)); }
});
test("T5: asientos y consolidación", () => {
  const d = { H: 4, e0: 1, Cc: 0.3, Cs: 0.05, s0: 100, sp: 100, ds: 100 }; cerca(A.asientoCapa(d).s, 0.6 * Math.log10(2)); assert.deepEqual([100, 150, 300].map((sp) => A.asientoCapa({ ...d, sp }).caso), [1, 3, 2]);
  cerca(A.gradoU(0.197), 0.5, 2e-3); cerca(A.gradoU(0.848), 0.9, 1e-3); cerca(A.gradoU(0.0499), A.gradoU(0.0501), 2e-3); for (const U of [.2, .5, .8, .95]) cerca(A.factorT(U), A.factorTaprox(U), 5e-3);
  let s = 0; for (let i = 0; i < 2000; i++) s += A.exceso((i + .5) / 2000, 0.3) / 2000; cerca(1 - s, A.gradoU(0.3), 1e-5);
  cerca(A.gradoRadial(2, 0.5, 1.5, 0.066), 1 - Math.exp(-8 * 1 / 2.25 / A.Fn(1.5 / 0.066))); cerca(A.Fn(40), Math.log(40) - .75, 5e-3);
});
test("T5: asientos elásticos", () => {
  cerca(A.formaEsquina(1), 0.561, 1e-3); cerca(A.formaEsquina(2), 0.766, 1e-3); cerca(A.formaEsquina(1.5), 0.679, 1e-3);
  cerca(A.phi(0, 1).f1, 1.122, 1e-3); cerca(A.phi(1e-9, 1).f2, 0, 1e-6); cerca(A.asientoCentro(100, 2, 3, 1e4, .3), 2 * A.formaEsquina(1.5) * 100 * 2 * .91 / 1e4);
  // el asiento de una capa coincide con integrar las deformaciones bajo la esquina
  const q = 100, B = 2, L = 3, E = 1e4; let s = 0; const N = 4000, H = 5; for (let i = 0; i < N; i++) { const z = (i + .5) * H / N, h = H / N / 2; s += A.asientoZ(q, B, L, E, .3, z - h) - A.asientoZ(q, B, L, E, .3, z + h); } cerca(s, A.asientoZ(q, B, L, E, .3, 0) - A.asientoZ(q, B, L, E, .3, H), 1e-9);
  const nu = 0.0; s = 0; for (let i = 0; i < N; i++) s += T.esquina(B, L, (i + .5) * H / N) * q / E * H / N; cerca(A.asientoZ(q, B, L, E, nu, 0) - A.asientoZ(q, B, L, E, nu, H), s, 1e-6);   // con ν = 0, ε = σz/E
  const r = azar(7); for (let i = 0; i < 1000; i++) { const a = A.ejercicioAsiento(r), t = A.ejercicioTiempo(r), e = A.ejercicioElastico(r), n = A.ejercicioDrenes(r); assert.ok(a.s > 0 && a.s < 1.2); assert.ok(t.U2 > 0 && t.U2 <= 1); assert.ok(e.rig < e.cen && e.rig > e.esq); assert.ok(n.U > n.Ur && n.U < 1); }
});
