"""Vidéos TikTok qui dépassent la moyenne de leur propre compte (idée « /outliers », sans clé ni compte à connecter ; vues publiques seulement).
python3 tools/pepites.py <compte…> [n=60] [min=3] [depuis=AAAAMM]   n : dernières vidéos lues ; min : fois la médiane du compte
Une vidéo n'est retenue que si elle a ≥ 1 % de j'aime (en dessous, les vues sont sans doute payées). Pour voir une vidéo : tools/regarder-video.py <lien> <dossier>"""
import json, statistics, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
A = [a.lstrip('@') for a in sys.argv[1:] if '=' not in a]; O = dict(a.split('=') for a in sys.argv[1:] if '=' in a); n, seuil, depuis = int(O.get('n', 60)), float(O.get('min', 3)), O.get('depuis', '')
def lire(c):
    try: return c, [e for e in json.loads(subprocess.run(['yt-dlp', '--flat-playlist', '--playlist-end', str(n), '-J', '--no-warnings', f'https://www.tiktok.com/@{c}'], capture_output=True, text=True, timeout=55).stdout)['entries'] if e.get('view_count')]
    except Exception: return c, []
for c, L in ThreadPoolExecutor(3).map(lire, A):
    if len(L) < 5: print(f'\n== {c} : illisible ou trop peu de vidéos ({len(L)})'); continue
    vieux = [e for e in L if time.time() - e['timestamp'] > 3 * 86400] or L; m = statistics.median(e['view_count'] for e in vieux)
    P = sorted((e for e in L if e['view_count'] >= seuil * m and (e.get('like_count') or 0) >= .01 * e['view_count'] and time.strftime('%Y%m', time.gmtime(e['timestamp'])) >= depuis), key=lambda e: -e['view_count'])
    print(f"\n== {c} : {len(L)} vidéos, médiane {m:.0f} vues, {len(P)} pépites")
    for e in P[:8]: print(f"  ×{e['view_count'] / m:<5.0f} {e['view_count']:>8} vues  {100 * (e.get('like_count') or 0) / e['view_count']:4.1f} % j'aime  {e.get('duration') or 0:>3} s  {time.strftime('%d/%m/%y', time.gmtime(e['timestamp']))}  {e['id']}  {(e.get('title') or '').replace(chr(10), ' ')[:90]}")
