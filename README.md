# dulce-arte-web

[![CI 1 - Pruebas](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-pruebas.yml/badge.svg)](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-pruebas.yml)
[![CI 2 - Calidad](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-calidad.yml/badge.svg)](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-calidad.yml)
[![CI 3 - Configuracion](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-configuracion.yml/badge.svg)](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/ci-configuracion.yml)
[![CD 1 - Despliegue](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/cd-pages.yml/badge.svg)](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/cd-pages.yml)
[![CD 4 - Revision del sitio](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/revision-sitio.yml/badge.svg)](https://github.com/bullonangel1-debug/dulce-arte-web/actions/workflows/revision-sitio.yml)

Sistema web de pedidos e inventario de **Panadería y Pastelería "Dulce Arte" S.A.C.**
Proyecto académico del curso Herramientas de Desarrollo (UTP) sobre gestión de versiones con
**Trunk-Based Development** e integración y despliegue continuos (CI/CD) con **GitHub Actions**.

- **Sitio publicado:** https://bullonangel1-debug.github.io/dulce-arte-web/
- **Versiones:** pestaña [Releases](https://github.com/bullonangel1-debug/dulce-arte-web/releases) y [CHANGELOG.md](CHANGELOG.md)
- **Manual de GitHub:** [docs/manual-github.md](docs/manual-github.md)
- **Manual de usuario del sistema:** [docs/manual-usuario-sistema.md](docs/manual-usuario-sistema.md)
- **Guía de trabajo del equipo:** [docs/guia-trunk-based.md](docs/guia-trunk-based.md)

> Todos los datos del prototipo son ficticios.

## Módulos

| Carpeta | Módulo | Reglas de negocio |
|---|---|---|
| `catalogo/` | Catálogo | Búsqueda, filtros, descuentos y cotización de tortas temáticas |
| `pedidos/` | Pedidos online | Carrito, delivery, descuentos, estados del pedido y descuento de insumos por receta |
| `inventario/` | Inventario de insumos | Stock mínimo, cantidad a reponer y alertas de vencimiento |
| `ventas/` | Ventas y comprobantes | Subtotales y cierre de caja por método de pago |

## Flujo de trabajo (Trunk-Based Development)

1. Cada cambio nace de un issue del tablero **DULCE_ARTE_TBD**.
2. Se trabaja en una rama corta (`feature/...`, `fix/...` o `hotfix/...`) que vive menos de 24 horas.
3. Se abre un pull request hacia `main` que menciona su issue (por ejemplo, `Closes #7`).
4. Se ejecutan los cuatro flujos de integración continua (CI) y el otro integrante revisa el código.
5. Al integrar a `main`, el CD 1 espera la **aprobación de QA** y publica el sitio en GitHub Pages.
6. El CD 4 revisa el sitio publicado y guarda capturas de pantalla.
7. Las versiones estables se registran como **Release** (CD 2) y se pueden restaurar (CD 3).

## Integración y despliegue continuos

| Archivo | Flujo | Cuándo se ejecuta |
|---|---|---|
| `ci-pruebas.yml` | CI 1 · Pruebas unitarias | Push y pull request a `main` |
| `ci-calidad.yml` | CI 2 · Calidad del código | Push y pull request a `main` |
| `ci-configuracion.yml` | CI 3 · Estructura y configuración | Push y pull request a `main` |
| `ci-trazabilidad.yml` | CI 4 · Trazabilidad con issues | Pull request a `main` |
| `cd-pages.yml` | CD 1 · Despliegue con aprobación de QA | Push a `main` o a mano |
| `release.yml` | CD 2 · Publicar una versión (Release) | A mano |
| `rollback.yml` | CD 3 · Volver a una versión anterior | A mano |
| `revision-sitio.yml` | CD 4 · Revisión del sitio publicado | Después de CD 1 y CD 3, a diario y a mano |

## Cómo probar en una computadora

```bash
npm test          # ejecuta las 35 pruebas automatizadas (Node.js 20 o superior)
npm run validar   # valida la estructura, los feature flags y las recetas
```

Para ver el sitio, abra la carpeta con un servidor local (por ejemplo, la extensión Live Server de VS Code).

## Feature flags

El archivo `config/flags.json` activa o desactiva funcionalidades sin volver a programar:

```json
{ "reservaTortasTematicas": true }
```

## Equipo

Angel Bullon Herrera y Joaquín Chávez Flores · Docente: Cerrón Valverde, Waldyr Fredy
