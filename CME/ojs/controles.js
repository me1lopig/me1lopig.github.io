// Panel de controles de los interactivos: valida lo que se escribe, admite decimales con coma o punto,
// y añade los botones de restablecer, copiar enlace y descargar. Sin dependencias.
//
// Uso en un tema:
//   viewof mo = panel("t7-mohr", { c: rango([0, 50], {step: 1, value: 10, label: "c′ (kPa)"}) }, { validar: (v) => v.c > 0 ? null : "aviso" })
// El valor es un objeto con un dato por campo. Solo cambia cuando TODOS los campos visibles son válidos;
// mientras haya un error, el resultado se oculta (clase «invalido» en .interactivo).
// Opciones de cada campo: value, label, step (paso del deslizador), entero, si (v) => ¿se muestra?

export const rango = ([min, max], o = {}) => ({ tipo: "numero", desliza: true, min, max, step: 1, value: min, ...o });
export const numero = ([min, max], o = {}) => ({ tipo: "numero", min, max, step: 1, value: min, ...o });
export const opcion = (lista, o = {}) => ({ tipo: "opcion", lista, value: lista[0], ...o });
export const lista = (l, o = {}) => ({ tipo: "lista", lista: l, value: l[0], ...o });
export const casilla = (o = {}) => ({ tipo: "casilla", value: false, ...o });
// columnas: [{k, label, min, max}]; value: [[...], ...]; min y max: número de filas
export const tabla = (columnas, value, o = {}) => ({ tipo: "tabla", columnas, value, min: 1, max: 8, ...o });

