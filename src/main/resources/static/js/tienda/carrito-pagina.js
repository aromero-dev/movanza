// =====================================================
// carrito-pagina.js — Página del carrito (carrito.html)
// Depende de: config.js, util.js, api.js, carrito.js
// (Se llama "carrito-pagina" para no confundirse con comun/carrito.js,
//  que es el que guarda los datos.)
// =====================================================

iniciarPaginaTienda();
activarBotonFinalizar();
revalidarYMostrar();

// ---------- Revalidar con el back ----------

// Lo guardado en el navegador puede estar viejo: un producto oculto,
// un color borrado, un precio que cambió. Antes de mostrar, preguntamos.
async function revalidarYMostrar() {
    const items = leerCarrito();

    if (items.length === 0) {
        mostrarCarrito();
        return;
    }

    // Un pedido por producto DISTINTO (3 filas del mismo jogger = 1 pedido)
    const idsDistintos = [...new Set(items.map(i => i.productoId))];

    // Todos a la vez. Cada uno atrapa su propio error para que
    // si falla uno, los otros igual se procesen.
    const resultados = await Promise.all(idsDistintos.map(async id => {
        try {
            return { id, producto: await apiGet("/products/" + id), estado: "ok" };
        } catch (error) {
            return { id, producto: null, estado: error.status === 404 ? "no-existe" : "error" };
        }
    }));

    let huboErrorDeConexion = false;

    items.forEach(item => {
        const resultado = resultados.find(r => r.id === item.productoId);

        if (resultado.estado === "error") {
            // No sabemos: lo dejamos como estaba
            huboErrorDeConexion = true;
            return;   // en un forEach, return = "continue"
        }

        if (resultado.estado === "no-existe") {
            item.noDisponible = true;
            return;
        }

        const producto = resultado.producto;
        const colorSigue = producto.colors.some(c => c.id === item.colorId);
        const talleSigue = producto.sizes.some(t => t.id === item.talleId);
        item.noDisponible = !colorSigue || !talleSigue;

        // Refrescamos lo que se muestra (por si cambió el precio, el nombre o la foto)
        item.nombre = producto.name;
        item.precio = producto.price;
        const foto = producto.photos.find(f => f.isMain) || producto.photos[0];
        item.foto = foto ? foto.url : null;
    });

    guardarCarrito(items);   // queda guardado, así checkout.js también lo sabe
    mostrarCarrito();

    if (huboErrorDeConexion) {
        mostrarMensaje("No pudimos revisar todos los productos. Probá recargar la página.", "error", 5000);
    }
}

// ---------- Mostrar ----------

// Dibuja todo de nuevo según lo que hay guardado.
// Se llama al cargar y después de cada −, + o ✕.
function mostrarCarrito() {
    const items = leerCarrito();
    document.getElementById("carrito-cargando").hidden = true;

    if (items.length === 0) {
        document.getElementById("bloque-carrito").hidden = true;
        document.getElementById("bloque-vacio").hidden = false;
        return;
    }

    document.getElementById("bloque-vacio").hidden = true;
    document.getElementById("bloque-carrito").hidden = false;

    const lista = document.getElementById("lista-carrito");
    const plantilla = document.getElementById("plantilla-fila");
    lista.innerHTML = "";

    items.forEach(item => {
        const fila = plantilla.content.cloneNode(true);
        const li = fila.querySelector(".fila-carrito");
        const clave = claveItem(item);
        const linkProducto = "producto.html?id=" + item.productoId;

        // Foto y nombre llevan al producto
        fila.querySelector(".fila-foto").href = linkProducto;
        const img = fila.querySelector("img");
        img.src = item.foto || "img/logo.png";
        img.alt = item.nombre;
        if (!item.foto) img.classList.add("sin-foto");

        const nombre = fila.querySelector(".fila-nombre");
        nombre.href = linkProducto;
        nombre.textContent = item.nombre;

        fila.querySelector(".fila-detalle").textContent = item.colorNombre + " · Talle " + item.talleNombre;
        fila.querySelector(".fila-cantidad").textContent = item.cantidad;
        fila.querySelector(".fila-subtotal").textContent = formatearPlata(subtotalItem(item));

        // No disponible: aviso, fila apagada y sin −/+ (solo se puede sacar)
        if (item.noDisponible) {
            li.classList.add("no-disponible");
            fila.querySelector(".fila-aviso").hidden = false;
            fila.querySelector(".fila-menos").disabled = true;
            fila.querySelector(".fila-mas").disabled = true;
        } else {
            fila.querySelector(".fila-menos").disabled = item.cantidad === 1;
            fila.querySelector(".fila-mas").disabled = item.cantidad >= CANTIDAD_MAXIMA;
        }

        // Botones de la fila
        fila.querySelector(".fila-menos").addEventListener("click", () => {
            cambiarCantidad(clave, item.cantidad - 1);
            mostrarCarrito();
        });
        fila.querySelector(".fila-mas").addEventListener("click", () => {
            cambiarCantidad(clave, item.cantidad + 1);
            mostrarCarrito();
        });
        fila.querySelector(".fila-quitar").addEventListener("click", () => {
            quitarDelCarrito(clave);
            mostrarCarrito();
        });

        lista.appendChild(fila);
    });

    mostrarResumen(items);
}

function mostrarResumen(items) {
    const prendas = cantidadPrendas(items);
    const total = totalCarrito(items);

    document.getElementById("resumen-prendas").textContent = prendas;
    document.getElementById("resumen-total").textContent = formatearPlata(total);
    document.getElementById("resumen-efectivo").textContent = formatearPlata(precioEfectivo(total));

    // Con prendas no disponibles, no se puede seguir
    const bloquear = hayNoDisponibles(items);
    document.getElementById("aviso-no-disponibles").hidden = !bloquear;
    const finalizar = document.getElementById("boton-finalizar");
    finalizar.classList.toggle("deshabilitado", bloquear);
    finalizar.setAttribute("aria-disabled", bloquear);
}

// ---------- Botón Finalizar ----------

// Es un <a>, no un <button>, así que no tiene "disabled":
// frenamos el clic a mano si está bloqueado
function activarBotonFinalizar() {
    document.getElementById("boton-finalizar").addEventListener("click", evento => {
        if (hayNoDisponibles()) {
            evento.preventDefault();
            mostrarMensaje("Sacá las prendas no disponibles para seguir.", "error");
        }
    });
}