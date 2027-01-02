import json,re,subprocess,html,sys,unicodedata,time
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; t0=time.time()
R=json.load(open(D+'/sites.json')); X={re.sub(r'\D','',c['tel']):c for c in json.load(open(D+'/choix.json'))}
MORT=r'site en construction|en cours de construction|ce domaine a ete enregistre|domain name has been registered|nom de domaine, prestataire|website is unavailable|test page for the nginx|bienvenue sur [\w.-]+\.(fr|com)\b|erreur redirection|ici prochainement|under construction|coming soon|welcome to nginx|apache2? .{0,20}default|site en maintenance|parking|domaine est a vendre|domain is for sale|domain (is )?parked|index of /|compte suspendu|account (has been )?suspended'
FAI='gmail|orange|wanadoo|free|sfr|hotmail|outlook|yahoo|laposte|live|icloud|bbox|neuf|aol|numericable|club-internet|cegetel|msn|nordnet|me|aliceadsl|9online|akeonet|ozone|wibox|k-net|tiscali|dbmail'
a=lambda s:unicodedata.normalize('NFD',s or '').encode('ascii','ignore').decode().lower()
def cu(u):
    r=subprocess.run(['curl','-sL','--compressed','--max-time','10','--max-redirs','5','--max-filesize','4000000','-A','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile','-w','\n@@%{http_code} %{url_effective}',u],capture_output=True).stdout
    b,_,m=r.rpartition(b'\n@@'); c,_,f=m.decode('latin1').partition(' '); h=b.decode('utf8','ignore'); t=re.sub(r'\s+',' ',html.unescape(re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>',' ',h))); return c,f,h,t
def voir(e):
    m=(e.get('mail') or '').split('@')[-1].lower().strip(); d=re.sub(r'^https?://(www\.)?','',(e.get('site') or {}).get('url','')).split('/')[0]
    if not d and '.' in m and not re.match(rf'({FAI})\.',m): d=m
    e['dom']=d; e['etat']='aucun'; e['formes']=[]
    if not d: return e
    e['etat']='mort'
    for p in ('https://www.','https://','http://www.','http://'):
        c,f,h,t=cu(p+d); x=a(h[:3000]+' '+t[:4000]); n=len(t.split()); M=re.search(MORT,x); ok=c=='200' and not (M and n<220) and (n>=60 or len(h)>20000)
        e['formes'].append((c,n,M and M.group(0)[:30]))
        if ok:
            l=h.lower(); y=[int(v) for v in re.findall(r'(?:©|&copy;|copyright)[^<]{0,40}?(20[0-2]\d)',l)]
            e.update(etat='vivant',https=f.startswith('https'),mobile=bool(re.search(r'name=.?viewport',l)),annee=max(y) if y else None,n=n,final=re.sub(r'^https?://(www\.)?','',f).split('/')[0]); break
    return e
C=[e for e in R if e.get('tel') and e['an']>='2023']
with T(32) as t: C=list(t.map(voir,C))
for e in C: e['choix']=X.get(re.sub(r'\D','',e['tel']),{}).get('pourquoi')
vus={re.sub(r'\D','',e['tel']) for e in C}; print('choix hors liste :',[c['nom'] for k,c in X.items() if k not in vus])
json.dump(C,open(D+'/controle.json','w'),ensure_ascii=False)
import collections as K
print(len(C),'contrôlés en',round(time.time()-t0),'s',K.Counter(e['etat'] for e in C)); V=[e for e in C if e['etat']=='vivant']
print('vivants : pas https',sum(not e['https'] for e in V),'pas mobile',sum(not e['mobile'] for e in V),'année<=2019',sum((e['annee'] or 9999)<=2019 for e in V))
print(K.Counter((e['formes'][-1][0],e['formes'][-1][2]) for e in C if e['etat']=='mort').most_common(14))
