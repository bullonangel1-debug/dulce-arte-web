# Guía de trabajo Trunk-Based Development – Dulce Arte

## 1. Regla principal
Todo el código se integra en la rama **main** al menos una vez al día. La rama main siempre debe
estar lista para desplegarse.

## 2. Ramas cortas
- Duración máxima: **24 horas**.
- Nombres permitidos:
  - `feature/<descripcion>` para funcionalidades nuevas.
  - `fix/<descripcion>` para correcciones no urgentes.
  - `hotfix/<descripcion>` para correcciones urgentes de producción.

## 3. Mensajes de commit
Formato: `<tipo>: <descripción breve> (#<issue>)`

Tipos: `feat`, `fix`, `test`, `docs`, `ci`, `chore`. Ejemplo: `test: agrega pruebas del inventario (#7)`.

## 4. Pull requests y revisión
1. Todo cambio llega a main mediante un pull request.
2. La descripción del pull request incluye `Closes #<issue>` para cerrar el issue automáticamente.
3. Los cuatro flujos de CI deben terminar en verde.
4. El otro integrante revisa y aprueba el cambio (columna Code Review del tablero).

## 5. Feature flags
Las funcionalidades incompletas se integran a main desactivadas en `config/flags.json` y se activan
cuando están terminadas y probadas. Así se separa el despliegue del código de la liberación de la
funcionalidad.

## 6. Hotfix
1. Registrar el bug como issue con los pasos para reproducirlo.
2. Crear la rama `hotfix/<descripcion>` desde main.
3. Agregar primero una prueba que detecte el error (el CI debe fallar).
4. Corregir el código hasta que el CI termine en verde.
5. Revisar, integrar a main y verificar el despliegue.

## 7. Aprobación de QA
Antes de publicar en producción, el CD 1 espera la aprobación de un integrante en el entorno `qa`
(Actions → Review deployments). Solo se aprueba si las pruebas están en verde.

## 8. Versiones y reversión (rollback)
- Cada versión estable se registra con el script **CD 2** (formato `vMAYOR.MENOR.PARCHE`) y se describe
  en `CHANGELOG.md`.
- Si la versión publicada falla, el script **CD 3** vuelve a publicar una versión estable anterior.
- Para deshacer un cambio concreto también se puede usar el botón **Revert** del pull request.

Detalle de cada paso: [manual-github.md](manual-github.md).
