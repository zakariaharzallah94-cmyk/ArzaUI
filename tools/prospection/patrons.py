import json,urllib.request,time,sys,re
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; ids=[e['siren'] for e in json.load(open(D+'/defauts.json'))[:95]]+[e['siren'] for e in json.load(open(D+'/controle.json')) if e['etat']!='vivant' or e['choix']]
def g(s):
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(f'https://recherche-entreprises.api.gouv.fr/search?q={s}&per_page=1',headers={'User-Agent':'atelier-3d'}),timeout=20))['results']
        except Exception: time.sleep(1.5+i)
    return []
ORD=['président','gérant','directeur général','associé','administrateur']
def noms(r):
    P=[d for d in r.get('dirigeants',[]) if not re.search('commissaire|suppléant',d.get('qualite') or '',re.I)]; h=[d for d in P if d['type_dirigeant']=='personne physique']; k=lambda d:next((i for i,o in enumerate(ORD) if o in (d.get('qualite') or '').lower()),9)
    o=[]
    for d in sorted(h,key=k):
        n=(d.get('prenoms') or '').split(' ')[0].split(',')[0].title(), re.sub(r'\s*\(.*','',d.get('nom') or '').title(), (d.get('qualite') or '').split(' de ')[0]
        if (n[0].replace('-',' '),n[1]) not in [(x[0].replace('-',' '),x[1]) for x in o]: o.append(n)
    return o,[d.get('siren') for d in P if d['type_dirigeant']=='personne morale' and d.get('siren')]
def f(s):
    time.sleep(.3); R=g(s); r=next((x for x in R if x['siren']==s),None)
    if not r: return s,None
    o,m=noms(r); via=None
    if not o and m:
        q=next((x for x in g(m[0]) if x['siren']==m[0]),None)
        if q: o,_=noms(q); via=q['nom_complet']
    fi=r.get('finances') or {}; an=max(fi) if fi else None
    return s,dict(patrons=o[:2],via=via,adresse=r['siege']['adresse'],ville=r['siege']['libelle_commune'],cp=r['siege']['code_postal'],actif=r['etat_administratif'],ca=fi[an]['ca'] if an else None,an=an,cree=r['date_creation'],nom=r['nom_complet'])
t=time.time()
with T(3) as p: O=dict(p.map(f,dict.fromkeys(ids)))
json.dump(O,open(D+'/patrons.json','w'),ensure_ascii=False); print(len(O),round(time.time()-t),'s','ratés',sum(v is None for v in O.values()),'sans patron',sum(not v['patrons'] for v in O.values() if v),'fermées',[k for k,v in O.items() if v and v['actif']!='A'],'via',sum(bool(v['via']) for v in O.values() if v))
