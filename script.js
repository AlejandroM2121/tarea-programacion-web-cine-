/**
 * Constantes de Configuración del Estado de la Aplicación
 */
const STORAGE_KEY = "peliculas";

/**
 * ARRAYS Y OBJETOS: Estado global centralizado
 * `peliculas` actúa como la colección en memoria estructurada por objetos.
 */
let peliculas = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editandoId = null;

// ==========================================================================
// MANIPULACIÓN DEL DOM: Selección Estricta de Nodos del Documento
// ==========================================================================
const formulario = document.getElementById("peliculaForm");
const tablaPeliculas = document.getElementById("tablaPeliculas");
const buscarInput = document.getElementById("buscar");
const btnBuscar = document.getElementById("btnBuscar");
const filtroCategoria = document.getElementById("filtroCategoria");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardar = document.getElementById("btnGuardar");
const btnVaciarTodo = document.getElementById("btnVaciarTodo");
const contadorResultados = document.getElementById("contadorResultados");

// Elementos del Dashboard (Métricas)
const statTotal = document.getElementById("statTotal");
const statFavorito = document.getElementById("statFavorito");
const statReciente = document.getElementById("statReciente");

// Nodos del Formulario (Inputs de captura de datos)
const tituloInput = document.getElementById("titulo");
const directorInput = document.getElementById("director");
const anioInput = document.getElementById("anio");
const categoriaInput = document.getElementById("categoria");

// Nodos de Mensajes de Error (Feedback de usuario)
const errorTitulo = document.getElementById("errorTitulo");
const errorDirector = document.getElementById("errorDirector");
const errorAnio = document.getElementById("errorAnio");
const errorCategoria = document.getElementById("errorCategoria");

// ==========================================================================
// EVENTOS: Registro y Orquestación de Listeners Asíncronos
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  actualizarMecanismoInterfaz();
});

formulario.addEventListener("submit", procesarFormularioCRUD);

// BÚSQUEDAS Y FILTROS DINÁMICOS: Escucha reactiva e interactiva por eventos del usuario
buscarInput.addEventListener("input", renderizarPeliculas);
btnBuscar.addEventListener("click", () => {
  renderizarPeliculas();
  tablaPeliculas.style.opacity = "0.6";
  setTimeout(() => (tablaPeliculas.style.opacity = "1"), 150);
});

filtroCategoria.addEventListener("change", renderizarPeliculas);
btnCancelar.addEventListener("click", abortarEstadoEdicion);
btnVaciarTodo.addEventListener("click", eliminarEstructurasPersistentes);

// ==========================================================================
// FUNCIONES Y LOGICA DE NEGOCIO: Operaciones Centrales del Sistema
// ==========================================================================

/**
 * Helper Integrador encargado de sincronizar todas las capas de visualización
 */
function actualizarMecanismoInterfaz() {
  calcularLogicaEstadísticas();
  renderizarPeliculas();
}

/**
 * OPERACIONES CRUD: Control de Altas (Create) y Modificaciones (Update)
 */
function procesarFormularioCRUD(e) {
  e.preventDefault();

  if (!validarFormulario()) return;

  // Instanciación del modelo basado en Objetos
  const peliculaInstanciada = {
    id: editandoId || Date.now(), // Uso de timestamp único como ID incremental inequívoco
    titulo: tituloInput.value.trim(),
    director: directorInput.value.trim(),
    anio: parseInt(anioInput.value, 10),
    categoria: categoriaInput.value
  };

  if (editandoId !== null) {
    // Operación: UPDATE (Actualización dentro del Array)
    const indiceEncontrado = peliculas.findIndex((p) => p.id === editandoId);
    if (indiceEncontrado !== -1) {
      peliculas[indiceEncontrado] = peliculaInstanciada;
    }
  } else {
    // Operación: CREATE (Inserción en la base de datos volátil)
    peliculas.push(peliculaInstanciada);
  }

  guardarEstructuraEnStorage();
  actualizarMecanismoInterfaz();
  limpiarFormularioInteractivo();
}

