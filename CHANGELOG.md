# Registro de cambios (CHANGELOG)

Este archivo resume los cambios de cada versión del sistema web de Dulce Arte.
Las versiones siguen el formato **vMAYOR.MENOR.PARCHE** (versionado semántico):

- **MAYOR**: cambios que modifican la forma de trabajar del sistema.
- **MENOR**: nuevas funcionalidades que no afectan a las existentes.
- **PARCHE**: correcciones de errores (hotfix).

Cada versión se publica con el script **CD 2 – Publicar una versión (Release)** y se puede
volver a publicar con el script **CD 3 – Volver a una versión anterior (rollback)**.

## [v1.1.0] – Módulo de pedidos, aprobación de QA y manuales

### Agregado
- Módulo de pedidos online: carrito, datos del cliente, recojo o delivery, descuento del 10 % desde S/ 200,
  seguimiento del estado del pedido y cancelación (issue #21).
- Cada pedido descuenta del inventario los insumos de su receta; un insumo vencido o sin stock impide registrarlo.
- 14 pruebas automatizadas del módulo de pedidos (35 pruebas en total).
- El CI 3 valida que cada producto tenga receta y que la receta use insumos registrados.
- Aprobación de QA: el CD 1 espera la aprobación de un integrante (entorno `qa`) antes de publicar (issue #22).
- CD 4: revisión automática del sitio publicado en un navegador real, con capturas de pantalla como evidencia (issue #22).
- Manual de usuario de GitHub (`docs/manual-github.md`) y manual de usuario del sistema (`docs/manual-usuario-sistema.md`) (issue #23).
- README con insignias de estado de los flujos de CI/CD.

## [v1.0.0] – Primera versión estable

### Agregado
- Módulo de catálogo: búsqueda, filtro por categoría y descuentos (issues #3 y #4).
- Módulo de inventario: stock mínimo, cantidad a reponer y alertas de vencimiento, con 9 pruebas (issue #7).
- Módulo de ventas: subtotal de cada venta y cierre de caja por método de pago.
- Reserva de tortas temáticas, liberada con el feature flag `reservaTortasTematicas` (issue #9).
- Cuatro flujos de integración continua (issue #6) y despliegue continuo en GitHub Pages (issue #8).
- Publicación de versiones (Release), vuelta atrás (rollback) y versión visible en el pie de la página (issue #12).

### Corregido
- El cierre de caja no sumaba los pagos con Yape (hotfix, issue #11).
