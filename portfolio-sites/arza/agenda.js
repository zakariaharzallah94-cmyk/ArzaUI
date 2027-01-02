{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calme=matchMedia('(prefers-reduced-motion:reduce)').matches,R=window.ARZA,D=$('#appel'),form=$('#form'),note=$('#note'),faute=$('#faute');
const z=n=>String(n).padStart(2,'0'),cle=d=>`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`,plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),fr=(d,o)=>new Intl.DateTimeFormat('fr-FR',o).format(d),maj=t=>t.replace(/^./,c=>c.toUpperCase()),dit=h=>h.replace(/^0/,'').replace(':00','\u00a0h').replace(':','\u00a0h\u00a0');
/* jours fériés français, Pâques compris */
const feries=a=>{const g=a%19,c=Math.floor(a/100),h=(c-Math.floor(c/4)-Math.floor((8*c+13)/25)+19*g+15)%30,i=h-Math.floor(h/28)*(1-Math.floor(29/(h+1))*Math.floor((21-g)/11)),j=(a+Math.floor(a/4)+i+2-c+Math.floor(c/4))%7,l=i-j,m=3+Math.floor((l+40)/44),P=new Date(a,m-1,l+28-31*Math.floor(m/4));
 return[[0,1],[4,1],[4,8],[6,14],[7,15],[10,1],[10,11],[11,25]].map(([m,j])=>cle(new Date(a,m,j))).concat([1,39,50].map(n=>cle(plus(P,n))))};
/* les prochains jours où l'on peut être appelé, à partir de demain */
const auj=new Date,J=[];for(let i=1;J.length<R.jours&&i<90;i++){const d=plus(auj,i),k=cle(d),h=feries(d.getFullYear()).includes(k)||R.fermes.includes(k)?[]:R.heures[d.getDay()]||[];if(h.length)J.push({d,h,k,demain:i===1})}
let i=0,heure=null,pris={};
const jour=(j,court)=>j.demain?'demain':fr(j.d,{weekday:court?'short':'long'}),libres=j=>j.h.filter(h=>!(pris[j.k]||[]).includes(h));
function dessine(){const j=J[i],q=pris[j.k]||[];
 $('#proches').innerHTML=J.slice(0,3).map((j,n)=>`<button type="button" data-n="${n}">${maj(jour(j))}<b>${fr(j.d,{day:'numeric',month:'short'})}</b></button>`).join('')+'<button type="button" class="autre" data-n="3">Un autre jour</button>';
 $('#jours').innerHTML=J.map((j,n)=>`<button type="button" data-n="${n}" class="${n===i?'on':''}" aria-pressed="${n===i}" aria-label="${fr(j.d,{weekday:'long',day:'numeric',month:'long'})}">${jour(j,1)}<b>${j.d.getDate()}</b></button>`).join('');
 $('#legende').textContent=maj(fr(j.d,{weekday:'long',day:'numeric',month:'long'}))+', à\u00a0:';
 $('#heures').innerHTML=j.h.map(h=>`<button type="button" class="h" data-h="${h}" aria-pressed="${h===heure}"${q.includes(h)?' disabled':''}>${dit(h)}</button>`).join('');
 bouton()}
const bouton=()=>{$('#envoi').textContent=heure?`M’appeler ${J[i].demain?'demain':fr(J[i].d,{weekday:'long'})} à ${dit(heure)}`:'Demander cet appel'};
const montre=()=>{const b=$('#jours .on');if(b)b.parentElement.scrollLeft=Math.max(0,b.offsetLeft-b.parentElement.offsetLeft-26-(i?76:0))};
window.appel=n=>{if(n!=null){i=n;heure=null}form.hidden=false;note.hidden=true;faute.textContent='';dessine();const m=form.elements.metier,v=window.VU;if(v&&!m.value&&/^(Couvreur|Électricien|Carrossier|Chocolatier|Verrier|Menuisier|Parfumeur|Lunetier|Horloger|Restaurant|Hôtel)$/.test(v.m))m.placeholder=v.m;if(!D.open){D.showModal();window.ouvre(()=>D.close())}montre()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-appel],#proches button');if(!b)return;e.preventDefault();window.appel(b.dataset.n!=null?+b.dataset.n:undefined)});
const ferme=()=>window.recule();D.addEventListener('cancel',e=>{e.preventDefault();ferme()});$('#fermer').onclick=ferme;D.addEventListener('pointerdown',e=>{if(e.target===D){const r=D.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top)ferme()}});
$('#jours').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=$('#jours').scrollLeft;i=+b.dataset.n;if(!libres(J[i]).includes(heure))heure=null;dessine();$('#jours').scrollLeft=s;$('#jours .on').focus({preventScroll:true})};
$('#heures').onclick=e=>{const b=e.target.closest('.h');if(!b||b.disabled)return;heure=b.dataset.h;$$('.h').forEach(x=>x.setAttribute('aria-pressed',x===b));faute.textContent='';bouton()};
/* le numéro s'espace tout seul, deux chiffres par deux */
const tel=form.elements.tel;tel.oninput=()=>{faute.textContent='';tel.removeAttribute('aria-invalid');if(tel.selectionStart!==tel.value.length||!/^0[\d\s.]*$/.test(tel.value))return;tel.value=tel.value.replace(/\D/g,'').slice(0,10).replace(/(\d\d)(?=\d)/g,'$1 ')};
dessine();
if(R.serveur)fetch(R.serveur).then(r=>r.json()).then(p=>{pris=p.pris||{};dessine()}).catch(()=>{});

