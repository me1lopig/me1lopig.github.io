#!/usr/bin/env bash
# Ejecuta los scripts de Julia y guarda su salida en salidas/, que es lo que muestra la web.
# Uso: ./ejecutar.sh   (desde ERM/_src/julia; necesita julia en el PATH)
set -euo pipefail
cd "$(dirname "$0")"
for f in [0-9]*.jl; do
  echo "Ejecutando $f"
  julia --startup-file=no "$f" > "salidas/${f%.jl}.txt"
done
