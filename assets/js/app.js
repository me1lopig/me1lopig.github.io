/* Germán López Pineda — lógica de la web (sin dependencias) */
(function () {
  'use strict';

  const USUARIO_GITHUB = 'me1lopig';

  /* ---------- Utilidades ---------- */

  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));

  function escapar(texto) {
    return String(texto ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function urlSegura(url) {
    if (!url || !String(url).trim()) return '';
    try {
      const u = new URL(url, location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch { return ''; }
  }

  function normalizar(texto) {
    return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  const formatoFecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  function fecha(iso) {
    const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? '' : formatoFecha.format(d);
  }

  async function cargarJSON(ruta) {
    const r = await fetch(ruta, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`No se pudo cargar ${ruta} (${r.status})`);
    return r.json();
  }

  const ICONO_GITHUB = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
  const ICONO_EXTERNO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  /* ---------- Navegación ---------- */

  function iniciarNavegacion() {
    const boton = $('.boton-menu');
    const nav = $('#nav-principal');
    if (boton && nav) {
      boton.addEventListener('click', () => {
        const abierto = nav.classList.toggle('abierto');
        boton.setAttribute('aria-expanded', String(abierto));
      });
      $$('a', nav).forEach(a => a.addEventListener('click', () => {
        nav.classList.remove('abierto');
        boton.setAttribute('aria-expanded', 'false');
      }));
    }

    const seccion = document.body.dataset.seccion;
    if (seccion) {
      const enlace = $(`.nav a[data-seccion="${seccion}"]`);
      if (enlace) enlace.setAttribute('aria-current', 'page');
    }

    $$('[data-anio]').forEach(el => { el.textContent = new Date().getFullYear(); });
  }

  function animarAlAparecer(raiz = document) {
    const elementos = $$('.aparecer:not(.visible)', raiz);
    if (!('IntersectionObserver' in window)) { elementos.forEach(e => e.classList.add('visible')); return; }
    const obs = new IntersectionObserver(entradas => {
      entradas.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    elementos.forEach(e => obs.observe(e));
  }

  /* ---------- Proyectos (datos propios) ---------- */

  function tarjetaProyecto(p) {
    const repo = urlSegura(p.repo);
    const demo = urlSegura(p.demo);
    const chips = (p.tecnologias || []).map(t => `<li class="chip">${escapar(t)}</li>`).join('');
    return `
      <article class="proyecto aparecer" data-demo="${demo ? 'true' : 'false'}" data-categoria="${escapar(p.categoria)}">
        <span class="proyecto-banda" aria-hidden="true"></span>
        <div class="proyecto-categoria">${escapar(p.categoria)}</div>
        <div class="proyecto-cabecera">
          <h3>${escapar(p.nombre)}</h3>
          ${demo ? `<span class="insignia-demo">${p.texto_demo ? 'En línea' : 'Demo'}</span>` : ''}
        </div>
        <p>${escapar(p.descripcion)}</p>
        <ul class="lista-marcas" aria-label="Tecnologías">${chips}</ul>
        <div class="proyecto-enlaces">
          ${demo ? `<a class="boton boton-primario boton-pequeno" href="${escapar(demo)}" target="_blank" rel="noopener">${escapar(p.texto_demo || 'Abrir la app')} ${ICONO_EXTERNO}</a>` : ''}
          ${repo ? `<a class="boton boton-secundario boton-pequeno" href="${escapar(repo)}" target="_blank" rel="noopener">${ICONO_GITHUB} Código</a>` : ''}
        </div>
      </article>`;
  }

  async function iniciarProyectos() {
    const contenedor = $('[data-proyectos]');
    if (!contenedor) return;
    const soloDestacados = contenedor.dataset.proyectos === 'destacados';

    let proyectos;
    try {
      proyectos = await cargarJSON('/data/proyectos.json');
    } catch (e) {
      console.error(e);
      contenedor.innerHTML = '<div class="estado">No se pudieron cargar los proyectos.</div>';
      return;
    }

    const lista = soloDestacados ? proyectos.filter(p => p.destacado) : proyectos;

    const pintar = (filtroCategoria = '') => {
      const visibles = filtroCategoria ? lista.filter(p => p.categoria === filtroCategoria) : lista;
      contenedor.innerHTML = visibles.map(tarjetaProyecto).join('') || '<div class="estado">No hay proyectos en esta categoría.</div>';
      animarAlAparecer(contenedor);
    };
    pintar();

    const filtros = $('[data-filtros-proyectos]');
    if (filtros) {
      const categorias = [...new Set(lista.map(p => p.categoria))];
      filtros.innerHTML = ['Todos', ...categorias].map((c, i) =>
        `<button type="button" class="filtro-chip" data-categoria="${i ? escapar(c) : ''}" aria-pressed="${i === 0}">${escapar(c)}</button>`
      ).join('');
      filtros.addEventListener('click', ev => {
        const b = ev.target.closest('.filtro-chip');
        if (!b) return;
        $$('.filtro-chip', filtros).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        pintar(b.dataset.categoria);
      });
    }

    $$('[data-numero-proyectos]').forEach(el => { el.textContent = proyectos.length; });
    $$('[data-numero-demos]').forEach(el => { el.textContent = proyectos.filter(p => p.demo).length; });
  }

  /* ---------- Repositorios (API de GitHub) ---------- */

  async function iniciarRepos() {
    const contenedor = $('[data-repos]');
    if (!contenedor) return;
    const buscador = $('#buscar-repo');
    const selLenguaje = $('#filtro-lenguaje');
    const selOrden = $('#orden-repo');
    const contador = $('#contador-repos');

    contenedor.innerHTML = '<div class="estado">Cargando repositorios desde GitHub…</div>';

    let repos = [];
    try {
      const cache = sessionStorage.getItem('repos-cache');
      if (cache) {
        const { t, datos } = JSON.parse(cache);
        if (Date.now() - t < 10 * 60 * 1000) repos = datos;
      }
    } catch { /* almacenamiento no disponible */ }

    if (!repos.length) {
      try {
        let pagina = 1;
        while (pagina <= 5) {
          const r = await fetch(`https://api.github.com/users/${USUARIO_GITHUB}/repos?per_page=100&page=${pagina}&sort=updated`, {
            headers: { Accept: 'application/vnd.github+json' }
          });
          if (!r.ok) throw new Error(r.status === 403 ? 'Límite de peticiones de GitHub alcanzado' : `GitHub respondió ${r.status}`);
          const lote = await r.json();
          repos = repos.concat(lote);
          if (lote.length < 100) break;
          pagina++;
        }
        repos = repos
          .filter(r => !r.fork || r.name === 'calfem-python_ITQ')
          .filter(r => r.name !== `${USUARIO_GITHUB}.github.io`)
          .map(r => ({
            nombre: r.name, descripcion: r.description, url: r.html_url, web: r.homepage,
            lenguaje: r.language, estrellas: r.stargazers_count, actualizado: r.pushed_at || r.updated_at
          }));
        try { sessionStorage.setItem('repos-cache', JSON.stringify({ t: Date.now(), datos: repos })); } catch { /* sin caché */ }
      } catch (e) {
        console.error(e);
        contenedor.innerHTML = `<div class="estado">No se pudieron cargar los repositorios (${escapar(e.message)}). Puedes verlos directamente en <a href="https://github.com/${USUARIO_GITHUB}?tab=repositories" target="_blank" rel="noopener">GitHub</a>.</div>`;
        return;
      }
    }

    const lenguajes = [...new Set(repos.map(r => r.lenguaje).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    if (selLenguaje) {
      selLenguaje.innerHTML = '<option value="">Todos los lenguajes</option>' +
        lenguajes.map(l => `<option value="${escapar(l)}">${escapar(l)}</option>`).join('');
    }

    const pintar = () => {
      const q = normalizar(buscador ? buscador.value.trim() : '');
      const lenguaje = selLenguaje ? selLenguaje.value : '';
      const orden = selOrden ? selOrden.value : 'actualizado';

      let lista = repos.filter(r =>
        (!q || normalizar(`${r.nombre} ${r.descripcion}`).includes(q)) &&
        (!lenguaje || r.lenguaje === lenguaje)
      );
      lista = lista.slice().sort((a, b) => {
        if (orden === 'nombre') return a.nombre.localeCompare(b.nombre, 'es');
        if (orden === 'estrellas') return (b.estrellas - a.estrellas) || (new Date(b.actualizado) - new Date(a.actualizado));
        return new Date(b.actualizado) - new Date(a.actualizado);
      });

      if (contador) contador.textContent = `${lista.length} de ${repos.length} repositorios`;

      contenedor.innerHTML = lista.length ? lista.map(r => `
        <a class="repo" href="${escapar(urlSegura(r.url))}" target="_blank" rel="noopener">
          <strong>${escapar(r.nombre)}</strong>
          <p>${escapar(r.descripcion || 'Sin descripción.')}</p>
          <span class="repo-meta">
            ${r.lenguaje ? `<span><span class="punto-lenguaje" aria-hidden="true"></span>${escapar(r.lenguaje)}</span>` : ''}
            ${r.estrellas ? `<span>★ ${r.estrellas}</span>` : ''}
            <span>Actualizado ${escapar(fecha(r.actualizado))}</span>
          </span>
        </a>`).join('') : '<div class="estado">Ningún repositorio coincide con la búsqueda.</div>';
    };

    [buscador, selLenguaje, selOrden].forEach(el => el && el.addEventListener(el === buscador ? 'input' : 'change', pintar));
    pintar();
  }

  /* ---------- Blog ---------- */

  function tarjetaArticulo(a) {
    const etiquetas = (a.etiquetas || []).map(t => `<li class="chip chip-verde">${escapar(t)}</li>`).join('');
    return `
      <a class="articulo-tarjeta aparecer" href="/blog/articulo.html?a=${encodeURIComponent(a.slug)}">
        <time class="articulo-fecha" datetime="${escapar(a.fecha)}">${escapar(fecha(a.fecha))}</time>
        <div>
          <h3>${escapar(a.titulo)}</h3>
          <p>${escapar(a.resumen)}</p>
          <ul class="lista-marcas" aria-label="Etiquetas">${etiquetas}</ul>
        </div>
      </a>`;
  }

  async function iniciarListaBlog() {
    const contenedor = $('[data-articulos]');
    if (!contenedor) return;
    const limite = Number(contenedor.dataset.articulos) || Infinity;
    try {
      const articulos = (await cargarJSON('/blog/articulos.json'))
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .slice(0, limite);
      contenedor.innerHTML = articulos.length
        ? articulos.map(tarjetaArticulo).join('')
        : '<div class="estado">Todavía no hay artículos publicados.</div>';
      animarAlAparecer(contenedor);
    } catch (e) {
      console.error(e);
      contenedor.innerHTML = '<div class="estado">No se pudieron cargar los artículos.</div>';
    }
  }

  async function iniciarArticulo() {
    const destino = $('[data-articulo]');
    if (!destino) return;
    const slug = new URLSearchParams(location.search).get('a') || '';
    const titulo = $('#articulo-titulo');
    const meta = $('#articulo-meta');

    const noEncontrado = () => {
      titulo.textContent = 'Artículo no encontrado';
      destino.innerHTML = '<p>El artículo que buscas no existe o ha cambiado de dirección.</p>';
    };

    if (!/^[a-z0-9-]+$/.test(slug)) return noEncontrado();

    try {
      const articulos = await cargarJSON('/blog/articulos.json');
      const info = articulos.find(a => a.slug === slug);
      if (!info) return noEncontrado();

      document.title = `${info.titulo} · Germán López Pineda`;
      const descripcion = $('meta[name="description"]');
      if (descripcion) descripcion.setAttribute('content', info.resumen);
      titulo.textContent = info.titulo;
      meta.innerHTML = `<time datetime="${escapar(info.fecha)}">${escapar(fecha(info.fecha))}</time>` +
        (info.etiquetas || []).map(t => `<span class="chip chip-verde">${escapar(t)}</span>`).join('');

      const r = await fetch(`/blog/posts/${slug}.md`, { cache: 'no-cache' });
      if (!r.ok) return noEncontrado();
      const markdown = await r.text();

      if (window.marked && window.DOMPurify) {
        destino.innerHTML = window.DOMPurify.sanitize(window.marked.parse(markdown));
      } else {
        destino.innerHTML = `<pre>${escapar(markdown)}</pre>`;
      }
      $$('a[href^="http"]', destino).forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
    } catch (e) {
      console.error(e);
      noEncontrado();
    }
  }

  /* ---------- Investigación ---------- */

  async function iniciarInvestigacion() {
    const pubs = $('[data-publicaciones]');
    const charlas = $('[data-charlas]');
    if (!pubs && !charlas) return;
    let datos;
    try { datos = await cargarJSON('/data/investigacion.json'); }
    catch (e) { console.error(e); return; }

    if (pubs && datos.publicaciones && datos.publicaciones.length) {
      pubs.innerHTML = datos.publicaciones.map(p => {
        const enlace = urlSegura(p.doi || p.url || '');
        return `
          <article class="publicacion">
            <h3>${enlace ? `<a href="${escapar(enlace)}" target="_blank" rel="noopener">${escapar(p.titulo)}</a>` : escapar(p.titulo)}</h3>
            <div class="publicacion-meta">${escapar(p.autores)} · <em>${escapar(p.medio)}</em> · ${escapar(p.anio)}</div>
            ${p.resumen ? `<p>${escapar(p.resumen)}</p>` : ''}
          </article>`;
      }).join('');
      $('#bloque-publicaciones')?.classList.remove('oculto');
    }

    if (charlas && datos.charlas && datos.charlas.length) {
      charlas.innerHTML = datos.charlas.map(c => {
        const enlace = urlSegura(c.enlace || '');
        return `
          <article class="publicacion">
            <h3>${enlace ? `<a href="${escapar(enlace)}" target="_blank" rel="noopener">${escapar(c.titulo)}</a>` : escapar(c.titulo)}</h3>
            <div class="publicacion-meta">${escapar(c.evento)} · ${escapar(fecha(c.fecha || ''))}</div>
          </article>`;
      }).join('');
      $('#bloque-charlas')?.classList.remove('oculto');
    }
  }

  /* ---------- Arranque ---------- */

  document.addEventListener('DOMContentLoaded', () => {
    iniciarNavegacion();
    animarAlAparecer();
    iniciarProyectos();
    iniciarRepos();
    iniciarListaBlog();
    iniciarArticulo();
    iniciarInvestigacion();
  });
})();
