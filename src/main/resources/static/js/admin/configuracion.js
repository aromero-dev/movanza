// =====================================================
// configuracion.js — Colores y puntos de retiro (admin/configuracion.html)
// Depende de: config.js, util.js, api.js, panel.js
// =====================================================

const formColor = document.getElementById("form-color");
const formPunto = document.getElementById("form-punto");

let colores = [];   // ColorDto[]
let puntos = [];    // PickupPointDto[]

iniciarPaginaPanel();
formColor.addEventListener("submit", agregarColor);
formPunto.addEventListener("submit", agregarPunto);
cargarTodo();

async function cargarTodo() {
    // Las dos listas a la vez; si falla una, la otra igual se muestra
    const [resColores, resPuntos] = await Promise.allSettled([
        apiGet("/admin/colors"),
        apiGet("/admin/pickup-points")
    ]);

    if (resColores.status === "fulfilled") {
        colores = resColores.value;
        mostrarColores();
    } else {
        mostrarMensaje("No se pudieron cargar los colores.", "error", 5000);
    }

    if (resPuntos.status === "fulfilled") {
        puntos = resPuntos.value;
        mostrarPuntos();
    } else {
        mostrarMensaje("No se pudieron cargar los puntos de retiro.", "error", 5000);
    }
}

// Ordena por nombre respetando acentos y ñ
function porNombre(a, b) {
    return a.name.localeCompare(b.name, "es");
}

// ========== COLORES (solo listar y agregar) ==========

function mostrarColores() {
    const lista = document.getElementById("lista-colores");
    const plantilla = document.getElementById("plantilla-color");
    lista.innerHTML = "";
    document.getElementById("colores-vacio").hidden = colores.length > 0;

    [...colores].sort(porNombre).forEach(color => {
        const item = plantilla.content.cloneNode(true);
        item.querySelector(".circulo-color").style.backgroundColor = color.hexCode;
        item.querySelector(".item-color-nombre").textContent = color.name;
        item.querySelector(".item-color-hex").textContent = color.hexCode.toUpperCase();
        lista.appendChild(item);
    });
}

async function agregarColor(evento) {
    evento.preventDefault();

    const datos = {
        name: formColor.elements["name"].value.trim(),
        hexCode: formColor.elements["hexCode"].value   // type="color" siempre da "#rrggbb"
    };

    if (!datos.name) {
        mostrarErroresCampos({ name: "El nombre es obligatorio" }, formColor);
        return;
    }
    limpiarErroresCampos(formColor);

    const boton = document.getElementById("boton-agregar-color");
    boton.disabled = true;
    try {
        const creado = await apiPost("/admin/colors", datos);   // ColorDto
        colores.push(creado);
        mostrarColores();
        formColor.elements["name"].value = "";
        mostrarMensaje("Color \"" + creado.name + "\" agregado.");
    } catch (error) {
        mostrarErrorForm(error, formColor);
    } finally {
        boton.disabled = false;
    }
}

// ========== PUNTOS DE RETIRO (listar, agregar, editar, borrar) ==========

function mostrarPuntos() {
    const lista = document.getElementById("lista-puntos");
    const plantilla = document.getElementById("plantilla-punto");
    lista.innerHTML = "";
    document.getElementById("puntos-vacio").hidden = puntos.length > 0;

    [...puntos].sort(porNombre).forEach(punto => {
        const item = plantilla.content.cloneNode(true);
        const li = item.querySelector("li");
        const ver = item.querySelector(".punto-ver");
        const formEditar = item.querySelector(".punto-editar");
        const campo = formEditar.elements["name"];

        item.querySelector(".punto-nombre").textContent = punto.name;

        // Modo editar: esconde el nombre y muestra el input
        item.querySelector(".boton-editar-punto").addEventListener("click", () => {
            campo.value = punto.name;
            ver.hidden = true;
            formEditar.hidden = false;
            campo.focus();
        });

        // Cancelar: vuelve a modo ver sin guardar
        item.querySelector(".boton-cancelar-punto").addEventListener("click", () => {
            formEditar.hidden = true;
            ver.hidden = false;
        });

        formEditar.addEventListener("submit", evento => {
            evento.preventDefault();
            editarPunto(punto, campo.value.trim(), formEditar);
        });

        const botonBorrar = item.querySelector(".boton-borrar-punto");
        botonBorrar.addEventListener("click", () => borrarPunto(punto, botonBorrar));

        li.dataset.id = punto.id;
        lista.appendChild(item);
    });
}

async function agregarPunto(evento) {
    evento.preventDefault();

    const nombre = formPunto.elements["name"].value.trim();
    if (!nombre) {
        mostrarErroresCampos({ name: "El nombre es obligatorio" }, formPunto);
        return;
    }
    limpiarErroresCampos(formPunto);

    const boton = document.getElementById("boton-agregar-punto");
    boton.disabled = true;
    try {
        const creado = await apiPost("/admin/pickup-points", { name: nombre });
        puntos.push(creado);
        mostrarPuntos();
        formPunto.elements["name"].value = "";
        mostrarMensaje("Punto \"" + creado.name + "\" agregado.");
    } catch (error) {
        mostrarErrorForm(error, formPunto);
    } finally {
        boton.disabled = false;
    }
}

async function editarPunto(punto, nombre, formEditar) {
    if (!nombre) {
        mostrarMensaje("El nombre es obligatorio.", "error");
        return;
    }
    if (nombre === punto.name) {
        mostrarPuntos();   // no cambió nada: solo volvemos a modo ver
        return;
    }

    const boton = formEditar.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
        const actualizado = await apiPut("/admin/pickup-points/" + punto.id, { name: nombre });
        punto.name = actualizado.name;
        mostrarPuntos();
        mostrarMensaje("Punto actualizado.");
    } catch (error) {
        // El form de edición no tiene spans de error: va todo al cartelito
        mostrarMensaje(textoError(error), "error", 5000);
        boton.disabled = false;
    }
}

async function borrarPunto(punto, boton) {
    if (!window.confirm("¿Borrar el punto \"" + punto.name + "\"?")) return;

    boton.disabled = true;
    try {
        await apiDelete("/admin/pickup-points/" + punto.id);   // 204
        puntos = puntos.filter(p => p.id !== punto.id);
        mostrarPuntos();
        mostrarMensaje("Punto borrado.");
    } catch (error) {
        // 409 = ya tiene pedidos (ResourceInUseException): el back explica por qué
        mostrarMensaje(error.message, "error", 6000);
        boton.disabled = false;
    }
}

// ========== Errores ==========

// 400 con errors → debajo de cada campo; 409 duplicado u otros → debajo del nombre
function mostrarErrorForm(error, form) {
    if (error.status === 400 && error.errors) {
        const sinCampo = mostrarErroresCampos(error.errors, form);
        if (sinCampo.length) mostrarMensaje(sinCampo.join(". "), "error", 5000);
    } else if (error.status === 409) {
        mostrarErroresCampos({ name: error.message }, form);
    } else {
        mostrarMensaje(error.message, "error", 5000);
    }
}

// Un solo texto a partir de un ApiError (para el cartelito)
function textoError(error) {
    if (error.errors) return Object.values(error.errors).join(". ");
    return error.message;
}