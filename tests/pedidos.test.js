import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTOS } from '../catalogo/catalogo.js';
import { insumosDemo } from '../inventario/inventario.js';
import {
  RECETAS,
  agregarAlCarrito,
  cambiarCantidad,
  calcularTotales,
  insumosRequeridos,
  verificarDisponibilidad,
  crearPedido,
  avanzarEstado,
  cancelarPedido,
  resumenPedidos,
  codigoPedido,
} from '../pedidos/pedidos.js';

const HOY = new Date(2026, 11, 10, 9, 0);
const producto = (id) => PRODUCTOS.find((p) => p.id === id);
const CLIENTE = { nombre: 'María Quispe', telefono: '987654321' };

test('todos los productos del catálogo tienen receta', () => {
  for (const p of PRODUCTOS) {
    assert.ok(RECETAS[p.id], `Falta la receta de ${p.id}`);
  }
});

test('agregar el mismo producto dos veces suma la cantidad', () => {
  let carrito = agregarAlCarrito([], producto('P10'), 2);
  carrito = agregarAlCarrito(carrito, producto('P10'), 3);
  assert.equal(carrito.length, 1);
  assert.equal(carrito[0].cantidad, 5);
});

test('no se aceptan cantidades fuera del rango de 1 a 50', () => {
  assert.throws(() => agregarAlCarrito([], producto('P01'), 0));
  assert.throws(() => agregarAlCarrito([], producto('P01'), 51));
  assert.throws(() => agregarAlCarrito([], producto('P01'), 1.5));
});

test('cambiar la cantidad a cero quita el producto del carrito', () => {
  const carrito = agregarAlCarrito([], producto('P02'), 4);
  assert.deepEqual(cambiarCantidad(carrito, 'P02', 0), []);
});

test('el delivery cuesta S/ 7 en pedidos menores de S/ 100', () => {
  const carrito = agregarAlCarrito([], producto('P10'), 5); // 5 × 6 = 30
  assert.deepEqual(calcularTotales(carrito, 'delivery'), { subtotal: 30, descuento: 0, delivery: 7, total: 37 });
  assert.equal(calcularTotales(carrito, 'recojo').total, 30);
});

test('los pedidos desde S/ 200 tienen 10 % de descuento y delivery gratis', () => {
  const carrito = agregarAlCarrito([], producto('P04'), 4); // 4 × 65 = 260
  assert.deepEqual(calcularTotales(carrito, 'delivery'), { subtotal: 260, descuento: 26, delivery: 0, total: 234 });
});

test('calcula los insumos que consume el pedido', () => {
  let carrito = agregarAlCarrito([], producto('P04'), 1);
  carrito = agregarAlCarrito(carrito, producto('P10'), 5);
  const requeridos = insumosRequeridos(carrito);
  assert.equal(requeridos.I01, 0.9); // 0.5 + 5 × 0.08
  assert.equal(requeridos.I05, 6); // solo la torta usa huevos
  assert.equal(requeridos.I03, 0.1); // 5 × 0.02 de mantequilla
});

test('un insumo vencido impide preparar el producto', () => {
  const carrito = agregarAlCarrito([], producto('P05'), 1); // cheesecake usa fresas (vencidas en la demo)
  const faltantes = verificarDisponibilidad(carrito, insumosDemo(HOY), HOY);
  assert.equal(faltantes.length, 1);
  assert.equal(faltantes[0].id, 'I07');
  assert.equal(faltantes[0].motivo, 'vencido');
});

test('registrar un pedido descuenta los insumos del inventario', () => {
  const insumos = insumosDemo(HOY);
  const carrito = agregarAlCarrito([], producto('P04'), 2);
  const { pedido, insumos: despues } = crearPedido({ carrito, cliente: CLIENTE, insumos, hoy: HOY, numero: 1 });
  assert.equal(pedido.codigo, 'PED-0001');
  assert.equal(pedido.estado, 'registrado');
  assert.equal(pedido.total, 130);
  assert.equal(despues.find((i) => i.id === 'I05').stock, 108); // 120 − 12 huevos
  assert.equal(insumos.find((i) => i.id === 'I05').stock, 120); // la lista original no cambia
});

test('no se registra un pedido sin stock suficiente', () => {
  const carrito = agregarAlCarrito([], producto('P04'), 20); // necesita 6 kg de cobertura y solo hay 4 kg
  assert.throws(
    () => crearPedido({ carrito, cliente: CLIENTE, insumos: insumosDemo(HOY), hoy: HOY, numero: 2 }),
    /stock insuficiente/
  );
});

test('valida el nombre y el celular del cliente', () => {
  const carrito = agregarAlCarrito([], producto('P01'), 10);
  const base = { carrito, insumos: insumosDemo(HOY), hoy: HOY, numero: 3 };
  assert.throws(() => crearPedido({ ...base, cliente: { nombre: 'Al', telefono: '987654321' } }), /nombre/);
  assert.throws(() => crearPedido({ ...base, cliente: { nombre: 'Ana Ruiz', telefono: '12345' } }), /celular/);
  assert.throws(() => crearPedido({ ...base, carrito: [], cliente: CLIENTE }), /vacío/);
});

test('el pedido avanza por sus estados hasta "entregado"', () => {
  const carrito = agregarAlCarrito([], producto('P07'), 2);
  let { pedido } = crearPedido({ carrito, cliente: CLIENTE, insumos: insumosDemo(HOY), hoy: HOY, numero: 4 });
  pedido = avanzarEstado(pedido, HOY);
  pedido = avanzarEstado(pedido, HOY);
  pedido = avanzarEstado(pedido, HOY);
  assert.equal(pedido.estado, 'entregado');
  assert.equal(pedido.historial.length, 4);
  assert.throws(() => avanzarEstado(pedido, HOY));
});

test('cancelar un pedido registrado devuelve los insumos', () => {
  const insumos = insumosDemo(HOY);
  const carrito = agregarAlCarrito([], producto('P10'), 10);
  const creado = crearPedido({ carrito, cliente: CLIENTE, insumos, hoy: HOY, numero: 5 });
  const { pedido, insumos: devueltos } = cancelarPedido(creado.pedido, creado.insumos, HOY);
  assert.equal(pedido.estado, 'cancelado');
  assert.deepEqual(devueltos.map((i) => i.stock), insumos.map((i) => i.stock));
  assert.throws(() => cancelarPedido(avanzarEstado(creado.pedido, HOY), creado.insumos, HOY));
});

test('el resumen no cuenta los pedidos cancelados en el total vendido', () => {
  const pedidos = [
    { estado: 'entregado', total: 50 },
    { estado: 'registrado', total: 30 },
    { estado: 'cancelado', total: 99 },
  ];
  const resumen = resumenPedidos(pedidos);
  assert.equal(resumen.totalVendido, 80);
  assert.equal(resumen.porEstado.cancelado, 1);
  assert.equal(codigoPedido(27), 'PED-0027');
});
