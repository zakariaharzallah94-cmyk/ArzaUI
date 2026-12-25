# Fichiers à envoyer pour le portfolio : python3 envoi.py [site…] -> liste {as, path} des fichiers vraiment utilisés, poids, et fichiers cités mais absents
import os, re, sys, json
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = 'lormeau vauquelot trattoria lagrive piscine lunettes cape altana chocolatier horloger'.split(); V = sys.argv[1:] or ['portfolio', 'commun'] + S; L = []
def ajoute(d, a, tout):
    t = ''.join(open(f'{d}/{f}', encoding='utf8').read() for f in os.listdir(d) if f.endswith(('.html', '.js', '.css')))
    for b, _, F in os.walk(d):
        for f in sorted(F):
            p = f'{b}/{f}'; q = os.path.relpath(p, d); n = os.path.splitext(f)[0]
            if f.startswith('.') or os.path.islink(p): continue
            if tout or q == 'index.html' or q.startswith('film/') or f in t or re.search(r'[`\'"/]' + re.escape(n.split('-')[0]), t) or re.search(r'/' + re.escape(re.sub(r'\d+$', '', n)) + r'\$\{', t): L.append((f'{a}{q}', p))
            else: print('inutilisé', q, file=sys.stderr)
    for u in set(re.findall(r'(?:src|href|poster)="([^"#:$]+\.\w+)"', t)):
        if not os.path.exists(f'{d}/{u}'): print('ABSENT', a + u, file=sys.stderr)
for v in V:
    if v == 'portfolio': ajoute(f'{R}/portfolio', '', False)
    else: ajoute(f'{R}/{v}', f'sites/{v}/', v == 'commun')
print(json.dumps([{'as': a, 'path': p} for a, p in L], ensure_ascii=False)); print(len(L), 'fichiers', round(sum(os.path.getsize(p) for _, p in L) / 1048576, 1), 'Mio', file=sys.stderr)
