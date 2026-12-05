// MIB Creative Agency — Worker : site + API admin + temps réel
// Bindings : ASSETS (site statique), LIVE (présence KV), DATA (contenus/admin KV)

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p.startsWith("/api/")) return handleApi(request, env, url);
    if (p === "/admin" || p === "/admin/") {
      return env.ASSETS.fetch(new Request(new URL("/admin.html", url), request));
    }
    return env.ASSETS.fetch(request);
  }
};

/* ---------- utils ---------- */
const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra
    }
  });

function hex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function parseCookies(request) {
  const h = request.headers.get("cookie") || "";
  const out = {};
  h.split(";").forEach(c => {
    const i = c.indexOf("=");
    if (i > -1) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
async function pbkdf2(password, saltBytes, iterations = 100000) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" }, key, 256);
  return hex(bits);
}
async function sessionValid(request, env) {
  const t = parseCookies(request)["mibsess"];
  if (!t) return false;
  const v = await env.DATA.get("sess:" + t);
  return !!v;
}
function sessionCookie(token, remember) {
  const age = remember ? 60 * 60 * 24 * 60 : 60 * 60 * 12; // 60 j ou 12 h
  return `mibsess=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
}
const uid = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

async function getIndex(env, key) {
  try { return JSON.parse(await env.DATA.get(key) || "[]"); } catch { return []; }
}

/* ---------- API ---------- */
async function handleApi(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  if (m === "OPTIONS") return json({ ok: true });

  try {
    /* ---- Présence temps réel ---- */
    if (p === "/api/ping" && m === "POST") {
      const b = await request.json().catch(() => ({}));
      const id = String(b.id || crypto.randomUUID()).slice(0, 40);
      const page = String(b.page || "/").slice(0, 120);
      await env.LIVE.put("v:" + id, JSON.stringify({ page, ts: Date.now() }), { expirationTtl: 60 });
      return json({ ok: true });
    }

    /* ---- Authentification ---- */
    if (p === "/api/auth/status" && m === "GET") {
      const configured = !!(await env.DATA.get("auth:hash"));
      const authed = await sessionValid(request, env);
      return json({ configured, authed });
    }
    if (p === "/api/auth/setup" && m === "POST") {
      if (await env.DATA.get("auth:hash")) return json({ error: "already_configured" }, 400);
      const b = await request.json().catch(() => ({}));
      const pwd = String(b.password || "");
      if (pwd.length < 4) return json({ error: "password_too_short" }, 400);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const h = await pbkdf2(pwd, salt);
      await env.DATA.put("auth:hash", JSON.stringify({ salt: hex(salt), hash: h }));
      const token = crypto.randomUUID();
      await env.DATA.put("sess:" + token, "1", { expirationTtl: 60 * 60 * 24 * 60 });
      return json({ ok: true }, 200, { "set-cookie": sessionCookie(token, true) });
    }
    if (p === "/api/auth/login" && m === "POST") {
      const rec = await env.DATA.get("auth:hash");
      if (!rec) return json({ error: "not_configured" }, 400);
      const b = await request.json().catch(() => ({}));
      const { salt, hash } = JSON.parse(rec);
      const saltBytes = new Uint8Array(salt.match(/.{2}/g).map(x => parseInt(x, 16)));
      const h = await pbkdf2(String(b.password || ""), saltBytes);
      if (h !== hash) return json({ error: "wrong_password" }, 401);
      const token = crypto.randomUUID();
      await env.DATA.put("sess:" + token, "1", { expirationTtl: 60 * 60 * 24 * 60 });
      return json({ ok: true }, 200, { "set-cookie": sessionCookie(token, b.remember !== false) });
    }
    if (p === "/api/auth/logout" && m === "POST") {
      const t = parseCookies(request)["mibsess"];
      if (t) await env.DATA.delete("sess:" + t);
      return json({ ok: true }, 200, { "set-cookie": "mibsess=; Path=/; Max-Age=0" });
    }

    /* ---- Tableau de bord temps réel ---- */
    if (p === "/api/admin/live" && m === "GET") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const list = await env.LIVE.list({ prefix: "v:" });
      const pages = {};
      let devis = 0;
      for (const k of list.keys) {
        const val = await env.LIVE.get(k.name);
        if (!val) continue;
        try {
          const v = JSON.parse(val);
          pages[v.page] = (pages[v.page] || 0) + 1;
          if (v.page.indexOf("devis") > -1) devis++;
        } catch {}
      }
      return json({ online: list.keys.length, pages, devis });
    }

    /* ---- Actualités ---- */
    if (p === "/api/news" && m === "GET") {
      return json({ items: await getIndex(env, "news:index") });
    }
    if (p === "/api/news" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const b = await request.json().catch(() => ({}));
      const item = {
        id: uid(),
        title: String(b.title || "").slice(0, 160),
        body: String(b.body || "").slice(0, 6000),
        date: new Date().toISOString()
      };
      const items = await getIndex(env, "news:index");
      items.unshift(item);
      await env.DATA.put("news:index", JSON.stringify(items.slice(0, 200)));
      return json({ ok: true, item });
    }
    if (p.startsWith("/api/news/") && m === "DELETE") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const id = p.split("/").pop();
      let items = await getIndex(env, "news:index");
      items = items.filter(x => x.id !== id);
      await env.DATA.put("news:index", JSON.stringify(items));
      return json({ ok: true });
    }

    /* ---- Galerie (affiches / logos) ---- */
    if (p === "/api/gallery" && m === "GET") {
      const type = url.searchParams.get("type");
      let items = await getIndex(env, "gallery:index");
      if (type) items = items.filter(x => x.type === type);
      return json({ items });
    }
    if (p === "/api/gallery" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const b = await request.json().catch(() => ({}));
      const dataUrl = String(b.dataUrl || "");
      if (!dataUrl.startsWith("data:image/")) return json({ error: "bad_image" }, 400);
      if (dataUrl.length > 6_000_000) return json({ error: "image_too_large" }, 400);
      const id = uid();
      await env.DATA.put("gallery:img:" + id, dataUrl);
      const meta = {
        id,
        type: (b.type === "logo" ? "logo" : "affiche"),
        title: String(b.title || "").slice(0, 160),
        date: new Date().toISOString()
      };
      const items = await getIndex(env, "gallery:index");
      items.unshift(meta);
      await env.DATA.put("gallery:index", JSON.stringify(items.slice(0, 300)));
      return json({ ok: true, item: meta });
    }
    if (p.startsWith("/api/gallery/img/") && m === "GET") {
      const id = p.split("/").pop();
      const dataUrl = await env.DATA.get("gallery:img:" + id);
      if (!dataUrl) return json({ error: "not_found" }, 404);
      const mt = dataUrl.match(/^data:([^;]+);base64,(.*)$/s);
      if (!mt) return json({ error: "bad" }, 400);
      const bytes = Uint8Array.from(atob(mt[2]), c => c.charCodeAt(0));
      return new Response(bytes, {
        headers: { "content-type": mt[1], "cache-control": "public, max-age=86400" }
      });
    }
    if (p.startsWith("/api/gallery/") && m === "DELETE") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const id = p.split("/").pop();
      await env.DATA.delete("gallery:img:" + id);
      let items = await getIndex(env, "gallery:index");
      items = items.filter(x => x.id !== id);
      await env.DATA.put("gallery:index", JSON.stringify(items));
      return json({ ok: true });
    }

    if (p === "/api/health" && m === "GET") return json({ ok: true, time: Date.now() });

    return json({ error: "not_found" }, 404);
  } catch (e) {
    return json({ error: String((e && e.message) || e) }, 500);
  }
}
