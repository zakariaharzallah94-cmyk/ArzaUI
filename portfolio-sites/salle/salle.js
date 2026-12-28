/* La salle ARZA : quinze écrans géants sur une eau noire, une caméra qui les traverse. WebGL sans bibliothèque, vraie perspective et vrais reflets. */
(async()=>{
const toile=document.getElementById('toile'),gl=toile.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl){document.body.classList.add('sans');return}
const ids='lormeau restaurant electricien chocolatier verre altana lagrive bains boxe piscine vauquelot cape parfum lunettes horloger'.split(' ');
const N=6,V='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const F=`precision highp float;uniform vec2 uR,uL;uniform float uT,uN;uniform vec3 uO,uX0,uX1,uX2;uniform vec4 uQ[${N}];uniform vec3 uS[${N}];uniform sampler2D v0,v1,v2,v3,v4,uA,uD,uP;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
const mat2 M=mat2(1.6,1.2,-1.2,1.6);
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*br(p);p=M*p;a*=.55;}return s*1.1;}
vec3 teinte(float e){float k=e*e/(e+.16);return vec3(.52,.002,.010)*k+vec3(.75,.020,.012)*k*k*.50+vec3(.60,.20,.09)*pow(max(e-1.25,0.),1.6)*.55;}
/* distance au bord de l'objet, en mètres, dans son plan : écran, A ou prix */
float dist(vec2 q,vec3 s,float g){
  if(g<1.5){vec2 b=abs(q-vec2(0.,s.y*.5))-s.xy*.5;return length(max(b,0.))+min(max(b.x,b.y),0.);}
  vec2 mg=g<2.5?vec2(.4,.5):vec2(.12,.6),u=vec2(q.x/s.x+.5,1.-q.y/s.y),c=(u+mg)/(1.+2.*mg),k=clamp(c,.003,.997);vec4 v=texture2D(uD,vec2(k.x,(k.y+(g<2.5?0.:1.))*.5));
  return (v.r+v.a/255.-.35)*1.6*s.y*(1.+2.*mg.y)+length((c-k)*(1.+2.*mg)*s.xy);}
float feu(vec2 q,vec3 s,float g,float gr,float fin){
  float d0=dist(q,s,g);if(d0>1.7)return 0.;float t=uT;vec2 z=vec2(q.x,-q.y)*.52+gr*7.3;
  float n1=fb(vec2(z.x*1.7,z.y*1.05+t*.34)),n2=fb(vec2(z.x*3.4+n1*1.7+9.,z.y*1.75+t*.78)),n3=fin>.5?fb(vec2(z.x*7.5+n2*2.2,z.y*3.1+t*1.35)+3.):.5;
  float I=0.,W=0.,H=.30+.95*n1;for(int i=0;i<5;i++){float k=float(i)/4.;float d=dist(q-vec2((n2-.5)*.62*k+(n3-.5)*.1*k,k*H)*1.6,s,g)*.52;float w=(1.-k)*(1.-k)+.05;I+=w*exp(-max(d,0.)*mix(15.,8.5,k));W+=w;}I/=W;
  float fil=smoothstep(.30,.72,n2)*.75+smoothstep(.42,.70,n3)*.55,cr=pow(1.-abs(2.*n2-1.),5.);float d=max(d0,0.)*.52;
  return ((I*(.30+1.55*fil)+I*cr*.9)*1.35+exp(-d*2.6)*(.13+.16*n1)+exp(-d*1.3)*.045)*smoothstep(1.7,.9,d0)*mix(1.,smoothstep(.0,.75,q.y),smoothstep(.0,.30,abs(q.x)-s.x*.5));}