form.onsubmit=async e=>{e.preventDefault();const j=J[i],v=k=>form.elements[k].value.trim();
 if(!heure){faute.textContent='Il manque l’heure\u00a0: touchez celle qui vous va.';$('.h:not(:disabled)')?.focus();return}
 if(v('tel').replace(/\D/g,'').length<9){tel.setAttribute('aria-invalid','true');faute.textContent=v('tel')?'Ce numéro a l’air trop court.':'Il manque votre numéro, pour vous appeler.';tel.focus();return}
 faute.textContent='';const quand=`${fr(j.d,{weekday:'long',day:'numeric',month:'long'})} à ${dit(heure)}`,vu=window.VU?window.VU.n:'',d={jour:j.k,heure,metier:v('metier'),tel:v('tel'),vu,site:v('site')};
 const texte=`Bonjour,\n\nVous pouvez m’appeler ${quand} pour parler de mon site.\n\nMon numéro : ${d.tel}\n${d.metier?`Mon métier : ${d.metier}\n`:''}${vu?`Le site que j’ai regardé : ${vu}\n`:''}`;
 if(!R.serveur)return fini(quand,texte,0);
 const b=$('#envoi');b.disabled=true;b.textContent='Envoi…';
 try{const r=await fetch(R.serveur,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}),p=await r.json().catch(()=>({}));if(r.status===409){pris=p.pris||pris;heure=null;dessine();faute.textContent='Cette heure vient d’être prise. Choisissez-en une autre.'}else if(!r.ok)throw 0;else fini(quand,texte,1)}catch{fini(quand,texte,0)}finally{b.disabled=false;bouton()}};
function fini(quand,texte,envoye){form.hidden=true;note.hidden=false;const mail=R.mail&&`mailto:${R.mail}?subject=${encodeURIComponent('Appel '+quand)}&body=${encodeURIComponent(texte)}`;
 note.innerHTML='<button type="button" class="x" data-f aria-label="Fermer"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M5 5l12 12M17 5L5 17"/></svg></button>'+(envoye?'<h3>C’est noté</h3><p></p><div class="acts"><button type="button" class="bt rouge" data-f>Fermer</button><button type="button" class="bt" data-r>Changer l’heure</button></div>':`<h3>Encore un geste</h3><p></p><div class="acts">${mail?`<a class="bt rouge" href="${mail}">Ouvrir ma messagerie</a>`:''}<button type="button" class="bt${mail?'':' rouge'}" data-c>Copier le message</button><button type="button" class="bt" data-r>Changer l’heure</button></div><textarea readonly hidden aria-label="Votre message"></textarea>`);
 const p=note.querySelector('p'),b=document.createElement('b');b.textContent=quand;p.append(...(envoye?['On vous appelle ',b,'. Gardez votre téléphone pas loin.']:mail?['Votre demande pour ',b,' est écrite dans votre messagerie. Touchez «\u00a0envoyer\u00a0» et c’est bon.']:['Votre demande pour ',b,' est écrite. Copiez-la et envoyez-la là où vous avez trouvé cette page.']));
 if(mail&&!envoye){const s=document.createElement('p'),m=document.createElement('b');s.className='rien';m.textContent=R.mail;s.append('Rien ne s’est ouvert\u00a0? Écrivez à ',m);note.querySelector('.acts').after(s)}
 const t=note.querySelector('textarea');note.onclick=async e=>{const q=e.target.closest('button');if(!q)return;if('f'in q.dataset)ferme();else if('r'in q.dataset)window.appel();else if('c'in q.dataset){t.value=texte;try{await navigator.clipboard.writeText(texte);q.textContent='Message copié'}catch{t.hidden=false;t.focus();t.select();q.textContent='Sélectionné, copiez-le'}}};note.focus({preventScroll:true});if(!envoye)note.querySelector('a.rouge')?.click()}
}
