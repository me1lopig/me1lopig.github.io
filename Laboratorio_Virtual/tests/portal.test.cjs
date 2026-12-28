// node --test Laboratorio_Virtual/tests/portal.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const AQUI = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(AQUI, f), 'utf8');
const ctx = {addEventListener() {}, document: {}}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['assets/lab.js', 'deformabilidad/assets/deform.js', 'identificacion/assets/ident.js', 'compactacion/assets/compact.js', 'agua/assets/agua.js', 'assets/portal.js']) vm.runInContext(lee(f), ctx);
const {PORTAL} = ctx, cat = id => PORTAL.GRUPOS.find(g => g.id === id).catalogo();

test('todos los ensayos de los catálogos tienen su página', () => {
  for (const g of PORTAL.GRUPOS) { assert.ok(g.catalogo().length >= 1); for (const e of g.catalogo()) assert.ok(fs.existsSync(path.join(AQUI, PORTAL.RAIZ[g.id], e.href)), e.href); }
});
test('cada ensayo aparece al menos una vez en la tabla de parámetros', () => {
  const usados = new Set(PORTAL.PARAMETROS.flatMap(p => p[2].map(([g, id]) => g + '/' + id)));
  for (const g of PORTAL.GRUPOS) for (const e of g.catalogo()) assert.ok(usados.has(g.id + '/' + e.id), e.id);
});
test('la tabla solo enlaza ensayos y temas que existen', () => {
  for (const [, , ens, tema] of PORTAL.PARAMETROS) { assert.ok(PORTAL.TEMAS[tema]); assert.ok(fs.existsSync(path.join(AQUI, '../MS/tema' + tema + '.html'))); for (const [g, id] of ens) assert.ok(cat(g).some(e => e.id === id), id); }
});
test('los apuntes de cada tema enlazan ese ensayo', () => {
  for (const [, , ens, tema] of PORTAL.PARAMETROS) for (const [g, id] of ens) assert.ok(lee('../MS/tema' + tema + '.html').includes('Laboratorio_Virtual/' + PORTAL.RAIZ[g] + cat(g).find(e => e.id === id).href), id + ' en el tema ' + tema);
});
