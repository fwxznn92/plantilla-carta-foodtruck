/* ==========================================================
   functions/api/menu.js — Cloudflare Pages Function.
   Proxy con caché en el borde para el CSV de Google Sheets,
   evitando la latencia de redirección 307 en cada visita móvil.
   ========================================================== */

const PREFIJO_PERMITIDO = "https://docs.google.com/spreadsheets/d/e/";

function esUrlSheetValida(rawUrl) {
  if (!rawUrl || !rawUrl.startsWith(PREFIJO_PERMITIDO) || !rawUrl.includes("output=csv")) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    return parsed.origin === "https://docs.google.com" && parsed.pathname.startsWith("/spreadsheets/d/e/");
  } catch (_) {
    return false;
  }
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const targetUrl = (reqUrl.searchParams.get("url") || "").trim();

  if (!esUrlSheetValida(targetUrl)) {
    return new Response("Parámetro url inválido.", {
      status: 400,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }

  const cache = caches.default;
  const cacheKey = new Request(context.request.url, { method: "GET" });
  const cached = await cache.match(cacheKey);

  if (cached) {
    const headers = new Headers(cached.headers);
    headers.set("X-Cache", "HIT");
    return new Response(cached.body, {
      status: cached.status,
      statusText: cached.statusText,
      headers
    });
  }

  let upstream;
  try {
    upstream = await fetch(targetUrl, { redirect: "follow" });
  } catch (_) {
    return new Response("No se pudo conectar con Google Sheets.", {
      status: 502,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }

  if (upstream.status !== 200) {
    return new Response(`Error al obtener CSV (${upstream.status}).`, {
      status: 502,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }

  const csvBody = await upstream.text();
  const response = new Response(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      "X-Cache": "MISS"
    }
  });

  context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
