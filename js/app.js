/* ==========================================================
   app.js — Orquestador: tema, header/footer, filtros y buscador.
   ========================================================== */
(function () {
  const $ = (id) => document.getElementById(id);
  const N = CONFIG.negocio;

  /** Inyecta los colores de CONFIG.tema como variables CSS en :root. */
  function aplicarTema() {
    const t = CONFIG.tema, r = document.documentElement.style;
    // Mapa variable CSS -> clave de CONFIG.tema (solo se inyecta lo definido)
    const mapa = {
      "--header-bg": t.headerFondo,
      "--page-bg": t.fondoPagina,
      "--card-bg": t.fondoTarjeta,
      "--input-bg": t.fondoInput,
      "--border": t.bordeSutil,
      "--primary": t.primario,
      "--primary-soft": t.primarioSuave,
      "--secondary": t.secundario,
      "--secondary-soft": t.secundarioSuave,
      "--text": t.textoPrincipal,
      "--text-soft": t.textoSecundario
    };
    for (const [variable, valor] of Object.entries(mapa)) {
      if (valor) r.setProperty(variable, valor);
    }
    // Color de la barra del navegador en móvil
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.headerFondo);
  }

  /** Pinta header y footer desde CONFIG.negocio. */
  function pintarMarca() {
    document.title = `${N.nombre} ${N.subtitulo} · Carta`;
    $("marca-nombre").textContent = N.nombre;
    $("marca-subtitulo").textContent = N.subtitulo;
    $("marca-desc").textContent = N.descripcion;
    $("marca-horario").textContent = N.horario;
    // Pastilla superior opcional
    const sup = $("marca-etiqueta");
    if (N.etiquetaSuperior) { sup.textContent = N.etiquetaSuperior; sup.hidden = false; }
    $("footer-horario").textContent = N.horario;
    $("footer-ubicacion").textContent = N.ubicacion;

    if (N.linkMaps) {
      const a = $("footer-maps");
      a.href = N.linkMaps;
      a.hidden = false;
    }

    // Logo: solo se muestra si la imagen carga; si no, queda el fallback tipográfico
    if (N.logo) {
      const img = new Image();
      img.alt = `Logo ${N.nombre}`;
      img.className = "marca__logo";
      img.onload = () => {
        $("marca-logo").appendChild(img);
        // Con logo: el texto del nombre pasa a sr-only (solo lectores de pantalla)
        $("marca").classList.add("marca--con-logo");
      };
      img.src = N.logo; // si falla, no se inserta nada (sin ícono roto)
    }
  }

  /** Normaliza texto para búsqueda sin tildes ni mayúsculas. */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  /**
   * Obtiene los platos: desde Google Sheets si hay csvUrl;
   * si está vacío, falla la red o el CSV no trae platos, usa DATOS_PRUEBA.
   */
  async function obtenerFilas() {
    const url = CONFIG.datos.csvUrl;
    if (!url) {
      console.warn("[Carta] CONFIG.datos.csvUrl vacío: usando DATOS_PRUEBA.");
      return DATOS_PRUEBA;
    }
    try {
      const filas = await cargarMenuDesdeCSV(url);
      if (!filas.length) throw new Error("El CSV no contiene platos");
      return filas;
    } catch (err) {
      console.warn("[Carta] No se pudo cargar el CSV (" + err.message + "). Usando DATOS_PRUEBA como respaldo.");
      return DATOS_PRUEBA;
    }
  }

  async function iniciar() {
    aplicarTema();
    pintarMarca();

    // Estado de carga (skeleton) mientras se descarga el CSV
    Render.renderCargando($("menu"));
    const filas = await obtenerFilas();
    // Las categorías de la barra salen de los datos reales (sin duplicados)
    const grupos = Render.agrupar(filas);

    const deliveryActivo = typeof Carrito !== "undefined" && Carrito.estaModoDeliveryActivo();
    if (deliveryActivo) {
      Carrito.sincronizarConCatalogo(filas);
      Carrito.iniciarUI();
    }

    const estado = { categoria: "Todos", texto: "" };
    const elCats = $("categorias"), elMenu = $("menu");

    if (deliveryActivo) {
      elMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-accion]");
        if (!btn) return;
        const id = btn.dataset.id;
        Carrito.cambiarCantidad(id, btn.dataset.accion === "agregar" ? 1 : -1);
      });
      Carrito.suscribir(() => actualizar());
    }

    function actualizar() {
      const q = norm(estado.texto.trim());
      // Si hay texto, el buscador busca en TODA la carta (ignora la categoría elegida)
      const buscando = q !== "";
      const catVisible = buscando ? "Todos" : estado.categoria;
      const filtrados = grupos
        .filter(g => buscando || estado.categoria === "Todos" || g.nombre === estado.categoria)
        .map(g => ({
          ...g,
          platos: g.platos.filter(p => !q ||
            norm(p.nombre).includes(q) || norm(p.descripcion).includes(q) || norm(g.nombre).includes(q))
        }))
        .filter(g => g.platos.length);

      Render.renderCategorias(elCats, grupos, catVisible, (cat) => {
        estado.categoria = cat;
        // Elegir una categoría limpia la búsqueda
        estado.texto = "";
        $("buscar").value = "";
        actualizar();
        // Centra el chip activo en la barra
        elCats.querySelector(".chip--activo")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        window.scrollTo({ top: $("menu").offsetTop - $("barra").offsetHeight - 8, behavior: "smooth" });
      });
      Render.renderMenu(elMenu, filtrados, estado.texto.trim());
    }

    // Buscador opcional
    const buscador = $("buscador");
    if (CONFIG.funciones.mostrarBuscador) {
      buscador.hidden = false;
      $("buscar").addEventListener("input", (e) => { estado.texto = e.target.value; actualizar(); });
    }

    actualizar();
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
