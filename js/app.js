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

  /** Clave de caché en localStorage basada en el nombre del negocio y la URL del CSV. */
  function claveCacheMenu(url) {
    const slug = norm(N.nombre || "carta").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "carta";
    let hash = 0;
    const s = String(url || "");
    for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
    return `menu_cache_${slug}_${Math.abs(hash).toString(36)}`;
  }

  function leerCacheMenu(url) {
    if (!url) return null;
    try {
      const raw = localStorage.getItem(claveCacheMenu(url));
      if (!raw) return null;
      const filas = JSON.parse(raw);
      if (!Array.isArray(filas) || !filas.length) return null;
      return { filas, raw };
    } catch (_) {
      return null;
    }
  }

  function guardarCacheMenu(url, filas) {
    if (!url || !Array.isArray(filas) || !filas.length) return;
    try {
      localStorage.setItem(claveCacheMenu(url), JSON.stringify(filas));
    } catch (_) { /* almacenamiento bloqueado o lleno */ }
  }

  /** Descarga el CSV y valida que contenga al menos un plato. */
  async function descargarFilas(url) {
    const filas = await cargarMenuDesdeCSV(url);
    if (!filas.length) throw new Error("El CSV no contiene platos");
    return filas;
  }

  async function iniciar() {
    aplicarTema();
    pintarMarca();

    const deliveryActivo = typeof Carrito !== "undefined" && Carrito.estaModoDeliveryActivo();
    const estado = { categoria: "Todos", texto: "" };
    const elCats = $("categorias"), elMenu = $("menu");
    let grupos = [];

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

    function aplicarFilas(filas) {
      grupos = Render.agrupar(filas);
      // Si la categoría activa desapareció tras revalidar, vuelve a "Todos"
      if (estado.categoria !== "Todos" && !grupos.some(g => g.nombre === estado.categoria)) {
        estado.categoria = "Todos";
      }
      if (deliveryActivo) {
        Carrito.sincronizarConCatalogo(filas); // sincroniza, valida Agotados y dispara actualizar()
      } else {
        actualizar();
      }
    }

    // Buscador opcional
    const buscador = $("buscador");
    if (CONFIG.funciones.mostrarBuscador) {
      buscador.hidden = false;
      $("buscar").addEventListener("input", (e) => { estado.texto = e.target.value; actualizar(); });
    }

    if (deliveryActivo) {
      Carrito.iniciarUI();
      elMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-accion]");
        if (!btn) return;
        const id = btn.dataset.id;
        Carrito.cambiarCantidad(id, btn.dataset.accion === "agregar" ? 1 : -1);
      });
      Carrito.suscribir(() => actualizar());
    }

    const url = CONFIG.datos.csvUrl;
    if (!url) {
      console.warn("[Carta] CONFIG.datos.csvUrl vacío: usando DATOS_PRUEBA.");
      aplicarFilas(DATOS_PRUEBA);
      return;
    }

    // Stale-While-Revalidate: si hay caché local, pinta de inmediato y revalida en paralelo
    const cache = leerCacheMenu(url);
    if (cache) {
      aplicarFilas(cache.filas);
      descargarFilas(url)
        .then((filasNuevas) => {
          const nuevoRaw = JSON.stringify(filasNuevas);
          if (nuevoRaw !== cache.raw) {
            guardarCacheMenu(url, filasNuevas);
            aplicarFilas(filasNuevas);
          }
        })
        .catch((err) => {
          console.warn("[Carta] Revalidación en segundo plano falló (" + err.message + "). Manteniendo caché local.");
        });
      return;
    }

    // Primera carga sin caché: muestra 4 tarjetas skeleton mientras descarga
    Render.renderCargando(elMenu);
    try {
      const filas = await descargarFilas(url);
      guardarCacheMenu(url, filas);
      aplicarFilas(filas);
    } catch (err) {
      console.warn("[Carta] No se pudo cargar el CSV (" + err.message + "). Usando DATOS_PRUEBA como respaldo.");
      aplicarFilas(DATOS_PRUEBA);
    }
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
