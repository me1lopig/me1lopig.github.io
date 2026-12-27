import test from "node:test";
import assert from "node:assert/strict";
import { rango, opcion, casilla, tabla, leerNumero, evaluar, iniciales, codificar, decodificar, csv } from "../ojs/controles.js";
const campos = {
  d: opcion(["Con", "Sin"]), fi: rango([10, 45], { value: 30, si: (v) => v.d === "Con" }), cu: rango([0, 200], { value: 25, si: (v) => v.d === "Sin" }),
  n: rango([2, 10], { value: 4, entero: true }), z: rango([-5, 5], { value: 0 }), k: casilla(), t: tabla([{ k: "s", label: "σ", min: 0, max: 500 }, { k: "t", label: "τ", min: 0, max: 500 }], [[100, 68.5], [200, 121]], { min: 2, max: 4 })
};
const con = (x) => evaluar(campos, { ...iniciales(campos), ...x }, (v) => v.d === "Sin" && v.cu === 0 ? "sin resistencia" : null);
test("Controles: lectura de números", () => {
  assert.equal(leerNumero("30,5"), 30.5); assert.equal(leerNumero(" 30.5 "), 30.5); assert.equal(leerNumero("−2,5"), -2.5); assert.equal(leerNumero(",5"), 0.5);
  for (const t of ["", "abc", "1.000,5", "3e5", "-", "1 2"]) assert.ok(Number.isNaN(leerNumero(t)), t);
});
test("Controles: los valores iniciales son válidos y los decimales se admiten", () => { assert.ok(con({}).ok); assert.equal(con({ fi: "30,5" }).v.fi, 30.5); });
test("Controles: avisa fuera de rango, sin número y con decimales donde no se puede", () => {
  assert.equal(con({ fi: "60" }).errores.fi, "Tiene que estar entre 10 y 45."); assert.equal(con({ fi: "" }).errores.fi, "Escribe un número."); assert.match(con({ n: "4,5" }).errores.n, /entero/); assert.ok(!con({ fi: "60" }).ok);
});
test("Controles: un campo oculto no bloquea, y la validación conjunta sí", () => {
  const r = con({ d: "Sin", fi: "999" }); assert.ok(r.ok); assert.ok(!r.visibles.has("fi")); assert.equal(r.v.fi, 30);
  assert.equal(con({ d: "Sin", cu: "0" }).general, "sin resistencia"); assert.ok(con({ d: "Con", cu: "0" }).ok);
});
test("Controles: tablas", () => {
  assert.equal(con({ t: [["100", "68"], ["", ""], ["200", "121"]] }).v.t.length, 2); assert.match(con({ t: [["100", "68"], ["", ""]] }).errores.t, /al menos 2/); assert.match(con({ t: [["100", "68"], ["200", "x"]] }).errores.t, /Fila 2, τ/);
});
test("Controles: el enlace conserva los datos", () => {
  const v = con({ d: "Sin", cu: "37,5", z: "-2,5", k: true, t: [["100", "68,5"], ["300", "177"]] }).v, u = codificar("p", campos, v), r = evaluar(campos, decodificar("p", campos, "?" + u));
  assert.ok(r.ok); assert.deepEqual({ ...r.v, fi: 0 }, { ...v, fi: 0 }); assert.equal(decodificar("otro", campos, u), null);
  assert.ok(!evaluar(campos, decodificar("p", campos, "i=p&_z=99")).ok); assert.equal(decodificar("p", campos, "i=p&_d=7").d, "Con");
});
test("Controles: CSV", () => assert.equal(csv([["a;b", "1,5"], ['x"y']]), '\ufeff"a;b";1,5\r\n"x""y"'));
