// ===== MIB Creative Agency — script partagé =====
(function(){
  var hd=document.getElementById('hd');
  if(hd){
    var solid=hd.classList.contains('force-solid');
    function onScroll(){ if(!solid) hd.classList.toggle('solid', window.scrollY>60); }
    onScroll(); window.addEventListener('scroll',onScroll,{passive:true});
  }
  // Drawer menu
  var drawer=document.getElementById('drawer');
  var burger=document.getElementById('burger');
  function openD(){ if(drawer) drawer.classList.add('open'); }
  function closeD(){ if(drawer) drawer.classList.remove('open'); }
  if(burger) burger.addEventListener('click',openD);
  if(drawer){
    drawer.addEventListener('click',function(e){ if(e.target===drawer||e.target.hasAttribute('data-close')) closeD(); });
    drawer.querySelectorAll('a').forEach(function(a){ a.addEventListener('click',closeD); });
  }
  // Video tap-to-play (portfolio)
  document.querySelectorAll('.vcard').forEach(function(c){
    var v=c.querySelector('video'), f=c.querySelector('.vframe');
    if(!v) return;
    c.addEventListener('click',function(){
      document.querySelectorAll('.vcard video').forEach(function(o){ if(o!==v){o.pause();o.muted=true;var ff=o.closest('.vframe'); if(ff) ff.classList.remove('playing');} });
      if(v.paused||v.muted){ v.muted=false; v.currentTime=0; v.play(); if(f) f.classList.add('playing'); }
      else{ v.pause(); if(f) f.classList.remove('playing'); }
    });
  });
  // Counters
  function animateCount(el){
    var end=parseFloat(el.getAttribute('data-c')), pre=el.getAttribute('data-pre')||'', suf=el.getAttribute('data-suf')||'', t0=null, dur=1500;
    function step(ts){ if(!t0)t0=ts; var p=Math.min((ts-t0)/dur,1); el.textContent=pre+Math.round(end*(0.2+0.8*p*(2-p)))+suf; if(p<1) requestAnimationFrame(step); else el.textContent=pre+end+suf; }
    requestAnimationFrame(step);
  }
  var seen=new WeakSet();
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ if(e.target.hasAttribute('data-c')&&!seen.has(e.target)){seen.add(e.target);animateCount(e.target);} e.target.classList.add('in'); } });
    },{threshold:.3});
    document.querySelectorAll('[data-c],.reveal').forEach(function(el){ io.observe(el); });
  } else {
    document.querySelectorAll('[data-c]').forEach(function(el){ el.textContent=(el.getAttribute('data-pre')||'')+el.getAttribute('data-c')+(el.getAttribute('data-suf')||''); });
  }
  // Sliders
  document.querySelectorAll('[data-slider]').forEach(function(wrap){
    var track=wrap.querySelector('.slider');
    var prev=wrap.querySelector('[data-prev]'), next=wrap.querySelector('[data-next]');
    function amt(){ var first=track.querySelector('.slide'); return first? first.getBoundingClientRect().width+20 : 260; }
    if(prev) prev.addEventListener('click',function(){ track.scrollBy({left:-amt(),behavior:'smooth'}); });
    if(next) next.addEventListener('click',function(){ track.scrollBy({left:amt(),behavior:'smooth'}); });
  });
})();

/* Présence temps réel (actif seulement sur l'hébergement Cloudflare, pas sur GitHub Pages) */
(function(){
  try{
    if(location.hostname.indexOf('github.io')!==-1) return;
    var id=localStorage.getItem('mibvid');
    if(!id){ id=Math.random().toString(36).slice(2)+Date.now().toString(36); localStorage.setItem('mibvid',id); }
    function ping(){ fetch('/api/ping',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:id,page:location.pathname})}).catch(function(){}); }
    ping(); setInterval(ping,30000);
    document.addEventListener('visibilitychange',function(){ if(!document.hidden) ping(); });
  }catch(e){}
})();
