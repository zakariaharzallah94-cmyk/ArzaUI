/* L'aura rouge d'ARZA : un seul fond pour toute la page (WebGL, sans bibliothèque).
   1re passe, petite : le champ de lumière qui monte autour des formes (le A, un film, un prix). 2e passe, nette : le bloc, l'eau, les reflets. */
window.Aura = (toile, atlas, opt = {}) => {
  const gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const V = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const BR = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  /* coordonnées : pixels de l'écran, y vers le bas ; uU = pixels par unité */
  const F1 = `precision highp float;uniform vec2 uR,uE;uniform float uT,uU,uKb,uKp,uKa,uV;uniform vec4 uA,uB,uP;uniform vec2 uM;uniform sampler2D uD;
${BR}
const mat2 M=mat2(1.6,1.2,-1.2,1.6);
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*br(p);p=M*p;a*=.5;}return s;}
float tuile(vec2 u,float k){vec2 c=clamp(u,0.,1.),e=(u-c);vec4 v=texture2D(uD,vec2(c.x,(clamp(c.y,.004,.996)+k)*.5));return (v.r+v.a/255.-.35)*1.6;}
float D(vec2 p){float d=9.;
  if(uKa>0.){vec2 u=(p-uA.xy)/uA.zw,c=clamp(u,0.,1.);d=min(d,tuile(u,0.)*uA.w/uU+length((u-c)*uA.zw)/uU+(1.-uKa)*1.2);}
  if(uKp>0.){vec2 u=(p-uP.xy)/uP.zw,c=clamp(u,0.,1.);d=min(d,tuile(u,1.)*uP.w/uU+length((u-c)*uP.zw)/uU+(1.-uKp)*1.2);}
  if(uKb>0.){vec2 q=abs(p-uB.xy-uB.zw*.5)-uB.zw*.5;d=min(d,(length(max(q,0.))+min(max(q.x,q.y),0.))/uU+(1.-uKb)*1.2);}
  return d;}
void main(){
  vec2 p=vec2(gl_FragCoord.x/uR.x,1.-gl_FragCoord.y/uR.y)*uE,q=p/uU;float t=uT;
  vec2 m=(uM-p)/uU;float pm=exp(-dot(m,m)*5.);q+=m*pm*.12;
  float n1=fb(vec2(q.x*1.7,q.y*1.05+t*.34)),n2=fb(vec2(q.x*3.4+n1*1.7+9.,q.y*1.75+t*.78)),n3=fb(vec2(q.x*7.5+n2*2.2,q.y*3.1+t*1.35)+3.);
  float I=0.,W=0.,H=.30+.95*n1;
  for(int i=0;i<7;i++){float s=float(i)/6.;vec2 o=vec2((n2-.5)*.62*s+(n3-.5)*.10*s,s*H)*uU;float d=D(p+o);
    float w=(1.-s)*(1.-s)+.05;I+=w*exp(-max(d,0.)*mix(15.,8.5,s));W+=w;}
  I/=W;float d0=D(p);
  float fil=smoothstep(.30,.72,n2)*.75+smoothstep(.42,.70,n3)*.55,crete=1.-abs(2.*n2-1.);crete=pow(crete,5.);
  float feu=I*(.30+1.55*fil)+I*crete*.9,halo=exp(-max(d0,0.)*2.6)*(.13+.16*n1)+exp(-max(d0,0.)*1.3)*.045*(.6+n1);
  float e=(feu*1.35+halo)*uV;gl_FragColor=vec4(sqrt(clamp(e/3.,0.,1.)),n2,n3,1.);}`;
  const F2 = `precision highp float;uniform vec2 uE;uniform float uK,uT,uU,uH,uKa,uFl,uW;uniform vec4 uA,uF;uniform vec3 uG[5];uniform vec2 uM;uniform sampler2D uC,uX;
${BR}
vec3 teinte(float e){float k=e*e/(e+.16);vec3 c=vec3(.52,.002,.010)*k+vec3(.75,.020,.012)*k*k*.50+vec3(.60,.20,.09)*pow(max(e-1.25,0.),1.6)*.55;return c;}
float tu(vec2 u,vec2 k){return texture2D(uX,(clamp(u,vec2(.002),vec2(.998))+k)/vec2(2.,3.)).r;}
vec3 scene(vec2 p,float net){
  vec2 u=(p-uA.xy)/uA.zw;float e=texture2D(uC,vec2(p.x/uE.x,1.-p.y/uE.y)).r;e=e*e*3.;vec3 c=teinte(e);
  if(uKa>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    float al=tu(u,vec2(0.,2.));if(al>.002){float f=tu(u,vec2(0.,0.)),g=tu(u,vec2(1.,0.)),d=tu(u,vec2(0.,1.)),h=tu(u,vec2(1.,1.));f*=f;g*=g;d*=d;h*=h;
      float cx=clamp((uM.x-uA.x)/uA.z,-.4,1.4),b=.82+.18*sin(uT*1.7)+.10*sin(uT*4.3+1.);
      float eg=texture2D(uC,vec2((uA.x+uA.z*.04)/uE.x,1.-p.y/uE.y)).r,ed=texture2D(uC,vec2((uA.x+uA.z*.96)/uE.x,1.-p.y/uE.y)).r;
      vec3 k=vec3(1.,.040,.028)*(f*2.3*b*uFl)+vec3(1.,.55,.42)*f*f*.55*uFl+vec3(.95,.018,.024)*(g*(.35+2.4*eg)*(1.35-.6*cx)+d*(.25+1.8*ed)*(.55+.7*cx))+vec3(.60,.50,.52)*h*.36*(.72+.4*cx)+vec3(.55,.02,.03)*h*.30;
      k+=teinte(texture2D(uC,vec2((p.x+(u.x-.5)*uA.z*.9)/uE.x,1.-(p.y-uA.w*.25)/uE.y)).r)*.05*(1.-u.y);
      c=mix(c,k,al);}}
  return c;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uE.y*uK-gl_FragCoord.y)/uK;vec3 c;
  float y=p.y-uH;
  if(y<0.||uW<=0.)c=scene(p,1.);
  else{
    float z=uU*.42/(y+uU*.012);vec2 w=vec2((p.x-uE.x*.5)/uU*z,z*1.9);
    float a=br(w*vec2(2.6,2.4)+vec2(uT*.10,-uT*.42)),b=br(w*vec2(6.5,5.2)+vec2(-uT*.22,-uT*.7)+a*2.),g=br(w*vec2(15.,10.)+vec2(uT*.3,-uT*.9));
    vec2 n=vec2(a-.5+(b-.5)*.55,(a-.5)*.8+(b-.5)*.7+(g-.5)*.22)*smoothstep(0.,.05*uU,y+2.);float rond=0.;
    for(int i=0;i<5;i++){float ag=uT-uG[i].z;if(uG[i].z<0.||ag>4.5)continue;vec2 v=(p-uG[i].xy)*vec2(1.,2.9);float r=length(v)/uU,o=ag*.42,x=(r-o)*24.;float am=exp(-x*x*.16)*sin(x*1.35)*exp(-ag*.95)*min(1.,ag*8.);n+=normalize(v+.001)*vec2(1.,.6)*am*.62;rond+=am;}
    float prof=clamp(y/(uE.y-uH+1.),0.,1.);
    vec2 r=vec2(p.x+n.x*uU*(.030+.16*prof),uH-y*(1.05-.12*prof)+n.y*uU*(.05+.34*prof)-1.);r.y=min(r.y,uH-1.);
    vec3 s=scene(r,0.)*.5+scene(r+vec2(uU*.006,-uU*.02)*(1.+6.*prof),0.)*.25+scene(r+vec2(-uU*.008,uU*-.05)*(1.+6.*prof),0.)*.25;
    float fr=mix(.98,.16,smoothstep(0.,.62,prof));c=s*fr+vec3(.0065,.0008,.0014)*(1.-prof*.6)*smoothstep(0.,uU*.16,y);
    c+=teinte(texture2D(uC,vec2(r.x/uE.x,1.-(uH-uU*.06)/uE.y)).r)*pow(max(n.y+.18,0.),2.)*(.5-.42*prof);
    c*=1.-.75*exp(-y/(uU*.012))*smoothstep(uA.x-.03*uU,uA.x+.04*uU,p.x)*(1.-smoothstep(uA.x+uA.z-.04*uU,uA.x+uA.z+.03*uU,p.x))*.6;
    /* au loin, l'eau et l'air se fondent : pas de trait d'un bord à l'autre */
    float cote=smoothstep(.0,.55,max(uA.x-p.x,p.x-uA.x-uA.z)/uU+.04);c=mix(c,scene(p,1.),cote*(1.-smoothstep(0.,uU*.13,y)));if(uW<1.)c=mix(scene(p,1.),c,uW);}
  /* braises */
  for(int k=0;k<2;k++){float s=k==0?74.:118.;vec2 g=vec2(p.x+sin(uT*.5+p.y*.012+float(k))*14.,p.y+uT*(k==0?38.:24.))/s,i=floor(g),f=fract(g)-.5;float h=h2(i+float(k)*31.);if(h>.80){vec2 o=vec2(h2(i+3.),h2(i+7.))-.5;float e=texture2D(uC,vec2(p.x/uE.x,1.-p.y/uE.y)).r,l=length((f-o*.7)*s),v=.5+.5*sin(uT*(2.+h*5.)+h*60.);c+=vec3(1.,.13,.06)*exp(-l*l/(k==0?1.5:.8))*e*2.4*v*(uW>0.?max(step(p.y,uH),1.-uW):1.);}}
  float vi=smoothstep(1.25,.35,length((p-uE*vec2(.5,.45))/uE*vec2(1.,.9)));c*=.55+.45*vi;
  c=c/(1.+c*vec3(.42,.8,.8));c=pow(max(c,0.),vec3(1./2.2));c+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022;gl_FragColor=vec4(c,1.);}`;
  const prog = f => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } gl.attachShader(P, o); } gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); return { P, u: new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(P, k) }) }; };
  const P1 = prog(F1), P2 = prog(F2); if (!P1 || !P2) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = n => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  tex(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, atlas);
  const cible = tex(1), fbo = gl.createFramebuffer(); tex(2);

  /* distance au bord d'une forme (Felzenszwalb), en hauteurs de forme */
  const DW = 192, DH = 144, champ = new Uint8Array(DW * DH * 4).fill(255), marges = [[0, 0], [0, 0]];
  const edt = (f, n, pas, dep, c = 1) => { const d = new Float64Array(n), v = new Int16Array(n), z = new Float64Array(n + 1); let k = 0; z[0] = -1e20; z[1] = 1e20; const g = i => f[dep + i * pas]; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g(q) + q * q * c * c - g(r) - r * r * c * c) / (2 * c * (q - r)); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q * c) k++; d[q] = ((q - v[k]) * c) ** 2 + g(v[k]); } for (let q = 0; q < n; q++) f[dep + q * pas] = d[q]; };
  /* marge : place laissée autour de la forme, en parts de sa largeur et de sa hauteur ; sans elle, le bord du cadre se voit dans la fumée */
  const forme = (rang, dessine, rapport = DW / DH, marge = [0, 0]) => { const [mx, my] = marges[rang] = marge; rapport *= (1 + 2 * mx) / (1 + 2 * my); const c = document.createElement('canvas'); c.width = DW; c.height = DH; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, DW, DH); x.fillStyle = '#fff'; x.scale(1 / (1 + 2 * mx), 1 / (1 + 2 * my)); x.translate(DW * mx, DH * my); dessine(x, DW, DH); const p = x.getImageData(0, 0, DW, DH).data, o = new Float64Array(DW * DH), i = new Float64Array(DW * DH); for (let k = 0; k < o.length; k++) { const a = p[k * 4] / 255; o[k] = a > .5 ? 0 : 1e9; i[k] = a > .5 ? 1e9 : 0; } for (const f of [o, i]) { for (let k = 0; k < DW; k++) edt(f, DH, DW, k); for (let k = 0; k < DH; k++) edt(f, DW, 1, k * DW, rapport * DH / DW); }
    for (let k = 0; k < o.length; k++) { const d = (Math.sqrt(o[k]) - Math.sqrt(i[k])) / DH; const v = Math.max(0, Math.min(254.99, (d / 1.6 + .35) * 255)), j = (rang * DW * DH + k) * 2; champ[j] = v; champ[j + 1] = (v - Math.floor(v)) * 255; }
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, DW, DH * 2, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, champ); };
  const large = (r, [mx, my]) => [r[0] - r[2] * mx, r[1] - r[3] * my, r[2] * (1 + 2 * mx), r[3] * (1 + 2 * my)];

  const e = { A: [0, 0, 1, 1], B: [0, 0, 1, 1], P: [0, 0, 1, 1], kA: 0, kB: 0, kP: 0, U: 400, H: 0, force: 1, fente: 1, eau: 1, souris: [-999, -999] };
  let W = 0, HT = 0, K = 1, w1 = 0, h1 = 0, q = 1, t0 = performance.now(), dernier = 0, vus = 0, lent = 0, rang = 0; const G = Array.from({ length: 5 }, () => [0, 0, -1]);
  const taille = () => { W = toile.clientWidth; HT = toile.clientHeight; K = Math.min(devicePixelRatio || 1, 2) * q; K = Math.min(K, Math.sqrt(2.6e6 / (W * HT))); toile.width = Math.round(W * K); toile.height = Math.round(HT * K); const s = Math.min(.5, Math.sqrt(9.5e4 * q / (W * HT))); w1 = Math.round(W * s); h1 = Math.round(HT * s); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cible); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w1, h1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cible, 0); };
  const temps = () => calme ? 6 : (performance.now() - t0) / 1000 + 6;
  const trace = () => { const t = temps(); let u = P1.u; gl.useProgram(P1.P); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w1, h1);
    gl.uniform2f(u.uR, w1, h1); gl.uniform2f(u.uE, W, HT); gl.uniform1f(u.uT, t); gl.uniform1f(u.uU, e.U); gl.uniform1f(u.uV, e.force); gl.uniform1f(u.uKa, e.kA); gl.uniform1f(u.uKb, e.kB); gl.uniform1f(u.uKp, e.kP); gl.uniform4fv(u.uA, large(e.A, marges[0])); gl.uniform4fv(u.uB, e.B); gl.uniform4fv(u.uP, large(e.P, marges[1])); gl.uniform2fv(u.uM, e.souris); gl.uniform1i(u.uD, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    u = P2.u; gl.useProgram(P2.P); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); gl.uniform2f(u.uE, W, HT); gl.uniform1f(u.uK, K); gl.uniform1f(u.uT, t); gl.uniform1f(u.uU, e.U); gl.uniform1f(u.uH, e.H); gl.uniform1f(u.uKa, e.kA); gl.uniform1f(u.uFl, e.fente); gl.uniform1f(u.uW, e.eau); gl.uniform4fv(u.uA, e.A); gl.uniform3fv(u['uG[0]'], G.flat()); gl.uniform2fv(u.uM, e.souris); gl.uniform1i(u.uX, 0); gl.uniform1i(u.uC, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const boucle = t => { requestAnimationFrame(boucle); if (document.hidden || e.dort) { dernier = 0; return; } opt.avant?.(e, t); if (dernier) { vus++; if (t - dernier > 27) lent++; if (vus === 80) { if (lent > 40 && q > .45) { q *= .72; taille(); } vus = lent = 0; } } dernier = t; trace(); };
  const goutte = (x, y) => { G[rang] = [x, y, temps()]; rang = (rang + 1) % 5; };
  taille(); return { e, taille, trace, forme, goutte, part: () => requestAnimationFrame(boucle) };
};
