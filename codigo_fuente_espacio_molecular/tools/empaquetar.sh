#!/bin/sh
# Arma la carpeta mínima para usar la aplicación: dist/Espacio Molecular 3D/
#   Espacio Molecular 3D.exe   (abre la aplicación en Edge o Chrome)
#   recursos/index.html        (la aplicación completa, en un solo archivo)
# El código fuente queda aparte, en dist/codigo_fuente_espacio_molecular.zip
set -e
cd "$(dirname "$0")/.."
node tools/build.mjs
APP="dist/Espacio Molecular 3D"
rm -rf "$APP" && mkdir -p "$APP/recursos"
cp "exe/Espacio Molecular 3D.exe" "$APP/"
cp dist/Espacio_Molecular_3D.html "$APP/recursos/index.html"
rm -f /tmp/codigo_fuente.zip
zip -qr /tmp/codigo_fuente.zip LEEME.txt package.json package-lock.json src tools fuentes exe/lanzador.c exe/lanzador.rc exe/lanzador.manifest exe/icono.svg exe/icono.ico web escritorio/main.js escritorio/preload.js escritorio/package.json escritorio/instalador.nsi escritorio/tools escritorio/recursos -x '*/__pycache__/*'
mv /tmp/codigo_fuente.zip dist/codigo_fuente_espacio_molecular.zip
ls -la "$APP" "$APP/recursos"