// ---------- Lógica sin DOM (con pruebas en tests/controles.test.mjs) ----------
export const num = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 6, useGrouping: false });
export function leerNumero(t) {
  const s = String(t).trim().replace(/[−–]/g, "-").replace(",", ".");
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}
export function errorNumero(x, { min, max, entero }) {
  if (!Number.isFinite(x)) return "Escribe un número.";
  if (x < min || x > max) return `Tiene que estar entre ${num(min)} y ${num(max)}.`;
  return entero && !Number.isInteger(x) ? "Tiene que ser un número entero." : null;
}
// Filas de textos → { filas: [{k: valor}], error }. Las filas vacías del todo no cuentan.
export function leerTabla(textos, campo) {
  const filas = [];
  for (const [i, f] of textos.entries()) {
    if (f.every((t) => String(t).trim() === "")) continue;
    const r = {};
    for (const [j, c] of campo.columnas.entries()) {
      r[c.k] = leerNumero(f[j]); const e = errorNumero(r[c.k], c);
      if (e) return { filas, error: `Fila ${i + 1}, ${c.label}: ${e[0].toLowerCase()}${e.slice(1)}` };
    }
    filas.push(r);
  }
  return { filas, error: filas.length < campo.min ? `Hacen falta al menos ${campo.min} filas con datos.` : null };
}
const inicial = (c) => c.tipo === "numero" ? num(c.value) : c.tipo === "tabla" ? c.value.map((f) => f.map(num)) : c.value;
export const iniciales = (campos) => Object.fromEntries(Object.entries(campos).map(([k, c]) => [k, inicial(c)]));
// Los mismos textos, con otros valores: { campo: valor }. Es lo que carga cada ejemplo (solo en CME)
export const conValores = (campos, valores) => Object.fromEntries(Object.entries(campos).map(([k, c]) => [k, inicial(k in valores ? { ...c, value: valores[k] } : c)]));
// textos: lo escrito en cada campo → { v, errores, visibles }
export function evaluar(campos, textos, validar) {
  const v = {}, errores = {}, visibles = new Set();
  for (const [k, c] of Object.entries(campos)) {
    if (c.tipo === "numero") { v[k] = leerNumero(textos[k]); const e = errorNumero(v[k], c); if (e) errores[k] = e; }
    else if (c.tipo === "tabla") { const r = leerTabla(textos[k], c); v[k] = r.filas; if (r.error) errores[k] = r.error; }
    else v[k] = textos[k];
  }
  for (const [k, c] of Object.entries(campos)) if (!c.si || c.si(v)) visibles.add(k); else { delete errores[k]; if (c.tipo === "numero" && errorNumero(v[k], c)) v[k] = c.value; }
  const general = Object.keys(errores).length ? null : validar?.(v) ?? null;
  return { v, errores, visibles, general, ok: !general && !Object.keys(errores).length };
}
// Enlace con los datos: ?i=panel&campo=valor. Tablas: 100x68_200x121. Opciones y listas: su posición
export function codificar(id, campos, v) {
  const p = new URLSearchParams({ i: id }), n = (x) => String(+x.toPrecision(10));
  for (const [k, c] of Object.entries(campos)) {
    if (c.si && !c.si(v)) continue;
    p.set("_" + k, c.tipo === "numero" ? n(v[k]) : c.tipo === "tabla" ? v[k].map((f) => c.columnas.map((q) => n(f[q.k])).join("x")).join("_") : c.tipo === "casilla" ? (v[k] ? "1" : "0") : String(c.lista.indexOf(v[k])));
  }
  return p.toString();
}
export function decodificar(id, campos, consulta) {
  const p = new URLSearchParams(consulta), t = iniciales(campos);
  if (p.get("i") !== id) return null;
  for (const [k, c] of Object.entries(campos)) {
    const s = p.get("_" + k); if (s == null) continue;
    if (c.tipo === "numero") t[k] = s.slice(0, 20).replace(".", ",");
    else if (c.tipo === "tabla") t[k] = s.split("_").slice(0, c.max).map((f) => { const q = f.split("x"); return c.columnas.map((_, j) => (q[j] ?? "").slice(0, 20).replace(".", ",")); });
    else if (c.tipo === "casilla") t[k] = s === "1";
    else if (c.lista[+s] !== undefined) t[k] = c.lista[+s];
  }
  return t;
}
export const csv = (filas) => "\ufeff" + filas.map((f) => f.map((x) => /[;"\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(";")).join("\r\n");

// ---------- Interfaz ----------
const el = (t, a = {}, ...h) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k in e && k !== "list" ? (e[k] = v) : e.setAttribute(k, v); e.append(...h); return e; };
const limpio = (e) => (e.innerText ?? e.textContent).replace(/\s+/g, " ").trim();
function guardar(blob, nombre) { const a = el("a", { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

async function descargarGrafico(caja, id) {
  const svgs = [...caja.querySelectorAll("svg.lienzo")], E = 2, imgs = [];
  for (const s of svgs) {
    const { width: w, height: h } = s.viewBox.baseVal, c = s.cloneNode(true); c.setAttribute("width", w * E); c.setAttribute("height", h * E); c.removeAttribute("style");
    const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await im.decode(); imgs.push([im, w * E, h * E]);
  }
  const lienzo = el("canvas", { width: Math.max(...imgs.map((i) => i[1])), height: imgs.reduce((s, i) => s + i[2], 0) }), x = lienzo.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, lienzo.width, lienzo.height); let y = 0;
  for (const [im, w, h] of imgs) { x.drawImage(im, (lienzo.width - w) / 2, y, w, h); y += h; }
  guardar(await new Promise((r) => lienzo.toBlob(r, "image/png")), id + ".png");
}
function descargarDatos(caja, raiz, id, campos, v, visibles) {
  const f = [[limpio(caja.querySelector(".interactivo-titulo") ?? caja).slice(0, 120)], [], ["Datos"]];
  for (const k of visibles) { const c = campos[k];
    if (c.tipo === "tabla") { f.push(c.columnas.map((q) => q.label)); for (const r of v[k]) f.push(c.columnas.map((q) => num(r[q.k]))); }
    else f.push([rotulo(c, v), c.tipo === "numero" ? num(v[k]) : c.tipo === "casilla" ? (v[k] ? "sí" : "no") : v[k]]); }
  f.push([], ["Resultados"]);
  for (const e of caja.querySelectorAll("table.tabla-res tr, p")) if (!raiz.contains(e) && !e.closest("details, .interactivo-titulo") && !e.querySelector("small") && limpio(e)) f.push(e.tagName === "TR" ? [...e.cells].map(limpio) : [limpio(e)]);
  guardar(new Blob([csv(f)], { type: "text/csv;charset=utf-8" }), id + ".csv");
}
const rotulo = (c, v) => typeof c.label === "function" ? c.label(v) : c.label ?? "";

export function panel(id, campos, { validar, sinGrafico = false, ejemplos } = {}) {
  const raiz = el("div", { className: "panel-controles", id: "i-" + id }), rejilla = el("div", { className: "rejilla-controles" }), aviso = el("p", { className: "aviso-panel" });
  aviso.setAttribute("role", "status"); raiz.append(rejilla);
  const enlace = typeof location === "undefined" ? null : decodificar(id, campos, location.search);
  let textos = enlace ?? iniciales(campos), r, espera; const vista = {};

  for (const [k, c] of Object.entries(campos)) {
    const eid = `i-${id}-${k}`, err = el("span", { className: "error-campo", id: eid + "-e" }), fila = el("div", { className: "campo campo-" + c.tipo });
    let rot, poner; const cambia = (x) => { textos[k] = x; revisar(); };
    if (c.tipo === "numero") {
      const t = el("input", { type: "text", id: eid, autocomplete: "off" }); t.setAttribute("inputmode", c.min < 0 ? "text" : "decimal"); t.setAttribute("aria-describedby", eid + "-e");
      const d = c.desliza ? el("input", { type: "range", min: c.min, max: c.max, step: c.step }) : null;
      t.oninput = () => { const x = leerNumero(t.value); if (d && Number.isFinite(x)) d.value = x; cambia(t.value); };
      if (d) d.oninput = () => { t.value = num(+(+d.value).toPrecision(10)); cambia(t.value); };
      poner = (x) => { t.value = x; if (d) d.value = leerNumero(x); }; rot = el("label", { htmlFor: eid, id: eid + "-l" }); d?.setAttribute("aria-labelledby", eid + "-l");
      fila.append(rot, el("span", { className: "entrada" }, t, ...(d ? [d] : [])), err); vista[k] = { fila, err, rot, poner, marca: (m) => t.setAttribute("aria-invalid", m), d };
    } else if (c.tipo === "opcion") {
      const rs = c.lista.map((o, i) => { const q = el("input", { type: "radio", name: eid, id: `${eid}-${i}` }); q.onchange = () => cambia(o); return q; });
      rot = el("span", { id: eid + "-r" }); const g = el("span", { className: "entrada" }, ...rs.map((q, i) => el("label", {}, q, " " + c.lista[i]))); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-labelledby", eid + "-r");
      poner = (x) => rs.forEach((q, i) => (q.checked = c.lista[i] === x)); fila.append(rot, g); vista[k] = { fila, rot, poner };
    } else if (c.tipo === "lista") {
      const s = el("select", { id: eid }, ...c.lista.map((o) => el("option", { value: o, textContent: o }))); s.onchange = () => cambia(s.value);
      rot = el("label", { htmlFor: eid }); poner = (x) => (s.value = x); fila.append(rot, el("span", { className: "entrada" }, s)); vista[k] = { fila, rot, poner };
    } else if (c.tipo === "casilla") {
      const q = el("input", { type: "checkbox", id: eid }); q.onchange = () => cambia(q.checked);
      rot = el("label", { htmlFor: eid }); poner = (x) => (q.checked = x); fila.append(rot, el("span", { className: "entrada" }, q)); vista[k] = { fila, rot, poner };
    } else {
      const cuerpo = el("tbody"), mas = el("button", { type: "button", className: "btn btn-sm btn-outline-primary", textContent: "Añadir fila" }); rot = el("span");
      const pinta = () => { mas.disabled = textos[k].length >= c.max;
        cuerpo.replaceChildren(...textos[k].map((f, i) => { const quita = el("button", { type: "button", className: "quitar", textContent: "×", disabled: textos[k].length <= c.min }); quita.setAttribute("aria-label", `Quitar la fila ${i + 1}`); quita.onclick = () => { textos[k].splice(i, 1); pinta(); revisar(); };
          return el("tr", {}, el("th", { scope: "row", textContent: i + 1 }), ...f.map((x, j) => { const t = el("input", { type: "text", value: x, autocomplete: "off" }); t.setAttribute("inputmode", c.columnas[j].min < 0 ? "text" : "decimal"); t.setAttribute("aria-label", `${c.columnas[j].label}, fila ${i + 1}`); t.oninput = () => { textos[k][i][j] = t.value; revisar(); }; return el("td", {}, t); }), el("td", {}, quita)); })); };
      mas.onclick = () => { textos[k].push(c.columnas.map(() => "")); pinta(); cuerpo.lastElementChild.querySelector("input").focus(); revisar(); };
      poner = () => pinta(); fila.append(rot, el("table", { className: "tabla-datos" }, el("thead", {}, el("tr", {}, el("th"), ...c.columnas.map((q) => el("th", { scope: "col", textContent: q.label })), el("th")))  , cuerpo), mas, err); vista[k] = { fila, err, rot, poner };
    }
    rejilla.append(fila);
  }

  const caja = () => raiz.closest(".interactivo");
  function mostrarErrores() {
    for (const [k, w] of Object.entries(vista)) if (w.err) { w.err.textContent = r.errores[k] ?? ""; w.marca?.(!!r.errores[k]); }
    aviso.textContent = r.ok ? "" : r.general ?? "Corrige los datos marcados para ver el resultado.";
    aviso.classList.toggle("mal", !r.ok); caja()?.classList.toggle("invalido", !r.ok);
    for (const b of botones) if (b.requiere) b.disabled = !r.ok;
  }
  function revisar(callado) {
    r = evaluar(campos, textos, validar); clearTimeout(espera);
    for (const [k, w] of Object.entries(vista)) { w.fila.hidden = !r.visibles.has(k); w.rot.textContent = rotulo(campos[k], r.v); }
    if (r.ok) { mostrarErrores(); raiz.value = r.v; if (callado !== true) raiz.dispatchEvent(new Event("input", { bubbles: true })); }
    else espera = setTimeout(mostrarErrores, callado === true ? 0 : 450);      // no molestar mientras se escribe
  }
  const poner = () => { for (const [k, w] of Object.entries(vista)) w.poner(textos[k]); };
  const di = (t) => { aviso.textContent = t; aviso.classList.remove("mal"); setTimeout(() => { if (aviso.textContent === t) aviso.textContent = ""; }, 6000); };
  const boton = (t, f, requiere = true) => { const b = el("button", { type: "button", className: "btn btn-sm btn-outline-primary", textContent: t }); b.onclick = f; b.requiere = requiere; return b; };
  const botones = [
    boton("Restablecer", () => { textos = iniciales(campos); poner(); revisar(); }, false),
    boton("Copiar enlace", async () => {
      const u = `${location.origin}${location.pathname}?${codificar(id, campos, r.v)}#i-${id}`;
      try { await navigator.clipboard.writeText(u); di("Enlace copiado: abre este interactivo con los mismos datos."); } catch { window.prompt("Copia este enlace:", u); }
    }),
    ...(sinGrafico ? [] : [boton("Descargar gráfico", () => descargarGrafico(caja(), id).catch(() => di("No se ha podido crear la imagen.")))]),
    boton("Descargar datos", () => descargarDatos(caja(), raiz, id, campos, r.v, r.visibles))
  ];
  if (ejemplos) {                                     // [[nombre, { campo: valor }]…]: rellenan el panel
    const s = el("select", { id: `i-${id}-ej` }, el("option", { value: "", textContent: "Elige uno…" }), ...ejemplos.map(([n], i) => el("option", { value: String(i), textContent: n })));
    s.onchange = () => { if (s.value === "") return; textos = conValores(campos, ejemplos[+s.value][1]); poner(); revisar(); };
    rejilla.prepend(el("div", { className: "campo campo-lista" }, el("label", { htmlFor: s.id, textContent: "Cargar un ejemplo" }), el("span", { className: "entrada" }, s)));
  }
  raiz.append(el("div", { className: "botones-panel" }, ...botones), aviso);
  // los eventos internos no salen: fuera solo se ve el «input» del panel, con datos válidos
  rejilla.addEventListener("input", (e) => e.stopPropagation()); rejilla.addEventListener("change", (e) => e.stopPropagation());

  raiz.value = evaluar(campos, iniciales(campos), validar).v; poner(); revisar(true);
  if (enlace) {                                       // llegar al interactivo aunque la página siga creciendo al cargar
    let quieto = false; const para = () => (quieto = true); for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, para, { once: true, passive: true });
    for (const t of [100, 800, 2000, 4000]) setTimeout(() => { if (!quieto) (caja() ?? raiz).scrollIntoView({ block: "start" }); }, t);
  }
  return raiz;
}
