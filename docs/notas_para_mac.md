# Notas para Salomé: trabajar en Mac

La guía principal (`guia_salome.md` / `Guia_Salome.docx`) está escrita pensando en Windows. En Mac cambia esto:

## Diferencias

| En la guía dice (Windows) | En Mac |
|---|---|
| Descargar "para Windows" | Descargar la versión **macOS** de GitHub Desktop, VS Code, PostgreSQL y Node.js |
| Carpeta `C:\proyectos\proyecto-base-datos` | Deja la carpeta que propone GitHub Desktop (por ejemplo `Documentos/GitHub/proyecto-base-datos`) |
| `Repository → Open in Visual Studio Code` | Igual: botón **Open in Visual Studio Code** |
| Stack Builder | No lo necesitas: pulsa **Cancel** si se abre |
| PowerShell | **Terminal** (se abre desde Launchpad o con ⌘ + Espacio y escribiendo "Terminal"). Dentro de VS Code: menú **Terminal → New Terminal** |
| `db\ejecutar_scripts.ps1` | `db/ejecutar_scripts.sh` (ver abajo) |

## Crear tu base de datos en tu Mac (para probar tu trabajo)

1. Abre el proyecto en VS Code y abre la terminal (**Terminal → New Terminal**). Ya queda dentro de la carpeta del proyecto.
2. Copia el archivo de ejemplo de conexión:

```bash
cp .env.example .env
```

3. Abre `.env` en VS Code y cambia la línea `PGPASSWORD=cambia_esto` por **tu contraseña de PostgreSQL** (la que anotaste al instalar). Guarda. Este archivo **no se sube** a GitHub.
4. Ejecuta los scripts:

```bash
bash db/ejecutar_scripts.sh
```

Crea la base `rutasvenezuela` y carga las 42 tablas con datos. Tarda unos segundos. Debe terminar con `Listo: 12 scripts ejecutados`.

Si dice que no encuentra `psql`, avísale a Daniel con una captura.

## Ver la base de datos

Abre **pgAdmin 4** y en **Servers → PostgreSQL 19 → Databases → rutasvenezuela → Schemas → public → Tables** verás las tablas. Clic derecho en una tabla → **View/Edit Data → All Rows** para ver sus filas.

## Cuenta de prueba

Todos los usuarios de ejemplo tienen la contraseña `Demo1234`.
