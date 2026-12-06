# Manual de usuario del sistema web – Dulce Arte

El sistema web de **Panadería y Pastelería "Dulce Arte" S.A.C.** permite consultar el catálogo,
registrar pedidos online, controlar el inventario de insumos y revisar el cierre de caja del día.

- **Dirección:** https://bullonangel1-debug.github.io/dulce-arte-web/
- **Requisitos:** un navegador actualizado (Chrome, Edge, Firefox o Safari), en computadora o celular.
- **Datos:** el sistema es un prototipo académico; todos los datos son ficticios. Los pedidos y el
  stock se guardan solo en el navegador donde se registraron.

---

## 1. Pantalla principal

En la parte superior están el nombre de la empresa y las pestañas de los módulos:
**Catálogo**, **Pedidos**, **Inventario**, **Ventas** y **Tortas temáticas**. Al pulsar una pestaña se
muestra su módulo. En el pie de la página se indica la versión publicada del sistema.

## 2. Catálogo

1. Escriba en **Buscar** parte del nombre del producto (por ejemplo, "turrón"). No importa si usa
   tildes o mayúsculas.
2. Elija una **Categoría** para ver solo Panadería, Pastelería, Postres o Salados.
3. Pulse **Agregar al pedido** en un producto para añadir una unidad al carrito. El número junto a la
   pestaña **Pedidos** indica cuántas unidades hay en el carrito.

## 3. Pedidos

### 3.1 Armar el pedido
1. En **Nuevo pedido**, elija el **Producto**, escriba la **Cantidad** (1 a 50) y pulse **Agregar**.
2. Para cambiar una cantidad, edítela en la tabla del carrito. Para quitar un producto, pulse **×**.

### 3.2 Registrar el pedido
1. Escriba el nombre del **Cliente** (mínimo 3 letras) y su **Celular** (9 dígitos, empieza con 9).
2. Elija **Recojo en tienda** o **Delivery**.
3. Revise los totales:

| Concepto | Regla |
|---|---|
| Descuento | 10 % cuando el subtotal llega a S/ 200 |
| Delivery | S/ 7.00; gratis cuando el pedido llega a S/ 100 |

4. Pulse **Registrar pedido**. El sistema asigna un código (por ejemplo **PED-0001**) y descuenta del
   inventario los insumos que usa cada producto.

Si algún insumo no alcanza o está **vencido**, el sistema lo avisa en rojo y no registra el pedido.
Por ejemplo, el cheesecake de fresa no se puede pedir mientras las fresas estén vencidas.

### 3.3 Seguir el pedido
En **Pedidos registrados**, cada pedido avanza por estos estados con el botón **Pasar a …**:

`registrado → en preparación → listo → entregado`

- **Cancelar** solo está disponible mientras el pedido está **registrado**; los insumos vuelven al
  inventario.
- Los indicadores superiores muestran los pedidos registrados, pendientes, entregados y el total vendido.
- **Reiniciar demostración** borra los pedidos y devuelve el inventario a los datos iniciales.

## 4. Inventario

La tabla muestra cada insumo con su stock, el stock mínimo y la cantidad que conviene reponer.

| Etiqueta | Significado |
|---|---|
| vigente | El insumo vence en más de 7 días |
| por vencer | Vence en los próximos 7 días |
| vencido | Ya venció; no se puede usar en pedidos |
| no perecible | No tiene fecha de vencimiento |

La columna **A reponer** indica cuánto comprar para llegar al doble del stock mínimo.

## 5. Ventas y cierre de caja

Muestra las ventas del día con su método de pago y el **Cierre de caja** con los totales en efectivo,
tarjeta y Yape. El mensaje **Cuadre correcto** confirma que el total coincide con la suma de las ventas.

## 6. Tortas temáticas

1. Escriba la **Temática** (por ejemplo, "Frozen").
2. Indique las **Porciones** (10 a 100) y el nivel de **Decoración**.
3. Pulse **Cotizar**. El precio se calcula a S/ 4.50 por porción más el recargo de decoración
   (media: S/ 30; alta: S/ 60).

Esta pestaña se activa o desactiva con el feature flag `reservaTortasTematicas`.

## 7. Preguntas frecuentes

| Pregunta | Respuesta |
|---|---|
| ¿Por qué no veo mis pedidos en otro celular? | Los datos de la demostración se guardan solo en el navegador donde se registraron. |
| ¿Por qué no puedo registrar un pedido? | Revise el mensaje en rojo: falta el nombre, el celular es incorrecto o un insumo no alcanza. |
| ¿Cómo sé qué versión estoy usando? | El pie de la página indica la versión, la fecha de publicación y el commit. |
