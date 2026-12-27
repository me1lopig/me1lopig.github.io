#!/usr/bin/env bash
# Ejecuta los scripts con Octave y guarda su salida en salidas/, que es lo que muestra la web.
# Los .m también funcionan en MATLAB.
# Uso: ./ejecutar.sh   (desde CME/_src/octave; necesita octave-cli en el PATH)
set -euo pipefail
cd "$(dirname "$0")"
for f in *.m; do
  echo "Ejecutando $f"
  octave-cli --norc --quiet "$f" > "salidas/${f%.m}.txt"
done
