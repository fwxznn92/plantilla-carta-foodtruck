/* ==========================================================
   render.js — Agrupación de datos y renderizado de la carta.
   Sin dependencias del DOM global salvo los contenedores que
   recibe por parámetro. Solo lectura (sin carrito).
   ========================================================== */
const Render = (() => {

  /** Escapa texto para insertarlo de forma segura en HTML. */
  function esc(t) {
    return String(t ?? "").replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /** Formatea a CLP: 7500 -> $7.500 */
  function formatoCLP(n) {
    return "$" + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  const esAgotado = (fila) => String(fila.estado || "").trim().toLowerCase() === "agotado";

  /**
   * Agrupa filas (1 fila = 1 precio) en categorías -> platos.
   * Plato = misma categoria + mismo nombre. Mantiene el orden de aparición.
   * @returns {Array<{nombre:string, platos:Array}>}
   */
  function agrupar(filas) {
    // Las claves de los Map comparan en minúsculas y sin espacios sobrantes;
    // Map conserva el orden de primera aparición (categorías y platos).
    const categorias = new Map(); // claveCat -> { nombre, platos: Map }
    for (const f of filas) {
      const cat = String(f.categoria || "").trim();
      const nom = String(f.nombre || "").trim();
      if (!cat || !nom) continue;
      const kCat = cat.toLowerCase();
      if (!categorias.has(kCat)) categorias.set(kCat, { nombre: cat, platos: new Map() });
      const platos = categorias.get(kCat).platos;
      const kNom = nom.toLowerCase();
      if (!platos.has(kNom)) {
        platos.set(kNom, { nombre: nom, descripcion: "", etiqueta: "", imagen_url: "", variantes: [] });
      }
      const p = platos.get(kNom);
      // Los datos descriptivos se toman de la primera fila que los traiga
      p.descripcion ||= String(f.descripcion || "").trim();
      p.etiqueta ||= String(f.etiqueta || "").trim();
      p.imagen_url ||= String(f.imagen_url || "").trim();
      p.variantes.push({
        id: String(f.id ?? "").trim() || `${kCat}::${kNom}::${String(f.opcion || "").trim().toLowerCase()}`,
        opcion: String(f.opcion || "").trim(),
        precio: Number(f.precio) || 0,
        agotado: esAgotado(f)
      });
    }
    return [...categorias.values()].map(({ nombre, platos }) => ({
      nombre,
      platos: [...platos.values()].map(p => ({
        ...p,
        // Plato totalmente agotado si todas sus variantes lo están
        agotado: p.variantes.every(v => v.agotado)
      }))
    }));
  }

  /** Control táctil de carrito (+ o - N +) solo si está disponible y en modo delivery. */
  function htmlControlCantidad(v, p) {
    if (v.agotado || p.agotado) return "";
    const cant = typeof obtenerCantidad === "function" ? obtenerCantidad(v.id) : 0;
    const etiqueta = v.opcion ? `${p.nombre} (${v.opcion})` : p.nombre;
    if (cant <= 0) {
      return `<button type="button" class="btn-agregar" data-accion="agregar" data-id="${esc(v.id)}" aria-label="Agregar ${esc(etiqueta)}">+</button>`;
    }
    return `
      <div class="stepper" role="group" aria-label="Cantidad de ${esc(etiqueta)}">
        <button type="button" class="stepper__btn" data-accion="restar" data-id="${esc(v.id)}" aria-label="Quitar uno">−</button>
        <span class="stepper__cant" aria-live="polite">${cant}</span>
        <button type="button" class="stepper__btn stepper__btn--mas" data-accion="agregar" data-id="${esc(v.id)}" aria-label="Agregar uno">+</button>
      </div>`;
  }

  /** HTML de la zona de precios de un plato. */
  function htmlPrecios(p) {
    const delivery = typeof estaModoDeliveryActivo === "function" && estaModoDeliveryActivo();

    // Un solo precio sin opción: precio destacado
    if (p.variantes.length === 1 && !p.variantes[0].opcion) {
      const v = p.variantes[0];
      if (!delivery) {
        return `<div class="precio-unico">${formatoCLP(v.precio)}</div>`;
      }
      const cant = !p.agotado && typeof obtenerCantidad === "function" ? obtenerCantidad(v.id) : 0;
      return `
        <div class="precio-unico-wrap ${cant > 0 ? "precio-unico-wrap--activo" : ""}">
          <div class="precio-unico">${formatoCLP(v.precio)}</div>
          ${htmlControlCantidad(v, p)}
        </div>`;
    }

    // Varias opciones: pastillas lado a lado
    if (!delivery) {
      const pastillas = p.variantes.map(v => `
        <div class="opcion ${v.agotado && !p.agotado ? "opcion--agotada" : ""}">
          <span class="opcion__nombre">${esc(v.opcion || "Único")}</span>
          <span class="opcion__precio">${formatoCLP(v.precio)}</span>
          ${v.agotado && !p.agotado ? '<span class="opcion__agotado">Agotado</span>' : ""}
        </div>`).join("");
      return `<div class="opciones">${pastillas}</div>`;
    }

    const pastillas = p.variantes.map(v => {
      const agotada = v.agotado || p.agotado;
      const cant = !agotada && typeof obtenerCantidad === "function" ? obtenerCantidad(v.id) : 0;
      return `
        <div class="opcion opcion--delivery ${v.agotado && !p.agotado ? "opcion--agotada" : ""} ${cant > 0 ? "opcion--en-carrito" : ""}">
          <div class="opcion__info">
            <span class="opcion__nombre">${esc(v.opcion || "Único")}</span>
            <span class="opcion__precio">${formatoCLP(v.precio)}</span>
            ${v.agotado && !p.agotado ? '<span class="opcion__agotado">Agotado</span>' : ""}
          </div>
          ${htmlControlCantidad(v, p)}
        </div>`;
    }).join("");
    return `<div class="opciones">${pastillas}</div>`;
  }

  /** HTML de una tarjeta de plato. */
  function htmlTarjeta(p) {
    const tieneFoto = !!p.imagen_url;
    return `
      <article class="tarjeta ${p.agotado ? "tarjeta--agotada" : ""} ${tieneFoto ? "tarjeta--con-foto" : ""}">
        <div class="tarjeta__cuerpo">
          <div class="tarjeta__badges">
            ${p.etiqueta ? `<span class="badge badge--etiqueta">${esc(p.etiqueta)}</span>` : ""}
            ${p.agotado ? '<span class="badge badge--agotado">Agotado</span>' : ""}
          </div>
          <h3 class="tarjeta__nombre">${esc(p.nombre)}</h3>
          ${p.descripcion ? `<p class="tarjeta__desc">${esc(p.descripcion)}</p>` : ""}
          ${htmlPrecios(p)}
        </div>
        ${tieneFoto ? `<img class="tarjeta__foto" src="${esc(p.imagen_url)}" alt="${esc(p.nombre)}" loading="lazy" onerror="this.remove()">` : ""}
      </article>`;
  }

  /** Pinta la barra de categorías (botón "Todos" + una por categoría). */
  function renderCategorias(contenedor, grupos, activa, alElegir) {
    const items = ["Todos", ...grupos.map(g => g.nombre)];
    contenedor.innerHTML = items.map(n => `
      <button type="button" class="chip ${n === activa ? "chip--activo" : ""}" data-cat="${esc(n)}">${esc(n)}</button>`).join("");
    contenedor.querySelectorAll(".chip").forEach(b =>
      b.addEventListener("click", () => alElegir(b.dataset.cat)));
  }

  /** Pinta el listado del menú ya filtrado. */
  function renderMenu(contenedor, grupos, texto) {
    if (!grupos.length) {
      contenedor.innerHTML = `<p class="vacio">No encontramos platos con esa búsqueda${texto ? ` («${esc(texto)}»)` : ""}.<br>Prueba con otra palabra, buscamos en toda la carta.</p>`;
      return;
    }
    contenedor.innerHTML = grupos.map(g => `
      <section class="categoria" id="cat-${esc(g.nombre.toLowerCase().replace(/\s+/g, "-"))}">
        <h2 class="categoria__titulo">${esc(g.nombre)}</h2>
        ${g.platos.map(htmlTarjeta).join("")}
      </section>`).join("");
  }

  /** Muestra tarjetas skeleton mientras se descarga el CSV. */
  function renderCargando(contenedor) {
    const sk = '<div class="skeleton"><span></span><span></span><span></span></div>';
    contenedor.innerHTML = `<div class="cargando" role="status" aria-label="Cargando carta">${sk.repeat(4)}</div>`;
  }

  return { renderCargando, agrupar, renderCategorias, renderMenu, formatoCLP };
})();
