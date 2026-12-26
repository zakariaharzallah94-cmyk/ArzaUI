import sys,json,re,subprocess,urllib.parse,collections,unicodedata,html
from concurrent.futures import ThreadPoolExecutor as T
S=[e for p in sys.argv[1:] for e in json.load(open(p)) if e['metier'] in('menuiserie','couverture','charpente')]
E={e['siret']:e for e in S}; L=list(E)
def cu(u,t):
    r=subprocess.run(['curl','-sL','--compressed','--max-time',str(t),'-A','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile','-w','\n@@%{http_code} %{exitcode}',u],capture_output=True).stdout
    b,_,m=r.rpartition(b'\n@@'); c,_,x=m.decode('latin1').partition(' '); return b,c,x
def rge(l):
    q='https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/lines?'+urllib.parse.urlencode(dict(size=1000,select='siret,site_internet',qs='siret:('+' OR '.join(l)+')'))
    b,c,_=cu(q,25)
    try:return json.loads(b)['results']
    except Exception:return []
D={}
with T(4) as t:
    for R in t.map(rge,[L[i:i+60] for i in range(0,len(L),60)]):
        for r in R:
            if r.get('site_internet'): D.setdefault(r['siret'],r['site_internet'])
MORT=r'site en construction|ce domaine a ete enregistre|domain name has been registered|nom de domaine, prestataire|website is unavailable|test page for the nginx|erreur redirection|ici prochainement|under construction|coming soon|welcome to nginx|site en maintenance|parking|domaine est a vendre|domain is for sale|account suspended|compte suspendu|site not found|site introuvable'
a=lambda s:unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()
def etat(k):
    d=re.sub(r'^https?://(www\.)?','',D[k].strip().lower()).split('/')[0].split('?')[0]
    if not re.fullmatch(r'[a-z0-9.-]+\.[a-z]{2,}',d): return k,d,'adresse illisible',''
    if re.search(r'facebook|instagram|google|pagesjaunes|linkedin',d): return k,d,'réseau social',''
    V=[]
    for p in('https://www.','https://','http://www.','http://'):
        b,c,x=cu(p+d,7); h=b.decode('utf8','ignore'); t=a(re.sub(r'\s+',' ',html.unescape(re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>',' ',h))))
        if c=='200' and re.search(MORT,(a(h[:3000])+' '+t[:3000])): V.append('page d attente'); continue
        if c=='200': return k,d,'vivant',''
        if c in('403','429','503','401','202','406'): return k,d,'refuse les robots',c
        V.append(c+'/'+x)
    return k,d,'page d attente' if 'page d attente' in V else 'ne s ouvre pas',' '.join(V)
with T(28) as t: R=list(t.map(etat,D))
print('artisans',len(L),'| site déclaré',len(D),'|',collections.Counter(r[2] for r in R))
print('pannes',collections.Counter(r[3] for r in R if r[2]=='ne s ouvre pas').most_common(8))
