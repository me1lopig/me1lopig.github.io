// Piezas comunes a todos los temas: plegables, test de autoevaluación con marcador
// y utilidades de dibujo en SVG. Sin dependencias.

// Plegable <details> con resumen y contenido (admite nodos, p. ej. los de KaTeX)
export function plegable(titulo, ...nodos) {
  const d = document.createElement("details");
  d.className = "resolucion";
  const sm = document.createElement("summary");
  sm.textContent = titulo;
  d.append(sm, ...nodos);
  return d;
}

// Test de autoevaluación. Uso en un tema:
//   test = crearTest(6)
//   test.pregunta(1, "enunciado", ["a", "b"], 0, "explicación")
//   test.marcador()
// Se puntúa el PRIMER intento de cada pregunta.
export function crearTest(total) {
  const respuestas = new Map();
  const oyentes = new Set();
  const avisar = () => oyentes.forEach((f) => f());
  const nombre = "t" + Math.random().toString(36).slice(2, 8);

  function pregunta(numero, enunciado, opciones, correcta, explicacion) {
    const id = `${nombre}-p${numero}`;
    const caja = document.createElement("div");
    caja.className = "pregunta-test";
    const op = opciones.map((o, i) =>
      `<div class="form-check"><input class="form-check-input" type="radio" name="${id}" id="${id}-${i}" value="${i}">
       <label class="form-check-label" for="${id}-${i}">${o}</label></div>`).join("");
    caja.innerHTML = `<p><b>${numero}.</b> ${enunciado}</p>${op}<p class="fb" style="margin:.5rem 0 0"></p>`;
    const fb = caja.querySelector(".fb");
    caja.addEventListener("change", (e) => {
      const acierto = +e.target.value === correcta;
      if (!respuestas.has(numero)) respuestas.set(numero, acierto);
      fb.innerHTML = acierto
        ? `<span class="ok">✔ Correcto.</span> ${explicacion}`
        : `<span class="ko">✘ No es correcto.</span> Vuelve a intentarlo (para la puntuación cuenta el primer intento).`;
      avisar();
    });
    return caja;
  }

  function marcador() {
    const caja = document.createElement("div");
    caja.className = "marcador-test";
    caja.innerHTML = `<div><span class="puntos"></span> <span class="detalle"></span></div>
      <button class="btn btn-outline-primary btn-sm" type="button">Reiniciar test</button>`;
    const puntos = caja.querySelector(".puntos"), detalle = caja.querySelector(".detalle");
    const actualizar = () => {
      const aciertos = [...respuestas.values()].filter(Boolean).length;
      puntos.textContent = `${aciertos} / ${total}`;
      detalle.textContent = respuestas.size === 0
        ? "Responde las preguntas para ver tu puntuación."
        : respuestas.size < total
          ? `${respuestas.size} de ${total} respondidas (cuenta el primer intento).`
          : aciertos === total ? "¡Todas bien a la primera!"
          : aciertos >= total / 2 ? "Test completado. Repasa las que fallaste."
          : "Test completado. Conviene repasar el tema antes de seguir.";
    };
    caja.querySelector("button").onclick = () => {
      respuestas.clear();
      document.querySelectorAll(`.pregunta-test input[name^="${nombre}-"]`).forEach((i) => (i.checked = false));
      document.querySelectorAll(".pregunta-test").forEach((p) => {
        if (p.querySelector(`input[name^="${nombre}-"]`)) p.querySelector(".fb").innerHTML = "";
      });
      actualizar();
    };
    oyentes.add(actualizar);
    actualizar();
    return caja;
  }

  return { pregunta, marcador };
}

// Botón que funciona como «viewof»: su valor cuenta las pulsaciones
export function botonContador(texto, clase = "btn btn-primary") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = clase;
  b.textContent = texto;
  b.value = 0;
  b.onclick = () => { b.value += 1; b.dispatchEvent(new Event("input", { bubbles: true })); };
  return b;
}

// Contenedor SVG a partir de una cadena (las flechas se dibujan con marcadores)
export function svgDesdeTexto(texto, clase = "lienzo") {
  const div = document.createElement("div");
  div.style.cssText = "display:flex;justify-content:center";
  div.innerHTML = texto.replace("<svg ", `<svg class="${clase}" `);
  return div;
}

export const marcadorFlecha = (color, id) =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`;
