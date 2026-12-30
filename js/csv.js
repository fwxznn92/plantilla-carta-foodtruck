/* ==========================================================
   csv.js — Descarga y parseo del CSV publicado de Google Sheets.
   Responsabilidad única: devolver un arreglo de filas con el
   mismo formato que DATOS_PRUEBA. Script clásico (sin módulos).
   ========================================================== */

/**
 * Parser CSV real, carácter por carácter.
 * Soporta campos entre comillas con comas y saltos de línea internos,
 * comillas escapadas ("") y finales de línea \r\n o \n.
 * @param {string} texto contenido crudo del CSV
 * @returns {string[][]} matriz de filas y celdas
 */
function parsearCSV(texto) {
  const filas = [];
  let fila = [];
  let campo = "";
  let entreComillas = false;

  // Quita el BOM inicial si existe
  if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];

    if (entreComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; } // comilla escapada ""
        else entreComillas = false;                       // cierre de comillas
      } else {
        campo += c; // cualquier carácter (incluye comas y saltos de línea)
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === ",") {
      fila.push(campo); campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++; // \r\n cuenta como un solo salto
      fila.push(campo); campo = "";
      filas.push(fila); fila = [];
    } else {
      campo += c;
    }
  }
  // Última fila si el archivo no termina en salto de línea
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}

/** Limpia un precio ("$7.500", " 7500 ") y lo devuelve como entero. */
function limpiarPrecio(valor) {
  const n = parseInt(String(valor || "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Descarga el CSV y lo convierte en objetos según los encabezados de la fila 1.
 * Ignora filas vacías o sin `nombre`.
 * @param {string} url URL del CSV publicado
 * @returns {Promise<Object[]>} filas con las columnas del modelo de datos
 */
async function cargarMenuDesdeCSV(url) {
  const resp = await fetch(url, { cache: "no-store" });
  if (!resp.ok) throw new Error("HTTP " + resp.status);
  const matriz = parsearCSV(await resp.text());
  if (!matriz.length) throw new Error("CSV vacío");

  // Encabezados dinámicos (fila 1), normalizados a minúsculas
  const encabezados = matriz[0].map(h => h.trim().toLowerCase());
  const columnas = ["id", "categoria", "nombre", "opcion", "precio", "estado", "descripcion", "etiqueta", "imagen_url"];
  const idx = {};
  columnas.forEach(c => { idx[c] = encabezados.indexOf(c); });
  if (idx.nombre < 0 || idx.categoria < 0) throw new Error("Faltan columnas 'categoria' o 'nombre'");

  const texto = (fila, col) => (idx[col] >= 0 ? String(fila[idx[col]] ?? "").trim() : "");

  const resultado = [];
  for (const fila of matriz.slice(1)) {
    const nombre = texto(fila, "nombre");
    if (!nombre) continue; // fila vacía o sin nombre
    resultado.push({
      id: texto(fila, "id"),
      categoria: texto(fila, "categoria"),
      nombre,
      opcion: texto(fila, "opcion"),
      precio: limpiarPrecio(texto(fila, "precio")),
      estado: texto(fila, "estado"),
      descripcion: texto(fila, "descripcion"),
      etiqueta: texto(fila, "etiqueta"),
      imagen_url: texto(fila, "imagen_url")
    });
  }
  return resultado;
}
