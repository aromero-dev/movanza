// =====================================================
// producto-form.js — Crear / editar producto (admin/producto-form.html)
// Sin ?id = nuevo. Con ?id=N = editar + fotos.
// Depende de: config.js, util.js, api.js, panel.js
// =====================================================

const formProducto = document.getElementById("form-producto");
const idProducto = leerParametro("id") ? Number(leerParametro("id")) : null;

let categorias = [];        // CategoryDto[] (para saber cuál es infantil)
let producto = null;        // ProductDetailDto al editar
let guardando = false;

iniciarPaginaPanel();
iniciarFormulario();

// ---------- Arranque ----------

async function iniciarFormulario() {
    if (idProducto) {
        document.getElementById("titulo-form").textContent = "Editar producto";
        document.getElementById("form-cargando").hidden = false;
        formProducto.hidden = true;
    }

    try {
        // Colores y secciones se necesitan siempre; el producto solo al editar
        const [colores, cats, prod] = await Promise.all([
            apiGet("/admin/colors"),
            apiGet("/categories"),
            idProducto ? apiGet("/admin/products/" + idProducto) : Promise.resolve(null)
        ]);
        categorias = cats;
        producto = prod;

        mostrarColores(colores);

        if (producto) {
            llenarFormulario();
            activarFotos();
            mostrarFotos();
            document.getElementById("bloque-fotos").hidden = false;
            document.getElementById("aviso-oculto").hidden = producto.active;
            document.getElementById("aviso-creado").hidden = leerParametro("nuevo") !== "1";
        }
    } catch (error) {
        if (error.status === 404) {
            document.getElementById("bloque-error").hidden = false;
        } else {
            mostrarMensaje(error.message, "error", 6000);
        }
        formProducto.hidden = !!idProducto && !producto;
        document.getElementById("form-cargando").hidden = true;
        return;
    }

    document.getElementById("form-cargando").hidden = true;
    formProducto.hidden = false;

    document.getElementById("categoryId").addEventListener("change", () => cargarTalles());
    formProducto.addEventListener("submit", guardarProducto);
}

// ---------- Colores y talles ----------

// Un checkbox name="colorIds" por color, con un circulito del hex
function mostrarColores(colores) {
    const contenedor = document.getElementById("opciones-colores");
    contenedor.innerHTML = "";

    if (colores.length === 0) {
        contenedor.textContent = "Todavía no hay colores cargados.";
        return;
    }
    colores.forEach(color => {
        contenedor.appendChild(crearCasilla("colorIds", color.id, color.name, color.hexCode));
    });
}

// Talles según la sección: infantil → kids=true, el resto → kids=false.
// marcados = ids a dejar tildados (al editar, o los que ya estaban tildados)
async function cargarTalles(marcados = idsTildados("sizeIds")) {
    const contenedor = document.getElementById("opciones-talles");
    const categoryId = Number(document.getElementById("categoryId").value);
    const categoria = categorias.find(c => c.id === categoryId);

    if (!categoria) {
        contenedor.innerHTML = "";
        const aviso = document.createElement("p");
        aviso.className = "texto-suave";
        aviso.textContent = "Elegí primero la sección.";
        contenedor.appendChild(aviso);
        return;
    }

    contenedor.textContent = "Cargando talles…";
    try {
        const talles = await apiGet("/admin/sizes?kids=" + categoria.isKids);
        contenedor.innerHTML = "";
        talles.forEach(talle => {
            const casilla = crearCasilla("sizeIds", talle.id, talle.name);
            casilla.querySelector("input").checked = marcados.includes(talle.id);
            contenedor.appendChild(casilla);
        });
    } catch (error) {
        contenedor.textContent = "No se pudieron cargar los talles.";
    }
}

// Arma un label con clase "casilla" que adentro tiene:
// el checkbox, el circulito de color (si hay hex) y el nombre
function crearCasilla(nombre, valor, texto, hex = null) {
    const label = document.createElement("label");
    label.className = "casilla";

    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.name = nombre;
    casilla.value = valor;
    label.appendChild(casilla);

    if (hex) {
        const circulo = document.createElement("span");
        circulo.className = "circulo-color";
        circulo.style.backgroundColor = hex;
        label.appendChild(circulo);
    }

    label.appendChild(document.createTextNode(texto));
    return label;
}

