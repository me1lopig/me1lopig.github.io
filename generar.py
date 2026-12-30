#!/usr/bin/env python3
"""Genera la web del directorio a partir de repos.json.

repos.json es la única fuente de datos. Este script escribe:

- index.html   directorio de repositorios (fichas, recuentos, filtros y sitios)
- 404.html     página de error
- sitemap.xml  todas las páginas index.html del repositorio y los temas de APUNTES_CON_TEMAS

Uso:
    python3 generar.py               # regenera los tres ficheros
    python3 generar.py --comprobar   # falla si alguno no coincide con repos.json
    python3 generar.py --actualizar  # sincroniza antes repos.json con GitHub

Solo usa la biblioteca estándar de Python.
"""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import subprocess
import sys
import urllib.request
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
DATOS = RAIZ / "repos.json"
USUARIO = "me1lopig"
DOMINIO = "https://me1lopig.github.io"
AUTOR = "Germán López Pineda"

MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

# Colores de lenguaje (los de GitHub Linguist)
COLORES = {
    "Python": "#3572A5", "C++": "#f34b7d", "Jupyter": "#DA5B0B", "HTML": "#e34c26",
    "CSS": "#563d7c", "R": "#198CE7", "JavaScript": "#e0c341", "MATLAB": "#e16737",
    "Mathematica": "#dd1100", "Java": "#b07219", "C#": "#178600", "Excel": "#217346",
    "Julia": "#a270ba", "TypeScript": "#3178c6", "C": "#555555", "Shell": "#89e051",
    "TeX": "#3D6117", "Fortran": "#4d41b1",
}
COLOR_POR_DEFECTO = "#8b8b8b"

# Nombres de lenguaje de la API de GitHub que se muestran de otra forma
ALIAS_LENGUAJES = {"Jupyter Notebook": "Jupyter"}

# ---------------------------------------------------------------------------
# Iconos: se definen una vez en un <svg> oculto y se reutilizan con <use>
# ---------------------------------------------------------------------------