/**
 * VALIDACIONES ROBUSTAS: Reglas de Integridad del Negocio
 */
function validarFormulario() {
  let controlVeracidad = true;
  restablecerErroresDOM();

  if (tituloInput.value.trim().length < 2) {
    errorTitulo.textContent = "El título debe contener al menos 2 caracteres.";
    controlVeracidad = false;
  }

  if (directorInput.value.trim().length < 3) {
    errorDirector.textContent = "El nombre del director requiere mínimo 3 caracteres.";
    controlVeracidad = false;
  }

  const anioValidado = parseInt(anioInput.value, 10);
  const anioSistemaActual = new Date().getFullYear();
  if (isNaN(anioValidado) || anioValidado < 1888 || anioValidado > anioSistemaActual + 5) {
    errorAnio.textContent = `Año inválido (Rango permitido: 1888 - ${anioSistemaActual + 5}).`;
    controlVeracidad = false;
  }

  if (categoriaInput.value === "") {
    errorCategoria.textContent = "La selección de una categoría es obligatoria.";
    controlVeracidad = false;
  }

  return controlVeracidad;
}

function restablecerErroresDOM() {
  errorTitulo.textContent = "";
  errorDirector.textContent = "";
  errorAnio.textContent = "";
  errorCategoria.textContent = "";
}

/**
 * ARRAYS Y OBJETOS: Procesamiento Complejo de Datos del Dashboard
 * Mapeo, reducciones y algoritmos de frecuencia sobre colecciones estructuradas.
 */
function calcularLogicaEstadísticas() {
  statTotal.textContent = peliculas.length;

  if (peliculas.length === 0) {
    statFavorito.textContent = "-";
    statReciente.textContent = "-";
    return;
  }

  // Búsqueda del extremo numérico mediante desestructuración de Arrays y map()
  const arrayDeAnios = peliculas.map((p) => p.anio);
  statReciente.textContent = Math.max(...arrayDeAnios);

  // Mapeo iterativo mediante objetos llave-valor para calcular frecuencias complejas (Filtro por conteo máximo)
  const mapeoFrecuencias = {};
  peliculas.forEach((p) => {
    mapeoFrecuencias[p.categoria] = (mapeoFrecuencias[p.categoria] || 0) + 1;
  });

  let categoriaGanadora = "-";
  let maximoConteoEncontrado = 0;

  for (const propiedad in mapeoFrecuencias) {
    if (mapeoFrecuencias[propiedad] > maximoConteoEncontrado) {
      maximoConteoEncontrado = mapeoFrecuencias[propiedad];
      categoriaGanadora = propiedad;
    }
  }
  statFavorito.textContent = categoriaGanadora;
}

/**
 * MANIPULACIÓN DEL DOM / BÚSQUEDAS Y FILTROS DINÁMICOS: Renderizado de Nodos e Inyección Segura
 * Realiza consultas concurrentes sobre el Array sin mutar el estado global de origen.
 */
