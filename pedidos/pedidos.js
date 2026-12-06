// Módulo de Pedidos Online – Dulce Arte S.A.C.
// Reglas de negocio del carrito, del registro de pedidos, de su seguimiento
// y del descuento automático de insumos en el inventario.
import { redondear } from '../catalogo/catalogo.js';
import { estadoVencimiento, registrarSalida } from '../inventario/inventario.js';

export const ESTADOS_PEDIDO = ['registrado', 'en preparación', 'listo', 'entregado'];
export const CANTIDAD_MAXIMA = 50;
export const COSTO_DELIVERY = 7;
export const DELIVERY_GRATIS_DESDE = 100;
export const DESCUENTO_DESDE = 200;
export const PORCENTAJE_DESCUENTO = 10;

// Insumos que consume cada producto por unidad vendida (receta simplificada).
// Las claves son los códigos del catálogo (P01…) y del inventario (I01…).
export const RECETAS = {
  P01: { I01: 0.05 },
  P02: { I01: 0.06, I02: 0.01 },
  P03: { I01: 0.08, I03: 0.04 },
  P04: { I01: 0.5, I02: 0.4, I05: 6, I06: 0.3, I08: 1 },
  P05: { I02: 0.3, I03: 0.2, I05: 4, I07: 0.4, I08: 1 },
  P06: { I01: 0.3, I02: 0.2, I03: 0.15, I08: 1 },
  P07: { I02: 0.05, I04: 0.5, I05: 1 },
  P08: { I01: 0.15, I02: 0.05, I03: 0.08 },
  P09: { I01: 0.4, I02: 0.3, I03: 0.1 },
  P10: { I01: 0.08, I03: 0.02 },
};

function validarCantidad(cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > CANTIDAD_MAXIMA) {
    throw new Error(`La cantidad debe ser un número entero de 1 a ${CANTIDAD_MAXIMA}`);
  }
}

// ---------- Carrito ----------
export function agregarAlCarrito(carrito, producto, cantidad = 1) {
  validarCantidad(cantidad);
  const existente = carrito.find((item) => item.id === producto.id);
  if (existente) {
    const nueva = existente.cantidad + cantidad;
    validarCantidad(nueva);
    return carrito.map((item) => (item.id === producto.id ? { ...item, cantidad: nueva } : item));
  }
  return [...carrito, { id: producto.id, nombre: producto.nombre, precio: producto.precio, cantidad }];
}

export function cambiarCantidad(carrito, id, cantidad) {
  if (cantidad === 0) {
    return quitarDelCarrito(carrito, id);
  }
  validarCantidad(cantidad);
  return carrito.map((item) => (item.id === id ? { ...item, cantidad } : item));
}

export function quitarDelCarrito(carrito, id) {
  return carrito.filter((item) => item.id !== id);
}

// Subtotal, descuento por pedido grande, costo de delivery y total a pagar.
export function calcularTotales(carrito, entrega = 'recojo') {
  const subtotal = redondear(carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0));
  const descuento = subtotal >= DESCUENTO_DESDE ? redondear((subtotal * PORCENTAJE_DESCUENTO) / 100) : 0;
  const conDescuento = redondear(subtotal - descuento);
  const delivery = entrega === 'delivery' && conDescuento < DELIVERY_GRATIS_DESDE && subtotal > 0 ? COSTO_DELIVERY : 0;
  return { subtotal, descuento, delivery, total: redondear(conDescuento + delivery) };
}

// ---------- Insumos ----------
export function insumosRequeridos(carrito) {
  const requeridos = {};
  for (const item of carrito) {
    const receta = RECETAS[item.id];
    if (!receta) {
      throw new Error(`El producto ${item.id} no tiene receta registrada`);
    }
    for (const [insumo, porUnidad] of Object.entries(receta)) {
      requeridos[insumo] = Math.round(((requeridos[insumo] ?? 0) + porUnidad * item.cantidad) * 1000) / 1000;
    }
  }
  return requeridos;
}

// Devuelve la lista de insumos que impiden preparar el pedido (vacía si todo está disponible).
// Un insumo vencido no se puede usar, aunque tenga stock.
export function verificarDisponibilidad(carrito, insumos, hoy) {
  const faltantes = [];
  for (const [id, necesario] of Object.entries(insumosRequeridos(carrito))) {
    const insumo = insumos.find((i) => i.id === id);
    if (!insumo) {
      faltantes.push({ id, nombre: id, necesario, disponible: 0, unidad: '', motivo: 'no registrado' });
    } else if (estadoVencimiento(insumo, hoy) === 'vencido') {
      faltantes.push({ id, nombre: insumo.nombre, necesario, disponible: 0, unidad: insumo.unidad, motivo: 'vencido' });
    } else if (insumo.stock < necesario) {
      faltantes.push({ id, nombre: insumo.nombre, necesario, disponible: insumo.stock, unidad: insumo.unidad, motivo: 'stock insuficiente' });
    }
  }
  return faltantes;
}

