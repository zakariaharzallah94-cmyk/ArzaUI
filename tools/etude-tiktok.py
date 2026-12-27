"""Ce qui change (ou pas) les vues sur TikTok : durée, heure, jour, hashtags, rythme. Vues publiques, sans clé.
python3 tools/etude-tiktok.py <dossier> [compte…]   lit <dossier>/<compte>.tsv, télécharge d'abord la liste des comptes donnés s'ils n'y sont pas
Indice = vues ÷ médiane des 30 vidéos voisines du même compte ; vidéos de moins de 7 jours ou à moins de 0,5 % de j'aime (vues sans doute payées) écartées."""
import datetime as dt, glob, os, random, statistics as st, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
H, Z = sys.argv[1], ZoneInfo('Europe/Paris')
def liste(c):
    f = f'{H}/{c}.tsv'
    if os.path.exists(f) and os.path.getsize(f): return
    r = subprocess.run(['timeout', '55', 'yt-dlp', '--flat-playlist', '--playlist-end', '120', '--no-warnings', '--print', '%(id)s\t%(view_count)s\t%(like_count)s\t%(duration)s\t%(timestamp)s\t%(title).140s', f'https://www.tiktok.com/@{c}'], capture_output=True, text=True)
    open(f, 'w').write(r.stdout)
list(ThreadPoolExecutor(3).map(liste, [c.lstrip('@') for c in sys.argv[2:]]))
R, C = [], 0
for f in sorted(glob.glob(H + '/*.tsv')):
    L = []
    for l in open(f):
        p = l.rstrip('\n').split('\t')
        try: v, k, d, t = int(p[1]), int(p[2]), float(p[3]), int(p[4])
        except (ValueError, IndexError): continue
        if v > 0 and d > 0 and time.time() - t > 7 * 86400: L.append(dict(c=os.path.basename(f)[:-4], v=v, k=k, d=d, t=t, h=dt.datetime.fromtimestamp(t, Z), n=p[5].count('#') if len(p) > 5 else 0))
    if len(L) < 15: continue
    L.sort(key=lambda e: e['t']); C += 1
    for j, e in enumerate(L): e['r'] = e['v'] / max(1, st.median(x['v'] for x in L[max(0, j - 15):j + 16] if x is not e))
    L = [e for e in L if e['k'] >= .005 * e['v']]
    for a, b in zip(L, L[1:]): b['g'] = (b['t'] - a['t']) / 86400
    R += L
print(C, 'comptes,', len(R), 'vidéos gardées')
def table(titre, B):
    print('\n' + titre)
    for n, ok in B:
        S = [e for e in R if ok(e)]
        if len(S) < 25: print(f'  {n:<12}{len(S):>5}  trop peu'); continue
        b = sorted(st.median(random.choices([e['r'] for e in S], k=len(S))) for _ in range(300))
        print(f"  {n:<12}{len(S):>5}  indice médian {st.median(e['r'] for e in S):.2f} [{b[7]:.2f} à {b[292]:.2f}]  réussites (×3) {100 * sum(e['r'] >= 3 for e in S) / len(S):4.1f} %  {len({e['c'] for e in S})} comptes")
entre = lambda k, L: [(f'{a}-{b}', lambda e, a=a, b=b: k(e) is not None and a <= k(e) < b) for a, b in L]
table('Durée (s)', entre(lambda e: e['d'], [(1, 10), (10, 20), (20, 30), (30, 45), (45, 60), (60, 90), (90, 180), (180, 9999)]))
table('Heure de Paris', entre(lambda e: e['h'].hour, [(0, 6), (6, 9), (9, 11), (11, 13), (13, 15), (15, 17), (17, 19), (19, 22), (22, 24)]))
table('Jour', [(j, lambda e, i=i: e['h'].weekday() == i) for i, j in enumerate('lundi mardi mercredi jeudi vendredi samedi dimanche'.split())])
table("Hashtags (dans les 140 premiers signes)", entre(lambda e: e['n'], [(0, 1), (1, 3), (3, 6)]))
table('Jours depuis la vidéo précédente', entre(lambda e: e.get('g'), [(0, .5), (.5, 1.5), (1.5, 4), (4, 10), (10, 999)]))
