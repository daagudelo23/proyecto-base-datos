# Guía de trabajo para Salomé – Proyecto RutasVenezuela

Esta guía te explica, paso a paso y sin tecnicismos, qué instalar, cómo subir tu trabajo y qué te toca hacer. Léela completa una vez y luego úsala como consulta.

## 1. La idea en pocas palabras

- Daniel y tú trabajan en el mismo proyecto, guardado en **GitHub** (una carpeta compartida en internet).
- Cada uno tiene una **copia en su computadora**. Lo que haces en tu copia no lo ve nadie hasta que lo **subes**.
- Cuando subes algo, GitHub anota **quién lo subió y cuándo**. Eso es lo que la profesora ve para saber que trabajaste.
- Tú **no necesitas saber programar**: trabajas con tu Claude, que te ayuda y te explica.

## 2. Palabras que vas a usar

- **Repositorio:** la carpeta del proyecto en GitHub.
- **Clonar:** bajar por primera vez una copia del repositorio a tu computadora (se hace una sola vez).
- **Commit:** guardar tus cambios con una nota que explica qué hiciste.
- **Push:** subir tus commits a GitHub para que los vea Daniel.
- **Pull:** bajar los cambios nuevos que subió Daniel.

## 3. Qué instalar (hazlo en este orden)

### 3.1 Aceptar la invitación al proyecto
Revisa tu correo, abre la invitación al repositorio `proyecto-base-datos` y pulsa **Accept invitation**.

### 3.2 GitHub Desktop
1. Entra a **desktop.github.com** y pulsa **Download for Windows**.
2. Abre el archivo descargado; se instala solo.
3. Pulsa **Sign in to GitHub.com** e inicia sesión con tu cuenta.
4. Cuando pida nombre y correo, escribe tu **nombre real** y el correo de tu cuenta de GitHub.

### 3.3 Visual Studio Code
1. Entra a **code.visualstudio.com** y pulsa **Download for Windows**.
2. Al instalar, marca **todas** las casillas de "Select Additional Tasks".
3. Pulsa **Instalar** y luego **Finalizar**.

### 3.4 PostgreSQL (la base de datos)
1. Entra a **postgresql.org/download/windows** y pulsa **Download the installer**.
2. Descarga la **versión 19** para Windows.
3. En los componentes deja marcados **PostgreSQL Server, pgAdmin 4 y Command Line Tools**. Puedes desmarcar Stack Builder.
4. Te pedirá una **contraseña** para el usuario `postgres`. Anótala en un lugar seguro. No la mandes por chat ni la subas a GitHub.
5. Deja el puerto **5432** y el idioma por defecto. Pulsa **Siguiente** hasta **Instalar**.
6. Para comprobar: abre **pgAdmin 4** desde el menú Inicio; a la izquierda debe aparecer **Servers → PostgreSQL 19**.

### 3.5 Más adelante (cuando Daniel te avise)
Node.js (versión LTS 24, desde nodejs.org). Sirve para ejecutar la página web del proyecto.

## 4. Bajar el proyecto por primera vez (clonar)

1. Abre **GitHub Desktop**.
2. Pulsa **File → Clone repository**.
3. En la lista elige `daagudelo23/proyecto-base-datos`.
4. En **Local path** escribe `C:\proyectos\proyecto-base-datos`.
5. Pulsa **Clone**.
6. Para ver los archivos: **Repository → Open in Visual Studio Code**.

## 5. Tu rutina de trabajo (cada vez que trabajes)

### Antes de empezar: bajar lo nuevo (Pull)
1. Abre GitHub Desktop.
2. Pulsa **Fetch origin**.
3. Si el botón cambia a **Pull origin**, púlsalo.

### Mientras trabajas
Trabaja con tu Claude dentro de la carpeta `C:\proyectos\proyecto-base-datos`. Guarda los archivos allí.

