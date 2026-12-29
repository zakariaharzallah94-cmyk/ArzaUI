import json,re,sys,subprocess,unicodedata,time,threading,requests
from concurrent.futures import ThreadPoolExecutor as T
D=sys.argv[1]; Q={e['siren']:e for e in json.load(open(D+'/controle.json'))}; PA=json.load(open(D+'/patrons.json'))
S=sys.argv[2:] or [s for s,e in Q.items() if e['etat']!='vivant' and s in PA]
no=lambda t:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFKD',re.sub(r"['-]",' ',t.lower()).replace('.','')).encode('ascii','ignore').decode())
BAN=set('sarl sas eurl entreprise societe et de du des la le les cie compagnie couverture couvertures menuiserie menuiseries zinguerie habitat france fermetures fenetres services construction bois agencement amenagement batiment pose securite maison'.split())
def var(s):
    e=Q[s]; M=['couverture','toiture','zinguerie','charpente'] if e['metier'].startswith('c') else ['menuiserie','menuiseries','fermetures','habitat']; b=no(e['nom']).split(); o={j.join(b[:i]) for i in(1,2,3,9) for j in('','-')}
    for w in [w for w in b if w not in BAN and len(w)>2]+[no(x[1]).split()[-1] for x in PA[s]['patrons'] if no(x[1])]:
        o|={a+j+z for m in M+['sarl','ets','entreprise'] for a,z in((w,m),(m,w)) for j in('','-')}|({w} if len(w)>5 else set())
    return [(s,d+t) for d in o if len(d)>4 for t in('.fr','.com') if d+t!=e['dom']]
loc=threading.local()
def dns(a):
    s=loc.__dict__.setdefault('s',requests.Session())
    for _ in range(3):
        try: return bool(s.get('https://dns.google/resolve',params=dict(name=a[1],type='A'),timeout=6).json().get('Answer'))
        except Exception: time.sleep(.3)
    return True
def voir(a):
    s,d=a; e=Q[s]; b,_,c=subprocess.run(['curl','-sL','--compressed','--connect-timeout','3','--max-time','7','-A','Mozilla/5.0','-w','\n@@%{http_code} %{url_effective}','http://'+d],capture_output=True).stdout.decode('utf8','ignore').rpartition('\n@@')
    if c.startswith('200') and len(b)>1500:
        n=re.sub(r'\D','',b); t=re.sub(r'\D','',e['tel'])[-9:]
        if t in n or s in n: return e['nom'],c
J=[j for s in S for j in var(s)]
with T(32) as p: J=[j for j,o in zip(J,p.map(dns,J)) if o]; R={r for r in p.map(voir,J) if r}
json.dump(sorted(R),open(D+'/autre-adresse.json','w'),ensure_ascii=False); print(len(S),'entreprises,',len(J),'adresses existantes,',len(R),'sites retrouvés')
