# Plan — Carta Digital QR para Food Trucks

Plantilla reutilizable de ejemplo: **El Bajón Sobre Ruedas**.
Stack: HTML5 + CSS3 + Vanilla JS. Sin frameworks, sin npm, sin build.

## Arquitectura

```
index.html          Estructura semántica (header, barra sticky, menú, footer, barra/modal carrito)
styles.css          Estilos mobile-first con variables CSS
config.js           ÚNICO archivo editable por cliente (objeto CONFIG)
js/csv.js           Descarga y parseo del CSV (cargarMenuDesdeCSV)
js/datos-prueba.js  DATOS_PRUEBA (respaldo si no hay CSV o falla la red)
js/carrito.js       Carrito por id de fila, localStorage y cierre por WhatsApp (Fase 4)
js/render.js        Agrupación + renderizado (módulo Render)
js/app.js           Orquestador: tema, marca, filtro, buscador y eventos del carrito
img/logo.svg        Logo (opcional; hay fallback tipográfico)
```

Orden de carga: `config.js` → `datos-prueba.js` → `csv.js` → `carrito.js` → `render.js` → `app.js`.

Separación de responsabilidades: `config` = qué cambia por cliente; `render` = HTML
de la carta (sin lógica de negocio del cliente); `app` = conecta todo. El carrito
(Fase 4) será un módulo nuevo (`js/carrito.js`) activado por `CONFIG.funciones.modoDelivery`,
que se engancha a las tarjetas sin rediseñarlas.

## Modelo de datos ("1 fila = 1 precio")

| Columna | Descripción |
|---|---|
| `id` | Identificador único de la fila |
| `categoria` | Categoría (define el orden de aparición) |
| `nombre` | Nombre del plato; categoría+nombre agrupan una tarjeta |
| `opcion` | Variante (Normal, XL, Vacuno…); vacío si hay un solo precio |
| `precio` | Número entero CLP |
| `estado` | `Disponible` o `Agotado` |
| `descripcion` | Ingredientes / detalle |
| `etiqueta` | Badge opcional ("100% Casero", "Para 2") |
| `imagen_url` | URL de foto; vacío = tarjeta sin foto |

Reglas: 1 variante sin opción → precio destacado; 2+ → pastillas. Variante agotada
→ tachada; todas agotadas → tarjeta atenuada con badge "Agotado".

## Fases

1. **Fase 1 ✅ completada** — Carta de solo lectura con datos de prueba, tema configurable, filtro y buscador.
2. **Fase 2 ✅ completada** — Datos desde Google Sheets publicado como CSV (`CONFIG.datos.csvUrl`) vía `js/csv.js` (parser CSV propio), skeleton de carga y respaldo automático a `DATOS_PRUEBA` si falla la red.
3. **Fase 3** — Pulido: generador de QR, PWA/offline, fotos, SEO, rendimiento, despliegue (GitHub Pages/Netlify).
4. **Fase 4 ✅ completada** — Modo delivery opcional: carrito por `id` único en `js/carrito.js` con persistencia en `localStorage`, controles `+` / `- N +` en tarjetas disponibles, barra flotante inferior y modal de cierre con envío por WhatsApp.
   - **Activar permanentemente:** en `config.js`, cambia `CONFIG.funciones.modoDelivery: true`, define `whatsapp` (solo dígitos con código de país, ej. `"56946279902"`) y ajusta `metodosPago`.
   - **Previsualizar sin editar `config.js`:** manteniendo `permitirModoUrl: true`, abre la carta con `?modo=delivery` en la URL para activar el carrito solo en esa sesión (o `?modo=carta` para forzar Solo Lectura).