vec3 image(int i,vec2 u){if(i==0)return texture2D(v0,u).rgb;if(i==1)return texture2D(v1,u).rgb;if(i==2)return texture2D(v2,u).rgb;if(i==3)return texture2D(v3,u).rgb;return texture2D(v4,u).rgb;}
float tu(vec2 u,vec2 k){return texture2D(uA,(clamp(u,vec2(.002),vec2(.998))+k)/vec2(2.,3.)).r;}
vec3 voir(vec3 o,vec3 d,vec3 c,float fin){
  for(int i=0;i<${N};i++){vec4 Q=uQ[i];vec3 s=uS[i];if(Q.w<.5)continue;
    vec3 n=vec3(sin(Q.z),0.,-cos(Q.z)),r=vec3(cos(Q.z),0.,sin(Q.z)),ce=vec3(Q.x,0.,Q.y);float dn=dot(d,n);if(abs(dn)<.001)continue;float t=dot(ce-o,n)/dn;if(t<.03)continue;
    vec3 p=o+d*t;if(p.y<0.)continue;vec2 q=vec2(dot(p-ce,r),p.y);if(abs(q.x)>s.x*.5+1.8||q.y>s.y+2.6)continue;
    float loin=exp(-t*t*.0032),g=Q.w,proche=smoothstep(.05,.7,t);vec2 u=vec2(q.x/s.x+.5,1.-q.y/s.y);
    c+=teinte(feu(q,s,g,s.z,fin))*loin*proche*proche*(dn>0.?.6:1.);
    if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;
    if(g<1.5){int k=int(floor((g-1.)*10.+.5));vec3 m=image(k,vec2(dn>0.?u.x:u.x,u.y));m*=m;m*=1.55*(.25+.75*loin);vec2 b=min(u,1.-u)*s.xy;float bo=smoothstep(.0,.006+t*.0012,min(b.x,b.y));c=mix(c,m,bo);}
    else if(g<2.5){float al=tu(u,vec2(0.,2.));if(al<.004)continue;float f=tu(u,vec2(0.)),a=tu(u,vec2(1.,0.)),b=tu(u,vec2(0.,1.)),h=tu(u,vec2(1.,1.));f*=f;a*=a;b*=b;h*=h;
      c=mix(c,(vec3(1.,.04,.028)*f*2.6+vec3(1.,.55,.42)*f*f*.6+vec3(.95,.018,.024)*(a*1.3+b*1.1)+vec3(.60,.50,.52)*h*.34+vec3(.55,.02,.03)*h*.3)*loin,al*sqrt(proche));}
    else{float al=texture2D(uP,u).r;c=mix(c,vec3(.93,.90,.88)*(.3+.7*loin)*(1.25+.5*u.y),al*proche*proche);}
  }return c;}
