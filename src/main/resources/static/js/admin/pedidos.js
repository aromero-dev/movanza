// =====================================================
// pedidos.js — Inicio del panel (admin/pedidos.html)
// Depende de: config.js, util.js, api.js, panel.js
// =====================================================

const ESTADOS_HISTORIAL = ["DELIVERED", "CANCELLED"];

let pestania = "activos";        // "activos" o "historial"
let filtroEstado = "";           // "" = todos, o un OrderStatus
let pedidos = [];                // OrderSummaryDto[] de la vista actual
const detalles = new Map();      // cache: id → OrderDetailDto (no se pide dos veces)

iniciarPaginaPanel();
activarPestanias();
activarFiltroEstados();
activarBusqueda();
cargarPedidos();

// ---------- Cargar ----------

async function cargarPedidos() {
    document.getElementById("pedidos-cargando").hidden = false;
    document.getElementById("bloque-error").hidden = true;
    document.getElementById("lista-pedidos").innerHTML = "";

    let ruta;
    if (pestania === "historial") {
        ruta = "/admin/orders/history";
    } else if (filtroEstado) {
        ruta = "/admin/orders?status=" + filtroEstado;
    } else {
        ruta = "/admin/orders";
    }

    try {
        let lista = await apiGet(ruta);
        // "Todos" de Activos no muestra entregados ni cancelados (esos van al Historial)
        if (pestania === "activos") {
            lista = lista.filter(p => !ESTADOS_HISTORIAL.includes(p.status));
        }
        pedidos = lista;
        mostrarPedidos();
    } catch (error) {
        pedidos = [];
        document.getElementById("bloque-error").hidden = false;
    } finally {
        document.getElementById("pedidos-cargando").hidden = true;
    }
}

// ---------- Pestañas y filtros ----------

function activarPestanias() {
    const activos = document.getElementById("pestania-activos");
    const historial = document.getElementById("pestania-historial");

    const cambiar = (nueva) => {
        if (pestania === nueva) return;
        pestania = nueva;
        activos.classList.toggle("activa", nueva === "activos");
        historial.classList.toggle("activa", nueva === "historial");
        activos.setAttribute("aria-selected", nueva === "activos");
        historial.setAttribute("aria-selected", nueva === "historial");
        // Los chips de estado solo tienen sentido en Activos
        document.getElementById("filtro-estados").hidden = nueva === "historial";
        cargarPedidos();
    };

    activos.addEventListener("click", () => cambiar("activos"));
    historial.addEventListener("click", () => cambiar("historial"));
}

function activarFiltroEstados() {
    const chips = document.querySelectorAll("#filtro-estados .chip");
    chips.forEach(chip => {
        chip.addEventListener("click", () => {
            chips.forEach(c => c.classList.remove("activo"));
            chip.classList.add("activo");
            filtroEstado = chip.dataset.estado;   // data-estado="PENDING_PAYMENT"
            cargarPedidos();
        });
    });
}

// Búsqueda y fecha filtran la lista YA cargada: no van al back
function activarBusqueda() {
    const buscar = document.getElementById("buscar");
    const fecha = document.getElementById("filtro-fecha");

    buscar.addEventListener("input", mostrarPedidos);
    fecha.addEventListener("change", mostrarPedidos);
    document.getElementById("boton-limpiar").addEventListener("click", () => {
        buscar.value = "";
        fecha.value = "";
        mostrarPedidos();
    });
}

// ¿El pedido pasa la búsqueda y la fecha?
function pasaFiltrosLocales(pedido) {
    const texto = document.getElementById("buscar").value.trim().toLowerCase();
    const fecha = document.getElementById("filtro-fecha").value;   // "2026-12-13" o ""

    // createdAt = "2026-12-13T14:30:00": los primeros 10 caracteres son la fecha
    if (fecha && !pedido.createdAt.startsWith(fecha)) return false;
    if (!texto) return true;

    const numero = texto.replace("#", "");
    const soloDigitos = texto.replace(/\D/g, "");
    // customerPhone todavía no viene en OrderSummaryDto: si no está, se usa el del detalle ya abierto
    const telefono = (pedido.customerPhone || (detalles.get(pedido.id) || {}).customerPhone || "").replace(/\D/g, "");

    return pedido.customerName.toLowerCase().includes(texto)
        || String(pedido.id) === numero
        || (soloDigitos.length >= 3 && telefono.includes(soloDigitos));
}

// ---------- Mostrar ----------

function mostrarPedidos() {
    const lista = document.getElementById("lista-pedidos");
    const plantilla = document.getElementById("plantilla-pedido");
    lista.innerHTML = "";

    const visibles = pedidos.filter(pasaFiltrosLocales);

    const cantidad = document.getElementById("cantidad-pedidos");
    cantidad.textContent = visibles.length === 1 ? "1 pedido" : visibles.length + " pedidos";
    cantidad.hidden = visibles.length === 0;
    document.getElementById("bloque-vacio").hidden = visibles.length > 0;

    visibles.forEach(pedido => {
        const tarjeta = plantilla.content.cloneNode(true);
        const li = tarjeta.querySelector("li");
        li.dataset.id = pedido.id;

        llenarResumen(tarjeta, pedido);

        const details = tarjeta.querySelector("details");
        // "toggle" = se abrió o se cerró. Solo la primera vez que se abre pedimos el detalle.
        details.addEventListener("toggle", () => {
            if (details.open) cargarDetalle(details, pedido.id);
        });

        lista.appendChild(tarjeta);
    });
}

