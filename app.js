// Interfaz del prototipo: conecta los módulos de negocio con la página.
import {
  CATEGORIAS,
  PRODUCTOS,
  filtrarPorCategoria,
  buscarProductos,
  formatearPrecio,
  cotizarTortaTematica,
} from './catalogo/catalogo.js';
import {
  insumosDemo,
  necesitaReabastecer,
  cantidadAReponer,
  diasParaVencer,
  estadoVencimiento,
} from './inventario/inventario.js';
import { VENTAS_DEMO, subtotalVenta, cierreDeCaja } from './ventas/ventas.js';
import {
  ESTADOS_PEDIDO,
  agregarAlCarrito,
  cambiarCantidad,
  quitarDelCarrito,
  calcularTotales,
  verificarDisponibilidad,
  crearPedido,
  avanzarEstado,
  cancelarPedido,
  resumenPedidos,
} from './pedidos/pedidos.js';

const $ = (selector) => document.querySelector(selector);
const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Estado de la demostración ----------
// Los pedidos y el stock se guardan en el navegador (localStorage) para que la
// demostración continúe al recargar la página. Si el navegador no lo permite,
// el sistema funciona igual, solo que sin recordar los datos.
const CLAVE_DEMO = 'dulce-arte-demo-v1';
const hoy = new Date();
const estado = { insumos: insumosDemo(hoy), pedidos: [], contador: 0, carrito: [] };

function cargarEstado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_DEMO) ?? 'null');
    if (!guardado) return;
    estado.pedidos = Array.isArray(guardado.pedidos) ? guardado.pedidos : [];
    estado.contador = Number(guardado.contador) || estado.pedidos.length;
    estado.insumos = estado.insumos.map((i) =>
      typeof guardado.stock?.[i.id] === 'number' ? { ...i, stock: guardado.stock[i.id] } : i
    );
  } catch {
    // Sin almacenamiento disponible: se usan los datos iniciales.
  }
}

function guardarEstado() {
  try {
    const stock = Object.fromEntries(estado.insumos.map((i) => [i.id, i.stock]));
    localStorage.setItem(CLAVE_DEMO, JSON.stringify({ stock, pedidos: estado.pedidos, contador: estado.contador }));
  } catch {
    // Sin almacenamiento disponible: los datos se pierden al recargar.
  }
}

let temporizadorAviso;
function avisar(texto) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.hidden = true), 2600);
}

// ---------- Navegación entre módulos ----------
function mostrarModulo(nombre) {
  document.querySelectorAll('.pestana').forEach((boton) => {
    boton.classList.toggle('activa', boton.dataset.modulo === nombre);
  });
  document.querySelectorAll('.modulo').forEach((seccion) => {
    seccion.classList.toggle('activo', seccion.id === `modulo-${nombre}`);
  });
}

document.querySelectorAll('.pestana').forEach((boton) => {
  boton.addEventListener('click', () => mostrarModulo(boton.dataset.modulo));
});

// ---------- Catálogo ----------
function pintarCatalogo() {
  const categoria = $('#categoria').value;
  const texto = $('#buscar').value;
  const productos = buscarProductos(filtrarPorCategoria(PRODUCTOS, categoria), texto);
  $('#lista-productos').innerHTML = productos
    .map(
      (p) => `
      <article class="tarjeta">
        <span class="categoria">${p.categoria}</span>
        <h3>${p.nombre}</h3>
        <div class="tarjeta-pie">
          <span class="precio">${formatearPrecio(p.precio)}</span>
          <button type="button" class="boton pequeno" data-agregar="${p.id}">Agregar al pedido</button>
        </div>
      </article>`
    )
    .join('');
  $('#sin-resultados').hidden = productos.length > 0;
}

$('#categoria').innerHTML = ['Todas', ...CATEGORIAS]
  .map((c) => `<option value="${c}">${c}</option>`)
  .join('');
$('#categoria').addEventListener('change', pintarCatalogo);
$('#buscar').addEventListener('input', pintarCatalogo);
$('#lista-productos').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-agregar]');
  if (!boton) return;
  agregarProducto(boton.dataset.agregar, 1);
});

// ---------- Pedidos ----------
function agregarProducto(id, cantidad) {
  const producto = PRODUCTOS.find((p) => p.id === id);
  try {
    estado.carrito = agregarAlCarrito(estado.carrito, producto, cantidad);
    avisar(`${producto.nombre} agregado al pedido.`);
    pintarCarrito();
  } catch (error) {
    avisar(error.message);
  }
}

