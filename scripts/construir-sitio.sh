#!/usr/bin/env bash
# Prepara la carpeta del sitio con solo los archivos que necesita el navegador
# (sin pruebas, scripts ni documentación) y registra en config/version.json
# qué versión se publica. Lo usan los scripts de CD 1, CD 2 y CD 3.
#
# Uso: bash scripts/construir-sitio.sh <origen> <destino> <version> <commit> <tipo>
#   tipo: despliegue | release | rollback
set -euo pipefail

ORIGEN="${1:-.}"
DESTINO="${2:-dist}"
VERSION="${3:-desarrollo}"
COMMIT="${4:-desconocido}"
TIPO="${5:-despliegue}"

rm -rf "$DESTINO"
mkdir -p "$DESTINO"

# Una versión antigua puede no tener todos los módulos: se copia solo lo que existe.
for elemento in index.html styles.css app.js catalogo inventario ventas pedidos config; do
  if [ -e "$ORIGEN/$elemento" ]; then
    cp -r "$ORIGEN/$elemento" "$DESTINO/"
  fi
done
find "$DESTINO" -name "README.md" -delete

mkdir -p "$DESTINO/config"
FECHA="$(TZ=America/Lima date '+%d/%m/%Y %H:%M')"
cat > "$DESTINO/config/version.json" <<EOF
{
  "version": "$VERSION",
  "commit": "${COMMIT:0:7}",
  "fecha": "$FECHA",
  "tipo": "$TIPO"
}
EOF

echo "Sitio preparado en $DESTINO (versión $VERSION, tipo $TIPO):"
find "$DESTINO" -type f | sort
