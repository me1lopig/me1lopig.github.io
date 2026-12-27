#!/usr/bin/env bash
# Renderiza la web con Quarto y copia el resultado a ERM/ (lo que sirve GitHub Pages).
#
# Uso (desde cualquier sitio):  ERM/_src/publicar.sh
# Requisitos: quarto, python3 con jupyter, numpy y sympy.
# Si has cambiado algún script de Julia, ejecuta antes julia/ejecutar.sh.
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
ERM="$(dirname "$SRC")"
RAIZ="$(dirname "$ERM")"

cd "$SRC"
quarto render

# Borra en ERM/ solo lo que genera Quarto (nunca toca _src/ ni README.md) y copia la versión nueva
find "$ERM" -mindepth 1 -maxdepth 1 ! -name "_src" ! -name "README.md" -exec rm -rf {} +
cp -r "$SRC/.site/." "$ERM/"
# Quarto genera un sitemap y un robots.txt propios; la web principal ya tiene los suyos
rm -f "$ERM/sitemap.xml" "$ERM/robots.txt"
# Se borra la salida temporal para que no la cuenten las pruebas de generar.py
rm -rf "$SRC/.site"

# Regenera el sitemap de la web principal para que incluya ERM/
cd "$RAIZ"
python3 generar.py
echo "Listo: ERM/ actualizado. Revisa los cambios con git status."