function entregaElegida() {
  return document.querySelector('input[name="entrega"]:checked').value;
}

function pintarCarrito() {
  const filas = estado.carrito.map(
    (item) => `
      <tr>
        <td>${item.nombre}</td>
        <td><input class="cantidad" type="number" min="0" max="50" value="${item.cantidad}" data-cantidad="${item.id}" aria-label="Cantidad de ${item.nombre}"></td>
        <td>${formatearPrecio(item.precio)}</td>
        <td>${formatearPrecio(item.precio * item.cantidad)}</td>
        <td><button type="button" class="quitar" data-quitar="${item.id}" aria-label="Quitar ${item.nombre}">×</button></td>
      </tr>`
  );
  $('#tabla-carrito').innerHTML = filas.join('');
  $('#carrito-vacio').hidden = estado.carrito.length > 0;

  const unidades = estado.carrito.reduce((suma, item) => suma + item.cantidad, 0);
  $('#contador-carrito').textContent = unidades;
  $('#contador-carrito').hidden = unidades === 0;

  const t = calcularTotales(estado.carrito, entregaElegida());
  $('#totales-pedido').innerHTML = `
    <dt>Subtotal</dt><dd>${formatearPrecio(t.subtotal)}</dd>
    <dt>Descuento</dt><dd>− ${formatearPrecio(t.descuento)}</dd>
    <dt>Delivery</dt><dd>${formatearPrecio(t.delivery)}</dd>
    <dt class="total">Total a pagar</dt><dd class="total">${formatearPrecio(t.total)}</dd>`;

  // Aviso anticipado si algún insumo no alcanza o está vencido.
  const faltantes = estado.carrito.length ? verificarDisponibilidad(estado.carrito, estado.insumos, hoy) : [];
  const mensaje = $('#mensaje-pedido');
  if (faltantes.length) {
    mensaje.className = 'mensaje error';
    mensaje.textContent = `No alcanza: ${faltantes.map((f) => `${f.nombre} (${f.motivo})`).join(', ')}.`;
  } else if (mensaje.classList.contains('error')) {
    mensaje.className = 'mensaje';
    mensaje.textContent = '';
  }
}

$('#producto-pedido').innerHTML = PRODUCTOS.map(
  (p) => `<option value="${p.id}">${p.nombre} – ${formatearPrecio(p.precio)}</option>`
).join('');

$('#form-agregar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  agregarProducto($('#producto-pedido').value, Number($('#cantidad-pedido').value));
});

$('#tabla-carrito').addEventListener('change', (evento) => {
  const campo = evento.target.closest('[data-cantidad]');
  if (!campo) return;
  try {
    estado.carrito = cambiarCantidad(estado.carrito, campo.dataset.cantidad, Number(campo.value));
  } catch (error) {
    avisar(error.message);
  }
  pintarCarrito();
});

$('#tabla-carrito').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-quitar]');
  if (!boton) return;
  estado.carrito = quitarDelCarrito(estado.carrito, boton.dataset.quitar);
  pintarCarrito();
});

document.querySelectorAll('input[name="entrega"]').forEach((radio) => radio.addEventListener('change', pintarCarrito));

$('#form-pedido').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const mensaje = $('#mensaje-pedido');
  try {
    const { pedido, insumos } = crearPedido({
      carrito: estado.carrito,
      cliente: { nombre: $('#cliente-nombre').value, telefono: $('#cliente-telefono').value },
      entrega: entregaElegida(),
      insumos: estado.insumos,
      hoy: new Date(),
      numero: estado.contador + 1,
    });
    estado.contador += 1;
    estado.pedidos = [pedido, ...estado.pedidos];
    estado.insumos = insumos;
    estado.carrito = [];
    guardarEstado();
    $('#form-pedido').reset();
    pintarTodo();
    mensaje.className = 'mensaje ok';
    mensaje.textContent = `Pedido ${pedido.codigo} registrado por ${formatearPrecio(pedido.total)}. Los insumos se descontaron del inventario.`;
  } catch (error) {
    mensaje.className = 'mensaje error';
    mensaje.textContent = error.message;
  }
});

const CLASE_ESTADO = {
  registrado: 'neutra',
  'en preparación': 'alerta',
  listo: 'info',
  entregado: 'ok',
  cancelado: 'peligro',
};

