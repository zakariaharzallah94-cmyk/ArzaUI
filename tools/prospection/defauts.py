import json,re,html,sys,time,collections as K
from concurrent.futures import ThreadPoolExecutor as T
import importlib.util as U; from urllib.parse import urljoin,urlparse
D=sys.argv[1]; t0=time.time(); src=open(__file__.replace('defauts','semaine')).read().split('def voir')[0]; exec(src)
C=[e for e in json.load(open(D+'/controle.json')) if e['etat']=='vivant']
def f(e):
    c,u,h,t=cu(('https://' if e['https'] else 'http://')+'www.'+e['dom']); 
    if c!='200': c,u,h,t=cu(('https://' if e['https'] else 'http://')+e['dom'])
    if c!='200': e['q']=None; return e
    l=h.lower(); al=a(l); A=re.findall(r'<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>',h,re.S|re.I); L={urljoin(u,x[0].split('#')[0]) for x in A if not re.match(r'(tel|mailto|javascript|#)',x[0].strip(),re.I)}
    I=[x for x in L if urlparse(x).netloc.replace('www.','')==urlparse(u).netloc.replace('www.','') and not re.search(r'\.(jpe?g|png|webp|pdf|gif)$',x,re.I)]
    ti=re.sub(r'\s+',' ',html.unescape((re.search(r'(?is)<title[^>]*>(.*?)</title>',h) or [0,''])[1])).strip(); de=re.search(r'(?is)<meta[^>]+name=["\']description["\'][^>]*content=["\']([^"\']*)',h) or re.search(r'(?is)<meta[^>]+content=["\']([^"\']*)["\'][^>]*name=["\']description',h)
    y=[int(v) for v in re.findall(r'(?:©|&copy;|copyright)[^<]{0,40}?(20[0-2]\d)',l)]; v=re.search(r'wordpress (\d+\.\d+)',l)
    e['q']=dict(url=u,titre=ti[:120],desc=bool(de and len(de[1].strip())>30),tel='href="tel:' in l or "href='tel:" in l,telvu=bool(re.search(r'0[1-9](?:[ .\-]?\d\d){4}',t)),mots=len(t.split()),form='<form' in l and ('email' in l or 'message' in l),devis='devis' in al,avis=bool(re.search(r'\bavis\b|temoignage',al)),real=bool(re.search(r'realisation|chantier|galerie|portfolio|nos travaux',al)),mentions='mentions' in al,annee=max(y) if y else None,wp=v and v[1],jq=(re.search(r'jquery[/.-](?:min\.js\?ver=)?(1\.\d+)',l) or [0,None])[1],lorem='lorem ipsum' in l,img=len(re.findall('<img',l)),h1=len(re.findall('<h1',l)),lang=(re.search(r'<html[^>]*lang=["\'](\w\w)',l) or [0,None])[1],zoom='user-scalable=no' in l or 'maximum-scale=1' in l,poids=len(h),liens=I[:30],face='facebook.com' in l,ville=a(e['ville']).split('-')[0].split(' ')[0] in al)
    return e
with T(32) as t: C=list(t.map(f,C))
def S(e):
    q=e['q']; s=0
    if not q: return -1
    s+=5*(not e['https'])+4*((q['annee'] or 9999)<=2018)+2*(2019<=(q['annee'] or 9999)<=2021)+2*(not q['tel'])+1.5*(not q['telvu'])+1.5*(not q['desc'])+2*(len(q['titre'])<18 or a(q['titre']).startswith('accueil'))+2*(q['mots']<200)+1.5*(not q['real'])+1.5*(not q['form'])+(not q['avis'])*1+(not q['mentions'])*2+4*q['lorem']+1.5*bool(q['jq'])+(not q['ville'])+(q['h1']!=1)*.5
    return s
for e in C: e['s']=S(e)
C.sort(key=lambda e:-e['s']); json.dump(C,open(D+'/defauts.json','w'),ensure_ascii=False)
print(round(time.time()-t0),'s',len(C),'lus',sum(bool(e['q']) for e in C)); print([round(C[i]['s'],1) for i in (0,20,50,75,100,150,250)])
Q=[e['q'] for e in C if e['q']]; print({k:sum(not q[k] for q in Q) for k in('desc','tel','telvu','form','devis','avis','real','mentions','ville')},'jq',sum(bool(q['jq']) for q in Q),'lorem',sum(q['lorem'] for q in Q))
