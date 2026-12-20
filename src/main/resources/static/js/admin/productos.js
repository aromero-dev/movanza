// =====================================================
// productos.js — Lista de productos del panel (admin/productos.html)
// Depende de: config.js, util.js, api.js, panel.js
// =====================================================

let productos = [];          // ProductSummaryDto[] (todos, visibles y ocultos)
const nombresSeccion = {};   // categoryId → nombre, sacado del select del HTML

iniciarPaginaPanel();
leerNombresSeccion();
activarFiltros();
cargarProductos();

// ProductSummaryDto trae categoryId pero no el nombre.
// En vez de repetir "1 = Joggers..." acá, lo leemos de las opciones del select.
function leerNombresSeccion() {
    document.querySelectorAll("#filtro-seccion option").forEach(opcion => {
        if (opcion.value) nombresSeccion[opcion.value] = opcion.textContent;
    });
}

// ---------- Cargar ----------

async function cargarProductos() {
    try {
        productos = await apiGet("/admin/products");
        // Ordenados por nombre (el back los manda por id)
        productos.sort((a, b) => a.name.localeCompare(b.name, "es"));
        mostrarProductos();
    } catch (error) {
        document.getElementById("bloque-error").hidden = false;
    } finally {
        document.getElementById("productos-cargando").hidden = true;
    }
}

// ---------- Filtros (en el front) ----------

function activarFiltros() {
    document.getElementById("buscar").addEventListener("input", mostrarProductos);
    document.getElementById("filtro-seccion").addEventListener("change", mostrarProductos);
    document.getElementById("ver-ocultos").addEventListener("change", mostrarProductos);
}

function pasaFiltros(producto) {
    const texto = document.getElementById("buscar").value.trim().toLowerCase();
    const seccion = document.getElementById("filtro-seccion").value;   // "" o "1", "2", "3"
    const verOcultos = document.getElementById("ver-ocultos").checked;

    if (!verOcultos && !producto.active) return false;
    if (seccion && String(producto.categoryId) !== seccion) return false;
    if (texto && !producto.name.toLowerCase().includes(texto)) return false;
    return true;
}

// ---------- Mostrar ----------

function mostrarProductos() {
    const tbody = document.getElementById("lista-productos");
    const tabla = document.getElementById("tabla-productos");
    const plantilla = document.getElementById("plantilla-fila-producto");
    const vacio = document.getElementById("bloque-vacio");
    const cantidad = document.getElementById("cantidad-productos");
    tbody.innerHTML = "";

    // Sin ningún producto cargado → "Todavía no hay productos"
    if (productos.length === 0) {
        tabla.hidden = true;
        cantidad.hidden = true;
        vacio.hidden = false;
        return;
    }
    vacio.hidden = true;

    const visibles = productos.filter(pasaFiltros);
    tabla.hidden = visibles.length === 0;
    cantidad.hidden = false;
    cantidad.textContent = visibles.length === 0
        ? "Ningún producto coincide con la búsqueda."
        : (visibles.length === 1 ? "1 producto" : visibles.length + " productos");

    visibles.forEach(producto => {
        const fila = plantilla.content.cloneNode(true);
        const tr = fila.querySelector("tr");

        const img = fila.querySelector(".miniatura-tabla");
        img.src = producto.mainPhotoUrl || "../img/logo.png";
        img.alt = producto.name;
        if (!producto.mainPhotoUrl) img.classList.add("sin-foto");

        fila.querySelector(".producto-nombre").textContent = producto.name;
        fila.querySelector(".producto-seccion").textContent = nombresSeccion[producto.categoryId] || "-";
        fila.querySelector(".producto-precio").textContent = formatearPlata(producto.price);
        fila.querySelector(".boton-editar").href = "producto-form.html?id=" + producto.id;

        const botonOcultar = fila.querySelector(".boton-ocultar");
        if (producto.active) {
            botonOcultar.addEventListener("click", () => ocultarProducto(producto, botonOcultar));
        } else {
            tr.classList.add("oculto");
            const etiqueta = fila.querySelector(".producto-estado");
            etiqueta.textContent = "Oculto";
            etiqueta.classList.add("etiqueta-oculto");
            botonOcultar.hidden = true;
        }

        tbody.appendChild(fila);
    });
}

// ---------- Ocultar ----------

async function ocultarProducto(producto, boton) {
    const seguro = window.confirm(
        "¿Ocultar \"" + producto.name + "\"?\n\n" +
        "Deja de verse en la tienda. Los pedidos que ya lo tienen no cambian."
    );
    if (!seguro) return;

    boton.disabled = true;
    boton.textContent = "Ocultando…";

    try {
        await apiDelete("/admin/products/" + producto.id);   // 204, borrado lógico
        producto.active = false;
        mostrarMensaje("\"" + producto.name + "\" quedó oculto.");
        mostrarProductos();
    } catch (error) {
        mostrarMensaje(error.message, "error", 5000);
        boton.disabled = false;
        boton.textContent = "Ocultar";
    }
}