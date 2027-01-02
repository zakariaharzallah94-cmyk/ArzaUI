{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calme=matchMedia('(prefers-reduced-motion:reduce)').matches,etroit=()=>innerWidth<=760||innerWidth<=innerHeight||innerHeight<=520;

/* ---------- ce qui est ouvert se ferme aussi avec le bouton retour du téléphone ---------- */
const pile=[];let rang=0;
window.ouvre=ferme=>{const o={ferme,n:++rang,l:0};try{history.pushState({arza:o.n},'');o.l=history.length}catch{}pile.push(o);return o};
window.recule=()=>{const o=pile[pile.length-1];if(!o||o.part)return;o.part=1;const f=()=>{if(pile.includes(o)){pile.splice(pile.indexOf(o),1);o.ferme()}};if(o.l&&history.length===o.l&&history.state?.arza===o.n){history.back();setTimeout(f,260)}else f()};
addEventListener('popstate',e=>{const n=e.state?.arza||0;while(pile.length&&pile[pile.length-1].n>n)pile.pop().ferme()});

/* ---------- les quinze sites : dossier, fond, texte, police, nom, lieu, métier ---------- */
const M=[
 ['lormeau','#17242f','#ffffff',"400 1em n-lormeau",'Lormeau','Couvreur à Angers','Couvreur'],
 ['restaurant','#b8290c','#ffeec2',"400 .82em n-restaurant",'Quattro Piatti','Restaurant à Nantes','Restaurant'],
 ['electricien','#0a0d13','#ffc62e',"400 .84em n-electricien",'Delombre','Électricien à Limoges','Électricien'],
 ['altana','#0d1c35','#f6ecee',"400 .96em n-altana",'Altana','Hôtel à Chamonix','Hôtel'],
 ['lagrive','#0b0b0d','#ff5a40',"400 .9em n-lagrive",'Lagrive','Carrosserie à Beaune','Carrossier'],
 ['bains','#1f4a3a','#fdfbf6',"400 1.12em n-bains",'Cressane','Salles de bains à Annecy','Salles de bains'],
 ['chocolatier','#1f0b04','#fff0d8',"400 .98em n-chocolatier",'Vesprée','Chocolatier à Rennes','Chocolatier'],
 ['verre','#33140a','#ffd9a6',"400 .98em n-verre",'Onze Cents','Verrier à Autun','Verrier'],
 ['boxe','#1733b8','#f6eedd',"400 .95em n-boxe",'Salle Bastide','Boxe à Saint-Étienne','Salle de boxe'],
 ['piscine','#0b4550','#eafcfb',"400 .98em n-piscine",'Aiguevive','Piscines à Uzès','Piscines'],
 ['vauquelot','#2f4633','#fdf8ec',"400 .84em n-vauquelot",'Vauquelot','Menuisier à Nancy','Menuisier'],
 ['cape','#6d063f','#ffffff',"400 1em n-cape",'Roncière','Couture à Lyon','Couture'],
 ['parfum','#e6ecd6','#16211c',"400 1.05em n-parfum",'Sillane','Parfumeur à Grasse','Parfumeur'],
 ['lunettes','#cfc8e2','#241a3a',"400 .82em n-lunettes",'Cillard','Lunetier à Oyonnax','Lunetier'],
 ['horloger','#d3cfc7','#141a29',"400 1em n-horloger",'Tierce','Horloger à Besançon','Horloger']
].map(([id,c,t,f,n,l,m])=>({id,c,t,f,n,l,m}));
const po=(m,px)=>m.f.replace(/([\d.]+)em/,(_,e)=>e*px+'px'),film=m=>`<img src="films/w-${m.id}.webp" alt="" width="480" height="688"><video muted loop playsinline preload="none" tabindex="-1"></video>`;
const lire=(b,id)=>{if(calme||!b)return;const v=b.querySelector('video');if(!v)return;if(!v.src)v.src=`films/w-${id}.mp4`;v.play().then(()=>b.classList.add('joue')).catch(()=>{})},taire=b=>{b?.querySelector('video')?.pause();b?.classList.remove('joue')};
const E=$('#ecran'),bande=$('#bande');let a=-1,touche=0,vusites=false;
$('#metiers').innerHTML=M.map((m,i)=>`<button type="button" data-i="${i}">${m.m}</button>`).join('');
bande.innerHTML=M.map((m,i)=>`<button type="button" class="carte" data-i="${i}" aria-label="Entrer dans le site ${m.n}, ${m.l}">${film(m).replace('<img','<img loading="lazy"')}<div><b style="font:${m.f};line-height:1.05">${m.n}</b><small>${m.l}</small><em>Entrer</em></div></button>`).join('')+'<button type="button" class="carte votre" data-appel><b>Et le vôtre ?</b><em>Prendre rendez-vous</em></button>';
const cartes=$$('.carte'),rac=$('#raccourcis');rac.innerHTML='<i></i>'+M.map((m,i)=>`<button type="button" data-i="${i}">${m.m}</button>`).join('');
const puces=[...rac.querySelectorAll('button')],lame=i=>{const b=puces[i];if(!b){rac.style.setProperty('--w','0px');rac.scrollTo({left:1e4,behavior:calme?'auto':'smooth'});return}rac.style.setProperty('--x',b.offsetLeft+'px');rac.style.setProperty('--w',b.offsetWidth+'px')},puce=i=>{lame(i);puces.forEach((b,k)=>{b.setAttribute('aria-pressed',k===i);if(k===i)rac.scrollTo({left:b.offsetLeft-(rac.clientWidth-b.offsetWidth)/2,behavior:calme?'auto':'smooth'})})};
/* changement de site : une coupe en biais, l'aura fait un appel d'air */
const biais=(e,s)=>{if(calme)return;const p=s>0?['polygon(100% 0,130% 0,130% 100%,112% 100%)','polygon(-14% 0,130% 0,130% 100%,-2% 100%)']:['polygon(-30% 0,-12% 0,0 100%,-30% 100%)','polygon(-30% 0,102% 0,114% 100%,-30% 100%)'];e.animate({clipPath:p},{duration:380,easing:'cubic-bezier(.5,0,.1,1)'})};
function va(i){if(i===a)return;const s=i>a?1:-1,av=a,m=M[i];a=i;souffle=Math.max(souffle,.55);
 puce(i);cartes.forEach((c,k)=>c.classList.toggle('ici',k===i));if(etroit()){cartes.forEach((c,k)=>k===i&&vusites&&m?lire(c,m.id):taire(c));return}if(!m)return;
 const d=document.createElement('div');d.innerHTML=film(m);E.append(d);if(av>=0)biais(d,s);while(E.children.length>2)E.firstChild.remove();if(E.children.length>1)taire(E.children[0]);if(vusites)lire(d,m.id);
 $$('#metiers button').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-current',k===i)});const n=$('#nom');n.textContent=m.n;n.style.font=po(m,innerWidth<1100?36:52);n.style.lineHeight=1.05;$('#lieu').textContent=m.l;E.setAttribute('aria-label',`Entrer dans le site ${m.n}`)}
let souffle=0;va(0);document.fonts.load('900 27px Serree','É').then(()=>lame(a));addEventListener('resize',()=>lame(a));for(const m of M)document.fonts.load(po(m,20),m.n);
$$('#metiers button').forEach(b=>{const i=+b.dataset.i;b.onpointerenter=e=>{if(e.pointerType==='mouse'){touche=1;va(i)}};b.onfocus=()=>{touche=1;va(i)};b.onclick=()=>{touche=1;va(i);entre(M[i].id)}});
$('#entrer').onclick=E.onclick=()=>entre(M[a].id);cartes.forEach(c=>c.dataset.i&&(c.onclick=()=>entre(M[+c.dataset.i].id)));
let tk,saut=null;const ecart=()=>cartes[1].offsetLeft-cartes[0].offsetLeft;bande.addEventListener('scroll',()=>{cancelAnimationFrame(tk);tk=requestAnimationFrame(()=>{const k=Math.max(0,Math.min(cartes.length-1,Math.round(bande.scrollLeft/ecart())));if(saut!==null){if(k!==saut)return;saut=null}va(k)})},{passive:true});bande.addEventListener('pointerdown',()=>saut=null,{passive:true});
/* un métier touché : sa carte arrive, sans faire défiler les quatorze autres */
rac.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,p=ecart(),k=Math.round(bande.scrollLeft/p);if(i===k)return;saut=i;va(i);const s=Math.sign(i-k);if(Math.abs(i-k)>2||calme)bande.scrollTo({left:(i-(calme?0:s))*p,behavior:'instant'});bande.scrollTo({left:i*p,behavior:calme?'instant':'smooth'})};
/* tant qu'on n'a touché à rien, les sites passent seuls */
setInterval(()=>{if(!touche&&!etroit()&&!document.hidden&&!calme&&!dedans&&vusites&&!document.querySelector('dialog[open]'))va((a+1)%M.length)},3200);
new IntersectionObserver(([e])=>{vusites=e.isIntersecting;const c=etroit()?cartes[a]:E.lastElementChild;vusites&&M[a]?lire(c,M[a].id):taire(c)},{threshold:.15}).observe($('#sites'));

/* ---------- l'aura : elle passe du A au film, puis au prix, puis revient ---------- */
const blocs=$$('[data-bloc]'),somme=$('#somme'),doux=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},R=(e,m=0)=>{const r=e.getBoundingClientRect();return[r.left+m,r.top+m,r.width-2*m,r.height-2*m]};
const fermes=[$('#etapes'),$('#questions')];let kf=1,choc=0;
const avant=(e,t)=>{const h=innerHeight;e.U=Math.min(innerWidth,h)*(etroit()?1.02:.92);souffle*=.965;choc*=.95;
 let q=null;for(const b of blocs){const r=R(b);if(r[1]<h*1.1&&r[1]+r[3]>-h*.35)q=r}
 e.kA=q?1:0;if(q){e.A=q;e.H=q[1]+q[3]*.992;e.eau=doux(.02,.34,e.H/h)}else e.eau=0;
 const s=etroit()?(()=>{const c=cartes[Math.max(0,Math.min(a,cartes.length-1))],r=R(c,3);const d=Math.abs(r[0]+r[2]/2-innerWidth/2);r[0]=(innerWidth-r[2])/2+(r[0]+r[2]/2-innerWidth/2)*Math.max(0,1-d/90);return r})():R(E,3);
 e.B=s;e.kB=s[3]>10?doux(h*1.02,h*.55,s[1]+s[3]*.25)*doux(-h*.25,h*.12,s[1]+s[3]):0;
 const p=R(somme);e.P=p;e.kP=doux(h*1,h*.62,p[1]+p[3]*.3)*doux(-h*.12,h*.1,p[1]+p[3]);
 e.force=1+souffle*.9+choc*1.5;e.fente=1+choc*1.3;
 e.dort=fermes.some(f=>{const r=f.getBoundingClientRect();return r.top<=0&&r.bottom>=h})||!!dedans};