function pintarPedidos() {
  const resumen = resumenPedidos(estado.pedidos);
  $('#indicadores-pedidos').innerHTML = `
    <div class="indicador"><strong>${resumen.cantidad}</strong><span>pedidos registrados</span></div>
    <div class="indicador"><strong>${resumen.porEstado.registrado + resumen.porEstado['en preparación'] + resumen.porEstado.listo}</strong><span>pendientes de entrega</span></div>
    <div class="indicador"><strong>${resumen.porEstado.entregado}</strong><span>entregados</span></div>
    <div class="indicador"><strong>${formatearPrecio(resumen.totalVendido)}</strong><span>vendido en pedidos</span></div>`;

  $('#tabla-pedidos').innerHTML = estado.pedidos
    .map((p) => {
      const siguiente = ESTADOS_PEDIDO[ESTADOS_PEDIDO.indexOf(p.estado) + 1];
      const acciones = [
        siguiente ? `<button type="button" class="boton pequeno" data-avanzar="${p.codigo}">Pasar a "${siguiente}"</button>` : '',
        p.estado === 'registrado' ? `<button type="button" class="boton pequeno secundario" data-cancelar="${p.codigo}">Cancelar</button>` : '',
      ].join(' ');
      return `
      <tr>
        <td><strong>${p.codigo}</strong></td>
        <td>${escapar(p.cliente.nombre)}<br><small>${escapar(p.cliente.telefono)}</small></td>
        <td class="detalle">${p.items.map((it) => `${it.cantidad} × ${it.nombre}`).join(', ')}</td>
        <td>${p.entrega === 'delivery' ? 'Delivery' : 'Recojo'}</td>
        <td>${formatearPrecio(p.total)}</td>
        <td><span class="etiqueta ${CLASE_ESTADO[p.estado]}">${p.estado}</span></td>
        <td class="acciones">${acciones || '—'}</td>
      </tr>`;
    })
    .join('');
  $('#sin-pedidos').hidden = estado.pedidos.length > 0;
}

$('#tabla-pedidos').addEventListener('click', (evento) => {
  const avanzar = evento.target.closest('[data-avanzar]');
  const cancelar = evento.target.closest('[data-cancelar]');
  const codigo = avanzar?.dataset.avanzar ?? cancelar?.dataset.cancelar;
  if (!codigo) return;
  const indice = estado.pedidos.findIndex((p) => p.codigo === codigo);
  try {
    if (avanzar) {
      estado.pedidos[indice] = avanzarEstado(estado.pedidos[indice], new Date());
      avisar(`${codigo}: ${estado.pedidos[indice].estado}.`);
    } else {
      const resultado = cancelarPedido(estado.pedidos[indice], estado.insumos, new Date());
      estado.pedidos[indice] = resultado.pedido;
      estado.insumos = resultado.insumos;
      avisar(`${codigo} cancelado. Los insumos volvieron al inventario.`);
    }
    guardarEstado();
    pintarTodo();
  } catch (error) {
    avisar(error.message);
  }
});

$('#reiniciar-demo').addEventListener('click', () => {
  try {
    localStorage.removeItem(CLAVE_DEMO);
  } catch {
    // Sin almacenamiento disponible.
  }
  estado.insumos = insumosDemo(hoy);
  estado.pedidos = [];
  estado.contador = 0;
  estado.carrito = [];
  $('#mensaje-pedido').textContent = '';
  pintarTodo();
  avisar('Demostración reiniciada: pedidos e inventario vuelven a los datos iniciales.');
});

// ---------- Inventario ----------
const ETIQUETA_VENCIMIENTO = {
  vigente: 'ok',
  'por vencer': 'alerta',
  vencido: 'peligro',
  'no perecible': 'neutra',
};

function formatearStock(valor) {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(2).replace(/0$/, '');
}

function pintarInventario() {
  const insumos = estado.insumos;
  const porReponer = insumos.filter(necesitaReabastecer).length;
  const porVencer = insumos.filter((i) => estadoVencimiento(i, hoy) === 'por vencer').length;
  const vencidos = insumos.filter((i) => estadoVencimiento(i, hoy) === 'vencido').length;

  $('#indicadores-inventario').innerHTML = `
    <div class="indicador"><strong>${insumos.length}</strong><span>insumos registrados</span></div>
    <div class="indicador"><strong>${porReponer}</strong><span>por debajo del stock mínimo</span></div>
    <div class="indicador"><strong>${porVencer}</strong><span>por vencer en 7 días</span></div>
    <div class="indicador"><strong>${vencidos}</strong><span>vencidos</span></div>`;

  $('#tabla-insumos').innerHTML = insumos
    .map((i) => {
      const estadoInsumo = estadoVencimiento(i, hoy);
      const dias = i.vence ? diasParaVencer(i.vence, hoy) : null;
      const plural = (n) => (Math.abs(n) === 1 ? 'día' : 'días');
      let detalle = estadoInsumo;
      if (dias !== null) {
        detalle = dias < 0 ? `${estadoInsumo} (hace ${-dias} ${plural(dias)})` : `${estadoInsumo} (${dias} ${plural(dias)})`;
      }
      const reponer = cantidadAReponer(i);
      return `
      <tr>
        <td>${i.nombre}</td>
        <td>${formatearStock(i.stock)} ${i.unidad}</td>
        <td>${i.stockMinimo} ${i.unidad}</td>
        <td>${reponer > 0 ? `<span class="etiqueta alerta">${formatearStock(reponer)} ${i.unidad}</span>` : '—'}</td>
        <td><span class="etiqueta ${ETIQUETA_VENCIMIENTO[estadoInsumo]}">${detalle}</span></td>
      </tr>`;
    })
    .join('');
}

