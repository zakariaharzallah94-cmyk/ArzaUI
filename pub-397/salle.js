/* La salle vue par la pub : écrans qui brûlent, s'éteignent, tombent dans l'eau. Même moteur que portfolio-sites/salle, en WebGL 2, calculé image par image avec un vrai flou de mouvement. */
window.Salle = async ({ canvas, pages, atlasA, police }) => {
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
const N = 14, NR = 5, V = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const F = `#version 300 es
precision highp float;precision highp sampler2DArray;out vec4 sortie;
uniform vec2 uR,uL;uniform float uT,uG,uC;uniform vec3 uO,uX0,uX1,uX2;uniform vec4 uQ[${N}],uS[${N}],uV[${N}];uniform vec4 uW[${NR}];uniform sampler2DArray tP;uniform sampler2D tH,uA,uD,uP;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
const mat2 M=mat2(1.6,1.2,-1.2,1.6);
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*br(p);p=M*p;a*=.55;}return s*1.1;}
float sm(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec3 teinte(float e){float k=e*e/(e+.16);return vec3(.52,.002,.010)*k+vec3(.75,.020,.012)*k*k*.50+vec3(.60,.20,.09)*pow(max(e-1.25,0.),1.6)*.55;}
float dist(vec2 q,vec2 s,float g){
  if(g<1.5){vec2 b=abs(q-vec2(0.,s.y*.5))-s*.5;return length(max(b,0.))+min(max(b.x,b.y),0.);}
  vec2 mg=g<2.5?vec2(.4,.5):vec2(.12,.6),u=vec2(q.x/s.x+.5,1.-q.y/s.y),c=(u+mg)/(1.+2.*mg),k=clamp(c,.003,.997);vec4 v=texture(uD,vec2(k.x,(k.y+(g<2.5?0.:1.))*.5));
  return (v.r+v.g/255.-.35)*1.6*s.y*(1.+2.*mg.y)+length((c-k)*(1.+2.*mg)*s);}
/* vie : 0 éteint, 1 en feu ; pendant l'allumage la flamme part de l'eau et grimpe */
float feu(vec2 q,vec2 s,float g,float gr,float vie,float fin){
  float d0=dist(q,s,g);if(d0>1.7)return 0.;float t=uT;vec2 z=vec2(q.x,-q.y)*.52+gr*7.3;
  float n1=fb(vec2(z.x*1.7,z.y*1.05+t*.40)),n2=fb(vec2(z.x*3.4+n1*1.7+9.,z.y*1.75+t*.92)),n3=fin>.5?fb(vec2(z.x*7.5+n2*2.2,z.y*3.1+t*1.6)+3.):.5;
  float I=0.,W=0.,H=(.30+.95*n1)*mix(.35,1.,vie);for(int i=0;i<5;i++){float k=float(i)/4.;float d=dist(q-vec2((n2-.5)*.62*k+(n3-.5)*.1*k,k*H)*1.6,s,g)*.52;float w=(1.-k)*(1.-k)+.05;I+=w*exp(-max(d,0.)*mix(15.,8.5,k));W+=w;}I/=W;
  float fil=sm(.30,.72,n2)*.75+sm(.42,.70,n3)*.55,cr=pow(1.-abs(2.*n2-1.),5.);float d=max(d0,0.)*.52;
  float monte=vie>.999?1.:sm(-.25,.25,vie*(s.y+1.3)-q.y+(n1-.5)*.9);
  return ((I*(.30+1.55*fil)+I*cr*.9)*1.35+exp(-d*2.6)*(.13+.16*n1)+exp(-d*1.3)*.045)*(1.-sm(.9,1.7,d0))*mix(1.,sm(0.,.75,q.y),sm(0.,.30,abs(q.x)-s.x*.5))*monte*min(vie*3.,1.);}
float tu(vec2 u,vec2 k){return texture(uA,(clamp(u,vec2(.002),vec2(.998))+k)/vec2(2.,3.)).r;}
vec3 voir(vec3 o,vec3 d,vec3 c,float fin){
  for(int i=0;i<${N};i++){vec4 Q=uQ[i],S=uS[i],L=uV[i];float g=Q.w;if(g<.5)continue;
    vec3 r=vec3(cos(Q.z),0.,sin(Q.z)),ar=vec3(-sin(Q.z),0.,cos(Q.z)),up=vec3(0.,cos(L.x),0.)+ar*sin(L.x),n=cross(r,up),ce=vec3(Q.x,L.w,Q.y);float dn=dot(d,n);if(abs(dn)<.0006)continue;float t=dot(ce-o,n)/dn;if(t<.03)continue;
    vec3 p=o+d*t;if(p.y<-.001)continue;vec2 q=vec2(dot(p-ce,r),dot(p-ce,up)),s=S.xy;if(abs(q.x)>s.x*.5+1.8||q.y>s.y+2.6||q.y<0.)continue;
    float loin=exp(-t*t*.0024),proche=sm(.05,.7,t);vec2 u=vec2(q.x/s.x+.5,1.-q.y/s.y);
    if(L.y>.002)c+=teinte(feu(q,s,g,S.z,L.y,fin))*loin*proche*proche;
    if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;
    vec2 b=min(u,1.-u)*s;float bo=sm(0.,.006+t*.0012,min(b.x,b.y));
    if(g<1.5){float lod=log2(max(t*uL.x*2./uR.x/s.x*716.,1.))+(fin>.5?-.35:1.2);vec3 m;if(S.w<-.5)m=textureLod(tH,u,lod+.48).rgb;else{vec3 vif=textureLod(tP,vec3(u,S.w),lod).rgb,mo=textureLod(tP,vec3(u,16.),lod).rgb;m=mix(mo,vif,L.z);}
      m*=m;m*=(1.55+max(0.,L.z-1.)*2.)*(.25+.75*loin);m+=vec3(.5,.02,.02)*exp(-min(b.x,b.y)*26.)*(.42+L.y)*.5;c=mix(c,m,bo);}
    else if(g<2.5){float al=tu(u,vec2(0.,2.));if(al<.004)continue;float f=tu(u,vec2(0.)),a=tu(u,vec2(1.,0.)),b2=tu(u,vec2(0.,1.)),h=tu(u,vec2(1.,1.));f*=f;a*=a;b2*=b2;h*=h;
      c=mix(c,(vec3(1.,.04,.028)*f*2.6+vec3(1.,.55,.42)*f*f*.6+vec3(.95,.018,.024)*(a*1.3+b2*1.1)+vec3(.60,.50,.52)*h*.34+vec3(.55,.02,.03)*h*.3)*loin,al*sqrt(proche));}
    else{float al=texture(uP,u).r;c=mix(c,vec3(.93,.90,.88)*(1.15+.6*u.y)*L.z,al*proche*proche);}
  }return c;}
void main(){
  vec2 s=(gl_FragCoord.xy/uR*2.-1.)*uL;vec3 d=normalize(uX0*s.x+uX1*s.y+uX2),c=vec3(.012,.0009,.0016)*exp(-abs(d.y)*9.);
  if(d.y<-.0008){float t=-uO.y/d.y;vec2 w=uO.xz+d.xz*t;float l=exp(-t*.055);
    float a=br(w*vec2(1.5,1.9)+vec2(uT*.12,-uT*.35)),b=br(w*vec2(4.1,4.6)+vec2(-uT*.25,-uT*.6)+a*2.),g=br(w*vec2(11.,9.)+vec2(uT*.3,-uT*.8));
    vec3 n=vec3((a-.5)*.075+(b-.5)*.052+(g-.5)*.02*l,1.,(a-.5)*.11+(b-.5)*.09+(g-.5)*.035*l);n.xz*=uC;
    /* ronds dans l'eau : là où un écran tombe, là où une goutte tombe */
    for(int i=0;i<${NR};i++){vec4 z=uW[i];if(z.w<=0.||z.z<0.)continue;vec2 e=w-z.xy;float ra=length(e)+.001,f=z.z*1.9,x=ra-f;n.xz+=e/ra*z.w*sin(x*13.)*exp(-x*x*3.2)*exp(-z.z*1.25)/(1.+ra*.35);}
    n=normalize(n);vec3 r=reflect(d,n);r.y=max(r.y,.002);
    float fr=.10+.80*pow(1.-max(dot(-d,n),0.),3.2);c=voir(vec3(w.x,.001,w.y),normalize(r),vec3(.010,.0008,.0014),0.)*fr;}
  c=voir(uO,d,c,1.);
  for(int k=0;k<2;k++){float s0=k==0?.11:.17;vec2 e=vec2(s.x+uX2.x*1.2,s.y-uT*(k==0?.06:.04))/s0,i=floor(e),f=fract(e)-.5;float h=h2(i+float(k)*31.);if(h>.86){vec2 o=vec2(h2(i+3.),h2(i+7.))-.5;float l=length((f-o*.7)*s0),v=.5+.5*sin(uT*(2.+h*5.)+h*60.);c+=vec3(1.,.13,.06)*exp(-l*l*(k==0?1.3e5:2.4e5))*v*.5;}}
  sortie=vec4(c*uG,1.);}`;
/* fin de chaîne : moyenne des sous-images, halo, courbe, grain */
const F2 = `#version 300 es
precision highp float;out vec4 sortie;uniform vec2 uR;uniform float uT,uN;uniform sampler2D tS;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=gl_FragCoord.xy/uR;vec3 c=textureLod(tS,u,0.).rgb,b=textureLod(tS,u,4.).rgb*.5+textureLod(tS,u,5.5).rgb*.35+textureLod(tS,u,6.8).rgb*.25;c=(c+max(b-vec3(.06),0.)*.16)*uN;vec2 q=u-.5;float r=length(q*vec2(1.,.9));c*=.5+.5*(1.-smoothstep(.25,.85,r));
  c=c/(1.+c*vec3(.42,.62,.62));c=pow(max(c,0.),vec3(1./2.2));c+=(h2(gl_FragCoord.xy+fract(uT*7.13)*91.)-.5)*.02;sortie=vec4(c,1.);}`;
const prog = f => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); return [P, new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(P, k) })]; };
const [P1, u] = prog(F), [P2, v] = prog(F2); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
const L = canvas.width, H = canvas.height, tex = (n, c = gl.TEXTURE_2D, mip = false) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(c, x); gl.texParameteri(c, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(c, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(c, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(c, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return x; };
tex(0, gl.TEXTURE_2D_ARRAY, true); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, 716, 1026, 17); pages.forEach((q, i) => { const c = new OffscreenCanvas(716, 1026); c.getContext('2d').drawImage(q, 0, 0, 716, 1026); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 716, 1026, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
tex(1, gl.TEXTURE_2D, true); tex(2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, atlasA);
/* le prix, et la distance à son bord comme à celui du « A » */
await document.fonts.load(`900 200px ${police}`, '1 000 €');
const PX = document.createElement('canvas'); PX.width = 1536; PX.height = 512; { const x = PX.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1536, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; const T = '1\u00a0000\u00a0€'; x.font = `900 100px ${police}`; const m = x.measureText(T), f = Math.min(1500 / m.width * 100, 512 / m.actualBoundingBoxAscent * 98.5); x.font = `900 ${f}px ${police}`; x.fillText(T, 768, 508); }
tex(4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, PX);
{ const W = 192, h = 144, ch = new Uint8Array(W * h * 4), edt = (f, n, pas, dep, c = 1) => { const d = new Float64Array(n), w = new Int16Array(n), z = new Float64Array(n + 1); let k = 0; z[0] = -1e20; z[1] = 1e20; const g = i => f[dep + i * pas]; for (let q = 1; q < n; q++) { let s; do { const r = w[k]; s = (g(q) + q * q * c * c - g(r) - r * r * c * c) / (2 * c * (q - r)); } while (s <= z[k] && --k > -1); k++; w[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q * c) k++; d[q] = ((q - w[k]) * c) ** 2 + g(w[k]); } for (let q = 0; q < n; q++) f[dep + q * pas] = d[q]; };
  const forme = (rg, des, rap, [mx, my]) => { const c = document.createElement('canvas'); c.width = W; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, W, h); x.scale(1 / (1 + 2 * mx), 1 / (1 + 2 * my)); x.translate(W * mx, h * my); des(x); rap *= (1 + 2 * mx) / (1 + 2 * my); const p = x.getImageData(0, 0, W, h).data, o = new Float64Array(W * h), i = new Float64Array(W * h); for (let k = 0; k < W * h; k++) { const a = p[k * 4] > 127; o[k] = a ? 0 : 1e9; i[k] = a ? 1e9 : 0; } for (const f of [o, i]) { for (let k = 0; k < W; k++) edt(f, h, W, k); for (let k = 0; k < h; k++) edt(f, W, 1, k * W, rap * h / W); }
    for (let k = 0; k < W * h; k++) { const q = Math.max(0, Math.min(254.99, ((Math.sqrt(o[k]) - Math.sqrt(i[k])) / h / 1.6 + .35) * 255)), j = (rg * W * h + k) * 2; ch[j] = q; ch[j + 1] = (q - Math.floor(q)) * 255; } };
  forme(0, x => x.drawImage(atlasA, 0, atlasA.height * 2 / 3, atlasA.width / 2, atlasA.height / 3, 0, 0, W, h), 1.337, [.4, .5]); forme(1, x => x.drawImage(PX, 0, 0, W, h), 3, [.12, .6]);
  tex(3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, W, h * 2, 0, gl.RG, gl.UNSIGNED_BYTE, ch); }
const S = tex(5, gl.TEXTURE_2D, true); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, L, H); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S, 0);
gl.useProgram(P1); ['tP', 'tH', 'uA', 'uD', 'uP'].forEach((k, i) => gl.uniform1i(u[k], i)); gl.useProgram(P2); gl.uniform1i(v.tS, 5); gl.viewport(0, 0, L, H);
const nr = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], LX = .40, LY = LX * H / L;
const repere = ({ o, l, roulis = 0 }) => { const av = nr(l.map((x, i) => x - o[i])); let dr = nr(cr([0, 1, 0], av)), ha = cr(av, dr); const c = Math.cos(roulis), s = Math.sin(roulis), d2 = dr.map((x, i) => x * c + ha[i] * s); ha = ha.map((x, i) => x * c - dr[i] * s); return { o, av, dr: d2, ha }; };
return {
  /* point du monde → pixel de l'image (y vers le bas), et profondeur */
  projette(cam, p) { const k = repere(cam), e = p.map((x, i) => x - k.o[i]), z = e[0] * k.av[0] + e[1] * k.av[1] + e[2] * k.av[2], f = a => (e[0] * a[0] + e[1] * a[1] + e[2] * a[2]) / z; return [(f(k.dr) / LX + 1) * L / 2, (1 - f(k.ha) / LY) * H / 2, z]; },
  hero(c) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); },
  /* etat(t) → { cam, objets, ronds, lumiere } ; t et t+pose sont moyennés sur n sous-images */
  rends(etat, t, pose, n) {
    gl.useProgram(P1); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = 0; i < n; i++) { const x = t + pose * (n > 1 ? (i + .5) / n - .5 : 0), e = etat(x), k = repere(e.cam), dedans = b => { const q = [b.x - k.o[0], 1 - k.o[1], b.z - k.o[2]], z = q[0] * k.av[0] + q[1] * k.av[1] + q[2] * k.av[2], h = q[0] * k.dr[0] + q[2] * k.dr[2]; return z > -1.6 && z < 34 && Math.abs(h) < Math.max(z, 0) * LX + 2.6 + b.s[0] * .5; };
      const O = e.objets.filter(b => b.g && dedans(b)).map(b => [b, (b.x - k.o[0]) * k.av[0] + (b.z - k.o[2]) * k.av[2]]).sort((a, b) => a[1] - b[1]).slice(0, N).reverse().map(b => b[0]), Q = new Float32Array(N * 4), Z = new Float32Array(N * 4), Y = new Float32Array(N * 4), W = new Float32Array(NR * 4);
      O.forEach((b, j) => { Q.set([b.x, b.z, b.a || 0, b.g], j * 4); Z.set([b.s[0], b.s[1], b.gr, b.tex ?? 0], j * 4); Y.set([b.chute || 0, b.vie ?? 1, b.lum ?? 1, b.y || 0], j * 4); }); (e.ronds || []).slice(0, NR).forEach((r, j) => W.set(r, j * 4));
      gl.uniform2f(u.uR, L, H); gl.uniform2f(u.uL, LX, LY); gl.uniform1f(u.uT, x + 4); gl.uniform1f(u.uG, 1 / n); gl.uniform1f(u.uC, e.calme ?? 1); gl.uniform3fv(u.uO, k.o); gl.uniform3fv(u.uX0, k.dr); gl.uniform3fv(u.uX1, k.ha); gl.uniform3fv(u.uX2, k.av); gl.uniform4fv(u['uQ[0]'], Q); gl.uniform4fv(u['uS[0]'], Z); gl.uniform4fv(u['uV[0]'], Y); gl.uniform4fv(u['uW[0]'], W); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE5); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(P2); gl.uniform2f(v.uR, L, H); gl.uniform1f(v.uT, t); gl.uniform1f(v.uN, 1.15); gl.drawArrays(gl.TRIANGLES, 0, 3); },
};
};
