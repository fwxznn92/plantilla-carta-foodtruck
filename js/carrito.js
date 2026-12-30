/* ==========================================================
   carrito.js — Fase 4: Carrito de compras + cierre por WhatsApp.
   Se activa solo si estaModoDeliveryActivo() es true.
   Usa el `id` único de cada fila del Sheet como clave primaria.
   ========================================================== */
const Carrito = (() => {
  let items = new Map();     // id (string) -> { id, nombre, opcion, precio, cantidad }
  let catalogo = new Map();  // id (string) -> { id, nombre, opcion, precio } (solo disponibles)
  const listeners = new Set();
  let uiInicializada = false;

  /** Formatea a CLP: 6800 -> $6.800 */
  function formatoCLP(n) {
    return "$" + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  /** Escapa texto para HTML seguro. */
  function esc(t) {
    return String(t ?? "").replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /** Determina si el modo delivery está activo (config + override opcional por URL). */
  function estaModoDeliveryActivo() {
    const f = (typeof CONFIG !== "undefined" && CONFIG.funciones) ? CONFIG.funciones : {};
    let activo = Boolean(f.modoDelivery);
    if (f.permitirModoUrl) {
      try {
        const modo = (new URLSearchParams(window.location.search).get("modo") || "").trim().toLowerCase();
        if (modo === "delivery") activo = true;
        else if (modo === "carta") activo = false;
      } catch (_) { /* entorno sin location válido */ }
    }
    return activo;
  }

  /** Clave limpia en localStorage basada en el nombre del negocio. */
  function claveStorage() {
    const nombre = (typeof CONFIG !== "undefined" && CONFIG.negocio && CONFIG.negocio.nombre) || "carta";
    const slug = String(nombre)
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "carta";
    return `carrito_${slug}`;
  }

  function guardar() {
    try {
      localStorage.setItem(claveStorage(), JSON.stringify([...items.values()]));
    } catch (_) { /* almacenamiento bloqueado o lleno */ }
  }

  function cargarDesdeStorage() {
    items = new Map();
    try {
      const raw = localStorage.getItem(claveStorage());
      if (!raw) return;
      const lista = JSON.parse(raw);
      if (!Array.isArray(lista)) return;
      for (const it of lista) {
        const id = String(it?.id ?? "").trim();
        const cant = parseInt(it?.cantidad, 10);
        if (!id || !Number.isFinite(cant) || cant <= 0) continue;
        items.set(id, {
          id,
          nombre: String(it.nombre || "").trim(),
          opcion: String(it.opcion || "").trim(),
          precio: Number(it.precio) || 0,
          cantidad: cant
        });
      }
    } catch (_) {
      items = new Map();
    }
  }

  function notificar() {
    actualizarUI();
    for (const fn of listeners) {
      try { fn(obtenerResumen()); } catch (_) { /* no romper otros listeners */ }
    }
  }

  /**
   * Registra el catálogo actual (filas del Sheet/DATOS_PRUEBA), valida el carrito
   * guardado en localStorage eliminando ítems inexistentes o Agotados y actualiza precios.
   */
  function sincronizarConCatalogo(filas) {
    catalogo = new Map();
    for (const f of filas || []) {
      const cat = String(f.categoria || "").trim();
      const nom = String(f.nombre || "").trim();
      if (!cat || !nom) continue;
      const opcion = String(f.opcion || "").trim();
      const id = String(f.id ?? "").trim() ||
        `${cat.toLowerCase()}::${nom.toLowerCase()}::${opcion.toLowerCase()}`;
      const agotado = String(f.estado || "").trim().toLowerCase() === "agotado";
      if (!agotado) {
        catalogo.set(id, {
          id,
          nombre: nom,
          opcion,
          precio: Number(f.precio) || 0
        });
      }
    }

    cargarDesdeStorage();
    const validados = new Map();
    for (const [id, it] of items.entries()) {
      const actual = catalogo.get(id);
      if (actual && it.cantidad > 0) {
        validados.set(id, { ...actual, cantidad: it.cantidad });
      }
    }
    items = validados;
    guardar();
    notificar();
  }

  /** Agrega 1 unidad de un ítem (o lo suma si ya existe por `id`). */
  function agregarItem(item) {
    if (!item) return;
    const id = String(item.id ?? "").trim();
    if (!id) return;
    const existente = items.get(id);
    if (existente) {
      existente.cantidad += 1;
    } else {
      const base = catalogo.get(id) || {
        id,
        nombre: String(item.nombre || "").trim(),
        opcion: String(item.opcion || "").trim(),
        precio: Number(item.precio) || 0
      };
      items.set(id, { ...base, cantidad: 1 });
    }
    guardar();
    notificar();
  }

  /** Modifica la cantidad de un ítem por `id` (+1, -1, etc.). Si llega a 0, lo elimina. */
  function cambiarCantidad(id, delta) {
    const key = String(id ?? "").trim();
    const d = parseInt(delta, 10);
    if (!key || !Number.isFinite(d) || d === 0) return;

    const existente = items.get(key);
    if (!existente) {
      if (d > 0 && catalogo.has(key)) {
        items.set(key, { ...catalogo.get(key), cantidad: d });
        guardar();
        notificar();
      }
      return;
    }

    const nueva = existente.cantidad + d;
    if (nueva <= 0) items.delete(key);
    else existente.cantidad = nueva;
    guardar();
    notificar();
  }

  /** Cantidad actual en el carrito para un `id`. */
  function obtenerCantidad(id) {
    const it = items.get(String(id ?? "").trim());
    return it ? it.cantidad : 0;
  }

  /** Vacía completamente el carrito. */
  function vaciarCarrito() {
    items.clear();
    guardar();
    notificar();
  }

  /** Devuelve el resumen completo del carrito. */
  function obtenerResumen() {
    const lista = [...items.values()].map(it => ({
      ...it,
      subtotal: it.precio * it.cantidad
    }));
    const cantidadTotal = lista.reduce((acc, it) => acc + it.cantidad, 0);
    const total = lista.reduce((acc, it) => acc + it.subtotal, 0);
    return {
      items: lista,
      cantidadTotal,
      total,
      totalFormateado: formatoCLP(total)
    };
  }

  /** Construye la URL de WhatsApp con el mensaje del pedido formateado. */
  function construirUrlWhatsApp(datosCliente) {
    const d = datosCliente || {};
    const resumen = obtenerResumen();
    const negocio = (typeof CONFIG !== "undefined" && CONFIG.negocio && CONFIG.negocio.nombre) || "Carta Digital";
    const numero = String((typeof CONFIG !== "undefined" && CONFIG.funciones && CONFIG.funciones.whatsapp) || "")
      .replace(/[^\d]/g, "");

    const lineas = [
      `*Nuevo pedido — ${negocio}*`,
      "",
      "*Detalle:*"
    ];

    for (const it of resumen.items) {
      const varTxt = it.opcion ? ` (${it.opcion})` : "";
      lineas.push(`• ${it.cantidad}x ${it.nombre}${varTxt} — ${formatoCLP(it.subtotal)}`);
    }

    lineas.push("", `*Total:* ${resumen.totalFormateado}`, "");

    const nombre = String(d.nombre || "").trim();
    const entrega = String(d.tipoEntrega || "Retiro en local").trim();
    const direccion = String(d.direccion || "").trim();
    const pago = String(d.metodoPago || "").trim();
    const obs = String(d.observaciones || "").trim();

    if (nombre) lineas.push(`*Cliente:* ${nombre}`);
    lineas.push(`*Entrega:* ${entrega}`);
    if (entrega.toLowerCase() === "delivery" && direccion) {
      lineas.push(`*Dirección:* ${direccion}`);
    }
    if (pago) lineas.push(`*Medio de pago:* ${pago}`);
    if (obs) lineas.push(`*Observaciones:* ${obs}`);

    const texto = encodeURIComponent(lineas.join("\n"));
    return `https://wa.me/${numero}?text=${texto}`;
  }

  /** Permite a app.js suscribirse a cambios del carrito. */
  function suscribir(fn) {
    if (typeof fn === "function") listeners.add(fn);
  }

  /* ==================== UI: Barra flotante + Modal ==================== */
  const $ = (id) => document.getElementById(id);

  const estadoForm = {
    tipoEntrega: "Retiro en local",
    metodoPago: ""
  };

  function pintarMetodosPago() {
    const cont = $("carrito-pagos");
    if (!cont) return;
    const metodos = (typeof CONFIG !== "undefined" && CONFIG.funciones && Array.isArray(CONFIG.funciones.metodosPago) && CONFIG.funciones.metodosPago.length)
      ? CONFIG.funciones.metodosPago
      : ["Efectivo", "Transferencia", "Tarjeta"];
    if (!metodos.includes(estadoForm.metodoPago)) estadoForm.metodoPago = metodos[0];

    cont.innerHTML = metodos.map(m => `
      <button type="button" class="pill-opcion ${m === estadoForm.metodoPago ? "pill-opcion--activa" : ""}" data-pago="${esc(m)}" aria-pressed="${m === estadoForm.metodoPago}">
        ${esc(m)}
      </button>`).join("");
  }

  function actualizarEntregaUI() {
    const cont = $("carrito-entrega");
    if (cont) {
      cont.querySelectorAll("[data-entrega]").forEach(btn => {
        const activa = btn.dataset.entrega === estadoForm.tipoEntrega;
        btn.classList.toggle("pill-opcion--activa", activa);
        btn.setAttribute("aria-pressed", String(activa));
      });
    }
    const campoDir = $("campo-direccion");
    const inputDir = $("cliente-direccion");
    const esDelivery = estadoForm.tipoEntrega === "Delivery";
    if (campoDir) campoDir.hidden = !esDelivery;
    if (inputDir) inputDir.required = esDelivery;
  }

  function pintarListaModal(resumen) {
    const lista = $("carrito-lista");
    const totalModal = $("carrito-modal-total");
    if (totalModal) totalModal.textContent = resumen.totalFormateado;
    if (!lista) return;

    lista.innerHTML = resumen.items.map(it => `
      <div class="carrito-item">
        <div class="carrito-item__info">
          <div class="carrito-item__nombre">${esc(it.nombre)}</div>
          ${it.opcion ? `<div class="carrito-item__opcion">${esc(it.opcion)}</div>` : ""}
          <div class="carrito-item__subtotal">${formatoCLP(it.subtotal)}</div>
        </div>
        <div class="stepper" role="group" aria-label="Cantidad de ${esc(it.nombre)}">
          <button type="button" class="stepper__btn" data-modal-accion="restar" data-id="${esc(it.id)}" aria-label="Quitar uno">−</button>
          <span class="stepper__cant">${it.cantidad}</span>
          <button type="button" class="stepper__btn stepper__btn--mas" data-modal-accion="agregar" data-id="${esc(it.id)}" aria-label="Agregar uno">+</button>
        </div>
      </div>`).join("");
  }

  function actualizarUI() {
    const barra = $("carrito-barra");
    const modal = $("carrito-modal");
    if (!estaModoDeliveryActivo()) {
      if (barra) barra.hidden = true;
      if (modal) modal.hidden = true;
      document.body.classList.remove("con-carrito-barra", "modal-abierto");
      return;
    }

    const resumen = obtenerResumen();
    const tieneItems = resumen.cantidadTotal > 0;

    if (barra) {
      barra.hidden = !tieneItems;
      document.body.classList.toggle("con-carrito-barra", tieneItems);
      const cantEl = $("carrito-barra-cant");
      const totEl = $("carrito-barra-total");
      if (cantEl) cantEl.textContent = `${resumen.cantidadTotal} ${resumen.cantidadTotal === 1 ? "ítem" : "ítems"}`;
      if (totEl) totEl.textContent = resumen.totalFormateado;
    }

    if (modal && !modal.hidden) {
      if (!tieneItems) cerrarModal();
      else pintarListaModal(resumen);
    }
  }

  function abrirModal() {
    if (!estaModoDeliveryActivo()) return;
    const resumen = obtenerResumen();
    if (!resumen.cantidadTotal) return;
    const modal = $("carrito-modal");
    if (!modal) return;
    pintarListaModal(resumen);
    pintarMetodosPago();
    actualizarEntregaUI();
    mostrarError("");
    modal.hidden = false;
    document.body.classList.add("modal-abierto");
    $("carrito-cerrar")?.focus();
  }

  function cerrarModal() {
    const modal = $("carrito-modal");
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("modal-abierto");
  }

  function mostrarError(msg) {
    const err = $("carrito-error");
    if (!err) return;
    err.textContent = msg;
    err.hidden = !msg;
  }

  function iniciarUI() {
    if (uiInicializada || !estaModoDeliveryActivo()) return;
    uiInicializada = true;

    pintarMetodosPago();
    actualizarEntregaUI();

    $("carrito-ver")?.addEventListener("click", abrirModal);
    $("carrito-cerrar")?.addEventListener("click", cerrarModal);

    // Cerrar al hacer clic en el fondo oscuro del modal
    $("carrito-modal")?.addEventListener("click", (e) => {
      if (e.target && e.target.id === "carrito-modal") cerrarModal();
    });

    // Cerrar con tecla Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("carrito-modal") && !$("carrito-modal").hidden) {
        cerrarModal();
      }
    });

    // Botones - / + dentro del modal
    $("carrito-lista")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-modal-accion]");
      if (!btn) return;
      const id = btn.dataset.id;
      cambiarCantidad(id, btn.dataset.modalAccion === "agregar" ? 1 : -1);
    });

    // Vaciar carrito
    $("carrito-vaciar")?.addEventListener("click", () => {
      vaciarCarrito();
      cerrarModal();
    });

    // Selector de tipo de entrega
    $("carrito-entrega")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-entrega]");
      if (!btn) return;
      estadoForm.tipoEntrega = btn.dataset.entrega;
      actualizarEntregaUI();
      mostrarError("");
    });

    // Selector de medio de pago
    $("carrito-pagos")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pago]");
      if (!btn) return;
      estadoForm.metodoPago = btn.dataset.pago;
      pintarMetodosPago();
    });

    // Envío del formulario por WhatsApp
    $("carrito-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const resumen = obtenerResumen();
      if (!resumen.cantidadTotal) {
        cerrarModal();
        return;
      }

      const inputNombre = $("cliente-nombre");
      const inputDir = $("cliente-direccion");
      const inputObs = $("cliente-obs");
      const nombre = (inputNombre?.value || "").trim();
      const direccion = (inputDir?.value || "").trim();
      const observaciones = (inputObs?.value || "").trim();

      if (!nombre) {
        mostrarError("Ingresa tu nombre para continuar.");
        inputNombre?.focus();
        return;
      }
      if (estadoForm.tipoEntrega === "Delivery" && !direccion) {
        mostrarError("Ingresa tu dirección para el delivery.");
        inputDir?.focus();
        return;
      }

      mostrarError("");
      const url = construirUrlWhatsApp({
        nombre,
        tipoEntrega: estadoForm.tipoEntrega,
        direccion,
        metodoPago: estadoForm.metodoPago,
        observaciones
      });
      const win = window.open(url, "_blank", "noopener");
      if (!win) window.location.href = url;
    });

    actualizarUI();
  }

  return {
    estaModoDeliveryActivo,
    sincronizarConCatalogo,
    agregarItem,
    cambiarCantidad,
    obtenerCantidad,
    vaciarCarrito,
    obtenerResumen,
    construirUrlWhatsApp,
    suscribir,
    iniciarUI,
    abrirModal,
    cerrarModal,
    actualizarUI
  };
})();

// Acceso directo a la API pública solicitada
const {
  estaModoDeliveryActivo,
  agregarItem,
  cambiarCantidad,
  obtenerCantidad,
  vaciarCarrito,
  obtenerResumen,
  construirUrlWhatsApp
} = Carrito;
