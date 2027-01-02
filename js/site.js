// ===== MIB Creative Agency — script partagé =====
/* ---------- Données : services & packs (les packs peuvent être modifiés depuis l'admin) ---------- */
var MIB_SERVICES=[
 {k:'site',t:'Sites web',d:'Du site vitrine au site premium avec boutique et espace de gestion. Rapide, sécurisé, visible sur Google.',pl:'À partir de',p:'1 900 000 GNF',h:'sites-web.html'},
 {k:'video',t:'Vidéos publicitaires',d:'Motion design et voix off pro : des spots rythmés qui accrochent dès la première seconde.',pl:'À partir de',p:'500 000 GNF',h:'videos.html'},
 {k:'logo',t:'Logos & identité',d:'Un logo pensé comme une vraie marque, livré avec ses déclinaisons et ses fichiers sources.',pl:'À partir de',p:'300 000 GNF',h:'logos.html'},
 {k:'affiche',t:'Affiches & flyers',d:'Promos, annonces, événements et grand format : des visuels qui se remarquent et qui vendent.',pl:'À partir de',p:'150 000 GNF',h:'affiches.html'},
 {k:'carte',t:'Cartes de visite',d:'Design recto-verso prêt à imprimer, à vos couleurs. Avec ou sans QR code de contact.',pl:'À partir de',p:'100 000 GNF',h:'devis.html?s=carte'},
 {k:'pres',t:'Présentations animées',d:'Des diapositives animées pour vos forums, réunions et investisseurs.',pl:'Par diapositive',p:'35 000 GNF',h:'presentations.html'},
 {k:'cat',t:'Catalogues & menus',d:'Catalogue produits ou menu de restaurant, mis en page à vos couleurs. Couverture offerte.',pl:'Par page, dès',p:'40 000 GNF',h:'devis.html?s=catalogue'},
 {k:'charte',t:'Charte graphique',d:'Couleurs, typographies, règles d\'usage : le guide complet de votre marque, en PDF.',pl:'Charte seule',p:'400 000 GNF',h:'devis.html?s=logo&opt=charte'},
 {k:'social',t:'Réseaux sociaux',d:'Chaque mois, des publications créées et publiées pour vous : affiches, vidéos et boost Facebook.',pl:'Par mois, dès',p:'500 000 GNF',h:'offres.html#abonnements'},
 {k:'maint',t:'Maintenance & refonte',d:'On garde votre site à jour, rapide et sécurisé. Et on refait à neuf un site qui a vieilli.',pl:'Par mois, dès',p:'250 000 GNF',h:'offres.html#abonnements'},
 {k:'soft',t:'Logiciels & applications',d:'Applications de gestion, de vente et d\'automatisation, conçues pour votre activité. Web ou mobile.',pl:'Sur mesure',p:'Sur devis',h:'devis.html?s=logiciel'}
];
var MIB_PACKS=[
 {id:'demarrage',name:'Pack Démarrage',sub:'Se lancer proprement',items:['Logo Essentiel','Site Vitrine','Cartes de visite'],price:'2 090 000',save:'210 000',style:''},
 {id:'visibilite',name:'Pack Visibilité',sub:'Soigner son image, sans site',items:['Logo Pro','1 affiche','1 vidéo pub de 30 s','Boost Facebook'],price:'1 090 000',save:'210 000',style:''},
 {id:'business',name:'Pack Business',sub:'Vendre en ligne',items:['Logo Pro','Site Pro + e-commerce','1 vidéo pub de 30 s'],price:'3 490 000',save:'510 000',style:'navy',tag:'Le plus choisi'},
 {id:'restaurant',name:'Pack Restaurant',sub:'Menu + présence en ligne',items:['Logo','Menu / catalogue (10 pages)','Cartes de visite','1 vidéo pub de 30 s'],price:'1 150 000',save:'150 000',style:''},
 {id:'evenement',name:'Pack Événement',sub:'Faire du bruit le jour J',items:['Affiche grand format','1 vidéo pub de 40 s','Présentation animée','Visuels réseaux sociaux'],price:'1 290 000',save:'210 000',style:''},
 {id:'premium',name:'Pack Premium 360',sub:'La présence complète d\'un groupe',items:['Site Premium','Pack Identité complet','1 vidéo pub de 90 s','Boost Facebook'],price:'5 900 000',save:'850 000',style:'gold',tag:'Le plus complet'}
];
function mibEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function mibRenderServices(){
  document.querySelectorAll('[data-services]').forEach(function(el){
    var lim=parseInt(el.getAttribute('data-services'),10)||99, h='';
    MIB_SERVICES.slice(0,lim).forEach(function(s,i){
      h+='<a class="svc reveal" href="'+s.h+'"><div class="im"><span class="num">'+('0'+(i+1)).slice(-2)+'</span><img src="assets/w/svc_'+s.k+'.jpg" alt="'+mibEsc(s.t)+'" loading="lazy" decoding="async"></div>'
        +'<div class="bd"><h3>'+mibEsc(s.t)+'</h3><p>'+mibEsc(s.d)+'</p><div class="ft"><div class="pr"><small>'+mibEsc(s.pl)+'</small>'+mibEsc(s.p)+'</div><span class="go">→</span></div></div></a>';
    });
    el.innerHTML=h;
  });
}
function mibRenderPacks(list){
  document.querySelectorAll('[data-packs]').forEach(function(el){
    var h='';
    list.forEach(function(p){
      var st=p.style==='navy'||p.style==='gold'?p.style:'';
      var btn=st==='navy'?'btn btn-g':(st==='gold'?'btn':'btn btn-ol');
      var bst=st==='gold'?' style="background:#2a2008;color:#fff;justify-content:center"':'';
      h+='<div class="plan '+st+' reveal in">'+(p.tag?'<span class="ptag">'+mibEsc(p.tag)+'</span>':'')
        +'<div class="pname">'+mibEsc(p.name)+'</div><div class="pfor">'+mibEsc(p.sub||'')+'</div>'
        +'<div class="pprice">'+mibEsc(p.price)+' <small>GNF</small></div>'
        +(p.save?'<div class="psave" style="margin-top:14px">Vous économisez '+mibEsc(p.save)+' GNF</div>':'<div style="height:14px"></div>')
        +'<ul>'+(p.items||[]).map(function(i){return '<li><span class="ck">✓</span> '+mibEsc(i)+'</li>';}).join('')+'</ul>'
        +'<a class="'+btn+'"'+bst+' href="devis.html?s=pack&amp;opt='+encodeURIComponent(p.id||p.name)+'">Choisir ce pack</a></div>';
    });
    el.innerHTML=h;
  });
}
mibRenderServices(); mibRenderPacks(MIB_PACKS);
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
    },{threshold:.08,rootMargin:'0px 0px -6% 0px'});
    document.querySelectorAll('[data-c],.reveal').forEach(function(el){ io.observe(el); });
  } else {
    document.documentElement.classList.add('no-io');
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

/* Agrandir une image au clic */
(function(){
  var lb=document.createElement('div'); lb.className='lb'; lb.innerHTML='<button class="x" aria-label="Fermer">&times;</button><img alt="">';
  document.body.appendChild(lb);
  var im=lb.querySelector('img');
  function close(){ lb.classList.remove('open'); }
  lb.addEventListener('click',function(e){ if(e.target!==im) close(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); });
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-zoom]'); if(!t) return;
    var src=t.getAttribute('data-zoom')||t.getAttribute('src')||(t.querySelector('img')||{}).src; if(!src) return;
    e.preventDefault(); im.src=src; lb.classList.add('open');
  });
})();