const im=new Image();im.src='img/bloc.webp';let AU=null;
const chiffre=()=>{if(!AU)return;const r=somme.getBoundingClientRect(),s=getComputedStyle(somme),f=parseFloat(s.fontSize);AU.forme(1,(x,w,h)=>{x.scale(w/r.width,h/r.height);x.font=`900 ${f}px Serree`;x.textBaseline='alphabetic';const m=x.measureText('1');x.fillText(somme.textContent,0,r.height/2+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2)},r.width/r.height,[.12,.6])};
im.decode().then(()=>{AU=Aura($('#toile'),im,{avant});if(!AU){document.documentElement.classList.add('sansgl');return}
 AU.forme(0,(x,w,h)=>x.drawImage(im,0,im.height*2/3,im.width/2,im.height/3,0,0,w,h),1.337,[.4,.5]);document.fonts.load('900 100px Serree','1 000 €').then(chiffre);AU.part();window.AURA=AU;
 let l=innerWidth,h=innerHeight;addEventListener('resize',()=>{const pt=innerWidth===l&&Math.abs(innerHeight-h)<130;l=innerWidth;h=innerHeight;if(pt&&etroit())return;AU.taille();chiffre()});
 addEventListener('pointermove',e=>{AU.e.souris=[e.clientX,e.clientY]},{passive:true});
 for(const b of blocs)b.parentElement.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;const y=AU.e.H;if(e.clientY>y)AU.goutte(e.clientX,e.clientY);else choc=1});
 if(!calme)setInterval(()=>{if(AU.e.kA&&!document.hidden){const[x,,w]=AU.e.A;AU.goutte(x+w*(.05+Math.random()*.9),AU.e.H+innerHeight*(.02+Math.random()*.16))}},3400)}).catch(()=>document.documentElement.classList.add('sansgl'));

