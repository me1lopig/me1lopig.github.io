#!/usr/bin/env bash
# Renderiza la web con Quarto y copia el resultado a MS/ (lo que sirve GitHub Pages).
#
# Uso (desde cualquier sitio):  MS/_src/publicar.sh
# Requisitos: quarto, node, python3 con jupyter, sympy y matplotlib.
# Antes se pasan las pruebas del motor de cálculo (node --test).
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
DESTINO="$(dirname "$SRC")"
RAIZ="$(dirname "$DESTINO")"

cd "$SRC"
node --test tests/*.test.mjs
quarto render

# Borra en MS/ solo lo que genera Quarto (nunca toca _src/ ni el README) y copia la versión nueva
find "$DESTINO" -mindepth 1 -maxdepth 1 ! -name "_src" ! -name "README.md" -exec rm -rf {} +
cp -r "$SRC/.site/." "$DESTINO/"
# Quarto genera un sitemap y un robots.txt propios; la web principal ya tiene los suyos
rm -f "$DESTINO/sitemap.xml" "$DESTINO/robots.txt"
# Se borra la salida temporal para que no la cuenten las pruebas de generar.py
rm -rf "$SRC/.site"

# Regenera el sitemap de la web principal para que incluya MS/
cd "$RAIZ"
python3 generar.py
echo "Listo: MS/ actualizado. Revisa los cambios con git status."
