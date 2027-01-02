// Pays, indicatifs et exploration du globe en plein écran.
const DEG = Math.PI / 180;
const CKY = { lat: 9.54, lng: -13.68 };
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
const nb = (n) => Math.round(n).toLocaleString('fr-FR');

export function initExplorer(G) {
  const { THREE, hero, earth, tilt, camera, mat } = G;
  const at = (lat, lng, r = 1) => { const a = lat * DEG, l = lng * DEG; return new THREE.Vector3(r * Math.cos(l) * Math.cos(a), r * Math.sin(a), -r * Math.sin(l) * Math.cos(a)); };

  Promise.all([
    fetch('assets/globe/pays.json?v=2').then((r) => r.json()),
    fetch('assets/globe/frontieres.bin?v=1').then((r) => r.arrayBuffer())
  ]).then(([rows, buf]) => {
    const P = rows.map((r, i) => ({ id: i + 1, cc: r[0], nom: r[1], code: r[2], cap: r[3], lat: r[4], lng: r[5], area: r[6], tz: r[7], un: r[8], pop: r[9], lan: r[10], mon: r[11], v: at(r[4], r[5]), key: norm(r[1]), on: 0 }));
    const GN = P.find((p) => p.cc === 'GN');
    const order = P.slice().sort((a, b) => (b === GN) - (a === GN) || b.area - a.area);

    // frontières
    const a = new Int16Array(buf), seg = [];
    let prev = null;
    for (let i = 0; i < a.length; i += 2) {
      if (a[i] === 32767) { prev = null; continue; }
      const q = at(a[i + 1] / 180, a[i] / 180, 1.0012);
      if (prev) seg.push(prev.x, prev.y, prev.z, q.x, q.y, q.z);
      prev = q;
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8fb4ea, transparent: true, opacity: 0.34, depthWrite: false });
    earth.add(new THREE.LineSegments(bg, lineMat));

    // étiquettes dessinées par-dessus
    const lab = document.createElement('canvas'); lab.className = 'globe-lab'; lab.setAttribute('aria-hidden', 'true');
    G.canvas.after(lab);
    const ctx = lab.getContext('2d');
    const font = getComputedStyle(document.body).fontFamily;
    let wcache = new Map(), block = [], blockT = 0, sel = null, game = null, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), prevShown = new Set(), pos = new Map();
    const tw = (f, t) => { const k = f + t; let w = wcache.get(k); if (w === undefined) { ctx.font = f; w = ctx.measureText(t).width; wcache.set(k, w); } return w; };
    document.fonts && document.fonts.ready.then(() => { wcache = new Map(); });

    function project(p) {
      tmp.copy(p.v).applyMatrix4(earth.matrixWorld);
      const f = tmp.dot(camera.position) - 1;           // > 0 : de notre côté de la Terre
      if (f <= 0.04) return null;
      tmp2.copy(tmp).project(camera);
      return { x: (tmp2.x + 1) / 2 * G.W, y: (1 - tmp2.y) / 2 * G.H, a: Math.min(1, (f - 0.04) / 0.5) };
    }
    G.draw = (now, dt) => {
      const full = G.full, W = G.W, H = G.H, pr = Math.min(window.devicePixelRatio || 1, 2);
      if (lab.width !== Math.round(W * pr) || lab.height !== Math.round(H * pr)) { lab.width = Math.round(W * pr); lab.height = Math.round(H * pr); }
      ctx.setTransform(pr, 0, 0, pr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const mob = W < 760, fs = full ? (mob ? 12 : 13.5) : (mob ? 10.5 : 12.5);
      const f1 = `700 ${fs}px ${font}`, f2 = `800 ${fs}px ${font}`;
      if (now - blockT > 400) {                          // sur l'accueil, rien derrière les textes ni les images
        blockT = now; block = [];
        if (full) ui.querySelectorAll('.gx-s,.gx-x,.gx-z,.gx-card,.gx-hint').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width) block.push([r.left - 4, r.top - 2, r.right + 4, r.bottom + 2]); });
        if (!full) { const h = hero.getBoundingClientRect(); document.querySelectorAll('header,.hero .kick,.hero h1,.hero .lead,.hero .btn,.hero .tags,.hero .gopen,.stage>*').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width) block.push([r.left - h.left - 5, r.top - h.top - 3, r.right - h.left + 5, r.bottom - h.top + 3]); }); }
      }
      pos.clear();
      const boxes = block.slice(), shown = new Set(), hide = game && !game.reveal;
      const list = []; if (sel) list.push(sel);
      order.forEach((p) => { if (p !== sel && prevShown.has(p)) list.push(p); }); order.forEach((p) => { if (p !== sel && !prevShown.has(p)) list.push(p); });
      for (const p of list) {
        const q = project(p); if (!q || q.x < -20 || q.x > W + 20 || q.y < -10 || q.y > H + 10) { p.on = 0; continue; }
        pos.set(p, q);
        if (hide) continue;
        const inB = boxes.some((b, i) => i < block.length && q.x > b[0] && q.x < b[2] && q.y > b[1] && q.y < b[3]);
        if (!inB) { ctx.globalAlpha = q.a * (p === GN || p === sel ? 1 : 0.75); ctx.fillStyle = p === GN || p === sel ? '#FFD98A' : '#CFE0FF'; ctx.beginPath(); ctx.arc(q.x, q.y, p === GN || p === sel ? 3.4 : 1.7, 0, 6.3); ctx.fill(); }
        if (p === GN && !inB) { const t = (now / 1700) % 1; ctx.globalAlpha = q.a * (1 - t) * 0.8; ctx.strokeStyle = '#FFD98A'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(q.x, q.y, 4 + t * 15, 0, 6.3); ctx.stroke(); }
        const wn = tw(f1, p.nom), wc = tw(f2, p.code), w = wn + 6 + wc, h = fs + 5;
        const b = [q.x + 6, q.y - h / 2, q.x + 10 + w, q.y + h / 2];
        const ok = b[2] < (full ? W + 4 : W - 4) && q.a > 0.25 && !boxes.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
        p.on += ((ok ? 1 : 0) - p.on) * Math.min(dt * 7, 1);
        if (ok) { boxes.push(b); shown.add(p); p.b = b; } else if (!ok) { p.b = null; p.on = 0; continue; }
        ctx.globalAlpha = q.a * p.on; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(2,7,18,.85)';
        ctx.font = f1; ctx.strokeText(p.nom, q.x + 8, q.y); ctx.fillStyle = '#fff'; ctx.fillText(p.nom, q.x + 8, q.y);
        ctx.font = f2; ctx.strokeText(p.code, q.x + 14 + wn, q.y); ctx.fillStyle = '#F2C866'; ctx.fillText(p.code, q.x + 14 + wn, q.y);
      }
      ctx.globalAlpha = 1; prevShown = shown;
    };

    // ---------- plein écran ----------
    let ui = null, img = null, pix = null, tgt = null, vx = 0, vy = 0, idle = 99, arc = null, arcT = 0, clock = 0, fromHist = false, homeTilt = null, opener = null, ray = new THREE.Raycaster();
    const ptr = new Map(); let pinch = 0, moved = 0;
    const $ = (q) => ui.querySelector(q);

    function build() {
      ui = document.createElement('div'); ui.className = 'gx'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-label', 'Explorer le globe');
      ui.innerHTML = `<div class="gx-v"></div>
        <div class="gx-top"><div class="gx-s"><input type="search" placeholder="Un pays ou un indicatif" aria-label="Chercher un pays ou un indicatif" autocomplete="off" enterkeyhint="search"><div class="gx-r" hidden></div></div><button class="gx-x" aria-label="Fermer">&times;</button></div>
        <div class="gx-z"><button data-z="1.5" aria-label="Rapprocher">+</button><button data-z=".667" aria-label="Éloigner">&minus;</button></div>
        <div class="gx-b"><div class="gx-hint"><span>${matchMedia('(pointer:coarse)').matches ? 'Tournez avec le doigt, écartez deux doigts pour zoomer, touchez un pays.' : 'Faites glisser pour tourner, utilisez la molette pour zoomer, cliquez sur un pays.'}</span><button class="gx-play">Jouer : trouvez le pays</button></div><div class="gx-card" hidden aria-live="polite"></div></div>`;
      document.body.appendChild(ui);
      const v = $('.gx-v');
      v.addEventListener('pointerdown', (e) => { v.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) { moved = 0; vx = vy = 0; } else moved = 99; pinch = 0; stopIntro(); tgt = null; idle = 0; $('input').blur(); });
      v.addEventListener('pointermove', (e) => {
        const p = ptr.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; idle = 0;
        if (ptr.size === 2) { const [m, n] = [...ptr.values()], d = Math.hypot(m.x - n.x, m.y - n.y); if (pinch) zoomTo(G.zoom * d / pinch); pinch = d; return; }
        moved += Math.hypot(dx, dy); if (moved < 7) return;
        const k = (G.zoom < 2 ? 3.6 : 2.9) / (G.D * G.zoom), t = performance.now(), d = Math.max((t - (p.t || t - 16)) / 1000, 0.008); turn(dx * k, dy * k); vx = vx * 0.5 + dx * k / d * 0.5; vy = vy * 0.5 + dy * k / d * 0.5; p.t = t;
      });
      const up = (e) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (!p) return; if (!p.t || performance.now() - p.t > 90) vx = vy = 0; vx = Math.max(-7, Math.min(7, vx)); vy = Math.max(-5, Math.min(5, vy)); if (e.type === 'pointerup' && moved < 7 && !ptr.size) tap(e.clientX, e.clientY); };
      v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
      v.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(G.zoom * Math.exp(-e.deltaY * 0.0015)); idle = 0; }, { passive: false });
      ui.addEventListener('gesturestart', (e) => e.preventDefault());
      $('.gx-z').addEventListener('click', (e) => { const z = e.target.dataset.z; if (z) { zTo = Math.max(1, Math.min(6, G.zoom * z)); idle = 0; } });
      $('.gx-x').addEventListener('click', () => close());
      $('.gx-play').addEventListener('click', startGame);
      const inp = $('input'), res = $('.gx-r');
      const find = () => { const q = norm(inp.value.trim()), d = inp.value.replace(/\D/g, ''); if (!q) return []; return P.filter((p) => d ? p.code.replace(/\D/g, '').startsWith(d) : p.key.includes(q)).sort((m, n) => d ? m.code.length - n.code.length || n.area - m.area : (n.key.startsWith(q) - m.key.startsWith(q)) || n.area - m.area).slice(0, 7); };
      inp.addEventListener('input', () => { const l = find(); res.innerHTML = l.map((p) => `<button data-id="${p.id}"><img src="assets/flags/${p.cc.toLowerCase()}.svg" alt="" width="24" height="18"><b>${p.nom}</b><span>${p.code}</span></button>`).join('') || (inp.value.trim() ? '<p>Aucun pays trouvé.</p>' : ''); res.hidden = !inp.value.trim(); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const l = find(); if (l[0]) pick(l[0]); } });
      res.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(P[b.dataset.id - 1]); });
      const pick = (p) => { inp.value = ''; res.hidden = true; inp.blur(); if (game) endGame(); select(p); };
      ui.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') return close();
        if (e.key === 'Tab') { const f = [...ui.querySelectorAll('button,input,a')].filter((n) => n.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } return; }
        if (e.target.tagName === 'INPUT') return;
        const s = 0.12 / G.zoom, m = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (m) { e.preventDefault(); tgt = null; idle = 0; turn(...m); }
      });
    }
    let zTo = 0;
    function zoomTo(z) { zTo = 0; G.zoom = Math.max(1, Math.min(6, z)); }
    function turn(dx, dy) { earth.rotation.y += dx; tilt.rotation.x = Math.max(-1.5, Math.min(1.5, tilt.rotation.x + dy)); }

    let intro = 0;
    function stopIntro() { if (intro > 0) { intro = 0; if (!sel) light(null); } }
    G.step = (dt) => {
      idle += dt;
      if (intro > 0) { intro -= dt; if (intro <= 0) { intro = 0; if (!sel && !game) { light(null); zTo = 1; } } else if (!sel) return; }
      if (zTo) { const z = G.zoom + (zTo - G.zoom) * Math.min(dt * 7, 1); G.zoom = z; if (Math.abs(z - zTo) < 0.01) zTo = 0; }
      if (tgt) {
        const k = Math.min(dt * 3.6, 1); let d = (tgt.y - earth.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        earth.rotation.y += d * k; tilt.rotation.x += (tgt.x - tilt.rotation.x) * k; if (Math.abs(d) < 0.002 && Math.abs(tgt.x - tilt.rotation.x) < 0.002) tgt = null;
      } else if (!ptr.size) {
        const k = Math.exp(-dt * 1.9); turn(vx * dt, vy * dt); vx *= k; vy *= k;
        if (!sel && !game && idle > 0.5 && G.zoom < 2.2) earth.rotation.y += G.AUTO * Math.min((idle - 0.5) / 1.5, 1) * dt;
      }
      if (arc && arcT < 1) { arcT = Math.min(1, arcT + dt / 1.3); arc.geometry.setDrawRange(0, Math.round(arcT * 96) * 36); }
      if (sel && (clock += dt) > 5) { clock = 0; const t = $('.gx-time'); if (t) t.textContent = heure(sel); }
    };
    function tap(x, y) {
      const r = G.canvas.getBoundingClientRect(), px = x - r.left, py = y - r.top; let hit = null, best = 16;
      if (!game) pos.forEach((q, p) => { if (p.b && px > p.b[0] && px < p.b[2] && py > p.b[1] - 4 && py < p.b[3] + 4) { hit = p; best = 0; } const d = Math.hypot(q.x - px, q.y - py); if (d < best && (p.area < 30000 || d < 9)) { best = d; hit = p; } });
      if (!hit) {
        ray.setFromCamera(new THREE.Vector2(px / G.W * 2 - 1, 1 - py / G.H * 2), camera);
        const h = ray.intersectObject(earth, false)[0];
        if (h && img && img.complete) {
          if (!pix) { const c = document.createElement('canvas'); c.width = c.height = 1; pix = c.getContext('2d', { willReadFrequently: true }); pix.imageSmoothingEnabled = false; }
          pix.drawImage(img, Math.min(4095, Math.floor(h.uv.x * 4096)), Math.min(2047, Math.floor((1 - h.uv.y) * 2048)), 1, 1, 0, 0, 1, 1);
          const id = pix.getImageData(0, 0, 1, 1).data[0]; if (id) hit = P[id - 1];
        }
      }
      if (game) { if (hit) answer(hit); return; }
      hit ? select(hit) : unselect();
    }
    const heure = (p) => { try { return new Intl.DateTimeFormat('fr-FR', { timeZone: p.tz, hour: '2-digit', minute: '2-digit', weekday: 'long' }).format(new Date()).replace(/ à /, ' '); } catch (e) { return ''; } };
    const km = (p) => { const s = Math.sin((p.lat - CKY.lat) * DEG / 2), t = Math.sin((p.lng - CKY.lng) * DEG / 2); return 12742 * Math.asin(Math.sqrt(s * s + Math.cos(p.lat * DEG) * Math.cos(CKY.lat * DEG) * t * t)); };
    function fly(p) { vx = vy = 0; tgt = { y: -Math.PI / 2 - p.lng * DEG, x: Math.max(-1.5, Math.min(1.5, p.lat * DEG)) }; const z = p.area > 3e6 ? 1.15 : p.area > 3e5 ? 1.7 : p.area > 2e4 ? 2.6 : 3.6; zTo = z; }
    function light(p, c) { mat.uniforms.sel.value = p ? p.id : -1; mat.uniforms.selC.value.set(...(c || [1, 0.76, 0.3])); }
    function noArc() { if (arc) { earth.remove(arc); arc.geometry.dispose(); arc.material.dispose(); arc = null; } }
    function select(p) {
      intro = 0;
      sel = p; clock = 0; fly(p); light(p); noArc(); G.cyK = G.W < 760 ? 0.4 : 0.5;
      if (p !== GN) {
        const A = at(CKY.lat, CKY.lng), B = p.v, an = A.angleTo(B), pts = [];
        for (let i = 0; i <= 48; i++) { const t = i / 48, s = Math.sin(an); pts.push(A.clone().multiplyScalar(Math.sin((1 - t) * an) / s).addScaledVector(B, Math.sin(t * an) / s).normalize().multiplyScalar(1.002 + Math.sin(t * Math.PI) * an * 0.05)); }
        arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0028, 6), new THREE.MeshBasicMaterial({ color: 0xffce6b, transparent: true, opacity: 0.95 }));
        arcT = 0; arc.geometry.setDrawRange(0, 0); earth.add(arc);
      }
      const c = $('.gx-card'), msg = encodeURIComponent(p === GN ? 'Bonjour MIB, je voudrais un devis.' : `Bonjour MIB, je vous contacte depuis ce pays : ${p.nom}. Je voudrais un devis.`);
      c.innerHTML = `<button class="gx-c" aria-label="Fermer la fiche">&times;</button><div class="gx-h"><img src="assets/flags/${p.cc.toLowerCase()}.svg" alt="" width="56" height="42"><div><h3>${p.nom}</h3><strong>${p.code}</strong></div></div>
        <dl>${[['Population', p.pop], ['Capitale', p.cap], ['Monnaie', p.mon], [p.lan.includes(',') ? 'Langues' : 'Langue', p.lan], ['Heure locale', heure(p), 'gx-time'], p === GN ? ['Chez nous', 'MIB Creative Agency'] : ['Depuis Conakry', `environ ${nb(Math.round(km(p) / 10) * 10)} km`]].filter((d) => d[1]).map((d) => `<div><dt>${d[0]}</dt><dd${d[2] ? ` class="${d[2]}"` : ''}>${d[1]}</dd></div>`).join('')}</dl>
        <a class="btn btn-g" href="https://wa.me/224620479034?text=${msg}" target="_blank" rel="noopener">Un projet ? Écrivez-nous</a>`;
      c.hidden = false; $('.gx-hint').hidden = true; c.querySelector('.gx-c').addEventListener('click', unselect);
    }
    function unselect() { sel = null; light(null); noArc(); $('.gx-card').hidden = true; $('.gx-hint').hidden = false; if (G.cyK !== 0.5) G.cyK = 0.5; if (G.zoom > 2) zTo = 1.3; idle = 0; }

    // ---------- jeu ----------
    const pool = P.filter((p) => p.un && p.area > 90000), afr = new Set('GN SN ML CI NG GH MA DZ TN EG ET KE TZ MG AO CM CD CG GA NE TD SD ZA MZ ZM BF MR LY SO NA BW ZW UG'.split(' '));
    function startGame() {
      intro = 0;
      unselect(); const mix = (l) => l.map((p) => [Math.random(), p]).sort((m, n) => m[0] - n[0]).map((m) => m[1]);
      game = { q: mix([...mix(pool.filter((p) => afr.has(p.cc))).slice(0, 2), ...mix(pool.filter((p) => !afr.has(p.cc))).slice(0, 3)]), i: 0, ok: 0, reveal: false }; ask();
    }
    function ask() { game.reveal = false; sel = null; light(null); zTo = 1; G.cyK = G.W < 760 ? 0.44 : 0.5; panel(`<small>Question ${game.i + 1} sur 5</small><h3>Trouvez : ${game.q[game.i].nom}</h3><p>Tournez le globe et touchez le pays.</p>`, [['Arrêter', endGame, 1]]); }
    function answer(p) {
      if (game.reveal || game.done) return; const good = game.q[game.i], ok = p === good || (p.cc === 'GL' && good.cc === 'DK'); if (ok) game.ok++;
      game.reveal = true; sel = good; light(good, ok ? [0.25, 0.95, 0.5] : [1, 0.5, 0.25]); fly(good); const end = game.i === 4;
      panel(`<small>Question ${game.i + 1} sur 5</small><h3>${ok ? 'Bravo !' : 'Raté.'}</h3><p>${ok ? '' : 'Vous avez touché : ' + p.nom + '. La bonne réponse est en orange.<br>'}${good.nom} : indicatif <b>${good.code}</b></p>`, [[end ? 'Voir mon score' : 'Pays suivant', () => { if (end) score(); else { game.i++; ask(); } }]]);
    }
    function score() {
      const n = game.ok; game.done = true; sel = null; light(null); zTo = 1;
      const t = encodeURIComponent(`J'ai trouvé ${n} pays sur 5 sur le globe de MIB Creative Agency. Et toi ? https://mibcreativeagency.com/?globe`);
      panel(`<h3>${n} sur 5</h3><p>${n === 5 ? 'Sans faute.' : n >= 3 ? 'Beau score.' : 'Une revanche ?'}</p>`, [['Rejouer', startGame], ['Défier un ami', () => window.open('https://wa.me/?text=' + t, '_blank', 'noopener'), 1], ['Terminer', endGame, 1]]);
    }
    function endGame() { game = null; unselect(); zTo = 1; }
    function panel(h, btns) { const c = $('.gx-card'); c.innerHTML = `<div class="gx-q">${h}</div><div class="gx-btns"></div>`; btns.forEach(([t, f, o]) => { const b = document.createElement('button'); b.className = 'btn ' + (o ? 'btn-o' : 'btn-g'); b.textContent = t; b.addEventListener('click', f); c.querySelector('.gx-btns').appendChild(b); }); c.hidden = false; $('.gx-hint').hidden = true; }

    // ---------- ouvrir / fermer ----------
    function open() {
      if (G.full) return; if (!ui) build(); opener = document.activeElement;
      if (!img) { img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; mat.uniforms.ids.value = t; }; img.src = 'assets/globe/pays.png?v=2'; }
      homeTilt = [tilt.rotation.x, tilt.rotation.z]; tilt.rotation.z = 0; zTo = 0; G.zoom = 1; G.cyK = 0.5; lineMat.opacity = 0.62;
      ui.classList.add('open'); document.documentElement.classList.add('gx-lock'); $('.gx-v').append(G.canvas, lab); G.setBox(ui); idle = 0; blockT = 0; prevShown.clear();
      try { history.pushState({ gx: 1 }, ''); fromHist = true; } catch (e) { fromHist = false; }
      earth.rotation.y = -Math.PI / 2 - GN.lng * DEG; tilt.rotation.x = GN.lat * DEG;   // on tombe toujours sur la Guinée (+224)
      G.zoom = 1.55; intro = 2.6; light(GN); tgt = null; vx = vy = 0;
      $('.gx-x').focus({ preventScroll: true });
    }
    function close(pop) {
      if (!G.full) return; intro = 0; game = null; unselect(); ptr.clear(); tgt = null; zTo = 0; vx = vy = 0;
      ui.classList.remove('open'); document.documentElement.classList.remove('gx-lock'); hero.insertBefore(G.canvas, hero.firstChild); G.canvas.after(lab);
      [tilt.rotation.x, tilt.rotation.z] = homeTilt; lineMat.opacity = 0.34; G.zoom = 1; G.setBox(null); blockT = 0; prevShown.clear(); G.home();
      if (fromHist && pop !== true) history.back(); fromHist = false; opener && opener.focus && opener.focus({ preventScroll: true });
    }
    window.addEventListener('popstate', () => close(true));
    const btn = document.querySelector('.gopen'); if (btn) { btn.hidden = false; btn.addEventListener('click', open); }
    Object.assign(G, { open, close, P, select });
    if (/[?&]globe\b/.test(location.search)) open();
  }).catch((e) => console.warn('globe', e));
}