void main(){
  vec2 s=(gl_FragCoord.xy/uR*2.-1.)*uL;vec3 d=normalize(uX0*s.x+uX1*s.y+uX2),c=vec3(0.);
  c=vec3(.012,.0009,.0016)*exp(-abs(d.y)*9.);
  if(d.y<-.0008){float t=-uO.y/d.y;vec2 w=uO.xz+d.xz*t;float l=exp(-t*.055);
    float a=br(w*vec2(1.5,1.9)+vec2(uT*.12,-uT*.35)),b=br(w*vec2(4.1,4.6)+vec2(-uT*.25,-uT*.6)+a*2.),g=br(w*vec2(11.,9.)+vec2(uT*.3,-uT*.8));
    vec3 n=normalize(vec3((a-.5)*.075+(b-.5)*.052+(g-.5)*.02*l,1.,(a-.5)*.11+(b-.5)*.09+(g-.5)*.035*l));vec3 r=reflect(d,n);r.y=max(r.y,.002);
    float fr=.10+.80*pow(1.-max(dot(-d,n),0.),3.2);c=voir(vec3(w.x,0.001,w.y),normalize(r),vec3(.010,.0008,.0014),0.)*fr;}
  c=voir(uO,d,c,1.);
  /* braises */
  for(int k=0;k<2;k++){float s0=k==0?.11:.17;vec2 e=vec2(s.x+uX2.x*1.2,s.y-uT*(k==0?.045:.03))/s0,i=floor(e),f=fract(e)-.5;float h=h2(i+float(k)*31.);if(h>.84){vec2 o=vec2(h2(i+3.),h2(i+7.))-.5;float l=length((f-o*.7)*s0),v=.5+.5*sin(uT*(2.+h*5.)+h*60.);c+=vec3(1.,.13,.06)*exp(-l*l*(k==0?2.2e5:4.e5)*.6)*v*.5;}}
  vec2 q=gl_FragCoord.xy/uR-.5;c*=.5+.5*smoothstep(.85,.25,length(q*vec2(1.,.9)));c*=uN;
  c=c/(1.+c*vec3(.42,.62,.62));c=pow(max(c,0.),vec3(1./2.2));c+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022;gl_FragColor=vec4(c,1.);}`;
const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,F]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);gl.useProgram(P);
const u=new Proxy({},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(P,k)});gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
const tex=n=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
for(let i=0;i<8;i++){tex(i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([8,2,2]))}
['v0','v1','v2','v3','v4','uA','uD','uP'].forEach((k,i)=>gl.uniform1i(u[k],i));
const charge=s=>{const i=new Image();i.src=s;return i.decode().then(()=>i)};
const atlas=await charge('img/bloc.webp');gl.activeTexture(gl.TEXTURE5);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,atlas);
/* le prix : la même écriture que le site, avec sa distance au bord */
await document.fonts.load('900 200px Serree','1 000 €').catch(()=>{});
const PX=document.createElement('canvas');PX.width=1536;PX.height=512;{const x=PX.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1536,512);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.font='900 100px Serree,Impact';const T='1\u00a0000\u00a0€',m=x.measureText(T),f=Math.min(1500/m.width*100,512/(m.actualBoundingBoxAscent)*100*.985);x.font=`900 ${f}px Serree,Impact`;x.fillText(T,768,508)}
gl.activeTexture(gl.TEXTURE7);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,PX);
{const W=192,H=144,ch=new Uint8Array(W*H*4);
const edt=(f,n,pas,dep,c=1)=>{const d=new Float64Array(n),v=new Int16Array(n),z=new Float64Array(n+1);let k=0;z[0]=-1e20;z[1]=1e20;const g=i=>f[dep+i*pas];for(let q=1;q<n;q++){let s;do{const r=v[k];s=(g(q)+q*q*c*c-g(r)-r*r*c*c)/(2*c*(q-r))}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q*c)k++;d[q]=((q-v[k])*c)**2+g(v[k])}for(let q=0;q<n;q++)f[dep+q*pas]=d[q]};
const forme=(rg,des,rap,[mx,my])=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,W,H);x.scale(1/(1+2*mx),1/(1+2*my));x.translate(W*mx,H*my);des(x);rap*=(1+2*mx)/(1+2*my);const p=x.getImageData(0,0,W,H).data,o=new Float64Array(W*H),i=new Float64Array(W*H);for(let k=0;k<W*H;k++){const a=p[k*4]>127;o[k]=a?0:1e9;i[k]=a?1e9:0}for(const f of[o,i]){for(let k=0;k<W;k++)edt(f,H,W,k);for(let k=0;k<H;k++)edt(f,W,1,k*W,rap*H/W)}
 for(let k=0;k<W*H;k++){const v=Math.max(0,Math.min(254.99,((Math.sqrt(o[k])-Math.sqrt(i[k]))/H/1.6+.35)*255)),j=(rg*W*H+k)*2;ch[j]=v;ch[j+1]=(v-Math.floor(v))*255}};
forme(0,x=>x.drawImage(atlas,0,atlas.height*2/3,atlas.width/2,atlas.height/3,0,0,W,H),1.337,[.4,.5]);forme(1,x=>x.drawImage(PX,0,0,W,H),3,[.12,.6]);
gl.activeTexture(gl.TEXTURE6);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,W,H*2,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,ch)}

/* ---------- le lieu : le A, l'allée d'écrans, le prix, puis de nouveau le A ---------- */
/* écran debout : le prix est plus petit pour tenir en entier */
const debout=()=>innerWidth/innerHeight<.8,DEB=debout(),KP=DEB?.74:1;
const PAS=2.35,Z0=3.4,X=1.28,films=ids.map((id,i)=>{const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='auto';v.src=`films/w-${id}.mp4`;const c=i%2?1:-1;return{id,v,x:c*X,z:Z0+PAS*(i+1),a:c*.50,s:[1.43,2.05]}});
const ZP=Z0+PAS*(ids.length+1)+3.6,ZF=ZP+7,TROU=[-.02,1.02];/* le vide du « A », par où l'on passe */
const objets=[{x:0,z:0,a:0,s:[2.74,2.05],g:2,gr:1},...films.map((f,i)=>({...f,f,g:1,gr:i+2})),{x:0,z:ZP,a:0,s:[4.05*KP,1.35*KP],g:3,gr:20},{x:0,z:ZF,a:0,s:[2.74,2.05],g:2,gr:1},{x:0,z:ZF+Z0+PAS,a:0,s:[0,0],g:0,gr:0}];
/* le chemin : [secondes, position, regard] */
const c=[];let t=0;const p=(d,o,r)=>{t+=d;c.push([t,o,r])};
p(0,[-.55,.62,-4.9],[0,1.02,0]);p(2.3,[.1,.78,-3.9],[0,1.0,0]);p(.85,[TROU[0],TROU[1],-.55],[TROU[0],TROU[1],3]);p(.25,[TROU[0],TROU[1],.35],[-.2,1.02,5]);
films.forEach((f,i)=>p(i<1?.85:1.02,[f.x*.12,.98,f.z-2.15],[f.x*.74,1.0,f.z]));
const O0=[-.045*KP,.62*KP];/* le trou du zéro du milieu */
p(1.3,[.12,.86,ZP-4.6],[0,.72,ZP]);p(2.2,[0,.72,ZP-3.7],[0,.7,ZP]);p(.8,[O0[0],O0[1],ZP-.5],[O0[0],O0[1],ZP+3]);p(.25,[O0[0],O0[1],ZP+.35],[O0[0]*.5,.8,ZP+5]);p(1.15,[-.55,.62,ZF-4.9],[0,1.02,ZF]);
const DUREE=t,mel=(a,b,k)=>a+(b-a)*k;
const cam=s=>{s=((s%DUREE)+DUREE)%DUREE;let i=0;while(i<c.length-2&&c[i+1][0]<=s)i++;const A=c[i],B=c[i+1],h=B[0]-A[0],k=(s-A[0])/h,pr=c[i-1]||c[c.length-2],su=c[i+2]||c[1];
 const her=(g,ax)=>{const dz=ax===2?ZF:0,v=(m,z=0)=>m[g][ax]+z;const p0=c[i-1]?v(pr):v(pr,-dz),p3=c[i+2]?v(su):v(su,dz),h0=c[i-1]?A[0]-pr[0]:c[c.length-1][0]-pr[0],h1=c[i+2]?su[0]-B[0]:c[1][0];
  let m0=(v(B)-p0)/(h+h0)*h,m1=(p3-v(A))/(h+h1)*h;if(ax===2){const D=v(B)-v(A),l=2.2*Math.abs(D);m0=Math.min(Math.max(m0,0),l);m1=Math.min(Math.max(m1,0),l);}
  const q=k*k,r=q*k;return(2*r-3*q+1)*v(A)+(r-2*q+k)*m0+(-2*r+3*q)*v(B)+(r-q)*m1};
 return[[0,1,2].map(x=>her(1,x)),[0,1,2].map(x=>her(2,x))]};
const nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

/* les cinq écrans les plus utiles ont une image à jour, chacun garde sa place */
const cases=Array(5).fill(null);let q=1,W=0,H=0;
const taille=()=>{W=toile.clientWidth;H=toile.clientHeight;let K=Math.min(devicePixelRatio||1,2)*q;K=Math.min(K,Math.sqrt(2.3e6/(W*H)));toile.width=Math.round(W*K);toile.height=Math.round(H*K);gl.viewport(0,0,toile.width,toile.height)};
const trace=(s,force)=>{const[o,l]=cam(s),av=nrm(l.map((v,i)=>v-o[i])),dr=nrm(cr([0,1,0],av)),ha=cr(av,dr);const asp=W/H,ty=Math.max(.42,.40/asp),tx=ty*asp;
 const vus=objets.filter(b=>b.g&&b.z>o[2]-.05&&b.z<o[2]+13.5||b.g===1&&b.z>o[2]-1.2&&b.z<o[2]+13).sort((a,b)=>a.z-b.z).slice(0,N).reverse();
 const f=vus.filter(b=>b.f).map(b=>b.f).slice(-5);cases.forEach((x,i)=>{if(x&&!f.includes(x)){x.v.pause();cases[i]=null}});
 for(const x of f){let i=cases.indexOf(x);if(i<0){i=cases.indexOf(null);cases[i]=x;x.neuf=1;if(!force)x.v.play().catch(()=>{})}if(x.v.readyState>1){gl.activeTexture(gl.TEXTURE0+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,x.v);x.neuf=0}}
 const Q=new Float32Array(N*4),S=new Float32Array(N*3);vus.forEach((b,i)=>{const k=b.f?cases.indexOf(b.f):0;Q.set([b.x,b.z,b.a,b.g===1?(k<0||b.f.neuf?0:1+k/10):b.g],i*4);S.set([...b.s,b.gr],i*3)});
 gl.uniform2f(u.uR,toile.width,toile.height);gl.uniform2f(u.uL,tx,ty);gl.uniform1f(u.uT,s+4);gl.uniform1f(u.uN,1.15);gl.uniform3fv(u.uO,o);gl.uniform3fv(u.uX0,dr);gl.uniform3fv(u.uX1,ha);gl.uniform3fv(u.uX2,av);gl.uniform4fv(u['uQ[0]'],Q);gl.uniform3fv(u['uS[0]'],S);gl.drawArrays(gl.TRIANGLES,0,3)};
taille();addEventListener('resize',()=>debout()===DEB?taille():location.reload());window.SALLE={trace,cam,DUREE,films,objets,c,taille};document.body.classList.add('pret');
if(location.hash==='#fixe')return;
let d0=performance.now(),der=0,n=0,lent=0;const boucle=m=>{requestAnimationFrame(boucle);if(document.hidden){der=0;return}if(der){n++;if(m-der>27)lent++;if(n===70){if(lent>32&&q>.4){q*=.78;taille()}n=lent=0}}der=m;trace((m-d0)/1000)};requestAnimationFrame(boucle);
/* plein écran d'une touche ; l'écran ne se met pas en veille pendant qu'on filme */
toile.onclick=()=>{document.documentElement.requestFullscreen?.().catch(()=>{});navigator.wakeLock?.request('screen').catch(()=>{});document.body.classList.add('film')};
})();
