# Manual de usuario de GitHub – Dulce Arte

Este manual explica cómo se gestiona en GitHub el sistema web de pedidos e inventario de
**Panadería y Pastelería "Dulce Arte" S.A.C.**: dónde está cada cosa, qué ruta sigue un cambio
desde que se registra hasta que se publica y cómo usar los scripts de automatización.

| Dato | Valor |
|---|---|
| Repositorio | https://github.com/bullonangel1-debug/dulce-arte-web |
| Sitio publicado | https://bullonangel1-debug.github.io/dulce-arte-web/ |
| Tablero de control | Pestaña **Projects** del repositorio → tablero **DULCE_ARTE_TBD** |
| Rama principal | `main` (protegida) |
| Integrantes | Angel Bullon Herrera y Joaquín Chávez Flores |

---

## 1. Ruta de gestión del repositorio (carpetas)

```
dulce-arte-web/
├── .github/workflows/        Scripts de automatización (4 de CI y 4 de CD)
├── catalogo/                 Módulo de catálogo de productos
├── pedidos/                  Módulo de pedidos online
├── inventario/               Módulo de inventario de insumos
├── ventas/                   Módulo de ventas y cierre de caja
├── config/flags.json         Feature flags (activar o desactivar funciones)
├── tests/                    Pruebas automatizadas de cada módulo
├── scripts/                  Validación, preparación y revisión del sitio
├── docs/                     Guía de trabajo y manuales
│   ├── guia-trunk-based.md   Reglas de trabajo del equipo
│   ├── manual-github.md      Este manual
│   └── manual-usuario-sistema.md  Manual de uso del sistema web
├── index.html, styles.css, app.js   Interfaz web
├── CHANGELOG.md              Registro de cambios por versión
└── README.md                 Presentación del proyecto
```

| Sección de GitHub | Para qué se usa |
|---|---|
| **Code** | Ver el código y los archivos de cada rama. |
| **Issues** | Registrar cada actividad o error (un issue por tarea). |
| **Pull requests** | Proponer, revisar e integrar cambios a `main`. |
| **Actions** | Ver las ejecuciones de los scripts de CI y CD, sus resultados y capturas. |
| **Projects** | Tablero Kanban con el estado de cada issue. |
| **Releases** | Versiones oficiales publicadas (v1.0.0, v1.1.0, …) con su paquete descargable. |
| **Settings → Environments** | Entornos `qa` (aprobación) y `github-pages` (producción). |

---

## 2. Ruta de un cambio, de principio a fin

```
Issue ─► Tablero (To Do) ─► Rama corta ─► Commits ─► Pull request ─► CI 1-4 ─► Revisión
  └──────────────────────────────────────────────────────────────────────────────┘
                                                                                  ▼
       Revisión del sitio (CD 4) ◄─ Publicación (CD 1) ◄─ Aprobación QA ◄─ Merge a main
                                                                                  ▼
                                                        Release (CD 2) cuando hay una versión estable
```

### Paso 1. Registrar el issue
1. Entrar a **Issues → New issue**.
2. Escribir un título claro y la descripción de lo que se hará.
3. En **Projects**, agregarlo al tablero **DULCE_ARTE_TBD**. La automatización lo coloca en **To Do**.

