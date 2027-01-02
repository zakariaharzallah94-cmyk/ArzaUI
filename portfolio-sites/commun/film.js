/* Moteur commun : un film 3D avancé par le défilement (ou joué au clic, au doigt, tout seul : data-mode), des chapitres qu'on peut toucher, le menu et la barre du téléphone.
   Le film est une vidéo H.264 lue image par image (WebCodecs) ; à défaut, un <video> qu'on déplace. L'affiche reste visible tant que rien n'est prêt. */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],born=(v,a,b)=>v<a?a:v>b?b:v,lisse=(a,b,x)=>{x=born((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,film=$('#film'),tete=$('header');
/* menu du téléphone */
const bm=$('.bm');if(bm){const f=o=>{document.body.classList.toggle('menu',o);bm.setAttribute('aria-expanded',o);bm.textContent=o?'Fermer':'Menu'};bm.onclick=()=>f(!document.body.classList.contains('menu'));$$('header nav a').forEach(a=>a.addEventListener('click',()=>f(false)));addEventListener('keydown',e=>e.key==='Escape'&&f(false));matchMedia('(min-width:900px)').addEventListener('change',()=>f(false))}
/* formulaires de démonstration : rien ne part, on montre ce que verrait le client */
for(const f of $$('form[data-ok]'))f.addEventListener('submit',e=>{e.preventDefault();const o=$('.ok',f)||f.appendChild(Object.assign(document.createElement('p'),{className:'ok'}));o.setAttribute('role','status');o.textContent=typeof f.message==='function'?f.message():f.dataset.ok});
/* page sans film : l'en-tête suit le premier écran ([data-haut]) */
if(!film){const h=$('[data-haut]');let py=0;const f=()=>{const y=scrollY,b=h?h.offsetTop+h.offsetHeight:innerHeight;document.body.classList.toggle('haut',y<b*.45);if(Math.abs(y-py)>6){tete.classList.toggle('clair',y>b-90);tete.classList.toggle('cache',y>py&&y>innerHeight*.6&&!document.body.classList.contains('menu'));py=y}};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f();window.Film={born,lisse,calme,$,$$};return}
/* data-mode : « clic », « glisse » ou « seul ». Un seul écran, la page n'est jamais retenue ; Film.vers(position, secondes) joue, Film.fixe(position) suit le doigt */
const mode=film.dataset.mode||'';let jeu=null,voulue=0;const douce=u=>u*u*(3-2*u)*.6+u*.4;
function vers(v,d){v=born(v,0,FIN);jeu=calme||Math.abs(v-voulue)<.5?null:{de:voulue,a:v,u:0,d:d||Math.max(.8,Math.abs(v-voulue)/(+film.dataset.vitesse||24))};if(!jeu)voulue=v}
function fixe(v){jeu=null;voulue=born(v,0,FIN)}
const scene=$('.scene',film),cv=$('canvas',scene),cx=cv.getContext('2d',{alpha:false}),suite=[];
let F='',W=0,H=0,V=null,D=null,SV=null,O=[],buf=null,recu=0,FIN=160,rep={},coupes=[],cur=0,mi=0,cible=0,sens=1,vit=0,bouge=0,gen=0,refaire=true,cadre=[0,0,1,1],affiche=null,panne=false,attente=0,vus=0,essais=0;
const img=new Map(),grp=new Map(),portrait=()=>innerWidth/innerHeight<.85,octets=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),fx=()=>+(portrait()?film.dataset.fxh:film.dataset.fxl)||.5,fy=()=>+(portrait()?film.dataset.fyh:film.dataset.fyl)||.5;
/* data-debl : sur ordinateur, le film peut commencer plus loin que sa première image */
const deb=()=>portrait()?0:+film.dataset.debl||0;
function vide(){img.forEach(b=>b.close());img.clear();grp.clear();if(D&&D.state!=='closed')D.close();D=null}
function ouvre(){vide();const g=gen;D=new VideoDecoder({output:f=>{const i=Math.round(f.timestamp/1e3),k=i/V.gop|0;if(g!==gen||!grp.has(k))return f.close();createImageBitmap(f).then(b=>{f.close();if(g!==gen||!grp.has(k)||img.has(i))return b.close();img.set(i,b);if(Math.abs(i-cur/V.pas)<3)refaire=true},()=>{img.set(i,f);refaire=true})},error:()=>{D=null;grp.clear()}});
 D.configure({codec:V.codec,codedWidth:V.l,codedHeight:V.h,description:octets(V.desc),optimizeForLatency:true})}
async function charge(f){F=f;if(cur<deb())cur=mi=cible=voulue=deb();const g=++gen;vide();V=null;recu=0;affiche=null;if(SV){SV.remove();SV=null}
 const a=new Image;a.src=`film/${f}-0.webp`;a.decode().then(()=>{if(g===gen){affiche=a;refaire=true}},()=>{});
 try{const r=await fetch(`film/${f}.json`);if(!r.ok)throw 0;const info=await r.json();if(g!==gen)return;V=info.video;FIN=info.fin;rep=info.reperes||{};coupes=info.coupes||[];let o=V.debut;O=V.s.map(s=>(o+=s)-s);O.push(o);
 let ok=false;try{ok='VideoDecoder'in window&&(await VideoDecoder.isConfigSupported({codec:V.codec,codedWidth:V.l,codedHeight:V.h})).supported}catch(e){}if(g!==gen)return;
 if(ok){buf=new Uint8Array(V.taille);const l=(await fetch(`film/${f}.mp4`)).body.getReader();for(;;){const{done,value}=await l.read();if(g!==gen)return l.cancel();if(done)break;buf.set(value,recu);recu+=value.length}}
 else{SV=document.createElement('video');SV.muted=SV.playsInline=true;SV.preload='auto';SV.onseeked=SV.onloadeddata=()=>refaire=true;SV.src=`film/${f}.mp4`;recu=V.taille;SV.onloadedmetadata=async()=>{SV.onloadedmetadata=null;if(!SV.seekable.length||!SV.seekable.end(0)){const b=await(await fetch(SV.src)).blob();if(g===gen)SV.src=URL.createObjectURL(b)}}}
 }catch(e){if(g===gen){if(f==='l'&&!V&&!essais){essais=1;charge('h')}else if(++essais<4)setTimeout(()=>g===gen&&charge(f),1500);else lache()}}}
/* film introuvable ou réseau bloqué : la première image reste, les textes et la page continuent */
function lache(){panne=true;scene.classList.add('panne');scene.classList.remove('attend');refaire=true}
/* quatre groupes d'images en mémoire : celui qu'on regarde, ceux qui arrivent, celui qu'on quitte */
function prevoit(){if(!V||SV||!recu)return;if(!D||D.state==='closed')ouvre();const G=V.gop,x=cur/V.pas,n=O.length-1,der=Math.ceil(n/G)-1,b=born(Math.round(x),0,n-1)/G|0,loin=born(Math.round(x+vit*70),0,n-1)/G|0,L=[...new Set([loin,b,b+sens,b+2*sens,b-sens])].filter(k=>k>=0&&k<=der).slice(0,4);
 for(const k of grp.keys())if(!L.includes(k)){for(let i=k*G;i<(k+1)*G;i++)if(img.has(i)){img.get(i).close();img.delete(i)}grp.delete(k)}
 let q=0;for(const k of L){if(grp.has(k)||D.decodeQueueSize>G)continue;const fin=Math.min(n,(k+1)*G);if(O[fin]>recu)continue;grp.set(k,1);for(let i=k*G;i<fin;i++)D.decode(new EncodedVideoChunk({type:i%G?'delta':'key',timestamp:i*1e3,duration:1e3,data:buf.subarray(O[i],O[i+1])}));q=1}
 if(q)D.flush().catch(()=>{})}
const limite=()=>{if(panne)return FIN;if(!V)return 0;if(recu>=V.taille||SV)return FIN;let k=0;while(k<O.length-1&&O[Math.min(O.length-1,k+V.gop)]<=recu)k+=V.gop;return Math.max(0,(k-1)*V.pas)};
function pose(b,a){const r=b.width/b.height||V.l/V.h,s=W/H;let w,h;if(s>r){w=W;h=W/r}else{h=H;w=H*r}cx.globalAlpha=a;cadre=[(W-w)*fx(),(H-h)*fy(),w,h];cv.style.opacity=1;cx.drawImage(b,...cadre)}
function dessine(){if(SV&&SV.readyState>1){cx.globalAlpha=1;const r=V.l/V.h,s=W/H;let w=W,h=W/r;if(s<=r){h=H;w=H*r}cadre=[(W-w)*fx(),(H-h)*fy(),w,h];cv.style.opacity=1;cx.drawImage(SV,...cadre);return}if(!V||!img.size){if(affiche&&(panne||cur<deb()+1))pose(affiche,1);return}const x=cur/V.pas,a=Math.floor(x+.001),u=x-a;if(img.has(a)){pose(img.get(a),1);if(u>.04&&img.has(a+1))pose(img.get(a+1),u)}else{let m=-1,d=1e9;for(const i of img.keys()){const e=Math.abs(i-x);if(e<d){d=e;m=i}}pose(img.get(m),1)}cx.globalAlpha=1}
function deplace(){if(!SV||!V||SV.seeking||SV.readyState<1)return;const q=(Math.round(cur/V.pas)+.5)/60;if(Math.abs(SV.currentTime-q)>.009)SV.currentTime=q}
/* [data-haut] : le premier écran est une autre section, le film est une tuile plus bas dans la page */
const haut=$('[data-haut]');
/* la page défile, le film suit en deux temps : ni à-coup au départ, ni à l'arrêt. Au début et à la fin, une petite marge où le film attend */
const cotes={film:0,long:1,vh:1,bas:1,tete:1},place=p=>.02+.94*p,inv=u=>born((u-.02)/.94,0,1);
/* arrêté au milieu d'un fondu entre deux plans : on finit sur le plan le plus proche */
const net=c=>{for(const[a,b]of coupes)if(c>a&&c<b)return c<(a+b)/2?a:b;return c};
function avance(t,dt){let c;if(mode){if(jeu){const u=Math.min(1,jeu.u+dt/jeu.d),q=jeu.de+(jeu.a-jeu.de)*douce(u),ok=q<=limite()+.01;scene.classList.toggle('attend',!ok);if(panne){voulue=jeu.a;jeu=null}else if(!ok){if(recu!==vus){vus=recu;attente=0}attente+=dt;if(attente>5)lache()}else{attente=0;jeu.u=u;voulue=q;if(u===1)jeu=null}}c=voulue}else c=deb()+inv(born((scrollY-cotes.film)/cotes.long,0,1))*(FIN-deb());if(Math.abs(c-cible)>.01){sens=c>cible?1:-1;bouge=t}cible=c;const v=Math.min(limite(),t-bouge>160&&V?Math.round(net(c)/V.pas)*V.pas:c),p=cur,k=calme?1:1-Math.exp(-dt*17);mi+=(v-mi)*k;cur+=(mi-cur)*k;if(Math.abs(v-cur)<.01&&Math.abs(v-mi)<.01)cur=mi=v;vit=vit*.7+(V&&dt?(cur-p)/V.pas/dt/1e3:0)*.3;return cur!==p}
/* chapitres et étiquettes : on ne touche la page que quand l'état change */
/* data-h="début fin" : autre créneau sur téléphone */
const ch=$$('.ch',scene).map(e=>({e,l:[+e.dataset.de,+e.dataset.a],h:e.dataset.h&&e.dataset.h.split(' ').map(Number),la:null})),pas=$$('[data-va]',scene).map(e=>({e,v:+e.dataset.va,la:null,b:e.querySelector('i')})),et=$$('[data-rep]',scene).map(e=>({e,n:e.dataset.rep,la:null,de:+e.dataset.de,a:+e.dataset.a}));
function suit(){for(const c of ch){const z=voulu==='h'&&c.h||c.l,l=cur>=z[0]&&cur<=z[1];if(l!==c.la){c.la=l;c.e.classList.toggle('la',l);c.e.inert=!l}}
 pas.forEach((p,i)=>{const s=pas[i+1]?pas[i+1].v:FIN,q=born((cur-p.v)/(s-p.v),0,1);if(p.b)p.b.style.transform=`scaleX(${q.toFixed(3)})`;const l=cur>=p.v-.5&&(cur<s-.5||!pas[i+1]);if(l!==p.la){p.la=l;l?p.e.setAttribute('aria-current','step'):p.e.removeAttribute('aria-current')}});
 for(const o of et){const r=rep[o.n],l=!!r&&cur>=o.de&&cur<=o.a;if(l!==o.la){o.la=l;o.e.classList.toggle('la',l);if(l&&'bord'in o.e.dataset)o.w=o.e.firstElementChild.offsetWidth+4}if(l){const ks=o.k||(o.k=Object.keys(r).map(Number).sort((a,b)=>a-b)),i=Math.max(0,ks.findLastIndex?ks.findLastIndex(k=>k<=cur):ks.filter(k=>k<=cur).length-1),A=r[ks[i]],B=r[ks[Math.min(ks.length-1,i+1)]],u=ks[i+1]?(cur-ks[i])/(ks[i+1]-ks[i]):0,d=W/scene.clientWidth,x=(cadre[0]+(A[0]+(B[0]-A[0])*u)*cadre[2])/d;if(voulu==='l'&&!o.w)o.e.style.visibility=x>lw-46?'hidden':'';o.e.style.transform=`translate3d(${(o.w?Math.min(x,lw-o.w):x).toFixed(1)}px,${((cadre[1]+(A[1]+(B[1]-A[1])*u)*cadre[3])/d).toFixed(1)}px,0)`}}
 for(const f of suite)f(cur,FIN)}
function va(v,doux=true){if(mode){vers(v);if(!haut&&scrollY>cotes.film+innerHeight*.4)scrollTo({top:cotes.film,behavior:'smooth'});return}scrollTo({top:cotes.film+place(Math.max(0,v-deb())/(FIN-deb()))*cotes.long,behavior:doux&&!calme?'smooth':'auto'})}
for(const p of pas)p.e.onclick=()=>va(+(p.e.dataset.vers||Math.min(160,p.v+6)));
let lw=0,lh=0;
function mesure(){const w=scene.clientWidth,h=scene.clientHeight,v=portrait()?[720,1280]:[1280,720],k=Math.min(devicePixelRatio||1,portrait()?Math.max(v[0]/w,v[1]/h):Math.max(v[0]/w,v[1]/h,1)),y=scrollY;if(w!==lw||h!==lh){lw=w;lh=h;W=cv.width=Math.round(w*k);H=cv.height=Math.round(h*k)}
 cotes.film=film.getBoundingClientRect().top+y;cotes.long=Math.max(1,film.offsetHeight-h);cotes.vh=innerHeight;cotes.bas=cotes.film+film.offsetHeight;cotes.tete=haut?haut.offsetTop+haut.offsetHeight:cotes.bas;refaire=true;const f=portrait()?'h':'l';if(f!==voulu){voulu=f;charge(f)}}
let voulu='',av=0,py=0;
function boucle(t){requestAnimationFrame(boucle);const dt=Math.min(.05,Math.max(0,(t-av)/1e3));av=t;const y=scrollY;document.body.classList.toggle('haut',!!mode&&y<cotes.tete-cotes.vh*.55);
 if(tete&&Math.abs(y-py)>6){const b=y>cotes.tete-90;tete.classList.toggle('clair',b);tete.classList.toggle('cache',y>py&&y>cotes.vh*.6&&!document.body.classList.contains('menu'));py=y}
 if((y>cotes.bas+200||y+cotes.vh<cotes.film-600)&&!refaire&&!jeu)return;const m=avance(t,dt);prevoit();deplace();if(m||refaire){refaire=false;dessine();suit()}}
addEventListener('resize',mesure);addEventListener('load',mesure);if('ResizeObserver'in window)new ResizeObserver(mesure).observe(document.body);mesure();requestAnimationFrame(t=>{av=t;boucle(t)});
if(mode==='seul')vers(FIN);
window.Film={va,vers,fixe,joue:()=>!!jeu,suit:f=>{suite.push(f);refaire=true},born,lisse,calme,$,$$,etat:()=>({cur,cible,F,recu,taille:V&&V.taille,images:img.size,webcodecs:!SV})};
})();
