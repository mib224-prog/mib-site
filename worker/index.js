// Site CGS : enregistre les commandes de collecte et les demandes de devis.
const CHAMPS = {
  collecte: ['formule', 'articles', 'jour', 'moment', 'repere'],
  devis: ['formule', 'besoin', 'details'],
};
const rep = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
const net = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const type = url.pathname.slice(5);
    if (!CHAMPS[type]) return rep({ ok: false }, 404);
    if (req.method !== 'POST') return rep({ ok: false }, 405);
    if (req.headers.get('Origin') !== url.origin) return rep({ ok: false }, 403);
    if (Number(req.headers.get('Content-Length') || 0) > 8000) return rep({ ok: false }, 413);
    let d;
    try { d = await req.json(); } catch { return rep({ ok: false }, 400); }
    const numero = net(d.numero, 20), nom = net(d.nom, 80), tel = net(d.telephone, 25);
    if (!/^CGS-\d{4}-[A-Z0-9]{3,4}$/.test(numero) || !nom || tel.replace(/\D/g, '').length < 9) return rep({ ok: false }, 400);
    const contenu = Object.fromEntries(CHAMPS[type].map(k => [k, net(d[k], 1000)]));
    try {
      const r = await env.DB.prepare("SELECT COUNT(*) n FROM demandes WHERE telephone=? AND recue_le > datetime('now','-1 hour')").bind(tel).first();
      if (r.n >= 6) return rep({ ok: false }, 429);
      await env.DB.prepare('INSERT INTO demandes (numero,type,nom,telephone,quartier,contenu) VALUES (?,?,?,?,?,?)')
        .bind(numero, type, nom, tel, net(d.quartier, 120), JSON.stringify(contenu)).run();
      return rep({ ok: true, numero });
    } catch (e) { console.error(e); return rep({ ok: false }, 500); }
  },
};
