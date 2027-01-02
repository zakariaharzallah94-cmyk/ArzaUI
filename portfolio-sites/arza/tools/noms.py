"""Une police par nom de site, réduite aux lettres de ce nom (Google Fonts, licence OFL) → polices/noms/<dossier>.woff2 + noms.css. Aucun appel à Google depuis la page."""
import os, re, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
ICI = os.path.dirname(os.path.abspath(__file__)) + '/../'; UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36'}
N = {'lormeau': ('Sofia+Sans+Condensed:wght@800', 'Lormeau'), 'restaurant': ('Caprasimo', 'Quattro Piatti'), 'electricien': ('Anybody:wght@800', 'Delombre'), 'altana': ('Tenor+Sans', 'Altana'), 'lagrive': ('Mona+Sans:wght@700', 'Lagrive'), 'bains': ('Handjet:wght@600', 'Cressane'),
     'chocolatier': ('Rozha+One', 'Vesprée'), 'verre': ('Anybody:wdth,wght@87.5,640', 'Onze Cents'), 'boxe': ('Passion+One:wght@700', 'Salle Bastide'), 'piscine': ('Philosopher:wght@700', 'Aiguevive'), 'vauquelot': ('Besley:wght@500', 'Vauquelot'), 'cape': ('Josefin+Sans:wght@400', 'Roncière'),
     'parfum': ('Viaoda+Libre', 'Sillane'), 'lunettes': ('Hepta+Slab:wght@600', 'Cillard'), 'horloger': ('Federo', 'Tierce')}
lis = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()
def un(k):
    f, t = N[k]; c = lis(f'https://fonts.googleapis.com/css2?family={f}&text={urllib.parse.quote("".join(sorted(set(t))))}').decode(); u = re.findall(r'url\((https://[^)]+)\)', c); d = lis(u[0]); open(f'{ICI}polices/noms/{k}.woff2', 'wb').write(d); return k, len(u), len(d)
os.makedirs(ICI + 'polices/noms', exist_ok=True)
with ThreadPoolExecutor(6) as p: R = list(p.map(un, N))
print(R, sum(r[2] for r in R)); open(ICI + 'polices/noms/noms.css', 'w').write(''.join(f"@font-face{{font-family:n-{k};src:url({k}.woff2) format('woff2');font-display:swap}}\n" for k in N))