TRAZO = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'
ICONOS_FIJOS = {
    "gh": ('viewBox="0 0 16 16" fill="currentColor"',
           '<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>'),
    "flecha": (f'viewBox="0 0 24 24" {TRAZO} stroke-width="2.2"', '<path d="M7 17 17 7M8 7h9v9"/>'),
    "buscar": ('viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"',
               '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
}
ICONO_AREA_POR_DEFECTO = '<rect x="4" y="4" width="16" height="16" rx="3"/>'


class Iconos:
    """Recoge los iconos usados en una página y genera su sprite."""

    def __init__(self, areas: list[dict]):
        self.def_ = dict(ICONOS_FIJOS)
        for a in areas:
            self.def_["a-" + a["id"]] = (f'viewBox="0 0 24 24" {TRAZO} stroke-width="1.8"',
                                         a.get("icono") or ICONO_AREA_POR_DEFECTO)
        self.usados: list[str] = []

    def __call__(self, nombre: str, tam: int) -> str:
        if nombre not in self.usados:
            self.usados.append(nombre)
        return f'<svg class="icono" width="{tam}" height="{tam}" aria-hidden="true"><use href="#i-{nombre}"/></svg>'

    def sprite(self) -> str:
        simbolos = "".join(f'<symbol id="i-{n}" {self.def_[n][0]}>{self.def_[n][1]}</symbol>' for n in self.usados)
        return f'<svg class="sprite" aria-hidden="true">{simbolos}</svg>'


# ---------------------------------------------------------------------------
# Datos
# ---------------------------------------------------------------------------

def cargar(ruta: Path = DATOS) -> dict:
    return json.loads(ruta.read_text(encoding="utf-8"))


def guardar(datos: dict, ruta: Path = DATOS) -> None:
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def validar(datos: dict) -> list[str]:
    """Devuelve una lista de errores de coherencia en repos.json."""
    errores = []
    ids = {a["id"] for a in datos["areas"]}
    nombres = Counter(r["nombre"].lower() for r in datos["repositorios"])
    for n, k in nombres.items():
        if k > 1:
            errores.append(f"Repositorio duplicado: {n}")
    for r in datos["repositorios"]:
        for campo in ("nombre", "cat", "desc", "fecha", "url", "lenguajes", "demos", "destacado", "fork"):
            if campo not in r:
                errores.append(f"{r.get('nombre', '?')}: falta el campo «{campo}»")
        if r.get("cat") not in ids:
            errores.append(f"{r.get('nombre', '?')}: área desconocida «{r.get('cat')}»")
        try:
            dt.date.fromisoformat(r.get("fecha", ""))
        except ValueError:
            errores.append(f"{r.get('nombre', '?')}: fecha no válida «{r.get('fecha')}»")
    excluidos = {e.lower() for e in datos.get("excluidos", [])}
    for r in datos["repositorios"]:
        if r["nombre"].lower() in excluidos:
            errores.append(f"{r['nombre']}: está a la vez en repositorios y en excluidos")
    return errores


def ordenar_area(repos: list[dict]) -> list[dict]:
    """Destacados primero, luego los propios y al final los forks,
    estos dos grupos del más reciente al más antiguo."""
    destacados = sorted((r for r in repos if r["destacado"]), key=lambda r: r["fecha"], reverse=True)
    resto = sorted((r for r in repos if not r["destacado"]), key=lambda r: r["fecha"], reverse=True)
    return destacados + [r for r in resto if not r["fork"]] + [r for r in resto if r["fork"]]


def recuento_lenguajes(repos: list[dict]) -> list[tuple[str, int]]:
    c = Counter(l for r in repos for l in r["lenguajes"])
    return sorted(c.items(), key=lambda kv: (-kv[1], kv[0].lower()))


def fecha_corta(iso: str) -> str:
    f = dt.date.fromisoformat(iso)
    return f"{MESES[f.month - 1]} {f.year}"


def e(texto: str) -> str:
    """Escapa texto para HTML (contenido y atributos)."""
    return html.escape(str(texto), quote=True)


# ---------------------------------------------------------------------------
# Piezas comunes
# ---------------------------------------------------------------------------

FUENTES = ('  <link rel="preconnect" href="https://fonts.googleapis.com">\n'
           '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
           '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Sora:wght@500;600;700&display=swap">\n')


def cabecera(ico: Iconos) -> str:
    return f'''  <header class="cabecera">
    <div class="contenedor cabecera-interior">
      <a class="marca" href="/" aria-label="Inicio">
        <span class="marca-logo" aria-hidden="true">GL</span>
        <span class="marca-nombre">{AUTOR}</span>
      </a>
      <nav aria-label="Principal">
        <ul class="nav">
          <li><a href="/#areas">Áreas</a></li>
          <li><a href="/#destacados">Destacados</a></li>
          <li><a href="/#directorio">Directorio</a></li>
          <li><a href="/#sitios">Sitios</a></li>
          <li><a class="nav-gh" href="https://github.com/{USUARIO}" target="_blank" rel="noopener">{ico("gh", 15)}<span>GitHub</span></a></li>
        </ul>
      </nav>
    </div>
  </header>
'''


def pie(ico: Iconos, anio: str) -> str:
    return f'''  <footer class="pie">
    <div class="contenedor pie-interior">
      <p>© {anio} {AUTOR} · Directorio generado a partir de los README de cada repositorio.</p>
      <a href="https://github.com/{USUARIO}" target="_blank" rel="noopener">{ico("gh", 15)} github.com/{USUARIO}</a>
    </div>
  </footer>
'''


def montar(cabeza: str, cuerpo: str, ico: Iconos) -> str:
    """Une <head> y <body>; el sprite se genera al final, cuando ya se conocen los iconos usados."""
    return ("<!DOCTYPE html>\n<html lang=\"es\">\n<head>\n" + cabeza + "</head>\n<body>\n  "
            + ico.sprite() + "\n" + cuerpo + "</body>\n</html>\n")


# ---------------------------------------------------------------------------
# index.html
# ---------------------------------------------------------------------------

def tarjeta(r: dict, area: dict, ico: Iconos, destacada: bool) -> str:
    clase = "tarjeta tarjeta-destacada" if destacada else "tarjeta"
    texto = " ".join([r["nombre"], r["desc"], area["nombre"], *r["lenguajes"]]).lower()
    insignias = ""
    if r["fork"]:
        insignias += '<span class="insignia insignia-fork" title="Repositorio derivado (fork)">Fork</span>'
    if r["demos"]:
        insignias += '<span class="insignia insignia-demo">En línea</span>'
    etiqueta_area = f'<span class="tarjeta-area">{ico("a-" + area["id"], 14)}{e(area["nombre"])}</span>' if destacada else ""
    lenguajes = "".join(
        f'<li class="leng"><span class="punto" style="background:{COLORES.get(l, COLOR_POR_DEFECTO)}"></span>{e(l)}</li>'
        for l in r["lenguajes"])
    demos = "".join(
        f'<a class="enlace enlace-demo" href="{e(url)}" target="_blank" rel="noopener">{e(txt)} {ico("flecha", 14)}</a>'
        for txt, url in r["demos"])
    return f'''          <article class="{clase}" data-cat="{e(r["cat"])}" data-leng="{e("|".join(r["lenguajes"]))}" data-fecha="{e(r["fecha"])}" data-nombre="{e(r["nombre"].lower())}" data-fork="{str(r["fork"]).lower()}" data-texto="{e(texto)}">
            {etiqueta_area}
            <header class="tarjeta-cabecera">
              <h3><a href="{e(r["url"])}" target="_blank" rel="noopener">{e(r["nombre"])}</a></h3>
              <div class="insignias">{insignias}</div>
            </header>
            <p class="tarjeta-desc">{e(r["desc"])}</p>
            <ul class="lenguajes" aria-label="Lenguajes">{lenguajes}</ul>
            <footer class="tarjeta-pie">
              <span class="fecha" title="Última actualización">Actualizado {fecha_corta(r["fecha"])}</span>
              <span class="enlaces">
                {demos}
                <a class="enlace" href="{e(r["url"])}#readme" target="_blank" rel="noopener">{ico("gh", 15)} Código</a>
              </span>
            </footer>
          </article>
'''


def tarjeta_sitio(s: dict, ico: Iconos) -> str:
    ruta = s["ruta"]
    secciones = "".join(f'<li class="leng">{e(x)}</li>' for x in s["secciones"])
    return f'''          <article class="tarjeta tarjeta-destacada tarjeta-sitio">
            <span class="tarjeta-area">Sitio web</span>
            <header class="tarjeta-cabecera">
              <h3><a href="/{ruta}/">{e(s["titulo"])}</a></h3>
              <img class="sitio-imagen" src="/{ruta}/assets/img/favicon.svg" alt="" width="56" height="56" loading="lazy">
            </header>
            <p class="tarjeta-desc">{e(s["desc"])}</p>
            <ul class="lenguajes" aria-label="Secciones">{secciones}</ul>
            <footer class="tarjeta-pie">
              <span class="fecha">me1lopig.github.io/{ruta}/</span>
              <span class="enlaces"><a class="enlace enlace-demo" href="/{ruta}/">Visitar {ico("flecha", 14)}</a></span>
            </footer>
          </article>
'''


def generar_index(datos: dict) -> str:
    ico = Iconos(datos["areas"])
    repos = datos["repositorios"]
    areas = datos["areas"]
    area_de = {a["id"]: a for a in areas}
    por_area = {a["id"]: ordenar_area([r for r in repos if r["cat"] == a["id"]]) for a in areas}
    areas_con_repos = [a for a in areas if por_area[a["id"]]]
    lenguajes = recuento_lenguajes(repos)
    n = len(repos)
    desde = min(r["fecha"] for r in repos)[:4] if repos else str(dt.date.today().year)
    descripcion = (f"Directorio de los {n} repositorios públicos de {AUTOR}: geotecnia, cálculo de estructuras, "
                   "ciencia de datos, desarrollo web y programación, clasificados por área.")

    cabeza = f'''  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{AUTOR} · Repositorios</title>
  <meta name="description" content="{e(descripcion)}">
  <meta name="author" content="{AUTOR}">
  <meta name="theme-color" content="#0c2f24">
  <link rel="canonical" href="{DOMINIO}/">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_ES">
  <meta property="og:title" content="{AUTOR} · Repositorios">
  <meta property="og:description" content="{e(descripcion)}">
  <meta property="og:url" content="{DOMINIO}/">
  <meta property="og:image" content="{DOMINIO}/assets/img/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
{FUENTES}  <link rel="stylesheet" href="/assets/css/style.css">
'''

    losetas = "".join(f'''          <button type="button" class="loseta" data-filtro-cat="{a["id"]}" aria-pressed="false">
            <span class="loseta-icono">{ico("a-" + a["id"], 22)}</span>
            <span class="loseta-texto"><strong>{e(a["nombre"])}</strong><span>{len(por_area[a["id"]])} repositorios</span></span>
          </button>
''' for a in areas_con_repos)

    destacados = "".join(tarjeta(r, area_de[r["cat"]], ico, True) for r in repos if r["destacado"])

    opciones_area = "".join(f'<option value="{a["id"]}">{e(a["nombre"])}</option>' for a in areas_con_repos)
    opciones_leng = "".join(f'<option value="{e(l)}">{e(l)} ({k})</option>' for l, k in lenguajes)

    secciones_area = "".join(f'''      <section class="area" id="area-{a["id"]}" data-area="{a["id"]}" aria-labelledby="titulo-{a["id"]}">
        <header class="area-cabecera">
          <span class="area-icono">{ico("a-" + a["id"], 24)}</span>
          <div>
            <h2 id="titulo-{a["id"]}">{e(a["nombre"])} <span class="area-cuenta" data-cuenta="{a["id"]}">{len(por_area[a["id"]])}</span></h2>
            <p>{e(a["descripcion"])}</p>
          </div>
        </header>
        <div class="rejilla">
{"".join(tarjeta(r, a, ico, False) for r in por_area[a["id"]])}        </div>
      </section>
''' for a in areas_con_repos)

    sitios = "".join(tarjeta_sitio(s, ico) for s in datos.get("sitios", []))
    seccion_sitios = f'''    <section class="seccion seccion-alterna" id="sitios" aria-labelledby="titulo-sitios">
      <div class="contenedor">
        <div class="seccion-cabecera">
          <span class="etiqueta">Sitios</span>
          <h2 id="titulo-sitios">Otros sitios</h2>
          <p>Webs de contenido propio publicadas en este mismo dominio.</p>
        </div>
        <div class="rejilla">
{sitios}        </div>
      </div>
    </section>
''' if sitios else ""

    cuerpo = f'''  <a class="saltar" href="#directorio">Saltar al directorio</a>
{cabecera(ico)}
  <main>
    <section class="hero">
      <div class="contenedor hero-interior">
        <div class="hero-texto">
          <span class="antetitulo">Directorio de repositorios</span>
          <h1>{AUTOR}</h1>
          <p class="hero-lead">Ingeniero geotécnico y desarrollador. Herramientas de cálculo geotécnico y estructural, ciencia de datos, desarrollo web y programación, organizadas por área.</p>
          <div class="hero-acciones">
            <a class="boton boton-primario" href="#directorio">Explorar el directorio</a>
            <a class="boton boton-claro" href="https://github.com/{USUARIO}" target="_blank" rel="noopener">{ico("gh", 15)} Perfil de GitHub</a>
          </div>
        </div>
        <dl class="cifras">
          <div><dt>Repositorios públicos</dt><dd>{n}</dd></div>
          <div><dt>Áreas temáticas</dt><dd>{len(areas_con_repos)}</dd></div>
          <div><dt>Lenguajes</dt><dd>{len(lenguajes)}</dd></div>
          <div><dt>Desde</dt><dd>{desde}</dd></div>
        </dl>
      </div>
    </section>

    <section class="seccion" id="areas" aria-labelledby="titulo-areas">
      <div class="contenedor">
        <div class="seccion-cabecera">
          <span class="etiqueta">Áreas</span>
          <h2 id="titulo-areas">Repositorios por temática</h2>
          <p>Elige un área para filtrar el directorio.</p>
        </div>
        <div class="losetas">
{losetas}        </div>
      </div>
    </section>

    <section class="seccion seccion-alterna" id="destacados" aria-labelledby="titulo-destacados">
      <div class="contenedor">
        <div class="seccion-cabecera">
          <span class="etiqueta">Selección</span>
          <h2 id="titulo-destacados">Proyectos destacados</h2>
          <p>Las herramientas más completas y activas.</p>
        </div>
        <div class="rejilla rejilla-destacados">
{destacados}        </div>
      </div>
    </section>

    <section class="seccion" id="directorio" aria-labelledby="titulo-directorio">
      <div class="contenedor">
        <div class="seccion-cabecera">
          <span class="etiqueta">Directorio</span>
          <h2 id="titulo-directorio">Todos los repositorios</h2>
        </div>

        <div class="barra" role="search">
          <label class="buscador">
            {ico("buscar", 18)}
            <span class="visualmente-oculto">Buscar repositorios</span>
            <input type="search" id="buscar" placeholder="Buscar por nombre, tema o lenguaje…" autocomplete="off">
          </label>
          <label><span class="visualmente-oculto">Área</span>
            <select id="filtro-cat"><option value="">Todas las áreas</option>{opciones_area}</select></label>
          <label><span class="visualmente-oculto">Lenguaje</span>
            <select id="filtro-leng"><option value="">Todos los lenguajes</option>{opciones_leng}</select></label>
          <label><span class="visualmente-oculto">Ordenar</span>
            <select id="orden">
              <option value="area">Orden por área</option>
              <option value="fecha">Más recientes</option>
              <option value="nombre">Nombre (A-Z)</option>
            </select></label>
          <label class="interruptor"><input type="checkbox" id="ocultar-forks"> Ocultar forks</label>
        </div>
        <p class="resultado" id="resultado" aria-live="polite">{n} repositorios</p>
        <div class="vacio" id="vacio" hidden>Ningún repositorio coincide con la búsqueda. <button type="button" class="boton-texto" id="limpiar">Quitar filtros</button></div>

        <div id="areas-directorio">
{secciones_area}        </div>
        <div class="rejilla oculto" id="lista-plana"></div>
      </div>
    </section>
{seccion_sitios}  </main>

{pie(ico, datos['generado'][:4])}  <script src="/assets/js/directorio.js" defer></script>
'''
    return montar(cabeza, cuerpo, ico)


# ---------------------------------------------------------------------------
# 404.html
# ---------------------------------------------------------------------------

def generar_404(datos: dict) -> str:
    ico = Iconos(datos["areas"])
    cabeza = f'''  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Página no encontrada · {AUTOR}</title>
  <meta name="description" content="Página no encontrada.">
  <meta name="robots" content="noindex">
  <meta name="author" content="{AUTOR}">
  <meta name="theme-color" content="#0c2f24">
  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
{FUENTES}  <link rel="stylesheet" href="/assets/css/style.css">
'''
    botones = "".join(f'<a class="boton boton-claro" href="/{s["ruta"]}/">{e(s["titulo"])}</a>' for s in datos.get("sitios", []))
    cuerpo = f'''  <a class="saltar" href="#contenido">Saltar al contenido</a>
{cabecera(ico)}  <main id="contenido">
    <section class="hero hero-error">
      <div class="contenedor">
        <span class="antetitulo">Error 404</span>
        <h1>Esta página no existe</h1>
        <p class="hero-lead">Puede que el enlace esté roto o que la página haya cambiado de sitio.</p>
        <div class="hero-acciones"><a class="boton boton-primario" href="/">Ir al directorio</a>{botones}</div>
      </div>
    </section>
  </main>

{pie(ico, datos['generado'][:4])}'''
    return montar(cabeza, cuerpo, ico)


# ---------------------------------------------------------------------------
# sitemap.xml
# ---------------------------------------------------------------------------

def paginas(raiz: Path = RAIZ) -> list[Path]:
    """Todas las index.html publicables (la portada primero), sin las que solo redirigen."""
    ps = [p for p in raiz.rglob("index.html") if not any(part.startswith(".") for part in p.relative_to(raiz).parts)
          and 'http-equiv="refresh"' not in p.read_text(encoding="utf-8")[:1500]]
    return sorted(ps, key=lambda p: (p.parent != raiz, str(p.relative_to(raiz))))


def ultima_modificacion(ruta: Path) -> str:
    """Fecha del último commit que tocó el fichero; hoy si tiene cambios sin confirmar o no hay historial."""
    hoy = dt.date.today().isoformat()
    try:
        pendiente = subprocess.run(["git", "-C", str(RAIZ), "status", "--porcelain", "--", str(ruta)],
                                   capture_output=True, text=True, check=False)
        if pendiente.stdout.strip():
            return hoy
        r = subprocess.run(["git", "-C", str(RAIZ), "log", "-1", "--format=%cs", "--", str(ruta)],
                           capture_output=True, text=True, check=False)
        return r.stdout.strip() or hoy
    except OSError:
        return hoy


def generar_sitemap(rutas: list[tuple[str, str]]) -> str:
    """rutas: lista de (ruta relativa de la carpeta con barra final o '', fecha ISO)."""
    urls = "".join(f"  <url>\n    <loc>{DOMINIO}/{r}</loc>\n    <lastmod>{f}</lastmod>\n  </url>\n" for r, f in rutas)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n")


# Webs de apuntes cuyas páginas interiores también van en el sitemap
APUNTES_CON_TEMAS = ("MS", "MR", "CME", "ACDECI")


def rutas_sitemap(raiz: Path = RAIZ) -> list[tuple[str, str]]:
    salida = []
    for p in paginas(raiz):
        carpeta = p.parent.relative_to(raiz).as_posix()
        ruta = "" if carpeta == "." else carpeta + "/"
        salida.append((ruta, ultima_modificacion(p)))
        if carpeta in APUNTES_CON_TEMAS:
            salida += [(ruta + t.name, ultima_modificacion(t)) for t in sorted(p.parent.glob("*.html")) if t.name != "index.html"]
    return salida


# ---------------------------------------------------------------------------
# Sincronización con GitHub
# ---------------------------------------------------------------------------

def _api(url: str) -> list | dict:
    peticion = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json",
                                                    "User-Agent": "generar.py"})
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        peticion.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(peticion, timeout=30) as resp:
        return json.load(resp)


