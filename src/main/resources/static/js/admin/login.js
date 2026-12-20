// =====================================================
// login.js — Entrada al panel (admin/login.html)
// Depende de: config.js, util.js, api.js
// =====================================================

const formLogin = document.getElementById("form-login");
const avisoVencida = document.getElementById("aviso-vencida");
const errorLogin = document.getElementById("error-login");
const botonIngresar = document.getElementById("boton-ingresar");

// Si llegó acá por un 401 en otra página del panel, api.js agregó ?vencida=1
avisoVencida.hidden = leerParametro("vencida") !== "1";

formLogin.addEventListener("submit", ingresar);

async function ingresar(evento) {
    evento.preventDefault();   // que el form no recargue la página

    const usuario = formLogin.elements["username"].value.trim();
    const clave = formLogin.elements["password"].value;   // la clave NO se recorta: un espacio puede ser parte

    if (!usuario || !clave) {
        mostrarErrorLogin("Completá usuario y contraseña.");
        return;
    }

    errorLogin.hidden = true;
    botonIngresar.disabled = true;
    botonIngresar.textContent = "Ingresando…";

    try {
        const ok = await apiLogin(usuario, clave);   // true = 200, false = 401

        if (ok) {
            window.location.href = "pedidos.html";   // el inicio del panel
            return;
        }
        mostrarErrorLogin("Usuario o contraseña incorrectos.");
        formLogin.elements["password"].value = "";
        formLogin.elements["password"].focus();

    } catch (error) {
        // Sin conexión, 500, etc.: el mensaje ya viene armado desde api.js
        mostrarErrorLogin(error.message);
    }

    botonIngresar.disabled = false;
    botonIngresar.textContent = "Ingresar";
}

function mostrarErrorLogin(texto) {
    avisoVencida.hidden = true;   // no mostrar los dos avisos juntos
    errorLogin.textContent = texto;
    errorLogin.hidden = false;
}