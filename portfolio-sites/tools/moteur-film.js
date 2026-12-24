/* film : une vidéo H.264 lue image par image (WebCodecs) ; à défaut, un <video> qu'on déplace */
const film=$('#film'),scene=film.firstElementChild,cv=$('#c'),cx=cv.getContext('2d',{alpha:false}),vid=$('#b'),FIN=231;
let F='',W=0,H=0,V=null,D=null,SV=null,O=[],buf=null,recu=0,img=new Map(),grp=new Map(),info={etiquettes:{}},cur=0,mi=0,cible=0,sens=1,vit=0,bouge=0,gen=0,aRefaire=true,cadre=[0,0,1,1],affiche=null,prets=false;
const portrait=()=>innerWidth/innerHeight<.8,octets=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function vide(){img.forEach(b=>b.close());img.clear();grp.clear();if(D&&D.state!=='closed')D.close();D=null}
function ouvre(){vide();const g=gen;D=new VideoDecoder({output:f=>{const i=Math.round(f.timestamp/1e3),k=i/V.gop|0;if(g!==gen||!grp.has(k))return f.close();createImageBitmap(f).then(b=>{f.close();if(g!==gen||!grp.has(k)||img.has(i))return b.close();img.set(i,b);if(Math.abs(i-cur/V.pas)<3)aRefaire=true},()=>{img.set(i,f);aRefaire=true})},error:()=>{D=null;grp.clear()}});
 D.configure({codec:V.codec,codedWidth:V.l,codedHeight:V.h,description:octets(V.desc),optimizeForLatency:true})}
async function charge(f){F=f;const g=++gen;vide();V=null;recu=0;affiche=null;if(SV){SV.remove();SV=null}vid.removeAttribute('src');vid.style.opacity=0;
 const a=new Image;a.src=`film/${f}-0.webp`;a.decode().then(()=>{if(g===gen){affiche=a;aRefaire=true}},()=>{});
 try{info=await(await fetch(`film/${f}.json`)).json();if(g!==gen)return;V=info.video;let o=V.debut;O=V.s.map(s=>(o+=s)-s);O.push(o);
 let ok=false;try{ok='VideoDecoder'in window&&(await VideoDecoder.isConfigSupported({codec:V.codec,codedWidth:V.l,codedHeight:V.h})).supported}catch(e){}if(g!==gen)return;
 if(ok){buf=new Uint8Array(V.taille);const l=(await fetch(`film/${f}.mp4`)).body.getReader();for(;;){const{done,value}=await l.read();if(g!==gen)return l.cancel();if(done)break;buf.set(value,recu);recu+=value.length}}
 else{SV=document.createElement('video');SV.muted=SV.playsInline=true;SV.preload='auto';SV.onseeked=SV.onloadeddata=()=>aRefaire=true;SV.src=`film/${f}.mp4`;recu=V.taille;SV.onloadedmetadata=async()=>{SV.onloadedmetadata=null;if(!SV.seekable.length||!SV.seekable.end(0)){const b=await(await fetch(SV.src)).blob();if(g===gen)SV.src=URL.createObjectURL(b)}}}
 if(info.boucle&&!calme&&g===gen){vid.preload='auto';vid.src=`film/${f}-boucle.mp4`;vid.play().catch(()=>{})}if(g===gen&&!prets){prets=true;for(const i of $$('main img')){i.loading='eager';try{await i.decode()}catch(e){}}}}catch(e){if(g===gen&&!V)setTimeout(()=>g===gen&&charge(f),1500)}}
/* on ne garde que quatre groupes d'images : celui qu'on regarde, ceux qui arrivent, celui qu'on vient de quitter */
function prevoit(){if(!V||SV||!recu)return;if(!D||D.state==='closed')ouvre();const G=V.gop,x=cur/V.pas,n=O.length-1,der=Math.ceil(n/G)-1,b=born(Math.round(x),0,n-1)/G|0,loin=born(Math.round(x+vit*70),0,n-1)/G|0,L=[...new Set([loin,b,b+sens,b+2*sens,b-sens])].filter(k=>k>=0&&k<=der).slice(0,4);
 for(const k of grp.keys())if(!L.includes(k)){for(let i=k*G;i<(k+1)*G;i++)if(img.has(i)){img.get(i).close();img.delete(i)}grp.delete(k)}
 let q=0;for(const k of L){if(grp.has(k)||D.decodeQueueSize>G)continue;const fin=Math.min(n,(k+1)*G);if(O[fin]>recu)continue;grp.set(k,1);for(let i=k*G;i<fin;i++)D.decode(new EncodedVideoChunk({type:i%G?'delta':'key',timestamp:i*1e3,duration:1e3,data:buf.subarray(O[i],O[i+1])}));q=1}
 if(q)D.flush().catch(()=>{})}
const limite=()=>{if(!V)return 0;if(recu>=V.taille||SV)return FIN;let k=0;while(k<O.length-1&&O[Math.min(O.length-1,k+V.gop)]<=recu)k+=V.gop;return Math.max(0,(k-1)*V.pas)};
function pose(b,a){const r=V?V.l/V.h:b.width/b.height,s=W/H;let w,h;if(s>r){w=W;h=W/r}else{h=H;w=H*r}cx.globalAlpha=a;cadre=[(W-w)*fx(),(H-h)/2,w,h];cx.drawImage(b,...cadre)}
function dessine(){if(SV){if(SV.readyState>1)pose(SV,1);return}if(!V||!img.size){if(affiche&&cur<1)pose(affiche,1);return}const x=cur/V.pas,a=Math.floor(x+.001),u=x-a;if(img.has(a)){pose(img.get(a),1);if(u>.04&&img.has(a+1))pose(img.get(a+1),u)}else{let m=-1,d=1e9;for(const i of img.keys()){const e=Math.abs(i-x);if(e<d){d=e;m=i}}pose(img.get(m),1)}cx.globalAlpha=1}
function deplace(){if(!SV||!V||SV.seeking||SV.readyState<1)return;const q=(Math.round(cur/V.pas)+.5)/60;if(Math.abs(SV.currentTime-q)>.009)SV.currentTime=q}
/* la page défile, le film suit en deux temps : ni à-coup au départ, ni à l'arrêt */
function avance(t,dt){const c=born((scrollY-cotes.film)/(cotes.long||1))*FIN;if(Math.abs(c-cible)>.01){sens=c>cible?1:-1;bouge=t}cible=c;const v=Math.min(limite(),t-bouge>160&&V?Math.round(c/V.pas)*V.pas:c),p=cur,k=calme?1:1-Math.exp(-dt*17);mi+=(v-mi)*k;cur+=(mi-cur)*k;if(Math.abs(v-cur)<.01&&Math.abs(v-mi)<.01)cur=mi=v;vit=vit*.7+(V&&dt?(cur-p)/V.pas/dt/1e3:0)*.3;return cur!==p}
const cotes={film:0,long:1};
function mesure(){const y=scrollY,p=e=>{const r=e.getBoundingClientRect();return[r.top+y,r.height]};[cotes.film]=p(film);cotes.long=film.offsetHeight-scene.offsetHeight;cotes.vh=innerHeight;cotes.bas=cotes.film+film.offsetHeight;reperes(p)}