function renderizarPeliculas() {
  const criterioBusquedaTexto = buscarInput.value.toLowerCase().trim();
  const filtroCategoriaSeleccionada = filtroCategoria.value;

  // Filtrado Compuesto Multivariable
  let coleccionFiltrada = peliculas.filter((pelicula) =>
    pelicula.titulo.toLowerCase().includes(criterioBusquedaTexto) ||
    pelicula.director.toLowerCase().includes(criterioBusquedaTexto)
  );

  if (filtroCategoriaSeleccionada !== "Todas") {
    coleccionFiltrada = coleccionFiltrada.filter((pelicula) => pelicula.categoria === filtroCategoriaSeleccionada);
  }

  contadorResultados.textContent = `Mostrando: ${coleccionFiltrada.length}`;
  tablaPeliculas.innerHTML = "";

  if (coleccionFiltrada.length === 0) {
    tablaPeliculas.innerHTML = `
      <tr>
        <td colspan="5" class="sin-datos">
          🔍 No se detectaron coincidencias o registros en la vista actual.
        </td>
      </tr>
    `;
    return;
  }

  // Generación imperativa de elementos del DOM con blindaje anti-XSS
  coleccionFiltrada.forEach((pelicula) => {
    const elementoFila = document.createElement("tr");

    elementoFila.innerHTML = `
      <td><strong>${escaparCadenasHTML(pelicula.titulo)}</strong></td>
      <td>${escaparCadenasHTML(pelicula.director)}</td>
      <td><span class="tag-anio">${pelicula.anio}</span></td>
      <td><span class="tag-categoria">${pelicula.categoria}</span></td>
      <td class="acciones-celda">
        <button class="btn-editar" data-id="${pelicula.id}">✏️ Editar</button>
        <button class="btn-eliminar" data-id="${pelicula.id}">🗑️ Eliminar</button>
      </td>
    `;

    // Asignación controlada y limpia de eventos dinámicos mediante Selectores locales
    elementoFila.querySelector(".btn-editar").addEventListener("click", () => cargarFormularioParaEdicion(pelicula.id));
    elementoFila.querySelector(".btn-eliminar").addEventListener("click", () => removerElementoCRUD(pelicula.id));

    tablaPeliculas.appendChild(elementoFila);
  });
}

/**
 * OPERACIONES CRUD: Lectura y Carga en Memoria para Modificación (Update-Prep)
 */
function cargarFormularioParaEdicion(id) {
  const elementoPelicula = peliculas.find((p) => p.id === id);
  if (!elementoPelicula) return;

  tituloInput.value = elementoPelicula.titulo;
  directorInput.value = elementoPelicula.director;
  anioInput.value = elementoPelicula.anio;
  categoriaInput.value = elementoPelicula.categoria;

  editandoId = id;

  btnGuardar.textContent = "💾 Actualizar Película";
  btnCancelar.style.display = "inline-block";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * OPERACIONES CRUD: Eliminación Selectiva de Objetos (Delete)
 */
function removerElementoCRUD(id) {
  if (!confirm("¿Desea dar de baja permanentemente este ítem del catálogo?")) return;

  // Filtrado restrictivo por exclusión lógica del objeto
  peliculas = peliculas.filter((p) => p.id !== id);

  guardarEstructuraEnStorage();
  actualizarMecanismoInterfaz();

  if (editandoId === id) {
    abortarEstadoEdicion();
  }
}

/**
 * OPERACIONES CRUD / LOCALSTORAGE: Destrucción Total del Almacén Persistente
 */
function eliminarEstructurasPersistentes() {
  if (peliculas.length === 0) {
    alert("El almacén no contiene elementos para limpiar.");
    return;
  }

  if (confirm("⚠️ ADVERTENCIA CRÍTICA: Se destruirá todo el inventario de datos de manera irreversible. ¿Proceder?")) {
    peliculas = [];
    guardarEstructuraEnStorage();
    actualizarMecanismoInterfaz();
    abortarEstadoEdicion();
  }
}

function abortarEstadoEdicion() {
  limpiarFormularioInteractivo();
}

function limpiarFormularioInteractivo() {
  formulario.reset();
  restablecerErroresDOM();
  editandoId = null;
  btnGuardar.textContent = "💾 Guardar Película";
  btnCancelar.style.display = "none";
}

/**
 * LOCALSTORAGE: Persistencia del Estado de la Aplicación en Cadenas JSON
 */
function guardarEstructuraEnStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(peliculas));
}

/**
 * Sanitización de Entradas contra ataques de Inyección Cross-Site Scripting (XSS)
 */
function escaparCadenasHTML(cadenaTexto) {
  return cadenaTexto.replace(/[&<>'"]/g, (caracter) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    }[caracter] || caracter;
  });
}