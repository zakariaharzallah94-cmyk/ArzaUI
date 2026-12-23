import json,re,subprocess,html
from concurrent.futures import ThreadPoolExecutor as T
R=json.load(open('sites.json'))+json.load(open('2/sites.json')); C=[e for e in R if e.get('site') and e['tel'] and e['an']>='2023']
MORT=r'site en construction|ce domaine a ete enregistre|domain name has been registered|nom de domaine, prestataire|website is unavailable|test page for the nginx|bienvenue sur [\w.-]+\.(fr|com)|erreur redirection|ici prochainement|under construction|coming soon|welcome to nginx|apache2? .{0,20}default|site en maintenance|parking'
import unicodedata
a=lambda s:unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()
def cu(u):
    r=subprocess.run(['curl','-sL','--compressed','--max-time','12','-A','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile','-w','\n@@%{http_code} %{url_effective}',u],capture_output=True).stdout
    b,_,m=r.rpartition(b'\n@@'); c,_,f=m.decode('latin1').partition(' '); h=b.decode('utf8','ignore'); t=re.sub(r'\s+',' ',html.unescape(re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>',' ',h))); return c,f,h,t
def v(e):
    d=re.sub(r'^https?://(www\.)?','',e['site']['url']).split('/')[0]; o=[]
    for p in('https://www.','https://','http://www.','http://'):
        c,f,h,t=cu(p+d); x=a(h[:3000]+' '+t[:4000]); g=re.search(r'(?is)<title[^>]*>(.*?)</title>',h); vivant=c=='200' and not re.search(MORT,x) and len(t.split())>=60
        o.append((p,c,'vivant' if vivant else 'mort',len(t.split())))
        if vivant: e['bon']=f; break
    e['etat']='vivant' if e.get('bon') else 'mort'; e['formes']=o; e['dom']=d; return e
s=lambda e:e['site']['titre'].lower(); S=[e for e in C if re.search(MORT,a(s(e))) or e['site']['mots']<130 or not e['site']['mobile']]
with T(24) as t: S=list(t.map(v,S))
json.dump(S,open('verif.json','w'))
print(len(S),'vérifiés')
for e in sorted(S,key=lambda e:(e['etat'],-e['ca'])): print(e['etat'],'|',e['metier'][:5],'|',e['nom'][:32],'|',e['ville'][:16],e['cp'][:2],'|',round(e['ca']/1e6,2),e['an'],'|',e['tel'],'|',e['dom'],'|',' '.join(f"{c}:{n}" for _,c,_,n in e['formes']))
