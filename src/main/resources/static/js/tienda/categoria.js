// =====================================================
// categoria.js — Una sección de la tienda (categoria.html?id=N)
// Depende de: config.js, util.js, api.js, carrito.js
// =====================================================

iniciarPaginaTienda();
cargarCategoria();

async function cargarCategoria() {
    const id = Number(leerParametro("id"));

    // Sin ?id= o con algo que no es número → error directo, sin ir al back
    if (!Number.isInteger(id) || id <= 0) {
        mostrarErrorCategoria("Puede que el link esté mal escrito.");
        return;
    }

    try {
        // Los dos pedidos salen A LA VEZ y esperamos a que terminen ambos
        const [categorias, productos] = await Promise.all([
            apiGet("/categories"),
            apiGet("/categories/" + id + "/products")
        ]);

        // El back devuelve lista vacía si la categoría no existe,
        // así que la buscamos en la lista para saber si es real
        const categoria = categorias.find(c => c.id === id);
        if (!categoria) {
            mostrarErrorCategoria("Puede que el link esté mal escrito.");
            return;
        }

        mostrarEncabezado(categoria);
        mostrarProductos(productos);

    } catch (error) {
        mostrarErrorCategoria("No pudimos cargar la sección. Probá de nuevo en un rato.");
    }
}

// Nombre en el título, en la ruta "Inicio / Tienda / X" y en la pestaña
function mostrarEncabezado(categoria) {
    document.getElementById("categoria-nombre").textContent = categoria.name;
    document.getElementById("ruta-nombre").textContent = categoria.name;
    document.title = "Movanza · " + categoria.name;
}

// Una tarjeta por producto, copiando la plantilla del HTML
function mostrarProductos(productos) {
    const grilla = document.getElementById("grilla-productos");
    const plantilla = document.getElementById("plantilla-producto");
    grilla.innerHTML = "";

    if (productos.length === 0) {
        document.getElementById("bloque-vacio").hidden = false;
        return;
    }

    const cantidad = document.getElementById("cantidad-productos");
    cantidad.textContent = productos.length === 1 ? "1 producto" : productos.length + " productos";
    cantidad.hidden = false;

    productos.forEach(producto => {
        // cloneNode(true) = copia de la plantilla con todo lo de adentro
        const tarjeta = plantilla.content.cloneNode(true);

        tarjeta.querySelector("a").href = "producto.html?id=" + producto.id;

        const foto = tarjeta.querySelector("img");
        if (producto.mainPhotoUrl) {
            foto.src = producto.mainPhotoUrl;
            foto.alt = producto.name;
        } else {
            // Producto sin fotos todavía: va el logo
            foto.src = "img/logo.png";
            foto.alt = "";
            foto.classList.add("sin-foto");
        }

        tarjeta.querySelector(".tarjeta-producto-nombre").textContent = producto.name;
        tarjeta.querySelector(".tarjeta-producto-precio").textContent = formatearPlata(producto.price);

        grilla.appendChild(tarjeta);
    });
}

// Muestra #bloque-error y esconde lo demás
function mostrarErrorCategoria(texto) {
    document.getElementById("categoria-nombre").textContent = "Ups";
    document.getElementById("bloque-error-texto").textContent = texto;
    document.getElementById("bloque-error").hidden = false;
}