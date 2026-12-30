/* ==========================================================
   config.js — ÚNICO archivo que se edita por cliente.
   ========================================================== */
const CONFIG = {
  // Datos del negocio (se pintan en header y footer)
  negocio: {
    nombre: "El Bajón Sobre Ruedas",
    subtitulo: "Food Truck",
    etiquetaSuperior: "FOOD TRUCK · PLANTILLA DEMO", // pastilla sobre la descripción (vacío = oculta)
    descripcion: "Completos · Ases · Churrascos · Smash Burgers · Papas Fritas",
    logo: "img/logo.svg", // si no existe, se muestra un fallback tipográfico
    horario: "Mar a Dom: 19:00 a 00:00 · Tu Ciudad",
    ubicacion: "Sector / Dirección del food truck",
    linkMaps: "" // URL de Google Maps (opcional)
  },

  // Colores (se inyectan como variables CSS en :root)
  tema: {
    headerFondo: "#101113",
    fondoPagina: "#151419",
    fondoTarjeta: "#1F1E24",
    fondoInput: "#25242A",
    bordeSutil: "#36353B",
    primario: "#F97316",        // naranjo fuego
    primarioSuave: "#431D0A",   // fondo oscuro naranjo (pastillas/acento)
    secundario: "#FACC15",      // amarillo mostaza: descripción, precios, etiquetas
    secundarioSuave: "#2D2510", // fondo oscuro mostaza (pastilla de horario)
    textoPrincipal: "#F4F4F6",
    textoSecundario: "#94959D"
  },

  // Origen de datos
  datos: {
    csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSXAFqvFwV6KdSJ5-uWezv5shBgiWkfL3HLSxshby5_5zziemwlJx-ElYl9DyjFqxE-8Dw6LqEq1hzn/pub?gid=0&single=true&output=csv" // CSV publicado de Google Sheets. Vacío o con error = usa DATOS_PRUEBA
  },

  // Funciones activables
  funciones: {
    modoDelivery: false,    // false = Solo Lectura; true = activa carrito y pedidos por WhatsApp
    permitirModoUrl: true,  // true = permite ?modo=delivery o ?modo=carta en la URL (solo esa sesión)
    whatsapp: "56946279902",
    metodosPago: ["Efectivo", "Transferencia", "Tarjeta"],
    mostrarBuscador: true
  }
};