/* ---------- menu ---------- */
const tete=$('#tete'),liens=$$('#nav a:not(.rv)'),cibles=liens.map(l=>$(l.getAttribute('href')));let q=0;
const defile=()=>{q=0;tete.classList.toggle('plein',scrollY>innerHeight*.5);const m=innerHeight*.45;liens.forEach((l,i)=>{const r=cibles[i].getBoundingClientRect(),o=r.top<m&&r.bottom>m;l.setAttribute('aria-current',o)})};addEventListener('scroll',()=>q||=requestAnimationFrame(defile),{passive:true});defile();
if(ARZA.mail){const s=encodeURIComponent('Un site pour mon entreprise');$$('[data-ecrire]').forEach(l=>{l.hidden=false;l.href=`mailto:${ARZA.mail}?subject=${s}`;l.textContent||=ARZA.mail});$('[data-ecrire-ligne]').hidden=false}

/* ---------- entrer dans un site ---------- */
const P=$('#porte');let dedans=null,retour;const cadre=()=>{const r=(etroit()?cartes[a]:E).getBoundingClientRect();for(const[k,v]of[['a',r.top],['d',innerWidth-r.right],['f',innerHeight-r.bottom],['g',r.left]])P.style.setProperty('--'+k,Math.max(0,v)+'px')};
function entre(id){const m=M.find(m=>m.id===id);if(!m||dedans)return;va(M.indexOf(m));dedans=id;window.ouvre(sort);window.VU=m;retour=document.activeElement;P.style.setProperty('--c',m.c);P.style.setProperty('--t',m.t);$('#pn').textContent=`${m.n}, site de démonstration`;const at=$('#att');at.textContent=m.n;at.style.font=po(m,Math.min(110,innerWidth*.13));
 cadre();P.classList.add('vue');P.offsetWidth;P.classList.add('pleine');document.body.classList.add('visite');$('#sortir').focus({preventScroll:true});taire(E.lastElementChild);cartes.forEach(taire);
 setTimeout(()=>{if(dedans!==id)return;const f=document.createElement('iframe');f.title=`Site ${m.n}`;f.allow='autoplay';f.onload=()=>{setTimeout(()=>P.classList.add('pret'),300);
  /* les ancres du site n'ajoutent pas de page à remonter */
  try{f.contentWindow.addEventListener('click',e=>{const l=e.target.closest?.('a[href^="#"]');if(l&&!e.defaultPrevented&&l.getAttribute('href').length>1){e.preventDefault();f.contentWindow.location.replace(l.getAttribute('href'))}})}catch{}};f.src=`sites/${id}/index.html`;P.append(f)},calme?0:440)}
function sort(){if(!dedans)return;dedans=null;P.classList.remove('pret');document.body.classList.remove('visite');cadre();P.classList.remove('pleine');setTimeout(()=>{P.classList.remove('vue');P.querySelector('iframe')?.remove()},calme?0:510);lire(etroit()?cartes[a]:E.lastElementChild,M[a].id);retour?.focus?.({preventScroll:true})}
$('#sortir').onclick=window.recule;$('#lemien').onclick=()=>window.appel();addEventListener('keydown',e=>{if(e.key==='Escape'&&dedans&&!$('dialog[open]'))window.recule()});
}
