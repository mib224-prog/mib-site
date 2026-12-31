'use strict';
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))n==='class'?e.className=v:n.startsWith('on')?e[n]=v:v===true?e.setAttribute(n,''):v!==false&&v!=null&&e.setAttribute(n,v);e.append(...k.flat().filter(x=>x!=null));return e};
const ic=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','2.2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p);return s};
const I={x:'M6 6l12 12M18 6L6 18',ok:'M5 12.5l4.5 4.500L19 7.500',plus:'M12 5v14M5 12h14',moins:'M5 12h14'};
const WA='https://wa.me/224611402006?text=';

/* menu */
const menu=q('#menu');q('.mb').onclick=()=>menu.showModal();q('#menu .x').onclick=()=>menu.close();menu.onclick=e=>{if(e.target===menu||e.target.closest('a'))menu.close()};

/* carrousel de l'entree : simple fondu, un minuteur unique, a l'arret quand on ne le voit pas */
const car=q('.car');if(car&&q('.dots',car)){const P=qa('picture',car),D=qa('.dots button',car),cap=q('.cap',car);let k=0,m,vu=true;
const va=n=>{k=(n+P.length)%P.length;const im=q('img',P[k]);im.loading='eager';P.forEach((p,i)=>p.classList.toggle('on',i===k));D.forEach((d,i)=>d.setAttribute('aria-current',i===k));cap.textContent=P[k].dataset.c;relance()};
const relance=()=>{clearInterval(m);if(vu&&!document.hidden)m=setInterval(()=>va(k+1),6000)};D.forEach((d,i)=>d.onclick=()=>va(i));
let x=null;car.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});car.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)va(k+(d<0?1:-1))},{passive:true});
new IntersectionObserver(([e])=>{vu=e.isIntersecting;relance()}).observe(car);document.addEventListener('visibilitychange',relance)}

/* realisations */
const cov=q('.cov');if(cov){const pas=()=>q('button',cov).offsetWidth+18;q('#pv').onclick=()=>cov.scrollBy({left:-pas(),behavior:'smooth'});q('#sv').onclick=()=>cov.scrollBy({left:pas(),behavior:'smooth'});
const v=q('.vue');qa('button',cov).forEach(b=>b.onclick=()=>{const s=q('img',b),d=q('img',v);d.src=s.currentSrc||s.src;d.alt=s.alt;q('span',v).textContent=s.alt;v.showModal()});v.onclick=e=>{if(e.target===v||e.target.closest('button'))v.close()}}

/* onglets des formules */
qa('.seg button').forEach(b=>b.onclick=()=>{qa('.seg button').forEach(x=>x.setAttribute('aria-selected',x===b));qa('.fo').forEach(f=>f.hidden=f.id!==b.getAttribute('aria-controls'))});

/* bouton WhatsApp discret sur l'accueil */
const fab=q('.fab'),h=q('.hero,.hp');if(h)new IntersectionObserver(([e])=>fab.classList.toggle('ca',e.isIntersecting),{threshold:.25}).observe(h);

