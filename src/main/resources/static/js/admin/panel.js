// =====================================================
// js/admin/panel.js — Lo común de las 4 páginas del panel con sesión
// (pedidos, productos, producto-form, configuracion; login NO lo carga)
// Depende de: config.js, util.js, api.js
// =====================================================

// Marca en la barra el link de la página actual (clase "activo")
function marcarMenuActivo() {
    // "/admin/producto-form.html?id=3" → "producto-form.html"
    let pagina = window.location.pathname.split("/").pop();

    // El formulario de producto es parte de "Productos"
    if (pagina === "producto-form.html") pagina = "productos.html";

    document.querySelectorAll("#menu-principal a").forEach(link => {
        const esActual = link.getAttribute("href") === pagina;
        link.classList.toggle("activo", esActual);
        if (esActual) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

// Botón "Cerrar sesión": POST /api/admin/logout y al login
function activarCerrarSesion() {
    const boton = document.getElementById("boton-cerrar-sesion");
    if (!boton) return;

    boton.addEventListener("click", async () => {
        boton.disabled = true;
        boton.textContent = "Saliendo…";
        await apiLogout();   // api.js: siempre termina yendo a login.html
    });
}

// Lo que TODAS las páginas del panel hacen al arrancar.
// Cada JS de página la llama primero (pedidos.js, productos.js, etc.)
function iniciarPaginaPanel() {
    activarMenuMovil();      // de util.js: mismos ids que la tienda
    marcarMenuActivo();
    activarCerrarSesion();
}