### Paso 2. Crear la rama corta
1. En **Code**, abrir el selector de ramas (dice `main`).
2. Escribir el nombre de la rama y elegir **Create branch … from main**.
3. Nombres permitidos (el CI 4 los revisa):

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feature/` | Funcionalidad nueva | `feature/modulo-pedidos` |
| `fix/` | Corrección no urgente | `fix/texto-inventario` |
| `hotfix/` | Corrección urgente de producción | `hotfix/cierre-caja` |

4. Mover el issue a **In Progress** en el tablero.

### Paso 3. Hacer los cambios (commits)
- Para editar un archivo: abrirlo en la rama y usar el lápiz **Edit**.
- Para subir varios archivos: **Add file → Upload files**, arrastrar las carpetas y confirmar.
- Mensaje de commit: `<tipo>: <descripción> (#<issue>)`, por ejemplo `feat: agrega módulo de pedidos (#21)`.
  Tipos: `feat`, `fix`, `test`, `docs`, `ci`, `chore`.

### Paso 4. Abrir el pull request
1. Pulsar **Compare & pull request** (o **Pull requests → New pull request**, base `main`, compare la rama).
2. En la descripción escribir `Closes #<issue>`. Así el issue se cierra solo al integrar.
3. Mover el issue a **Code Review**.

### Paso 5. Esperar los cuatro CI
En el pull request aparecen las revisiones automáticas. Todas deben terminar con ✅:

| Script | Qué revisa |
|---|---|
| CI 1 – Pruebas unitarias | Que las 35 pruebas de los módulos pasen (`npm test`). |
| CI 2 – Calidad del código | La sintaxis de los archivos JavaScript y el HTML (HTMLHint). |
| CI 3 – Estructura y configuración | Archivos obligatorios, feature flags, precios, recetas y que no haya `.env`. |
| CI 4 – Trazabilidad con issues | Que el pull request mencione un issue y que la rama tenga un prefijo válido. |

Si alguno termina con ❌: abrir **Details**, leer el error, corregirlo **en la misma rama** y el CI se
vuelve a ejecutar solo.

### Paso 6. Revisar e integrar
1. El otro integrante revisa en **Files changed** y aprueba (**Review changes → Approve**).
2. Pulsar **Merge pull request → Confirm merge**.
3. Borrar la rama con **Delete branch** (Trunk-Based Development: las ramas viven poco).
4. El issue pasa solo a **Done**.

### Paso 7. Aprobar el despliegue (QA)
Al integrar a `main` empieza el **CD 1**. Antes de publicar, se detiene en el trabajo
**Aprobación de QA**:

1. Entrar a **Actions → CD 1 - Despliegue en GitHub Pages** y abrir la ejecución en curso.
2. Aparece el aviso **Waiting for review**. Pulsar **Review deployments**.
3. Marcar **qa**, escribir un comentario (por ejemplo, "Pruebas en verde, se aprueba") y pulsar
   **Approve and deploy**.
4. El CD continúa y publica el sitio en GitHub Pages.

### Paso 8. Revisar el sitio publicado
Al terminar el CD 1, se ejecuta solo el **CD 4 – Revisión del sitio publicado**:
1. Entrar a **Actions → CD 4** y abrir la ejecución.
2. El resumen muestra una tabla con cada revisión (✅ o ❌).
3. Al final de la página, en **Artifacts**, descargar **capturas-del-sitio**: contiene las capturas
   de cada módulo tal como quedó publicado.

---

## 3. Scripts de GitHub Actions

| Archivo | Nombre | Se ejecuta | Resultado |
|---|---|---|---|
| `ci-pruebas.yml` | CI 1 – Pruebas unitarias | Push o pull request a `main` | ✅/❌ en el pull request |
| `ci-calidad.yml` | CI 2 – Calidad del código | Push o pull request a `main` | ✅/❌ en el pull request |
| `ci-configuracion.yml` | CI 3 – Estructura y configuración | Push o pull request a `main` | ✅/❌ en el pull request |
| `ci-trazabilidad.yml` | CI 4 – Trazabilidad con issues | Pull request a `main` | ✅/❌ en el pull request |
| `cd-pages.yml` | CD 1 – Despliegue en GitHub Pages | Push a `main` o a mano | Sitio publicado tras la aprobación de QA |
| `release.yml` | CD 2 – Publicar una versión (Release) | A mano, indicando la versión | Etiqueta + Release con paquete `.zip` |
| `rollback.yml` | CD 3 – Volver a una versión anterior | A mano, indicando versión y motivo | Sitio publicado con la versión elegida |
| `revision-sitio.yml` | CD 4 – Revisión del sitio publicado | Después de CD 1 o CD 3, a diario 8:00 a. m. o a mano | Tabla de revisiones + capturas |

Para ejecutar un script a mano: **Actions →** elegir el script en la lista izquierda →
**Run workflow** → completar los datos → **Run workflow**.

---

## 4. Versiones (Releases)

Las versiones usan el formato **vMAYOR.MENOR.PARCHE**:

| Parte | Cuándo aumenta | Ejemplo |
|---|---|---|
| MAYOR | Cambios que modifican la forma de trabajar del sistema | v2.0.0 |
| MENOR | Nueva funcionalidad (por ejemplo, el módulo de pedidos) | v1.1.0 |
| PARCHE | Corrección de errores (hotfix) | v1.1.1 |

**Para publicar una versión:**
1. Comprobar que `main` está en verde y actualizar `CHANGELOG.md` con los cambios de la versión.
2. **Actions → CD 2 - Publicar una version (Release) → Run workflow**.
3. Dejar la rama `main`, escribir la versión (por ejemplo `v1.1.0`) y pulsar **Run workflow**.
4. El script vuelve a ejecutar las pruebas, crea la etiqueta, genera la lista de cambios y adjunta el
   paquete `dulce-arte-web-v1.1.0.zip`. Se ve en **Releases**.
5. Para que el pie de la página muestre el número exacto, ejecutar **CD 1 → Run workflow** y aprobar QA.

El pie del sitio siempre indica la versión publicada, por ejemplo
`Versión v1.1.0 · publicada el 06/12/2026 10:30 · commit 3f2a9c1`. Si dice `v1.1.0+2`, significa que
hay 2 cambios integrados después de la versión v1.1.0 que aún no forman parte de un Release.

---

## 5. Volver a una versión anterior (rollback)

Se usa cuando la versión publicada tiene un error grave y no se puede esperar a corregirlo.

1. **Actions → CD 3 - Volver a una version anterior (rollback) → Run workflow**.
2. Escribir la versión estable (por ejemplo `v1.0.0`) y el motivo.
3. El script comprueba que la versión exista, ejecuta sus pruebas y la publica.
4. El pie del sitio muestra **(versión restaurada)** y el CD 4 revisa el sitio.
5. Registrar un issue con el error y corregirlo con una rama `hotfix/`. Al integrar la corrección, el
   CD 1 publica de nuevo la versión actual.

Otra forma de deshacer un cambio concreto es el botón **Revert** del pull request, que crea un pull
request nuevo con el cambio inverso.

---

## 6. Tablero de control (Projects)

| Columna | Significado | Cómo llega el issue |
|---|---|---|
| Backlog | Actividades identificadas, sin planificar | A mano |
| To Do | Actividades planificadas | Automática al agregar el issue (*Item added*) |
| In Progress | Se está trabajando la rama | A mano al crear la rama |
| Code Review | Pull request abierto | A mano al abrir el pull request |
| Done | Cambio integrado a `main` | Automática al cerrarse el issue (*Item closed*) |

---

## 7. Feature flags

El archivo `config/flags.json` activa o desactiva funciones sin cambiar el código:

```json
{ "reservaTortasTematicas": true }
```

Para liberar o esconder una función: editar el valor en una rama `feature/`, abrir el pull request y
seguir la ruta normal. El CI 3 rechaza valores que no sean `true` o `false`.

---

## 8. Configuración de protección (Settings)

| Configuración | Ubicación | Valor |
|---|---|---|
| Protección de `main` | Settings → Branches | Exigir pull request con 1 aprobación |
| Entorno de aprobación | Settings → Environments → `qa` | Revisores obligatorios: integrantes del equipo |
| Fuente de GitHub Pages | Settings → Pages | GitHub Actions |

---

## 9. Problemas frecuentes

| Problema | Causa probable | Solución |
|---|---|---|
| CI 4 en ❌ | El pull request no menciona un issue o la rama no tiene prefijo | Editar la descripción y agregar `Closes #n`; crear la rama con `feature/`, `fix/` o `hotfix/` |
| CI 1 en ❌ | Una prueba falla | Abrir **Details**, ver qué prueba falló y corregir el código en la misma rama |
| CD 1 se queda en amarillo | Espera la aprobación de QA | Aprobar en **Review deployments** (paso 7) |
| CD 2 en ❌ "ya existe" | Ese número de versión ya se usó | Usar el siguiente número de versión |
| CD 3 en ❌ "no existe" | La versión escrita no está en Releases | Revisar la lista en **Releases** y escribirla igual (con `v`) |
| El sitio no cambia | La caché del navegador | Recargar con Ctrl + F5 o esperar unos minutos |
