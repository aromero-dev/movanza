// =====================================================
// api.js — Todas las llamadas al backend pasan por acá
// Depende de: config.js (API_BASE).
// =====================================================

// "Excepción" propia para los errores del back.
// Equivale a: class ApiError extends RuntimeException { int status; Map errors; }
class ApiError extends Error {
    constructor(status, message, errors = null) {
        super(message);
        this.status = status;   // 400, 401, 404, 409, 500... (0 = sin conexión)
        this.errors = errors;   // mapa campo → mensaje (solo en 400 de validación)
    }
}

// ---------- CSRF ----------

// Lee una cookie por nombre (el navegador las da todas juntas en un String)
function leerCookie(nombre) {
    const par = document.cookie.split("; ").find(c => c.startsWith(nombre + "="));
    return par ? decodeURIComponent(par.split("=")[1]) : null;
}

// Devuelve el token CSRF. Spring lo crea "diferido": hasta que alguien
// lo pide, la cookie XSRF-TOKEN no existe. Si no está, se lo pedimos
// a GET /api/csrf (CsrfController), que además deja la cookie puesta.
async function obtenerTokenCsrf(forzar = false) {
    const token = forzar ? null : leerCookie("XSRF-TOKEN");
    if (token) return token;

    const respuesta = await fetch(API_BASE + "/csrf");
    const datos = await respuesta.json();
    return datos.token;
}

// ---------- Función central ----------

// ruta: sin el /api adelante, ej. "/products/3"
// opciones: { metodo, cuerpo, esFormulario, reintento }
async function apiRequest(ruta, opciones = {}) {
    const metodo = opciones.metodo || "GET";
    const headers = {};
    let body;

    // El cuerpo: JSON normal, o FormData (fotos) / URLSearchParams (login)
    if (opciones.cuerpo !== undefined) {
        if (opciones.esFormulario) {
            body = opciones.cuerpo;    // el navegador pone solo el Content-Type correcto
        } else {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(opciones.cuerpo);
        }
    }

    // POST, PUT y DELETE llevan el token CSRF en el header
    if (metodo !== "GET") {
        headers["X-XSRF-TOKEN"] = await obtenerTokenCsrf();
    }

    let respuesta;
    try {
        respuesta = await fetch(API_BASE + ruta, { method: metodo, headers, body });
    } catch (e) {
        // fetch solo "explota" si no hubo respuesta (back apagado, sin internet)
        throw new ApiError(0, "No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.");
    }

    // 403 en un POST/PUT/DELETE casi siempre es token CSRF viejo:
    // pedimos uno nuevo y reintentamos UNA sola vez
    if (respuesta.status === 403 && metodo !== "GET" && !opciones.reintento) {
        await obtenerTokenCsrf(true);
        return apiRequest(ruta, { ...opciones, reintento: true });
    }

    // 401 en el panel = sesión vencida → al login con aviso.
    // (El login mismo también responde 401 si la clave está mal: ahí NO se redirige.)
    if (respuesta.status === 401 && ruta.startsWith("/admin") && ruta !== "/admin/login") {
        window.location.href = "/admin/login.html?vencida=1";
        throw new ApiError(401, "Tu sesión venció.");
    }

    // 204 No Content (borrar foto, ocultar producto, borrar punto): no hay cuerpo
    if (respuesta.status === 204) return null;

    // Leemos el cuerpo una vez. Puede venir vacío (ej. login 200 o 401).
    const texto = await respuesta.text();
    const datos = texto ? JSON.parse(texto) : null;

    if (!respuesta.ok) {
        // datos = ErrorResponseDto { status, message, errors, timestamp }
        const mensaje = (datos && datos.message) || "Algo salió mal. Intentá de nuevo.";
        throw new ApiError(respuesta.status, mensaje, datos ? datos.errors : null);
    }

    return datos;
}

// ---------- Atajos ----------

function apiGet(ruta) {
    return apiRequest(ruta);
}

function apiPost(ruta, cuerpo) {
    return apiRequest(ruta, { metodo: "POST", cuerpo });
}

function apiPut(ruta, cuerpo) {
    return apiRequest(ruta, { metodo: "PUT", cuerpo });
}

function apiDelete(ruta) {
    return apiRequest(ruta, { metodo: "DELETE" });
}

// Sube UNA foto: POST /api/admin/products/{id}/photos con @RequestParam("file")
function apiSubirFoto(productoId, archivo) {
    const formulario = new FormData();
    formulario.append("file", archivo);
    return apiRequest("/admin/products/" + productoId + "/photos", {
        metodo: "POST", cuerpo: formulario, esFormulario: true
    });
}

// ---------- Sesión del panel ----------

// formLogin de Spring espera username y password como formulario, no JSON.
// Responde 200 (bien) o 401 (mal). Devuelve true/false.
async function apiLogin(usuario, clave) {
    const datos = new URLSearchParams();
    datos.append("username", usuario);
    datos.append("password", clave);
    try {
        await apiRequest("/admin/login", { metodo: "POST", cuerpo: datos, esFormulario: true });
    } catch (error) {
        if (error.status === 401) return false;
        throw error;   // otro problema (sin conexión, 500): que lo maneje login.js
    }
    // Al loguearse, Spring cambia el token CSRF: pedimos el nuevo
    await obtenerTokenCsrf(true);
    return true;
}

// POST /api/admin/logout → 200. Después se va al login.
async function apiLogout() {
    try {
        await apiRequest("/admin/logout", { metodo: "POST" });
    } finally {
        window.location.href = "/admin/login.html";
    }
}