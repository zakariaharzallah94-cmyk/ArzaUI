/* se charge après le script de la page : lit window.Film */
{const tous=(s,e=document)=>[...e.querySelectorAll(s)],b=document.querySelector('.bm'),pb=tous('.pas button').map(e=>({e,i:e.firstElementChild,v:+e.dataset.va}));
const ouvre=o=>{document.body.classList.toggle('menu',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Fermer':'Menu'};b.onclick=()=>ouvre(!document.body.classList.contains('menu'));tous('header nav a').forEach(a=>a.addEventListener('click',()=>ouvre(false)));addEventListener('keydown',e=>e.key==='Escape'&&ouvre(false));
pb.forEach(p=>p.e.onclick=()=>Film.va(+p.e.dataset.vers));let av=-1;
const suit=()=>{const cur=Film.etat().cur;if(Math.abs(cur-av)>.05){av=cur;document.body.classList.toggle('finfilm',cur>165);pb.forEach((p,k)=>{const f=k+1<pb.length?pb[k+1].v:Film.FIN;p.i.style.transform=`scaleX(${Math.min(1,Math.max(0,(cur-p.v)/(f-p.v))).toFixed(3)})`})}requestAnimationFrame(suit)};suit()}