// ---------- Pedidos ----------
export function validarCliente(cliente) {
  const nombre = String(cliente?.nombre ?? '').trim();
  const telefono = String(cliente?.telefono ?? '').replace(/\s/g, '');
  if (nombre.length < 3) {
    throw new Error('Ingrese el nombre del cliente (mínimo 3 letras)');
  }
  if (!/^9\d{8}$/.test(telefono)) {
    throw new Error('El celular debe tener 9 dígitos y empezar con 9');
  }
  return { nombre, telefono };
}

export function codigoPedido(numero) {
  return `PED-${String(numero).padStart(4, '0')}`;
}

// Registra el pedido y descuenta del inventario los insumos que consume.
// Devuelve el pedido creado y la lista de insumos actualizada (no modifica la original).
export function crearPedido({ carrito, cliente, entrega = 'recojo', insumos, hoy, numero }) {
  if (carrito.length === 0) {
    throw new Error('El carrito está vacío');
  }
  if (!['recojo', 'delivery'].includes(entrega)) {
    throw new Error('Tipo de entrega no válido');
  }
  const datosCliente = validarCliente(cliente);
  const faltantes = verificarDisponibilidad(carrito, insumos, hoy);
  if (faltantes.length > 0) {
    const detalle = faltantes.map((f) => `${f.nombre} (${f.motivo})`).join(', ');
    throw new Error(`No se puede preparar el pedido: ${detalle}`);
  }

  const requeridos = insumosRequeridos(carrito);
  const insumosActualizados = insumos.map((insumo) =>
    requeridos[insumo.id] ? redondearStock(registrarSalida(insumo, requeridos[insumo.id])) : insumo
  );
  const fecha = hoy.toISOString();
  const pedido = {
    codigo: codigoPedido(numero),
    cliente: datosCliente,
    entrega,
    items: carrito.map((item) => ({ ...item })),
    ...calcularTotales(carrito, entrega),
    insumos: requeridos,
    estado: ESTADOS_PEDIDO[0],
    historial: [{ estado: ESTADOS_PEDIDO[0], fecha }],
  };
  return { pedido, insumos: insumosActualizados };
}

function redondearStock(insumo) {
  return { ...insumo, stock: Math.round(insumo.stock * 1000) / 1000 };
}

export function avanzarEstado(pedido, ahora) {
  const posicion = ESTADOS_PEDIDO.indexOf(pedido.estado);
  if (posicion === -1 || posicion === ESTADOS_PEDIDO.length - 1) {
    throw new Error(`El pedido ${pedido.codigo} ya no puede avanzar (${pedido.estado})`);
  }
  const estado = ESTADOS_PEDIDO[posicion + 1];
  return { ...pedido, estado, historial: [...pedido.historial, { estado, fecha: ahora.toISOString() }] };
}

// Solo se cancela un pedido que aún no entra a producción; sus insumos vuelven al inventario.
export function cancelarPedido(pedido, insumos, ahora) {
  if (pedido.estado !== 'registrado') {
    throw new Error('Solo se puede cancelar un pedido en estado "registrado"');
  }
  const insumosActualizados = insumos.map((insumo) =>
    pedido.insumos[insumo.id] ? redondearStock({ ...insumo, stock: insumo.stock + pedido.insumos[insumo.id] }) : insumo
  );
  const cancelado = {
    ...pedido,
    estado: 'cancelado',
    historial: [...pedido.historial, { estado: 'cancelado', fecha: ahora.toISOString() }],
  };
  return { pedido: cancelado, insumos: insumosActualizados };
}

// Indicadores para el panel de pedidos.
export function resumenPedidos(pedidos) {
  const porEstado = Object.fromEntries([...ESTADOS_PEDIDO, 'cancelado'].map((e) => [e, 0]));
  let totalVendido = 0;
  for (const pedido of pedidos) {
    porEstado[pedido.estado] += 1;
    if (pedido.estado !== 'cancelado') {
      totalVendido += pedido.total;
    }
  }
  return { cantidad: pedidos.length, porEstado, totalVendido: redondear(totalVendido) };
}
