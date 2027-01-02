import json,urllib.request,urllib.parse,time,sys,re
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; A='https://recherche-entreprises.api.gouv.fr/search?'
def g(u,n=5):
    for i in range(n):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'carte-3d/1.0'}),timeout=25))
        except Exception as e: err=str(e); time.sleep(1+i)
    return {'results':[],'total_pages':0,'err':err}
B=dict(ca_min=700000,ca_max=2000000,etat_administratif='A',per_page=25)
R=[('couverture',dict(activite_principale='43.91B')),('menuiserie',dict(activite_principale='43.32A'))]
def page(a): time.sleep(.25); m,k,p=a; r=g(A+urllib.parse.urlencode({**B,**k,'page':p})); return m,r
E={}
with T(4) as t:
    P=list(t.map(page,[(m,k,1) for m,k in R])); todo=[(m,k,p) for (m,k),(_,r) in zip(R,P) for p in range(2,r.get('total_pages',0)+1)]
    P+=list(t.map(page,todo))
for m,r in P:
    if r.get('err'): print('raté',m,r['err'])
    for e in r['results']:
        s=e['siege']; f=e.get('finances') or {}
        if not f or s.get('statut_diffusion_etablissement')!='O': continue
        a=max(f); E.setdefault(e['siren'],dict(siren=e['siren'],siret=s['siret'],metier=m,nom=e['nom_raison_sociale'] or e['nom_complet'],ens=[x for x in [s.get('nom_commercial'),e.get('sigle')]+(s.get('liste_enseignes') or []) if x],ville=s['libelle_commune'],cp=s['code_postal'],an=a,ca=f[a].get('ca'),res=f[a].get('resultat_net'),naf=e['activite_principale'],cree=e['date_creation'],nb=e['nombre_etablissements_ouverts']))
import collections; print(len(E),collections.Counter(x['metier'] for x in E.values()),collections.Counter(x['an'] for x in E.values()))
json.dump(list(E.values()),open(D+'/entreprises.json','w'),ensure_ascii=False)
