// =====================================================
// util.js — Funciones de ayuda para todo el sitio
// Depende de: config.js (se carga antes).
// cargarPuntosPie usa apiGet de api.js: se carga después,
// pero como recién se LLAMA cuando arranca la página, ya existe.
// =====================================================

// ---------- Textos de los enums del back ----------
// Mismos nombres que los enums Java; el valor es lo que ve la persona.
const NOMBRES_ESTADO = {
    PENDING_QUOTE: "Pendiente de cotización",
    PENDING_PAYMENT: "Pendiente de pago",
    PAYMENT_CONFIRMED: "Pago confirmado",
    IN_PRODUCTION: "En confección",
    READY_FOR_PICKUP: "Listo para retirar",
    SHIPPED: "Enviado",
    DELIVERED: "Entregado",
    CANCELLED: "Cancelado"
};

const NOMBRES_ENTREGA = {
    PICKUP: "Retiro en punto",
    SHIPPING: "Envío a domicilio"
};

const NOMBRES_PAGO = {
    CASH: "Efectivo",
    TRANSFER: "Transferencia"
};

// ---------- Plata y fechas ----------

// Formateador armado UNA vez y reutilizado (como un DecimalFormat static).
const FORMATO_PLATA = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});

// 50000 → "$ 50.000"
function formatearPlata(numero) {
    return FORMATO_PLATA.format(Number(numero) || 0);
}

// Precio con 5% off, redondeado a pesos enteros (igual que OrderService)
function precioEfectivo(total) {
    return Math.round(Number(total) * (1 - DESCUENTO_EFECTIVO));
}

// "2026-12-13T14:30:00" (LocalDateTime del back) → "13/12/2026 14:30"
function formatearFecha(textoFecha) {
    if (!textoFecha) return "";
    const fecha = new Date(textoFecha);
    if (isNaN(fecha)) return textoFecha;
    return fecha.toLocaleString("es-AR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit"
    });
}

// ---------- URL ----------

// En "producto.html?id=7", leerParametro("id") → "7" (o null si no está)
function leerParametro(nombre) {
    return new URLSearchParams(window.location.search).get(nombre);
}

// ---------- Mensajes ----------

let temporizadorMensaje = null;

// Muestra el cartelito #mensaje arriba y lo esconde solo.
// tipo: "ok" o "error" (el CSS los pinta distinto)
function mostrarMensaje(texto, tipo = "ok", milisegundos = 3500) {
    const caja = document.getElementById("mensaje");
    if (!caja) return;

    caja.textContent = texto;
    caja.className = "mensaje mensaje-" + tipo;
    caja.hidden = false;

    clearTimeout(temporizadorMensaje);
    temporizadorMensaje = setTimeout(() => { caja.hidden = true; }, milisegundos);
}

// Borra los errores de un formulario (o de toda la página si no se pasa)
function limpiarErroresCampos(contenedor = document) {
    contenedor.querySelectorAll(".campo-error").forEach(span => span.textContent = "");
    contenedor.querySelectorAll(".campo-invalido").forEach(el => el.classList.remove("campo-invalido"));
}

// Pone cada error del back debajo de su campo.
// errors puede venir como mapa { "shippingInfo.email": "mensaje" }
// o como lista [ "shippingInfo.email: mensaje" ]; se aceptan las dos.
// Devuelve los mensajes que no encontraron campo, para mostrarlos aparte.
function mostrarErroresCampos(errors, contenedor = document) {
    limpiarErroresCampos(contenedor);
    const sinCampo = [];
    if (!errors) return sinCampo;

    let pares;
    if (Array.isArray(errors)) {
        pares = errors.map(linea => {
            const i = linea.indexOf(":");
            return i === -1 ? ["", linea] : [linea.slice(0, i).trim(), linea.slice(i + 1).trim()];
        });
    } else {
        pares = Object.entries(errors);
    }

    pares.forEach(([campo, mensaje]) => {
        const span = campo && contenedor.querySelector(`[data-error-de="${campo}"]`);
        if (span) {
            span.textContent = mensaje;
            const input = contenedor.querySelector(`[name="${campo}"]`);
            if (input) input.classList.add("campo-invalido");
        } else {
            sinCampo.push(mensaje);
        }
    });
    return sinCampo;
}

// ---------- Redes ----------

// Link a WhatsApp con el texto ya escrito
function armarLinkWhatsApp(texto, telefono = WHATSAPP_MARCA) {
    return "https://wa.me/" + telefono + "?text=" + encodeURIComponent(texto);
}

// Completa los href de .link-instagram y .link-whatsapp (pie, banner Seguinos)
function completarLinksRedes() {
    document.querySelectorAll(".link-instagram").forEach(a => {
        a.href = "https://www.instagram.com/" + INSTAGRAM_MARCA + "/";
    });
    document.querySelectorAll(".link-whatsapp").forEach(a => {
        a.href = armarLinkWhatsApp("Hola Movanza!");
    });
}

// ---------- Barra y pie ----------

// Botón de tres rayitas del celular: abre y cierra #menu-principal
function activarMenuMovil() {
    const boton = document.getElementById("boton-menu");
    const menu = document.getElementById("menu-principal");
    if (!boton || !menu) return;

    boton.addEventListener("click", () => {
        const abierto = menu.classList.toggle("abierto");
        boton.setAttribute("aria-expanded", abierto);
        boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
    });

    // Al tocar un link, se cierra (si no, queda tapando la página en el celu)
    menu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            menu.classList.remove("abierto");
            boton.setAttribute("aria-expanded", false);
            boton.setAttribute("aria-label", "Abrir menú");
        });
    });
}

// Llena #pie-puntos con GET /api/pickup-points (solo tienda)
async function cargarPuntosPie() {
    const lista = document.getElementById("pie-puntos");
    if (!lista) return;

    try {
        const puntos = await apiGet("/pickup-points");
        lista.innerHTML = "";
        if (puntos.length === 0) {
            const li = document.createElement("li");
            li.textContent = "Consultanos por WhatsApp";
            lista.appendChild(li);
            return;
        }
        puntos.forEach(punto => {
            const li = document.createElement("li");
            li.textContent = punto.name;
            lista.appendChild(li);
        });
    } catch (error) {
        // El pie no es importante: si falla, queda vacío y la página sigue
        console.warn("No se pudieron cargar los puntos del pie", error);
    }
}

// Lo que TODAS las páginas de la tienda hacen al arrancar.
// Cada JS de página la llama primero (inicio.js, categoria.js, etc.)
function iniciarPaginaTienda() {
    activarMenuMovil();
    completarLinksRedes();
    cargarPuntosPie();
}