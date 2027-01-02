/* photo de profil ARZA : le « A » de laque et son aura, avec le même calcul que le site. node arza-aura.cjs 4 */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const B=path.join(__dirname,'../portfolio-sites/arza');
const page=`<body style="margin:0;background:#000"><canvas id="t" style="width:1080px;height:1080px;display:block"></canvas><script src="/aura.js"></script><script>
const im=new Image();im.src='/img/bloc.webp';im.decode().then(()=>{const w=740,h=w/1.337,x=(1080-w)/2,y=252;
const A=Aura(document.getElementById('t'),im,{});A.forme(0,(c,w,h)=>c.drawImage(im,0,im.height*2/3,im.width/2,im.height/3,0,0,w,h),1.337,[.4,.5]);
Object.assign(A.e,{A:[x,y,w,h],kA:1,U:900,H:y+h*.992,eau:1,force:1.5,fente:1.5,souris:[330,300]});
const T=performance.now.bind(performance);performance.now=()=>T0+ +(new URLSearchParams(location.search).get('t')||0)*1000;const T0=T();A.trace();window.fini=1})</script>`;
(async()=>{const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(page)}r.writeHead(200,{'content-type':u.endsWith('.js')?'text/javascript':'image/webp'});r.end(fs.readFileSync(path.join(B,u)))}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader']}),p=await b.newPage({viewport:{width:1080,height:1080}});p.on('pageerror',e=>console.log(e.message));
for(const t of process.argv.slice(2).length?process.argv.slice(2):['3']){await p.goto(`http://127.0.0.1:${s.address().port}/?t=${t}`);await p.waitForFunction('window.fini');await p.screenshot({path:path.join(process.env.SORTIE||__dirname,`arza-aura-${t}.png`)})}
await b.close();s.close()})()
