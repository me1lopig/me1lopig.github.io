/* Filtros del directorio de repositorios (sin dependencias) */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const normalizar = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const buscar = $('#buscar');
  const filtroCat = $('#filtro-cat');
  const filtroLeng = $('#filtro-leng');
  const orden = $('#orden');
  const ocultarForks = $('#ocultar-forks');
  const resultado = $('#resultado');
  const vacio = $('#vacio');
  const contAreas = $('#areas-directorio');
  const listaPlana = $('#lista-plana');
  const losetas = $$('.loseta');

  const tarjetas = $$('#areas-directorio .tarjeta');
  const total = tarjetas.length;
  // Posición original de cada tarjeta, para devolverla a su área
  const origen = new Map(tarjetas.map(t => [t, t.parentElement]));
  const texto = new Map(tarjetas.map(t => [t, normalizar(t.dataset.texto)]));

  function aplicar() {
    const q = normalizar(buscar.value.trim()).split(/\s+/).filter(Boolean);
    const cat = filtroCat.value;
    const leng = filtroLeng.value;
    const sinForks = ocultarForks.checked;
    const modo = orden.value;

    let visibles = 0;
    tarjetas.forEach(t => {
      const ok = (!cat || t.dataset.cat === cat) &&
        (!leng || t.dataset.leng.split('|').includes(leng)) &&
        (!sinForks || t.dataset.fork !== 'true') &&
        q.every(p => texto.get(t).includes(p));
      t.hidden = !ok;
      if (ok) visibles++;
    });

    if (modo === 'area') {
      tarjetas.forEach(t => { if (t.parentElement !== origen.get(t)) origen.get(t).appendChild(t); });
      // Restaurar el orden original dentro de cada área
      $$('#areas-directorio .area').forEach(area => {
        const rej = area.querySelector('.rejilla');
        tarjetas.filter(t => origen.get(t) === rej).forEach(t => rej.appendChild(t));
        const n = tarjetas.filter(t => origen.get(t) === rej && !t.hidden).length;
        area.hidden = n === 0;
        const cuenta = area.querySelector('.area-cuenta');
        if (cuenta) cuenta.textContent = n;
      });
      contAreas.classList.remove('oculto');
      listaPlana.classList.add('oculto');
    } else {
      const ordenadas = tarjetas.slice().sort((a, b) => modo === 'nombre'
        ? a.dataset.nombre.localeCompare(b.dataset.nombre, 'es')
        : b.dataset.fecha.localeCompare(a.dataset.fecha));
      ordenadas.forEach(t => listaPlana.appendChild(t));
      contAreas.classList.add('oculto');
      listaPlana.classList.remove('oculto');
    }

    losetas.forEach(l => l.setAttribute('aria-pressed', String(l.dataset.filtroCat === cat)));
    resultado.textContent = visibles === total ? `${total} repositorios` : `${visibles} de ${total} repositorios`;
    vacio.hidden = visibles !== 0;
  }

  losetas.forEach(l => l.addEventListener('click', () => {
    filtroCat.value = filtroCat.value === l.dataset.filtroCat ? '' : l.dataset.filtroCat;
    aplicar();
    $('#directorio').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));

  $('#limpiar').addEventListener('click', () => {
    buscar.value = ''; filtroCat.value = ''; filtroLeng.value = ''; ocultarForks.checked = false;
    aplicar(); buscar.focus();
  });

  let espera;
  buscar.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(aplicar, 120); });
  [filtroCat, filtroLeng, orden, ocultarForks].forEach(el => el.addEventListener('change', aplicar));

  // Permite enlazar a un área: /#area-geotecnia
  if (location.hash.startsWith('#area-')) {
    const id = location.hash.slice(6);
    if ([...filtroCat.options].some(o => o.value === id)) { filtroCat.value = id; }
  }
  aplicar();
})();