// Ids tildados de un grupo de checkboxes, como números
function idsTildados(nombre) {
    return [...formProducto.querySelectorAll(`input[name="${nombre}"]:checked`)]
        .map(casilla => Number(casilla.value));
}

// ---------- Editar: llenar con lo que vino del back ----------

function llenarFormulario() {
    formProducto.elements["name"].value = producto.name;
    formProducto.elements["price"].value = Number(producto.price);
    formProducto.elements["description"].value = producto.description || "";
    formProducto.elements["categoryId"].value = producto.category.id;

    const coloresDelProducto = producto.colors.map(c => c.id);
    formProducto.querySelectorAll('input[name="colorIds"]').forEach(casilla => {
        casilla.checked = coloresDelProducto.includes(Number(casilla.value));
    });

    cargarTalles(producto.sizes.map(t => t.id));
}

// ---------- Guardar ----------

// Arma el JSON igual que ProductRequestDto
function armarProducto() {
    const precio = formProducto.elements["price"].value;
    const seccion = formProducto.elements["categoryId"].value;
    return {
        name: formProducto.elements["name"].value.trim(),
        description: formProducto.elements["description"].value.trim() || null,
        price: precio === "" ? null : Number(precio),
        categoryId: seccion === "" ? null : Number(seccion),
        colorIds: idsTildados("colorIds"),
        sizeIds: idsTildados("sizeIds")
    };
}

// Las mismas reglas de las anotaciones del DTO
function validarProducto(p) {
    const errores = {};
    if (!p.name) errores.name = "El nombre es obligatorio";
    if (p.price === null || isNaN(p.price)) errores.price = "El precio es obligatorio";
    else if (p.price <= 0) errores.price = "El precio debe ser mayor a cero";
    if (!p.categoryId) errores.categoryId = "La categoría es obligatoria";
    if (p.colorIds.length === 0) errores.colorIds = "Elegí al menos un color";
    if (p.sizeIds.length === 0) errores.sizeIds = "Elegí al menos un talle";
    return errores;
}

async function guardarProducto(evento) {
    evento.preventDefault();
    if (guardando) return;

    const errorGeneral = document.getElementById("error-general");
    errorGeneral.hidden = true;

    const datos = armarProducto();
    const errores = validarProducto(datos);
    if (Object.keys(errores).length > 0) {
        mostrarErroresCampos(errores, formProducto);
        return;
    }
    limpiarErroresCampos(formProducto);

    const boton = document.getElementById("boton-guardar");
    guardando = true;
    boton.disabled = true;
    boton.textContent = "Guardando…";

    try {
        if (idProducto) {
            producto = await apiPut("/admin/products/" + idProducto, datos);
            mostrarMensaje("Cambios guardados.");
        } else {
            const creado = await apiPost("/admin/products", datos);
            // Recargamos en modo edición para habilitar las fotos
            window.location.href = "producto-form.html?id=" + creado.id + "&nuevo=1";
            return;
        }
    } catch (error) {
        if (error.status === 400 && error.errors) {
            const sinCampo = mostrarErroresCampos(error.errors, formProducto);
            if (sinCampo.length) {
                errorGeneral.textContent = sinCampo.join(". ");
                errorGeneral.hidden = false;
            }
        } else {
            // Ej. "Un producto infantil solo puede tener talles infantiles"
            errorGeneral.textContent = error.message;
            errorGeneral.hidden = false;
        }
    }

    guardando = false;
    boton.disabled = false;
    boton.textContent = "Guardar producto";
}

// ---------- Fotos ----------

function activarFotos() {
    const selector = document.getElementById("input-foto");
    const botonSubir = document.getElementById("boton-subir-foto");

    selector.addEventListener("change", () => {
        const archivo = selector.files[0];
        document.getElementById("nombre-archivo").textContent = archivo ? archivo.name : "Ninguna foto elegida";
        document.getElementById("error-foto").textContent = "";
        botonSubir.disabled = !archivo || producto.photos.length >= MAX_FOTOS;
    });

    botonSubir.addEventListener("click", subirFoto);
}

