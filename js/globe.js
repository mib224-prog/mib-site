// Terre en 3D derrière l'accueil : vraies images satellite (NASA), tous les pays et leurs indicatifs.
// Sur l'accueil elle tourne seule et se tourne au doigt ; en plein écran on la contrôle dans tous les sens (js/explorer.js).
import * as THREE from './three.module.min.js';
import { initExplorer } from './explorer.js?v=2';

const hero = document.querySelector('.hero');
const still = hero && hero.querySelector('.bgi');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  const canvas = document.createElement('canvas');
  canvas.className = 'globe';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x030813, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  const loader = new THREE.TextureLoader();
  const tex = (u) => new Promise((ok, ko) => loader.load(u, (t) => {
    t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.wrapS = THREE.RepeatWrapping; ok(t);
  }, undefined, ko));

  Promise.all([tex('assets/globe/nuit.jpg'), tex('assets/globe/jour.jpg')]).then(([night, day]) => {
    const sun = new THREE.Vector3(0.62, 0.50, -0.60).normalize();
    const earthMat = new THREE.ShaderMaterial({
      uniforms: { night: { value: night }, day: { value: day }, sun: { value: sun }, ids: { value: null }, sel: { value: -1 }, selC: { value: new THREE.Vector3(1.0, 0.76, 0.3) }, full: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D ids; uniform float sel; uniform vec3 selC; uniform float full; uniform sampler2D night; uniform sampler2D day; uniform vec3 sun; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        void main(){
          vec3 n=normalize(vN); vec3 v=normalize(cameraPosition-vP);
          float d=dot(n,sun);
          vec3 nt=texture2D(night,vUv).rgb;
          vec3 nightC=nt*1.12;
          vec3 dy=texture2D(day,vUv).rgb;
          float k=smoothstep(-0.12,0.32,d)*(1.0-full);
          vec3 dayC=dy*(0.18+1.25*max(d,0.0));
          vec3 col=mix(nightC,dayC,k);
          if(full>0.5) col=col*1.25+vec3(0.0,0.012,0.03);
          if(sel>0.5){
            vec2 px=vec2(1.0/4096.0,1.0/2048.0); float a=0.0;
            for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) a+=step(abs(texture2D(ids,vUv+vec2(float(i),float(j))*px*0.7).r*255.0-sel),0.5);
            col=mix(col,col*0.6+selC*0.52,a/9.0);
          }
          float f=pow(1.0-max(dot(n,v),0.0),3.2);
          col+=vec3(0.22,0.46,1.0)*f*(0.30+1.25*k);
          col+=vec3(1.0,0.72,0.42)*pow(f,2.2)*smoothstep(0.0,0.22,d)*(1.0-smoothstep(0.22,0.7,d))*0.9;
          gl_FragColor=vec4(col,1.0);
        }`
    });
    const tilt = new THREE.Group();
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), earthMat);
    tilt.add(earth); scene.add(tilt);
    tilt.rotation.z = 0.16;

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.045, 96, 64), new THREE.ShaderMaterial({
      uniforms: { sun: { value: sun } }, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform vec3 sun; varying vec3 vN; varying vec3 vP;
        void main(){ vec3 n=normalize(vN); vec3 v=normalize(cameraPosition-vP);
          float i=pow(clamp(-dot(n,v)/0.29,0.0,1.0),2.2);
          float s=0.30+1.5*smoothstep(-0.45,0.5,dot(n,sun));
          gl_FragColor=vec4(vec3(0.24,0.52,1.0)*i*s,i*s); }`
    }));
    scene.add(halo);

    // étoiles
    const N = 4200, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3), siz = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 120, q = Math.sqrt(1 - u * u);
      pos[i * 3] = r * q * Math.cos(a); pos[i * 3 + 1] = r * u; pos[i * 3 + 2] = r * q * Math.sin(a);
      const m = Math.pow(Math.random(), 2.4), t = Math.random();
      const c = t < 0.72 ? [1, 1, 1] : t < 0.88 ? [0.72, 0.82, 1] : [1, 0.86, 0.62];
      const b = 0.7 + 0.3 * m; colr[i * 3] = c[0] * b; colr[i * 3 + 1] = c[1] * b; colr[i * 3 + 2] = c[2] * b;
      siz[i] = 1.3 + 2.6 * m;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(colr, 3)); sg.setAttribute('size', new THREE.BufferAttribute(siz, 1));
    const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: { pr: { value: 1 }, time: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float size; attribute vec3 color; uniform float pr; uniform float time; varying vec3 vC;
        void main(){ float tw=0.82+0.18*sin(time*1.3+position.x*0.7+position.y*1.3); vC=color*tw; gl_PointSize=size*pr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.05,d); gl_FragColor=vec4(vC*a,a); }`
    }));
    scene.add(stars);

    let W = 0, H = 0, D = 1;
    let box = hero, zoom = 1, cyK = 0.5;
    const api = {};
    function layout() {
      W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
      stars.material.uniforms.pr.value = pr;
      const mob = W < 760, full = box !== hero;
      D = full ? Math.min(W * 0.9, H * 0.72) : mob ? Math.max(W * 2.1, 780) : Math.max(W * 1.02, H * 1.5);
      const cx = full ? W * 0.5 : mob ? W * 0.5 : W * 0.56, cy = full ? H * cyK : (mob ? H * 0.36 : H * 0.17) + D / 2;
      camera.zoom = full ? zoom : 1;
      const dist = (H / D) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.aspect = W / H; camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
      camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      camera.updateProjectionMatrix();
    }
    layout();
    // Départ : la Guinée (+224) posée dans la zone libre de l'accueil, elle y reste un instant puis la Terre se met à tourner.
    let hold = 0;
    function home() {
      const mob = W < 760, lat = 10.6, lng = -10.9, g = hero.querySelector('.gopen'), h = hero.getBoundingClientRect(), m = hero.querySelector('.montage').getBoundingClientRect();
      const px = mob ? W * 0.68 : Math.min(m.left - h.left + m.width * 0.3, W * 0.72), py = mob ? (g && g.offsetParent ? g.getBoundingClientRect().top - h.top + 16 : H * 0.55) : Math.min(m.bottom - h.top + 42, H - 60);
      // cherche la rotation qui amène la Guinée à l'endroit voulu de l'écran
      let best = [1e9, 0.15, 4.9]; const v0 = new THREE.Vector3(), e = new THREE.Euler(), la = lat * Math.PI / 180, lo = lng * Math.PI / 180;
      camera.updateMatrixWorld();
      for (let a = -0.9; a <= 0.9; a += 0.02) for (let b = 3.3; b < 6.6; b += 0.02) {
        v0.set(Math.cos(lo) * Math.cos(la), Math.sin(la), -Math.sin(lo) * Math.cos(la)).applyEuler(e.set(0, b, 0)).applyEuler(e.set(a, 0, tilt.rotation.z));
        if (v0.dot(camera.position) < 1.1) continue;
        v0.project(camera); const d = Math.hypot((v0.x + 1) / 2 * W - px, (1 - v0.y) / 2 * H - py); if (d < best[0]) best = [d, a, b];
      }
      tilt.rotation.x = best[1]; earth.rotation.y = best[2]; hold = 3.2; vel = 0;
    }
    new ResizeObserver(() => { if (box === hero) layout(); }).observe(hero);
    window.addEventListener('resize', layout);

    // rotation : lente toute seule, au doigt quand on la touche
    const AUTO = reduce ? 0.045 : 0.09;   // rad/s, environ un tour en 70 s (deux fois moins vite si « Réduire les animations »)
    let vel = AUTO, drag = null, visible = true, last = performance.now();
    const skip = (t) => t.closest && t.closest('.cta,input,header,.drawer');
    hero.addEventListener('pointerdown', (e) => { if (skip(e.target)) return; drag = { x: e.clientX, y: e.clientY, on: false, t: performance.now(), v: 0 }; });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; hold = 0; hero.classList.add('turning'); }
      const now = performance.now(), da = dx / (D * 0.5) * (W < 760 ? 2.1 : 1.7);
      earth.rotation.y += da; drag.v = da / Math.max((now - drag.t) / 1000, 0.008); drag.t = now; drag.x = e.clientX; drag.y = e.clientY;
    }, { passive: true });
    let moved = 0;
    hero.addEventListener('click', (e) => { if (performance.now() - moved < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
    hero.addEventListener('dragstart', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextlost', () => hero.classList.remove('globe-on'));
    const end = () => { if (drag && drag.on) moved = performance.now(); if (drag && drag.on) vel = THREE.MathUtils.clamp(drag.v, -4, 4); drag = null; hero.classList.remove('turning'); };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);

    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.12); last = now;
      if ((!visible && box === hero) || document.hidden) return;
      if (box !== hero) api.step && api.step(dt);
      else if (!(drag && drag.on)) { if (hold > 0) hold -= dt; else vel += (AUTO - vel) * Math.min(dt * 1.2, 1); earth.rotation.y += vel * dt; }
      stars.rotation.y += dt * 0.004; stars.material.uniforms.time.value = now / 1000;
      renderer.render(scene, camera);
      api.draw && api.draw(now, dt);
    }
    renderer.render(scene, camera);
    hero.insertBefore(canvas, hero.firstChild);
    requestAnimationFrame(() => { hero.classList.add('globe-on'); requestAnimationFrame(tick); });
    Object.defineProperties(api, Object.getOwnPropertyDescriptors({
      THREE, hero, canvas, scene, earth, tilt, camera, mat: earthMat, layout, AUTO,
      get W() { return W; }, get H() { return H; }, get D() { return D; },
      get zoom() { return zoom; }, set zoom(z) { zoom = z; layout(); },
      get cyK() { return cyK; }, set cyK(v) { cyK = v; layout(); },
      setBox(b) { box = b || hero; earthMat.uniforms.full.value = box === hero ? 0 : 1; layout(); },
      get full() { return box !== hero; }
    }));
    api.home = home; home();
    window.__globe = api;
    initExplorer(api);
  }).catch(() => {});
}
if (hero) start();
