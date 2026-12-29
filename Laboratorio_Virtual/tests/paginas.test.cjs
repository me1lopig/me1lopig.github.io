// node --test Laboratorio_Virtual/tests/paginas.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const APP = path.join(__dirname, '..'), WEB = path.join(APP, '..');
const paginas = ['', 'identificacion', 'compactacion', 'agua', 'resistencia', 'deformabilidad'].flatMap(d => fs.readdirSync(path.join(APP, d)).filter(f => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f)).map(f => path.join(APP, d, f)));   // sin el archivo de verificación de Google
const corto = f => path.relative(APP, f), lee = f => fs.readFileSync(f, 'utf8');
/* Rutas locales de src y href escritas en la página. Las que se montan con variables las cubre portal.test.cjs */
const rutas = t => [...t.matchAll(/(?:src|href)="([^"'<>+]+)"/g)].map(m => m[1]).filter(u => !/^(https?:|data:|#|mailto:)/.test(u));
const existe = (f, u) => { const p = path.join(path.dirname(f), u.split(/[?#]/)[0]); return fs.existsSync(p) && (!fs.statSync(p).isDirectory() || fs.existsSync(path.join(p, 'index.html'))); };

test('están el portal, los cinco grupos y los catorce ensayos', () => assert.equal(paginas.length, 20));
test('ninguna página apunta a un archivo que no existe', () => { for (const f of paginas) for (const u of rutas(lee(f))) assert.ok(existe(f, u), corto(f) + ' → ' + u); });
test('la aplicación no usa archivos de fuera de su carpeta', () => {
  for (const f of paginas) for (const u of rutas(lee(f))) { assert.ok(!u.startsWith('/'), corto(f) + ' → ' + u); assert.ok(!path.relative(APP, path.join(path.dirname(f), u.split(/[?#]/)[0])).startsWith('..'), corto(f) + ' → ' + u); }
});
test('cada archivo común lleva la misma versión en todas las páginas', () => {
  const v = {}; for (const f of paginas) for (const u of rutas(lee(f)).filter(u => /\.(css|js)\?/.test(u))) { const [a, n] = u.split('?'), k = corto(path.join(path.dirname(f), a)); (v[k] ??= new Set()).add(n); }
  for (const [k, s] of Object.entries(v)) assert.equal(s.size, 1, k + ': ' + [...s]);
});
test('el código de cada página no tiene errores de sintaxis', () => { for (const f of paginas) for (const [, c] of lee(f).matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new vm.Script(c), corto(f)); });
test('cada página tiene título, descripción e icono, y los id no se repiten', () => {
  for (const f of paginas) { const t = lee(f); assert.match(t, /<title>.{8,}<\/title>/, corto(f)); assert.match(t, /name="description"/, corto(f)); assert.match(t, /rel="icon"/, corto(f)); const ids = [...t.split('<script>')[0].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, corto(f)); }
});
test('las direcciones antiguas redirigen a la página nueva', () => {
  for (const [viejo, nuevo] of [['laboratorio-resistencia', 'resistencia'], ['ensayos-deformabilidad-expansividad', 'deformabilidad']])
    for (const p of fs.readdirSync(path.join(APP, nuevo)).filter(f => f.endsWith('.html'))) {
      const f = path.join(WEB, viejo, p); assert.ok(fs.existsSync(f), viejo + '/' + p); const d = lee(f).match(/url=([^"]+)"/)[1];
      assert.equal(path.join(path.dirname(f), d.endsWith('/') ? d + 'index.html' : d), path.join(APP, nuevo, p)); assert.ok(lee(f).includes('location.hash'));
    }
});
