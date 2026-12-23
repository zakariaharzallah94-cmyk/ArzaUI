import json,re,sys,subprocess,unicodedata,time,urllib.parse
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; E=json.load(open(D+'/entreprises.json'))
def cu(u,t=9): 
    r=subprocess.run(['curl','-sL','--compressed','--max-time',str(t),'--max-redirs','4','--max-filesize','3000000','-A','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile','-w','\n@@%{http_code} %{url_effective}',u],capture_output=True).stdout
    b,_,m=r.rpartition(b'\n@@'); c,_,f=m.decode('latin1').partition(' '); return b,c,f
RGE={}
def rge(l):
    q='https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/lines?'+urllib.parse.urlencode(dict(size=1000,select='siret,telephone,email,site_internet',qs='siret:('+' OR '.join(l)+')'))
    b,c,_=cu(q,40)
    try: return json.loads(b)['results']
    except Exception: return []
S=[e['siret'] for e in E]
with T(4) as t:
    for R in t.map(rge,[S[i:i+60] for i in range(0,len(S),60)]):
        for r in R: 
            x=RGE.setdefault(r['siret'],{}); [x.setdefault(k,v) for k,v in r.items() if v]
E=[e for e in E if e['siret'] in RGE and max(e['an'],'0')>='2023']; print(len(E),'RGE récents')
def a(s): return unicodedata.normalize('NFD',s or '').encode('ascii','ignore').decode().lower()
FJ=r'\b(sarl|sas|sasu|eurl|sa|ste|societe|entreprise|ets|etablissements|et|cie|fils|france|holding|groupe|the|la|le|les|de|du|des|d|l)\b'
def cand(e):
    o=[]
    for n in e['ens']+[e['nom']]:
        n=a(re.sub(r'\(.*?\)','',n)); n=re.sub(r"[^a-z0-9 ]",' ',n.replace('&',' et ')); f=n.split(); c=re.sub(FJ,' ',n).split()
        for w in (f,c):
            if w and len(''.join(w))>=5: o+=['-'.join(w),''.join(w)]
    o=list(dict.fromkeys(o))[:6]; return [x+t for x in o for t in('.fr','.com')]
def etat(b,f):
    h=b.decode('utf8','ignore'); l=h.lower(); y=[int(x) for x in re.findall(r'(?:©|&copy;|copyright)[^<]{0,40}?((?:19|20)\d\d)',l)]; txt=re.sub(r'\s+',' ',re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>',' ',h))
    tel=re.findall(r'(?:\+33\s?\(?0?\)?|0)\s?[1-79](?:[\s.\-]?\d\d){4}',txt)+re.findall(r'tel:([+0-9 .]{10,16})',l); g=re.search(r'name=["\']generator["\'][^>]*content=["\']([^"\']+)',h,re.I); jq=re.search(r'jquery[.\-/]?(1\.\d+)',l)
    return dict(url=f,mobile='name="viewport"' in l or "name='viewport'" in l or 'name=viewport' in l,https=f.startswith('https'),annee=max(y) if y else None,gen=g and g.group(1)[:40],jq=jq and jq.group(1),taille=len(h),mots=len(txt.split()),tel=tel[:2],titre=(re.search(r'(?s)<title[^>]*>(.*?)</title>',h,re.I) or [0,''])[1].strip()[:90],flash='.swf' in l,frames='<frameset' in l,txt=txt)
def voir(e):
    r=RGE.get(e['siret'],{}); e['rge']=bool(r); e['tel']=r.get('telephone'); e['mail']=r.get('email'); C=[]
    if r.get('site_internet'): C.append(r['site_internet'])
    m=(r.get('email') or '').split('@')[-1].lower()
    if m and not re.search(r'orange|wanadoo|gmail|free\.|sfr|hotmail|outlook|yahoo|laposte|live\.|neuf|bbox|icloud|aol|club-internet|numericable|msn|nordnet|akeonet',m): C.append(m)
    for i,d in enumerate(C+cand(e)):
        u=d if d.startswith('http') else 'http://'+d; b,c,f=cu(u)
        if c!='200' or len(b)<300: continue
        s=etat(b,f); t=a(s['txt'])+' '+a(s['titre']); v=a(e['ville']); sure=i<len(C)
        if re.search(r'domaine (est )?a vendre|domain (is )?for sale|parked|sedoparking|hugedomains|ce domaine|page par defaut|index of /',t): s['gare']=True
        ok=sure or (len(v)>3 and v.replace('-',' ') in t.replace('-',' ')) or e['cp'] in t or e['siren'] in re.sub(r'\s','',t) or (e['cp'][:2] in re.findall(r'\((\d\d)\)',t) and re.search(r'piscin|paysag|charpent|agencem|menuis|jardin',t))
        if ok and not s.get('gare'): s.pop('txt'); e['site']=s; e['tel']=e['tel'] or (s['tel'] and s['tel'][0]); break
    return e
t0=time.time()
with T(48) as t: R=list(t.map(voir,E))
json.dump(R,open(D+'/sites.json','w'),ensure_ascii=False)
o=[e for e in R if e.get('site')]; print('durée',round(time.time()-t0),'s ; RGE',sum(e['rge'] for e in R),'; site trouvé',len(o),'; pas mobile',sum(not e['site']['mobile'] for e in o),'; sans https',sum(not e['site']['https'] for e in o),'; année<=2019',sum((e['site']['annee'] or 9999)<=2019 for e in o),'; sans site + téléphone',sum(1 for e in R if not e.get('site') and e['tel']))