def repos_github(usuario: str = USUARIO) -> list[dict]:
    """Repositorios públicos del usuario según la API de GitHub."""
    todos, pagina = [], 1
    while True:
        lote = _api(f"https://api.github.com/users/{usuario}/repos?per_page=100&type=owner&page={pagina}")
        todos += lote
        if len(lote) < 100:
            return [r for r in todos if not r.get("private")]
        pagina += 1


def lenguajes_github(repo: dict) -> list[str]:
    datos = _api(repo["languages_url"])
    return [ALIAS_LENGUAJES.get(l, l) for l in datos]


def fusionar(datos: dict, remotos: list[dict], hoy: str, lenguajes=lenguajes_github) -> tuple[dict, list[str]]:
    """Sincroniza repos.json con la lista de repositorios de GitHub.

    - Actualiza fecha (último push) y si es fork en los repositorios ya clasificados.
    - Quita los que ya no existen o han dejado de ser públicos.
    - Añade a «pendientes» los nuevos, que no se publican hasta que se les asigne área.
    Las descripciones, áreas, lenguajes y demos de los ya clasificados no se tocan.
    Devuelve los datos nuevos y una lista de cambios legible.
    """
    datos = json.loads(json.dumps(datos))  # copia
    cambios = []
    por_nombre = {r["name"].lower(): r for r in remotos}
    excluidos = {x.lower() for x in datos.get("excluidos", [])}

    conservados = []
    for r in datos["repositorios"]:
        remoto = por_nombre.get(r["nombre"].lower())
        if remoto is None:
            cambios.append(f"Eliminado (ya no es público o no existe): {r['nombre']}")
            continue
        fecha = (remoto.get("pushed_at") or remoto.get("updated_at") or r["fecha"])[:10]
        if fecha > r["fecha"]:
            cambios.append(f"Fecha actualizada: {r['nombre']} {r['fecha']} → {fecha}")
            r["fecha"] = fecha
        if bool(remoto.get("fork")) != r["fork"]:
            r["fork"] = bool(remoto.get("fork"))
            cambios.append(f"Fork corregido: {r['nombre']} → {r['fork']}")
        conservados.append(r)
    datos["repositorios"] = conservados

    conocidos = {r["nombre"].lower() for r in conservados} | excluidos
    pendientes = [p for p in datos.get("pendientes", []) if p["nombre"].lower() in por_nombre]
    ya_pendientes = {p["nombre"].lower() for p in pendientes}
    for nombre, remoto in sorted(por_nombre.items()):
        if nombre in conocidos or nombre in ya_pendientes:
            continue
        pendientes.append({
            "nombre": remoto["name"],
            "cat": "",
            "desc": remoto.get("description") or "",
            "destacado": False,
            "fork": bool(remoto.get("fork")),
            "lenguajes": lenguajes(remoto),
            "fecha": (remoto.get("pushed_at") or remoto.get("updated_at") or hoy)[:10],
            "demos": [[ "Ver la web", remoto["homepage"]]] if remoto.get("homepage") else [],
            "url": remoto["html_url"],
        })
        cambios.append(f"Nuevo repositorio pendiente de clasificar: {remoto['name']}")
    datos["pendientes"] = pendientes

    if cambios:
        datos["generado"] = hoy
    return datos, cambios