// La línea de arriba de la tarjeta (lo que se ve cerrado)
function llenarResumen(contenedor, pedido) {
    contenedor.querySelector(".pedido-numero").textContent = "#" + pedido.id;
    contenedor.querySelector(".pedido-cliente").textContent = pedido.customerName;
    contenedor.querySelector(".pedido-fecha").textContent = formatearFecha(pedido.createdAt);
    contenedor.querySelector(".pedido-entrega").textContent =
        NOMBRES_ENTREGA[pedido.deliveryType] + " · " + NOMBRES_PAGO[pedido.paymentMethod];
    contenedor.querySelector(".pedido-total").textContent = formatearPlata(pedido.total);

    const etiqueta = contenedor.querySelector(".etiqueta-estado");
    etiqueta.className = "etiqueta-estado estado-" + pedido.status;
    etiqueta.textContent = NOMBRES_ESTADO[pedido.status];
}

// ---------- Detalle ----------

async function cargarDetalle(details, id) {
    if (details.dataset.cargado) return;

    try {
        let detalle = detalles.get(id);
        if (!detalle) {
            detalle = await apiGet("/admin/orders/" + id);
            detalles.set(id, detalle);
        }
        llenarDetalle(details, detalle);
        details.dataset.cargado = "si";
    } catch (error) {
        details.querySelector(".pedido-detalle-cargando").textContent =
            "No se pudo cargar el detalle. Cerrá y volvé a abrir para reintentar.";
    }
}

function llenarDetalle(details, detalle) {
    details.querySelector(".detalle-cliente").textContent = detalle.customerName;
    details.querySelector(".detalle-telefono").textContent = "Tel: " + detalle.customerPhone;
    details.querySelector(".detalle-pago").textContent = "Pago: " + NOMBRES_PAGO[detalle.paymentMethod];

    // Entrega: retiro = nombre del punto; envío = datos de Andreani
    const titulo = details.querySelector(".detalle-entrega-titulo");
    const entrega = details.querySelector(".detalle-entrega");
    entrega.innerHTML = "";

    if (detalle.deliveryType === "PICKUP") {
        titulo.textContent = "Retiro";
        agregarLinea(entrega, detalle.pickupPointName || "Punto de retiro borrado");
    } else {
        titulo.textContent = "Envío (Andreani)";
        const s = detalle.shippingInfo;
        const pisoDepto = [s.floor && "Piso " + s.floor, s.apartment && "Depto " + s.apartment]
            .filter(Boolean).join(" ");
        agregarLinea(entrega, s.firstName + " " + s.lastName + " · DNI " + s.dni);
        agregarLinea(entrega, s.street + " " + s.streetNumber + (pisoDepto ? ", " + pisoDepto : ""));
        agregarLinea(entrega, s.city + ", " + s.province + " (CP " + s.postalCode + ")");
        agregarLinea(entrega, s.phone + " · " + s.email);
        if (s.notes) agregarLinea(entrega, "Aclaraciones: " + s.notes);
    }

    // Tabla de prendas
    const tbody = details.querySelector(".detalle-items");
    tbody.innerHTML = "";
    detalle.items.forEach(item => {
        const fila = document.createElement("tr");
        [item.productName, item.colorName, item.sizeName, item.quantity, formatearPlata(item.subtotal)]
            .forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor;
                fila.appendChild(celda);
            });
        tbody.appendChild(fila);
    });

    // Estado actual elegido en el select + botón Guardar
    const select = details.querySelector(".select-estado");
    select.value = detalle.status;
    const boton = details.querySelector(".boton-guardar-estado");
    boton.addEventListener("click", () => guardarEstado(details, detalle.id, select, boton));

    // WhatsApp: el link lo arma el back (WhatsAppMessageService)
    const whatsapp = details.querySelector(".link-whatsapp-pedido");
    if (detalle.whatsappUrl) {
        whatsapp.href = detalle.whatsappUrl;
    } else {
        whatsapp.hidden = true;
    }

    details.querySelector(".pedido-detalle-cargando").hidden = true;
    details.querySelector(".pedido-detalle-contenido").hidden = false;
}

function agregarLinea(contenedor, texto) {
    const p = document.createElement("p");
    p.textContent = texto;
    contenedor.appendChild(p);
}

// ---------- Cambiar estado ----------

async function guardarEstado(details, id, select, boton) {
    const nuevo = select.value;
    const pedido = pedidos.find(p => p.id === id);
    if (pedido && pedido.status === nuevo) {
        mostrarMensaje("El pedido ya está en ese estado.");
        return;
    }

    boton.disabled = true;
    boton.textContent = "Guardando…";

    try {
        const actualizado = await apiPut("/admin/orders/" + id + "/status", { status: nuevo });
        detalles.set(id, actualizado);
        if (pedido) pedido.status = actualizado.status;

        // Actualizamos la etiqueta de la tarjeta sin redibujar (así no se cierra)
        llenarResumen(details, pedido || actualizado);
        mostrarMensaje("Pedido #" + id + ": " + NOMBRES_ESTADO[actualizado.status]);

        // Si ya no corresponde a esta vista (ej. pasó a Entregado estando en Activos),
        // lo sacamos de la lista
        if (!correspondeAVista(actualizado.status)) {
            pedidos = pedidos.filter(p => p.id !== id);
            setTimeout(mostrarPedidos, 1200);
        }
    } catch (error) {
        mostrarMensaje(error.message, "error", 5000);
        select.value = pedido ? pedido.status : select.value;
    } finally {
        boton.disabled = false;
        boton.textContent = "Guardar estado";
    }
}

function correspondeAVista(estado) {
    if (pestania === "historial") return ESTADOS_HISTORIAL.includes(estado);
    if (ESTADOS_HISTORIAL.includes(estado)) return false;
    return !filtroEstado || filtroEstado === estado;
}