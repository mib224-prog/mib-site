// MIB Creative Agency — Worker (site + API admin + temps réel)
// Sert le site statique (ASSETS) et gère /api/* (présence temps réel, admin).

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url);
    }
    return env.ASSETS.fetch(request);
  }
};

const J = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,x-admin-key",
      "cache-control": "no-store"
    }
  });

async function handleApi(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  if (m === "OPTIONS") return J({ ok: true });

  try {
    // --- Présence temps réel : chaque visiteur "ping" toutes les 30 s ---
    if (p === "/api/ping" && m === "POST") {
      const b = await request.json().catch(() => ({}));
      const id = String(b.id || crypto.randomUUID()).slice(0, 40);
      const page = String(b.page || "/").slice(0, 120);
      await env.LIVE.put(
        "v:" + id,
        JSON.stringify({ page, ts: Date.now() }),
        { expirationTtl: 60 }
      );
      return J({ ok: true });
    }

    // --- Nombre de visiteurs en direct + répartition par page ---
    if (p === "/api/online" && m === "GET") {
      const list = await env.LIVE.list({ prefix: "v:" });
      const pages = {};
      for (const k of list.keys) {
        const val = await env.LIVE.get(k.name);
        if (!val) continue;
        try {
          const v = JSON.parse(val);
          pages[v.page] = (pages[v.page] || 0) + 1;
        } catch (_) {}
      }
      return J({ online: list.keys.length, pages });
    }

    // --- Santé ---
    if (p === "/api/health" && m === "GET") {
      return J({ ok: true, service: "mib-site", time: Date.now() });
    }

    return J({ error: "not_found" }, 404);
  } catch (e) {
    return J({ error: String(e && e.message || e) }, 500);
  }
}