# ---------------------------------------------------------------------------
# Línea de órdenes
# ---------------------------------------------------------------------------

def salidas(datos: dict) -> dict[str, str]:
    return {
        "index.html": generar_index(datos),
        "404.html": generar_404(datos),
        "sitemap.xml": generar_sitemap(rutas_sitemap(RAIZ)),
    }


def sin_fechas(sitemap: str) -> str:
    """El sitemap sin <lastmod>: al comprobar solo importa que estén todas las páginas."""
    return "\n".join(l for l in sitemap.splitlines() if "<lastmod>" not in l)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--comprobar", action="store_true", help="no escribe nada; falla si los ficheros no están al día")
    ap.add_argument("--actualizar", action="store_true", help="sincroniza repos.json con la API de GitHub antes de generar")
    ap.add_argument("--resumen", type=Path, help="escribe los cambios de --actualizar en este fichero (Markdown)")
    args = ap.parse_args(argv)

    datos = cargar()

    if args.actualizar:
        datos, cambios = fusionar(datos, repos_github(), dt.date.today().isoformat())
        if cambios:
            guardar(datos)
        print("\n".join(cambios) or "repos.json ya estaba al día.")
        if args.resumen:
            lineas = [f"- {c}" for c in cambios] or ["- Sin cambios."]
            if datos.get("pendientes"):
                lineas += ["", "Los repositorios pendientes están en `pendientes` de `repos.json`. "
                           "Para publicarlos, asígnales `cat` y `desc` y muévelos a `repositorios` "
                           "(o añádelos a `excluidos`)."]
            args.resumen.write_text("\n".join(lineas) + "\n", encoding="utf-8")

    errores = validar(datos)
    if errores:
        print("Errores en repos.json:\n  " + "\n  ".join(errores), file=sys.stderr)
        return 1

    desfasados = []
    for nombre, contenido in salidas(datos).items():
        ruta = RAIZ / nombre
        actual = ruta.read_text(encoding="utf-8") if ruta.exists() else None
        if actual == contenido or (args.comprobar and nombre == "sitemap.xml"
                                   and actual is not None and sin_fechas(actual) == sin_fechas(contenido)):
            continue
        if args.comprobar:
            desfasados.append(nombre)
        else:
            ruta.write_text(contenido, encoding="utf-8")
            print(f"Escrito {nombre}")

    if desfasados:
        print("No coinciden con repos.json (ejecuta «python3 generar.py»): " + ", ".join(desfasados), file=sys.stderr)
        return 1
    if args.comprobar:
        print("Todo al día.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
