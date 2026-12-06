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
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
  });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const uid = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
function parseCookies(request) {
  const h = request.headers.get("cookie") || "", out = {};
  h.split(";").forEach(c => { const i = c.indexOf("="); if (i > -1) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); });
  return out;
}
async function pbkdf2(password, saltBytes, iterations = 100000) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" }, key, 256);
  return hex(bits);
}
const saltHex = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const hexToBytes = h => new Uint8Array(h.match(/.{2}/g).map(x => parseInt(x, 16)));
async function sessionValid(request, env) {
  const t = parseCookies(request)["mibsess"];
  if (!t) return false;
  return !!(await env.DATA.get("sess:" + t));
}
function sessionCookie(token, remember) {
  const age = remember ? 60 * 60 * 24 * 60 : 60 * 60 * 12;
  return `mibsess=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
}
async function getIndex(env, key) { try { return JSON.parse(await env.DATA.get(key) || "[]"); } catch { return []; } }
async function newSession(env) { const t = crypto.randomUUID(); await env.DATA.put("sess:" + t, "1", { expirationTtl: 60 * 60 * 24 * 60 }); return t; }

/* ---------- API ---------- */
async function handleApi(request, env, url) {
  const p = url.pathname, m = request.method;
  if (m === "OPTIONS") return json({ ok: true });
  try {
    /* ---- Présence temps réel (on marque l'admin pour l'exclure du comptage) ---- */
    if (p === "/api/ping" && m === "POST") {
      const b = await request.json().catch(() => ({}));
      const id = String(b.id || crypto.randomUUID()).slice(0, 40);
      const page = String(b.page || "/").slice(0, 120);
      const isAdmin = await sessionValid(request, env);
      await env.LIVE.put("v:" + id, JSON.stringify({ page, ts: Date.now(), admin: isAdmin }), { expirationTtl: 60 });
      return json({ ok: true });
    }

    /* ---- Auth ---- */
    if (p === "/api/auth/status" && m === "GET")
      return json({ configured: !!(await env.DATA.get("auth:hash")), authed: await sessionValid(request, env) });

    if (p === "/api/auth/setup" && m === "POST") {
      if (await env.DATA.get("auth:hash")) return json({ error: "already_configured" }, 400);
      const b = await request.json().catch(() => ({}));
      const pwd = String(b.password || "");
      if (pwd.length < 4) return json({ error: "password_too_short" }, 400);
      const salt = saltHex();
      await env.DATA.put("auth:hash", JSON.stringify({ salt, hash: await pbkdf2(pwd, hexToBytes(salt)) }));
      return json({ ok: true }, 200, { "set-cookie": sessionCookie(await newSession(env), true) });
    }
    if (p === "/api/auth/login" && m === "POST") {
      const rec = await env.DATA.get("auth:hash");
      if (!rec) return json({ error: "not_configured" }, 400);
      const b = await request.json().catch(() => ({}));
      const { salt, hash } = JSON.parse(rec);
      if (await pbkdf2(String(b.password || ""), hexToBytes(salt)) !== hash) return json({ error: "wrong_password" }, 401);
      return json({ ok: true }, 200, { "set-cookie": sessionCookie(await newSession(env), b.remember !== false) });
    }
    if (p === "/api/auth/change" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const rec = await env.DATA.get("auth:hash");
      const b = await request.json().catch(() => ({}));
      const { salt, hash } = JSON.parse(rec || "{}");
      if (!rec || await pbkdf2(String(b.current || ""), hexToBytes(salt)) !== hash) return json({ error: "wrong_password" }, 401);
      const np = String(b.next || ""); if (np.length < 4) return json({ error: "password_too_short" }, 400);
      const ns = saltHex();
      await env.DATA.put("auth:hash", JSON.stringify({ salt: ns, hash: await pbkdf2(np, hexToBytes(ns)) }));
      return json({ ok: true });
    }
    if (p === "/api/auth/logout" && m === "POST") {
      const t = parseCookies(request)["mibsess"]; if (t) await env.DATA.delete("sess:" + t);
      return json({ ok: true }, 200, { "set-cookie": "mibsess=; Path=/; Max-Age=0" });
    }

    /* ---- Tableau de bord temps réel (visiteurs réels = hors admin) ---- */
    if (p === "/api/admin/live" && m === "GET") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const list = await env.LIVE.list({ prefix: "v:" });
      const pages = {}; let online = 0, devis = 0;
      for (const k of list.keys) {
        const val = await env.LIVE.get(k.name); if (!val) continue;
        let v; try { v = JSON.parse(val); } catch { continue; }
        if (v.admin) continue;                 // on n'affiche pas l'admin comme visiteur
        online++;
        pages[v.page] = (pages[v.page] || 0) + 1;
        if (v.page.indexOf("devis") > -1) devis++;
      }
      return json({ online, pages, devis });
    }

    /* ---- Actualités ---- */
    if (p === "/api/news" && m === "GET") return json({ items: await getIndex(env, "news:index") });
    if (p === "/api/news" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const b = await request.json().catch(() => ({}));
      const item = { id: uid(), title: String(b.title || "").slice(0, 160), body: String(b.body || "").slice(0, 6000), date: new Date().toISOString() };
      const items = await getIndex(env, "news:index"); items.unshift(item);
      await env.DATA.put("news:index", JSON.stringify(items.slice(0, 200)));
      return json({ ok: true, item });
    }
    if (p.startsWith("/api/news/") && m === "DELETE") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const id = p.split("/").pop();
      await env.DATA.put("news:index", JSON.stringify((await getIndex(env, "news:index")).filter(x => x.id !== id)));
      return json({ ok: true });
    }

    /* ---- Réalisations (sites web, logos, affiches, vidéos) ---- */
    if (p === "/api/work" && m === "GET") {
      const type = url.searchParams.get("type");
      let items = await getIndex(env, "work:index");
      if (type) items = items.filter(x => x.type === type);
      return json({ items });
    }
    if (p === "/api/work" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const b = await request.json().catch(() => ({}));
      const type = ["site", "logo", "affiche", "video", "carte", "presentation", "catalogue", "charte", "logiciel"].includes(b.type) ? b.type : "affiche";
      const id = uid(); let hasImg = false;
      if (b.dataUrl && String(b.dataUrl).startsWith("data:image/")) {
        if (String(b.dataUrl).length > 6_000_000) return json({ error: "image_too_large" }, 400);
        await env.DATA.put("work:img:" + id, b.dataUrl); hasImg = true;
      }
      const meta = { id, type, title: String(b.title || "").slice(0, 160), url: String(b.url || "").slice(0, 500), hasImg, date: new Date().toISOString() };
      const items = await getIndex(env, "work:index"); items.unshift(meta);
      await env.DATA.put("work:index", JSON.stringify(items.slice(0, 400)));
      return json({ ok: true, item: meta });
    }
    if (p.startsWith("/api/work/img/") && m === "GET") {
      const id = p.split("/").pop();
      const dataUrl = await env.DATA.get("work:img:" + id);
      if (!dataUrl) return json({ error: "not_found" }, 404);
      const mt = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/s);
      if (!mt) return json({ error: "bad" }, 400);
      const bytes = Uint8Array.from(atob(mt[2]), c => c.charCodeAt(0));
      return new Response(bytes, { headers: { "content-type": mt[1], "cache-control": "public, max-age=86400" } });
    }
    if (p.startsWith("/api/work/") && m === "DELETE") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const id = p.split("/").pop();
      await env.DATA.delete("work:img:" + id);
      await env.DATA.put("work:index", JSON.stringify((await getIndex(env, "work:index")).filter(x => x.id !== id)));
      return json({ ok: true });
    }

    /* ---- Packs & offres (modifiables depuis l'admin ; vide = packs par défaut du site) ---- */
    if (p === "/api/packs" && m === "GET") return json({ items: await getIndex(env, "packs:list") });
    if (p === "/api/packs" && m === "POST") {
      if (!(await sessionValid(request, env))) return json({ error: "unauthorized" }, 401);
      const b = await request.json().catch(() => ({}));
      const src = Array.isArray(b.items) ? b.items.slice(0, 12) : [];
      const clean = src.map(x => ({
        id: String(x.id || x.name || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || uid(),
        name: String(x.name || "").slice(0, 60),
        sub: String(x.sub || "").slice(0, 90),
        price: String(x.price || "").slice(0, 30),
        save: String(x.save || "").slice(0, 30),
        tag: String(x.tag || "").slice(0, 30),
        style: ["navy", "gold"].includes(x.style) ? x.style : "",
        items: (Array.isArray(x.items) ? x.items : []).map(i => String(i).slice(0, 90)).filter(Boolean).slice(0, 10)
      })).filter(x => x.name);
      await env.DATA.put("packs:list", JSON.stringify(clean));
      return json({ ok: true, items: clean });
    }

    if (p === "/api/health" && m === "GET") return json({ ok: true, time: Date.now() });
    return json({ error: "not_found" }, 404);
  } catch (e) {
    return json({ error: String((e && e.message) || e) }, 500);
  }
}