function mostrarFotos() {
    const lista = document.getElementById("lista-fotos");
    const plantilla = document.getElementById("plantilla-foto");
    lista.innerHTML = "";

    const fotos = producto.photos;
    document.getElementById("contador-fotos").textContent = fotos.length + " de " + MAX_FOTOS;
    document.getElementById("fotos-vacio").hidden = fotos.length > 0;

    // Con el tope alcanzado no se puede elegir otra
    const lleno = fotos.length >= MAX_FOTOS;
    document.getElementById("input-foto").disabled = lleno;
    if (lleno) {
        document.getElementById("nombre-archivo").textContent = "Llegaste al máximo de " + MAX_FOTOS + " fotos";
        document.getElementById("boton-subir-foto").disabled = true;
    }

    fotos.forEach(foto => {
        const tarjeta = plantilla.content.cloneNode(true);
        const li = tarjeta.querySelector("li");
        const imagen = li.querySelector("img");
        imagen.src = foto.url;
        imagen.alt = producto.name;

        const botonPrincipal = tarjeta.querySelector(".boton-principal-foto");
        if (foto.isMain) {
            li.classList.add("principal");
            tarjeta.querySelector(".foto-principal-etiqueta").hidden = false;
            botonPrincipal.hidden = true;
        } else {
            botonPrincipal.addEventListener("click", () => hacerPrincipal(foto.id, botonPrincipal));
        }

        const botonBorrar = tarjeta.querySelector(".boton-borrar-foto");
        botonBorrar.addEventListener("click", () => borrarFoto(foto, botonBorrar));

        lista.appendChild(tarjeta);
    });
}

// Mismas reglas que ProductPhotoService, para avisar sin esperar al back
function validarArchivo(archivo) {
    if (!TIPOS_FOTO.includes(archivo.type)) return "Solo se permiten imágenes JPG, PNG o WEBP";
    if (archivo.size > MAX_MB_FOTO * 1024 * 1024) return "La imagen no puede superar los " + MAX_MB_FOTO + " MB";
    if (producto.photos.length >= MAX_FOTOS) return "El producto ya tiene " + MAX_FOTOS + " fotos";
    return null;
}

async function subirFoto() {
    const selector = document.getElementById("input-foto");
    const errorFoto = document.getElementById("error-foto");
    const boton = document.getElementById("boton-subir-foto");
    const archivo = selector.files[0];
    if (!archivo) return;

    const problema = validarArchivo(archivo);
    if (problema) {
        errorFoto.textContent = problema;
        return;
    }

    boton.disabled = true;
    boton.textContent = "Subiendo…";
    try {
        await apiSubirFoto(idProducto, archivo);
        selector.value = "";
        document.getElementById("nombre-archivo").textContent = "Ninguna foto elegida";
        errorFoto.textContent = "";
        mostrarMensaje("Foto subida.");
        await recargarProducto();
    } catch (error) {
        errorFoto.textContent = error.message;
        boton.disabled = false;
    }
    boton.textContent = "Subir";
}

async function hacerPrincipal(fotoId, boton) {
    boton.disabled = true;
    try {
        await apiPut("/admin/photos/" + fotoId + "/main");
        mostrarMensaje("Foto principal actualizada.");
        await recargarProducto();
    } catch (error) {
        mostrarMensaje(error.message, "error", 5000);
        boton.disabled = false;
    }
}

async function borrarFoto(foto, boton) {
    const aviso = foto.isMain ? "\n\nEs la principal: otra foto va a pasar a ser la principal." : "";
    if (!window.confirm("¿Borrar esta foto? No se puede deshacer." + aviso)) return;

    boton.disabled = true;
    try {
        await apiDelete("/admin/photos/" + foto.id);   // 204
        mostrarMensaje("Foto borrada.");
        // Se re-pide el producto: el back pudo haber elegido otra principal
        await recargarProducto();
    } catch (error) {
        mostrarMensaje(error.message, "error", 5000);
        boton.disabled = false;
    }
}

// Trae el producto de nuevo y redibuja las fotos (fuente de verdad = el back)
async function recargarProducto() {
    producto = await apiGet("/admin/products/" + idProducto);
    mostrarFotos();
}