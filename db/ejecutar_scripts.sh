#!/usr/bin/env bash
# Crea la base rutasvenezuela (si no existe) y ejecuta en orden todos los scripts db/NN_*.sql.
# Equivalente para Mac y Linux de db/ejecutar_scripts.ps1 (Windows).
# Lee la conexion de ../.env (copiar .env.example como .env y poner la contrasena).
# Uso (desde la carpeta del proyecto):  bash db/ejecutar_scripts.sh
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$RAIZ/.env"
if [ ! -f "$ENV_FILE" ]; then
    echo "Falta el archivo .env: copia .env.example como .env y escribe tu contrasena de PostgreSQL." >&2
    exit 1
fi

# Variables de conexion (se quitan los saltos de linea y la marca BOM de Windows por si acaso)
CONTENIDO="$(tr -d '\r' < "$ENV_FILE" | sed $'1s/^\xEF\xBB\xBF//')"
while IFS='=' read -r clave valor; do
    case "$clave" in
        PGHOST|PGPORT|PGDATABASE|PGUSER|PGPASSWORD) export "$clave=$valor" ;;
    esac
done <<< "$CONTENIDO"

# Buscar psql: en el PATH o en las carpetas habituales de instalacion
PSQL="$(command -v psql || true)"
if [ -z "$PSQL" ]; then
    for c in /Library/PostgreSQL/*/bin/psql /Applications/Postgres.app/Contents/Versions/latest/bin/psql \
             "/c/Program Files/PostgreSQL"/*/bin/psql.exe /usr/lib/postgresql/*/bin/psql; do
        [ -x "$c" ] && PSQL="$c"
    done
fi
if [ -z "$PSQL" ]; then
    echo "No se encontro psql. Instala PostgreSQL 19 (con Command Line Tools)." >&2
    exit 1
fi

export PGCLIENTENCODING=UTF8
export PGOPTIONS='-c client_min_messages=warning'
BASE="${PGDATABASE:-rutasvenezuela}"

# Crear la base si no existe
EXISTE="$("$PSQL" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$BASE'")"
if [ "$EXISTE" != "1" ]; then
    echo ">> Creando la base $BASE"
    "$PSQL" -d postgres -q -c "CREATE DATABASE $BASE ENCODING 'UTF8'"
fi

N=0
for f in "$RAIZ"/db/[0-9][0-9]_*.sql; do
    echo ">> $(basename "$f")"
    "$PSQL" -d "$BASE" -v ON_ERROR_STOP=1 -q -f "$f"
    N=$((N + 1))
done
echo "Listo: $N scripts ejecutados en la base $BASE."
