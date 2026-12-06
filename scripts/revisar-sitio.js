// Revisión automática del sitio publicado en GitHub Pages (usada por el CD 4).
// Abre el sitio en un navegador real, recorre los módulos, comprueba que funcionen
// y guarda capturas de pantalla como evidencia de cada despliegue.
//
// Variables de entorno:
//   URL_SITIO        dirección pública del sitio (obligatoria)
//   COMMIT_ESPERADO  commit que debería estar publicado (opcional)
//   CARPETA_CAPTURAS carpeta donde se guardan las capturas (por defecto: capturas)
import { mkdirSync, appendFileSync } from 'node:fs';
import { chromium } from 'playwright';

const URL_SITIO = process.env.URL_SITIO;
const COMMIT_ESPERADO = (process.env.COMMIT_ESPERADO ?? '').slice(0, 7);
const CARPETA = process.env.CARPETA_CAPTURAS ?? 'capturas';
const ESPERAS = 12; // hasta 12 intentos de 15 s mientras GitHub Pages actualiza su caché

if (!URL_SITIO) {
  console.error('Falta la variable URL_SITIO');
  process.exit(1);
}
mkdirSync(CARPETA, { recursive: true });

const resultados = [];
function registrar(revision, aprobado, detalle) {
  resultados.push({ revision, aprobado, detalle });
  console.log(`${aprobado ? 'OK   ' : 'FALLA'} ${revision}: ${detalle}`);
}

async function revisar(nombre, prueba) {
  try {
    const detalle = await prueba();
    registrar(nombre, true, detalle);
  } catch (error) {
    registrar(nombre, false, error.message.split('\n')[0]);
  }
}

async function versionPublicada() {
  const respuesta = await fetch(new URL(`config/version.json?t=${Date.now()}`, URL_SITIO));
  if (!respuesta.ok) {
    return null;
  }
  return respuesta.json();
}

// 1. Esperar a que GitHub Pages sirva la versión recién desplegada.
let version = await versionPublicada();
for (let intento = 1; COMMIT_ESPERADO && version?.commit !== COMMIT_ESPERADO && intento <= ESPERAS; intento++) {
  console.log(`Esperando la versión ${COMMIT_ESPERADO} (publicada: ${version?.commit ?? 'ninguna'})…`);
  await new Promise((r) => setTimeout(r, 15000));
  version = await versionPublicada();
}

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
const erroresJs = [];
pagina.on('pageerror', (error) => erroresJs.push(error.message));
const captura = (archivo) => pagina.screenshot({ path: `${CARPETA}/${archivo}`, fullPage: true });
const abrirModulo = (modulo) => pagina.click(`.pestana[data-modulo="${modulo}"]`);

await revisar('El sitio responde', async () => {
  const respuesta = await pagina.goto(`${URL_SITIO}?t=${Date.now()}`, { waitUntil: 'networkidle' });
  const titulo = await pagina.title();
  if (respuesta.status() !== 200) throw new Error(`Código HTTP ${respuesta.status()}`);
  if (!titulo.includes('Dulce Arte')) throw new Error(`Título inesperado: ${titulo}`);
  return `HTTP 200 · "${titulo}"`;
});

await revisar('Versión publicada', async () => {
  if (!version) throw new Error('No se encontró config/version.json');
  if (COMMIT_ESPERADO && version.commit !== COMMIT_ESPERADO) {
    throw new Error(`Se esperaba el commit ${COMMIT_ESPERADO} y está publicado ${version.commit}`);
  }
  const pie = await pagina.textContent('#version-sitio');
  return `${version.version} (${version.tipo}) · commit ${version.commit} · pie: "${pie.trim()}"`;
});

await revisar('Catálogo', async () => {
  const productos = await pagina.locator('#lista-productos .tarjeta').count();
  if (productos !== 10) throw new Error(`Se esperaban 10 productos y hay ${productos}`);
  await captura('01-catalogo.png');
  return '10 productos visibles';
});

await revisar('Pedidos', async () => {
  if ((await pagina.locator('.pestana[data-modulo="pedidos"]').count()) === 0) {
    return 'No aplica: esta versión no tiene el módulo de pedidos';
  }
  await pagina.click('[data-agregar="P04"]');
  await pagina.click('[data-agregar="P10"]');
  await abrirModulo('pedidos');
  await pagina.fill('#cliente-nombre', 'Cliente de prueba');
  await pagina.fill('#cliente-telefono', '987654321');
  await pagina.click('#form-pedido button[type="submit"]');
  const mensaje = await pagina.textContent('#mensaje-pedido');
  if (!mensaje.includes('PED-')) throw new Error(`El pedido no se registró: ${mensaje}`);
  await captura('02-pedidos.png');
  return mensaje.trim();
});

await revisar('Inventario', async () => {
  await abrirModulo('inventario');
  const filas = await pagina.locator('#tabla-insumos tr').count();
  if (filas !== 8) throw new Error(`Se esperaban 8 insumos y hay ${filas}`);
  await captura('03-inventario.png');
  return '8 insumos con alertas de stock y vencimiento';
});

await revisar('Ventas y cierre de caja', async () => {
  await abrirModulo('ventas');
  const cuadre = await pagina.textContent('#estado-cuadre');
  if (!cuadre.startsWith('Cuadre correcto')) throw new Error(cuadre);
  await captura('04-ventas.png');
  return cuadre.trim();
});

await revisar('Tortas temáticas (feature flag)', async () => {
  if (await pagina.locator('#pestana-reservas').isHidden()) {
    return 'Pestaña oculta por el feature flag';
  }
  await abrirModulo('reservas');
  await pagina.fill('#tematica', 'Prueba automática');
  await pagina.fill('#porciones', '20');
  await pagina.selectOption('#decoracion', 'media');
  await pagina.click('#form-reserva button[type="submit"]');
  const resultado = await pagina.textContent('#resultado-reserva');
  if (!resultado.includes('S/ 120.00')) throw new Error(`Cotización inesperada: ${resultado}`);
  await captura('05-tortas-tematicas.png');
  return resultado.trim();
});

await revisar('Vista en celular', async () => {
  await pagina.setViewportSize({ width: 390, height: 844 });
  await abrirModulo('catalogo');
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  if (ancho > 390) throw new Error(`La página se desborda: ${ancho}px de ancho`);
  await captura('06-celular.png');
  return 'Sin desborde horizontal a 390 px';
});

await revisar('Sin errores de JavaScript', async () => {
  if (erroresJs.length > 0) throw new Error(erroresJs.join(' | '));
  return 'La consola no registró errores';
});

await navegador.close();

// Resumen visible en la página de la ejecución de GitHub Actions.
const fallas = resultados.filter((r) => !r.aprobado).length;
const tabla = [
  `### Revisión del sitio publicado: ${fallas === 0 ? 'aprobada' : `${fallas} revisión(es) fallida(s)`}`,
  '',
  `Sitio: ${URL_SITIO}`,
  '',
  '| Revisión | Resultado | Detalle |',
  '| --- | --- | --- |',
  ...resultados.map((r) => `| ${r.revision} | ${r.aprobado ? '✅ Correcto' : '❌ Falla'} | ${r.detalle.replace(/\|/g, '/')} |`),
  '',
  'Las capturas de pantalla están en el artefacto **capturas-del-sitio** de esta ejecución.',
].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${tabla}\n`);
}
console.log(`\n${tabla}`);
process.exit(fallas === 0 ? 0 : 1);
