// Las celdas de OJS no pueden usar nombres que Quarto y Observable necesitan (md, tex, html, d3…).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const dir = new URL("..", import.meta.url), RESERVADOS = new Set(["md", "tex", "html", "svg", "d3", "Plot", "Inputs", "width", "now", "dot", "mermaid", "invalidation", "visibility", "FileAttachment", "Generators", "Mutable", "Promises", "DOM", "Files", "require", "htl", "aq", "_"]);
for (const f of readdirSync(dir).filter((x) => /^tema\d+\.qmd$/.test(x))) test(`${f}: nombres de celdas únicos y no reservados`, () => {
  const t = readFileSync(new URL(f, dir), "utf8"), n = [...t.matchAll(/^```\{ojs\}\n([\s\S]*?)^```/gm)].flatMap((b) => [...b[1].matchAll(/^(?:viewof |mutable )?([A-Za-z_$][\w$]*) = /gm)].map((m) => m[1]));
  assert.ok(n.length > 3); for (const k of n) assert.ok(!RESERVADOS.has(k), `«${k}» es un nombre reservado`); assert.equal(new Set(n).size, n.length, "hay nombres repetidos");
});
