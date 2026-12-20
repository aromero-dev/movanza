// =====================================================
// carrito.js — El carrito, guardado en el navegador
// Depende de: config.js (CLAVE_CARRITO).
//
// Cada item del carrito tiene esta forma:
// {
//   productoId, colorId, talleId, cantidad,      ← lo que va al back
//   nombre, precio, foto,                         ← para mostrar sin pedir al back
//   colorNombre, colorHex, talleNombre,
//   noDisponible                                  ← lo marca carrito-pagina.js
// }
// =====================================================

const CANTIDAD_MAXIMA = 99;   // igual que @Max(99) de OrderItemRequestDto

// ---------- Leer y guardar ----------

// Devuelve la lista de items (o lista vacía)
function leerCarrito() {
    try {
        const texto = localStorage.getItem(CLAVE_CARRITO);
        return texto ? JSON.parse(texto) : [];
    } catch (e) {
        // Si alguien tocó el localStorage a mano y quedó roto, arrancamos de cero
        return [];
    }
}

// Pisa el carrito entero y actualiza el numerito de la barra
function guardarCarrito(items) {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
    actualizarContadorCarrito();
}

// "Clave" de una combinación: mismo producto + color + talle = misma fila.
// Es como el equals() de un item.
function claveItem(item) {
    return item.productoId + "-" + item.colorId + "-" + item.talleId;
}

// ---------- Operaciones ----------

// Agrega un item. Si la combinación ya estaba, suma la cantidad.
function agregarAlCarrito(nuevo) {
    const items = leerCarrito();
    const existente = items.find(i => claveItem(i) === claveItem(nuevo));

    if (existente) {
        existente.cantidad = Math.min(existente.cantidad + nuevo.cantidad, CANTIDAD_MAXIMA);
        // Refrescamos los datos de muestra por si cambió el precio o la foto
        existente.nombre = nuevo.nombre;
        existente.precio = nuevo.precio;
        existente.foto = nuevo.foto;
    } else {
        items.push({ ...nuevo, cantidad: Math.min(nuevo.cantidad, CANTIDAD_MAXIMA) });
    }
    guardarCarrito(items);
}

// Cambia la cantidad de una fila (los botones −/+ de carrito.html).
// Si queda en 0 o menos, la saca.
function cambiarCantidad(clave, cantidad) {
    if (cantidad <= 0) {
        quitarDelCarrito(clave);
        return;
    }
    const items = leerCarrito();
    const item = items.find(i => claveItem(i) === clave);
    if (item) {
        item.cantidad = Math.min(cantidad, CANTIDAD_MAXIMA);
        guardarCarrito(items);
    }
}

// Saca una fila (la X)
function quitarDelCarrito(clave) {
    guardarCarrito(leerCarrito().filter(i => claveItem(i) !== clave));
}

// Después de confirmar el pedido
function vaciarCarrito() {
    localStorage.removeItem(CLAVE_CARRITO);
    actualizarContadorCarrito();
}

// ---------- Cuentas ----------

// Cantidad de prendas (no de filas): 2 joggers + 1 bermuda = 3
function cantidadPrendas(items = leerCarrito()) {
    return items.reduce((suma, i) => suma + i.cantidad, 0);
}

// Precio de una fila
function subtotalItem(item) {
    return Number(item.precio) * item.cantidad;
}

// Total del carrito (sin descuento; el 5% lo calcula precioEfectivo de util.js)
function totalCarrito(items = leerCarrito()) {
    return items.reduce((suma, i) => suma + subtotalItem(i), 0);
}

// ¿Hay algo que ya no se puede comprar? (bloquea "Finalizar compra")
function hayNoDisponibles(items = leerCarrito()) {
    return items.some(i => i.noDisponible);
}

// Lista para el campo "items" de OrderRequestDto.
// El precio NO se manda: el back lo saca de la base (no se puede trampear).
function itemsParaPedido(items = leerCarrito()) {
    return items.map(i => ({
        productId: i.productoId,
        colorId: i.colorId,
        sizeId: i.talleId,
        quantity: i.cantidad
    }));
}

// ---------- Contador de la barra ----------

// Pone la cantidad de prendas en #contador-carrito (oculto si es 0)
function actualizarContadorCarrito() {
    const contador = document.getElementById("contador-carrito");
    if (!contador) return;
    const cantidad = cantidadPrendas();
    contador.textContent = cantidad > 99 ? "99+" : cantidad;
    contador.hidden = cantidad === 0;
}

// Al cargar cualquier página de la tienda, el contador ya aparece bien
actualizarContadorCarrito();

// Si tiene la tienda abierta en dos pestañas y agrega en una,
// la otra se entera y actualiza el número
window.addEventListener("storage", evento => {
    if (evento.key === CLAVE_CARRITO) actualizarContadorCarrito();
});