### Cuando termines algo (Commit y Push)
1. En GitHub Desktop verás a la izquierda la lista de archivos que cambiaste. Revisa que sean los tuyos.
2. Abajo, en **Summary**, escribe una nota corta y clara de lo que hiciste. Ejemplo: `Agrego lista de hitos turísticos`.
3. Pulsa **Commit to main**.
4. **Antes de subirlo, avísale a Daniel** (ver el siguiente punto).
5. Pulsa **Push origin**.

### Avísale a Daniel cuando vayas a subir
Cada vez que vayas a hacer Push, escríbele a Daniel algo como:

> Voy a hacer push: agregué la lista de hitos (archivo datos/hitos.xlsx).

Así él lo baja y se lo informa a su Claude para que todo esté actualizado.

### Regla de oro
**Pull antes de empezar, Commit y Push al terminar algo, y avisar a Daniel.**

## 6. Qué te toca hacer

### Para empezar (no necesitas programar)
1. **Datos reales de Venezuela** en hojas de cálculo (Excel), guardadas en la carpeta `datos/`:
   - Los 24 estados, con 3 a 5 municipios de cada uno y algunas parroquias.
   - 40 a 60 hitos turísticos reales: nombre, estado, municipio, parroquia, coordenadas aproximadas, horario y categoría (Panteón Nacional, Salto Ángel, Teleférico de Mérida, Catedral de Coro...).
   - 8 a 10 categorías (histórico, natural, gastronómico...).
   - 15 a 25 paradas de transporte (Metro de Caracas, Metrocable, Teleférico...) y algunas vías.
   - 8 a 12 rutas armadas con esos hitos, en orden.

   Daniel te pasará las plantillas con las columnas exactas. Mientras tanto puedes juntar las fuentes y anotarlas.
2. **Plan de pruebas** (`docs/plan_de_pruebas.md`): frases simples que describan qué se debe probar. Ejemplo: "Un turista no puede evaluar un hito que no visitó".
3. **Documento de autoría** (`docs/autoria.md`): qué hizo cada integrante, con honestidad.

### Después
Daniel te asignará un **módulo propio** (territorio y categorías) para desarrollarlo con tu Claude: la base de datos, la API y la pantalla web. Lo vamos armando paso a paso.

## 7. Cómo pedirle ayuda a tu Claude

Abre tu Claude **dentro de la carpeta del proyecto** y empieza con algo así:

> Estoy en el proyecto RutasVenezuela. Lee la carpeta docs y los archivos de db. Soy Salomé, no sé programar, explícame con palabras simples. Hoy quiero [tu tarea].

Siempre que tu Claude cree o cambie un archivo, pídele:

> Explícame qué hace este archivo, línea por línea, en palabras simples.

El día de la corrección deberás poder explicar tu trabajo.

## 8. Reglas para que el historial valga

- Haz tus commits **desde tu cuenta y tu computadora**.
- **Un commit por cada cosa terminada**, no uno gigante al final.
- Mensajes claros: "Agrego plan de pruebas", no "cambios".
- Los datos de **personas** (cédulas, RIF, correos, cuentas bancarias, reseñas) deben ser **inventados**. Nunca reales.
- Nunca subas **contraseñas** ni archivos `.env`.
- Trabaja en **tus propios archivos**: la carpeta `datos/`, tus documentos en `docs/` y tu módulo. No edites los archivos de `db/` ni los de Daniel sin avisarle.
- En los commits no incluyas líneas tipo "Co-Authored-By". El commit debe quedar a tu nombre.

## 9. Si algo sale mal

- **Sale un mensaje en rojo o algo que no entiendes:** no insistas. Mándale una captura de pantalla a Daniel.
- **GitHub Desktop dice "conflicto":** significa que tú y Daniel cambiaron el mismo archivo. No hagas nada, no pulses nada raro y avísale a Daniel.
- **Nunca uses** opciones que digan *Discard*, *Force push* o *Reset* sin preguntar antes. Pueden borrar trabajo.
- **No pierdes nada** por hacer Pull o Commit. Lo importante es avisar antes de Push.

## 10. Resumen de una línea

Pull al empezar → trabajas con tu Claude → Commit con una nota clara → avisas a Daniel → Push.