// ---------- Ventas y cierre de caja ----------
function pintarVentas() {
  $('#tabla-ventas').innerHTML = VENTAS_DEMO.map(
    (v) => `
      <tr>
        <td>${v.id}</td>
        <td>${v.hora}</td>
        <td class="detalle">${v.items.map((it) => `${it.cantidad} × ${it.producto}`).join(', ')}</td>
        <td>${v.metodoPago}</td>
        <td>${formatearPrecio(subtotalVenta(v))}</td>
      </tr>`
  ).join('');

  const cierre = cierreDeCaja(VENTAS_DEMO);
  $('#resumen-cierre').innerHTML = `
    <dt>Ventas registradas</dt><dd>${cierre.cantidadVentas}</dd>
    <dt>Efectivo</dt><dd>${formatearPrecio(cierre.efectivo)}</dd>
    <dt>Tarjeta</dt><dd>${formatearPrecio(cierre.tarjeta)}</dd>
    <dt>Yape</dt><dd>${formatearPrecio(cierre.yape)}</dd>
    <dt class="total">Total del día</dt><dd class="total">${formatearPrecio(cierre.total)}</dd>`;

  // Verificación independiente: suma directa de las ventas registradas.
  const sumaVentas = VENTAS_DEMO.reduce((suma, v) => suma + subtotalVenta(v), 0);
  const cuadre = $('#estado-cuadre');
  if (Math.abs(sumaVentas - cierre.total) < 0.01) {
    cuadre.className = 'cuadre correcto';
    cuadre.textContent = 'Cuadre correcto: el total coincide con la suma de las ventas.';
  } else {
    cuadre.className = 'cuadre descuadre';
    cuadre.textContent = `Descuadre: las ventas suman ${formatearPrecio(sumaVentas)} y el cierre muestra ${formatearPrecio(cierre.total)}.`;
  }
}

// ---------- Reserva de tortas temáticas (feature flag) ----------
$('#form-reserva').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const resultado = $('#resultado-reserva');
  try {
    const precio = cotizarTortaTematica(Number($('#porciones').value), $('#decoracion').value);
    resultado.textContent = `Torta "${$('#tematica').value}": precio estimado ${formatearPrecio(precio)} (demostración).`;
  } catch (error) {
    resultado.textContent = error.message;
  }
});

async function aplicarFlags() {
  try {
    const respuesta = await fetch('config/flags.json', { cache: 'no-store' });
    const flags = await respuesta.json();
    $('#pestana-reservas').hidden = !flags.reservaTortasTematicas;
  } catch {
    $('#pestana-reservas').hidden = true;
  }
}

// ---------- Versión publicada ----------
// El archivo config/version.json lo genera el script de despliegue (CD 1, CD 2 o CD 3).
async function mostrarVersion() {
  const destino = $('#version-sitio');
  try {
    const respuesta = await fetch('config/version.json', { cache: 'no-store' });
    if (!respuesta.ok) throw new Error('sin versión');
    const v = await respuesta.json();
    const restaurada = v.tipo === 'rollback' ? ' (versión restaurada)' : '';
    destino.textContent = `Versión ${v.version}${restaurada} · publicada el ${v.fecha} · commit ${v.commit}`;
    destino.classList.toggle('restaurada', v.tipo === 'rollback');
  } catch {
    destino.textContent = 'Versión local de desarrollo';
  }
}

// ---------- Inicio ----------
function pintarTodo() {
  pintarCarrito();
  pintarPedidos();
  pintarInventario();
}

cargarEstado();
pintarCatalogo();
pintarTodo();
pintarVentas();
aplicarFlags();
mostrarVersion();