/* fiches des formules */
const F=JSON.parse(q('#formules').textContent),sh=q('.sh');let f,s;
const jours=()=>{const n=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],r=[];for(let i=0;i<8;i++){const d=new Date();d.setDate(d.getDate()+i);r.push({v:d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}),a:i===0?"Auj.":i===1?'Demain':n[d.getDay()],b:d.getDate()+' '+d.toLocaleDateString('fr-FR',{month:'short'})})}return r};
const ouvre=id=>{f=F[id];s={e:0,q:{},o:[],jour:'',moment:'Matin',nom:s?.nom||'',tel:s?.tel||'',quartier:s?.quartier||'',repere:s?.repere||'',details:''};rend();if(!sh.open)sh.showModal()};
const fin=()=>f.t==='collecte'?3:2;
const bt=(c,t,fn,x={})=>el('button',{type:'button',class:'b '+c,onclick:fn,...x},t);
const croix=()=>el('button',{type:'button',class:'x fx','aria-label':'Fermer',onclick:()=>sh.close()},ic(I.x));
const champ=(k,l,x={})=>{const i=el(x.long?'textarea':'input',{name:k,...x,long:null});i.value=s[k];i.oninput=()=>s[k]=i.value;return el('label',{class:'ch'},l,i)};
const choix=(nom,vals,lu,ec,multi)=>vals.map(v=>{const o=typeof v==='string'?{v,a:v}:v,i=el('input',{type:multi?'checkbox':'radio',name:nom,value:o.v});i.checked=lu(o.v);i.onchange=()=>ec(o.v,i.checked);return el('label',{},i,el('span',{},o.a,o.b?el('small',{},o.b):null))});
const ligne=n=>{const o=el('output',{},String(s.q[n]||0)),m=d=>()=>{s.q[n]=Math.max(0,Math.min(99,(s.q[n]||0)+d));o.textContent=s.q[n]};return el('div',{class:'qt'},el('span',{},n),el('button',{type:'button','aria-label':'Retirer : '+n,onclick:m(-1)},ic(I.moins)),o,el('button',{type:'button','aria-label':'Ajouter : '+n,onclick:m(1)},ic(I.plus)))};
const articles=()=>Object.entries(s.q).filter(([,n])=>n>0).map(([k,n])=>k+'\u00a0('+n+')');
const entete=n=>el('div',{class:'av',style:`--k:${n/fin()*100}%`},el('b',{},`Étape ${n} sur ${fin()}`),el('i'));
const pose=(co,pi,...av)=>{const c=el('div',{class:'co'},co);sh.replaceChildren(croix(),...av,c,...(pi?[el('div',{class:'pi'},pi)]:[]));sh.setAttribute('aria-label',f.n);c.scrollTop=0};
const err=el('p',{class:'er',role:'alert'});
function rend(){err.textContent='';const E=s.e,col=f.t==='collecte';
 if(E===0)return pose([el('div',{class:'ph'},el('img',{src:'img/'+f.i+'.webp',alt:'',style:'--p:'+(f.p||'50% 50%')})),el('div',{class:'bo'},el('h2',{},f.n),el('p',{class:'de'},f.d),el('ul',{},f.l.map(x=>el('li',{},ic(I.ok),x))))],[bt('or',col?'Commander cette formule':'Demander mon devis',()=>{s.e=1;rend()})]);
 const suite=()=>{if(E===1&&col&&!articles().length){err.textContent='Ajoutez au moins un article.';return}if(E===2&&col&&!s.jour){err.textContent='Choisissez un jour de passage.';return}s.e++;rend()};
 const pied=(t,fn)=>[bt('cl','Retour',()=>{s.e--;rend()}),bt('nu',t,fn)];
 if(E===1&&col)return pose(el('div',{class:'bo'},el('h2',{},'Vos articles'),el('div',{style:'margin-top:20px'},f.a.map(ligne)),err),pied('Continuer',suite),entete(1));
 if(E===1)return pose(el('div',{class:'bo'},el('h2',{},'Décrivez votre besoin'),f.o?el('div',{class:'gr'},el('b',{},f.oq),el('div',{class:'cp'},choix('o',f.o,v=>s.o.includes(v),(v,c)=>s.o=c?[...s.o,v]:s.o.filter(x=>x!==v),true))):null,f.a?el('div',{class:'gr'},f.a.map(ligne)):null,champ('details','Quelque chose à préciser ? (facultatif)',{long:true})),pied('Continuer',suite),entete(1));
 if(E===2&&col)return pose(el('div',{class:'bo'},el('h2',{},'Quand passons-nous ?'),el('div',{class:'gr'},el('b',{},'Jour'),el('div',{class:'cp jo'},choix('j',jours(),v=>s.jour===v,v=>s.jour=v))),el('div',{class:'gr'},el('b',{},'Moment'),el('div',{class:'cp'},choix('m',['Matin','Après-midi','Soir'],v=>s.moment===v,v=>s.moment=v))),err),pied('Continuer',suite),entete(2));
 if(E===fin())return pose(el('div',{class:'bo'},el('h2',{},col?'Où passons-nous ?':'Où vous répondre ?'),champ('nom','Votre nom',{autocomplete:'name'}),champ('tel','Votre téléphone',{type:'tel',inputmode:'tel',autocomplete:'tel'}),champ('quartier','Votre quartier'),col?champ('repere','Un point de repère (facultatif)'):null,err),pied(col?'Commander':'Envoyer',envoie),entete(fin()))}
const num=()=>{const d=new Date(),a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return'CGS-'+String(d.getDate()).padStart(2,'0')+String(d.getMonth()+1).padStart(2,'0')+'-'+[...crypto.getRandomValues(new Uint8Array(4))].map(x=>a[x%a.length]).join('')};
async function envoie(ev){const col=f.t==='collecte';if(!s.nom.trim()){err.textContent='Indiquez votre nom.';return}if(s.tel.replace(/\D/g,'').length<9){err.textContent='Vérifiez votre téléphone, il faut 9 chiffres.';return}if(col&&!s.quartier.trim()){err.textContent='Indiquez votre quartier.';return}
 const b=ev.currentTarget;b.disabled=true;b.textContent='Envoi…';const no=num(),be=[...s.o,...articles()].join(', '),o={numero:no,nom:s.nom,telephone:s.tel,quartier:s.quartier,formule:f.n,articles:be,besoin:be,jour:s.jour,moment:s.moment,repere:s.repere,details:s.details};let ok=false;
 try{const r=await fetch('/api/'+f.t,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});ok=r.ok&&(await r.json()).ok===true}catch(e){}
 const L=[['Formule',f.n],be&&[col?'Articles':'Besoin',be],col&&['Passage',s.jour+', '+s.moment.toLowerCase()],s.quartier&&['Quartier',s.quartier]].filter(Boolean),tx=`Bonjour CGS, voici ma ${col?'commande de collecte':'demande de devis'} ${no}.\n`+[...L,['Nom',s.nom],['Téléphone',s.tel],s.repere&&['Repère',s.repere],s.details&&['Précisions',s.details]].filter(Boolean).map(x=>x.join(' : ')).join('\n');
 const c=ic(I.ok);c.setAttribute('viewBox','0 0 24 24');c.style.cssText='padding:18px;border-radius:50%;background:'+(ok?'#1FA855':'#E0AA33')+';color:#fff;height:84px';
 pose(el('div',{class:'ok'},c,el('h2',{},ok?(col?'Votre commande est prise':'Votre demande est reçue'):'Encore une étape'),el('p',{class:'de'},ok?`Nous vous appelons au ${s.tel}${col?' pour confirmer l’heure de passage.':'.'}`:'Envoyez-la sur WhatsApp pour qu’elle nous parvienne.'),el('div',{class:'no'},no),el('dl',{},L.map(([a,z])=>el('div',{},el('dt',{},a),el('dd',{},z))))),[el('a',{class:'b '+(ok?'cl':'or'),style:'flex:1',href:WA+encodeURIComponent(tx),target:'_blank',rel:'noopener'},ok?'Copie WhatsApp':'Envoyer sur WhatsApp'),bt('nu','Terminer',()=>sh.close())])}
document.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){e.preventDefault();ouvre(b.dataset.f)}});sh.addEventListener('click',e=>{if(e.target===sh)sh.close()});
const h0=location.hash.slice(1);if(F[h0])ouvre(h0);
