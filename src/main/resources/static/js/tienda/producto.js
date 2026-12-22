// =====================================================
// producto.js — Detalle de un producto (producto.html?id=N)
// Depende de: config.js, util.js, api.js, carrito.js
// =====================================================

// "Estado" de la página: como los atributos de un objeto
let producto = null;        // ProductDetailDto que vino del back
let colorElegido = null;    // ColorDto
let talleElegido = null;    // SizeDto
let cantidad = 1;

iniciarPaginaTienda();
activarControles();
cargarProducto();

// ---------- Carga ----------

async function cargarProducto() {
    const id = Number(leerParametro("id"));
    if (!Number.isInteger(id) || id <= 0) {
        mostrarBloque("bloque-no-disponible");
        return;
    }

    try {
        producto = await apiGet("/products/" + id);
    } catch (error) {
        // 404 = no existe o está oculto (active = false)
        mostrarBloque(error.status === 404 ? "bloque-no-disponible" : "bloque-error");
        return;
    }

    mostrarProducto();
    mostrarBloque("bloque-producto");
}

// Muestra uno de los 3 bloques y esconde los otros
function mostrarBloque(idVisible) {
    ["bloque-producto", "bloque-no-disponible", "bloque-error"].forEach(id => {
        document.getElementById(id).hidden = (id !== idVisible);
    });
}

// ---------- Mostrar datos ----------

function mostrarProducto() {
    document.title = "Movanza · " + producto.name;
    document.getElementById("producto-nombre").textContent = producto.name;
    document.getElementById("ruta-nombre").textContent = producto.name;
    document.getElementById("producto-precio").textContent = formatearPlata(producto.price);
    document.getElementById("producto-precio-efectivo").textContent =
        formatearPlata(precioEfectivo(producto.price)) + " pagando en efectivo (5% off)";
    document.getElementById("producto-descripcion").textContent = producto.description || "";

    // La ruta "Tienda" pasa a ser el link a su sección
    const rutaCategoria = document.getElementById("ruta-categoria");
    rutaCategoria.textContent = producto.category.name;
    rutaCategoria.href = "categoria.html?id=" + producto.category.id;

    mostrarFotos();
    mostrarColores();
    mostrarTalles();
}

function mostrarFotos() {
    const principal = document.getElementById("foto-principal");
    const miniaturas = document.getElementById("miniaturas");
    miniaturas.innerHTML = "";

    // La principal primero, después el resto en el orden que vinieron
    const fotos = [...producto.photos].sort((a, b) => b.isMain - a.isMain);

    if (fotos.length === 0) {
        principal.src = "img/logo.png";
        principal.alt = "";
        principal.classList.add("sin-foto");
        return;
    }

    principal.src = fotos[0].url;
    principal.alt = producto.name;

    // Con una sola foto no hacen falta miniaturas
    if (fotos.length === 1) return;

    fotos.forEach((foto, i) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "miniatura" + (i === 0 ? " elegida" : "");
        boton.setAttribute("aria-label", "Ver foto " + (i + 1));

        const img = document.createElement("img");
        img.src = foto.url;
        img.alt = "";
        boton.appendChild(img);

        boton.addEventListener("click", () => {
            principal.src = foto.url;
            miniaturas.querySelectorAll(".miniatura").forEach(m => m.classList.remove("elegida"));
            boton.classList.add("elegida");
        });

        miniaturas.appendChild(boton);
    });
}

// Un círculo por color, pintado con su hexCode
function mostrarColores() {
    const contenedor = document.getElementById("opciones-color");
    contenedor.innerHTML = "";

    producto.colors.forEach(color => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "opcion-color";
        boton.style.backgroundColor = color.hexCode;
        boton.title = color.name;
        boton.setAttribute("aria-label", color.name);
        boton.setAttribute("aria-pressed", "false");

        boton.addEventListener("click", () => {
            colorElegido = color;
            marcarElegido(contenedor, boton);
            document.getElementById("color-elegido-nombre").textContent = "· " + color.name;
            actualizarBotonAgregar();
        });

        contenedor.appendChild(boton);
    });
}

// Un botón por talle
function mostrarTalles() {
    const contenedor = document.getElementById("opciones-talle");
    contenedor.innerHTML = "";

    producto.sizes.forEach(talle => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "opcion-talle";
        boton.textContent = talle.name;
        boton.setAttribute("aria-pressed", "false");

        boton.addEventListener("click", () => {
            talleElegido = talle;
            marcarElegido(contenedor, boton);
            actualizarBotonAgregar();
        });

        contenedor.appendChild(boton);
    });
}

// Deja marcado solo el botón tocado (como un radio button)
function marcarElegido(contenedor, botonElegido) {
    contenedor.querySelectorAll("button").forEach(b => {
        b.classList.remove("elegido");
        b.setAttribute("aria-pressed", "false");
    });
    botonElegido.classList.add("elegido");
    botonElegido.setAttribute("aria-pressed", "true");
}

// ---------- Controles ----------

function activarControles() {
    document.getElementById("boton-menos").addEventListener("click", () => cambiarCantidadElegida(-1));
    document.getElementById("boton-mas").addEventListener("click", () => cambiarCantidadElegida(1));
    document.getElementById("boton-agregar").addEventListener("click", agregar);

    // Cerrar el cartel: botón, clic afuera o tecla Escape
    const cartel = document.getElementById("cartel-agregado");
    document.getElementById("boton-seguir").addEventListener("click", cerrarCartel);
    cartel.addEventListener("click", evento => {
        if (evento.target === cartel) cerrarCartel();
    });
    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape" && !cartel.hidden) cerrarCartel();
    });
}

function cambiarCantidadElegida(diferencia) {
    cantidad = Math.min(Math.max(cantidad + diferencia, 1), CANTIDAD_MAXIMA);
    document.getElementById("cantidad").textContent = cantidad;
    document.getElementById("boton-menos").disabled = cantidad === 1;
}

// Prende "Agregar" solo con color Y talle elegidos
function actualizarBotonAgregar() {
    const listo = colorElegido !== null && talleElegido !== null;
    document.getElementById("boton-agregar").disabled = !listo;
    document.getElementById("ayuda-agregar").hidden = listo;
}

// ---------- Agregar al carrito ----------

function agregar() {
    if (!colorElegido || !talleElegido) return;

    const fotoPrincipal = producto.photos.find(f => f.isMain) || producto.photos[0];

    agregarAlCarrito({
        productoId: producto.id,
        colorId: colorElegido.id,
        talleId: talleElegido.id,
        cantidad: cantidad,
        nombre: producto.name,
        precio: producto.price,
        foto: fotoPrincipal ? fotoPrincipal.url : null,
        colorNombre: colorElegido.name,
        colorHex: colorElegido.hexCode,
        talleNombre: talleElegido.name
    });

    abrirCartel();
    // La selección NO se borra: si quiere otra igual, toca "Agregar" de nuevo
}

function abrirCartel() {
    const prendas = cantidadPrendas();
    document.getElementById("cartel-resumen").textContent =
        cantidad + " × " + producto.name + " · " + colorElegido.name + " · " + talleElegido.name;
    document.getElementById("cartel-prendas").textContent =
        prendas === 1 ? "1 prenda" : prendas + " prendas";
    document.getElementById("cartel-total").textContent = formatearPlata(totalCarrito());

    document.getElementById("cartel-agregado").hidden = false;
    document.getElementById("boton-seguir").focus();
}

function cerrarCartel() {
    document.getElementById("cartel-agregado").hidden = true;
    document.getElementById("boton-agregar").focus();
}