/* Contenus publiés depuis l'admin : packs, réalisations, actualités */
(function(){
  if(location.hostname.indexOf('github.io')!==-1||location.protocol==='file:') return;
  function get(u,cb){ fetch(u).then(function(r){return r.ok?r.json():null;}).then(function(d){ if(d) cb(d); }).catch(function(){}); }
  if(document.querySelector('[data-packs]')) get('/api/packs',function(d){ if(d.items&&d.items.length) mibRenderPacks(d.items); });
  var LBL={affiche:'Affiche',carte:'Cartes de visite',presentation:'Présentation',catalogue:'Catalogue',charte:'Charte graphique',logo:'Logo',site:'Site web',video:'Vidéo',logiciel:'Logiciel'};
  var boxes=document.querySelectorAll('[data-work]');
  if(boxes.length) get('/api/work',function(d){
    var items=d.items||[]; if(!items.length) return;
    boxes.forEach(function(box){
      var types=box.getAttribute('data-work').split(','), mode=box.getAttribute('data-mode')||'gal', h='';
      items.forEach(function(w){
        if(types.indexOf(w.type)===-1) return;
        var img=w.hasImg?'/api/work/img/'+w.id:'', t=mibEsc(w.title||LBL[w.type]||'');
        if(mode==='site'){
          if(!img) return;
          var host=''; try{host=new URL(w.url).hostname.replace(/^www\./,'');}catch(e){}
          h+='<div class="slide sitecard"><div class="swin"><div class="bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i><div class="u">'+mibEsc(host)+'</div></div><div class="vp"><img src="'+img+'" alt="'+t+'" loading="lazy"></div></div><div class="cap"><h3>'+t+'</h3>'+(w.url?'<a href="'+mibEsc(w.url)+'" target="_blank" rel="noopener">Visiter →</a>':'')+'</div></div>';
        } else if(mode==='video'){
          h+='<a class="slide vcard" href="'+mibEsc(w.url||'#')+'" target="_blank" rel="noopener" style="color:#fff"><div class="vframe">'+(img?'<img src="'+img+'" alt="'+t+'" style="width:100%;height:100%;object-fit:cover" loading="lazy">':'')+'<div class="play"></div></div><div class="vt">'+t+'</div><div class="vs">Voir la vidéo →</div></a>';
        } else if(mode==='slide'){
          if(!img) return;
          h+='<div class="slide afcard tall"><div class="img"><img src="'+img+'" alt="'+t+'" loading="lazy" data-zoom></div><p>'+t+'</p></div>';
        } else {
          if(!img) return;
          h+='<div class="g'+(w.type==='logo'?' logo':'')+'"><img src="'+img+'" alt="'+t+'" loading="lazy"'+(w.type==='logo'?'':' data-zoom')+'><div class="tag">'+t+'</div></div>';
        }
      });
      if(h) box.insertAdjacentHTML('afterbegin',h);
    });
  });
  var nb=document.querySelector('[data-news]');
  if(nb) get('/api/news',function(d){
    var it=(d.items||[]).slice(0,3); if(!it.length) return;
    nb.querySelector('.news-grid').innerHTML=it.map(function(n){
      var dt=''; try{dt=new Date(n.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});}catch(e){}
      return '<div class="ncard"><div class="d">'+mibEsc(dt)+'</div><h3>'+mibEsc(n.title)+'</h3><p>'+mibEsc(n.body)+'</p></div>';
    }).join('');
    nb.style.display='';
  });
})();
