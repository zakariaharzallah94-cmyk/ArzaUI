# Atlas du mobilier (plaques, panneaux, affiches, arrêts, plan du quartier) + grillage + export des voitures. python tools/mobilier_atlas.py <dossier des voitures>
import json, os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/'); O = json.load(open(D + 'data/mobilier-places.json')); A = 2048; S = 4; rng = np.random.RandomState(3)
LS = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'; BB = '/usr/local/share/fonts/arza/BebasNeue-400.ttf'; IN = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
at = Image.new('RGB', (A, A), (255, 255, 255)); C = {}; cur = [0, 64, 0]
def ranger(im, nom, l, h):
    if cur[0] + l > A: cur[0] = 0; cur[1] += cur[2] + 2; cur[2] = 0
    x, y = cur[0], cur[1]; at.paste(im.convert('RGB').resize((l, h), Image.LANCZOS), (x, y)); C[nom] = [x, y, l, h]; cur[0] += l + 2; cur[2] = max(cur[2], h); assert y + h <= A, nom
def toile(l, h, c): im = Image.new('RGB', (l * S, h * S), c); return im, ImageDraw.Draw(im)
def texte(d, cx, cy, t, f, taille, c, lmax=1e9):
    while True:
        F = ImageFont.truetype(f, int(taille)); b = d.textbbox((0, 0), t, font=F)
        if b[2] - b[0] <= lmax or taille < 12: break
        taille *= .95
    d.text((cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), t, font=F, fill=c)
def usure(im, f=.12):
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; n = np.asarray(Image.fromarray((rng.rand(h // 40 + 2, w // 60 + 2) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255; return Image.fromarray(np.clip(a * (1 - f * n[..., None] * 1.6), 0, 255).astype(np.uint8))
# plaques de rue émaillées
for i, n in enumerate(O['noms']):
    im, d = toile(168, 92, (18, 46, 120)); d.rounded_rectangle((8, 8, 168 * S - 9, 92 * S - 9), 22, outline=(236, 236, 230), width=9); texte(d, 84 * S, 17 * S, "BOIS - L'ABBÉ", LS, 34, (225, 228, 232)); m = n.split(' '); k = 2 if len(m) > 2 and m[1] in ('du', 'de', 'des') and len(m) > 3 else 1
    texte(d, 84 * S, 37 * S, ' '.join(m[:k]), LS, 74, (245, 245, 240), 610); texte(d, 84 * S, 64 * S, ' '.join(m[k:]), LS, 96, (245, 245, 240), 610)
    for x, y in ((24, 24), (168 * S - 25, 24), (24, 92 * S - 25), (168 * S - 25, 92 * S - 25)): d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=(120, 116, 110))
    ranger(usure(im), f'rue{i}', 168, 92)
# signalisation : 0..11
R, B, W, N = (176, 20, 22), (20, 62, 142), (238, 238, 234), (22, 22, 24); c = 64 * S; F_ = 128 * S
def rond(d, f, b=None, e=0): d.ellipse((2, 2, F_ - 3, F_ - 3), fill=b or f); d.ellipse((2 + e, 2 + e, F_ - 3 - e, F_ - 3 - e), fill=f)
def pieton(d, x, y, k, col):
    d.ellipse((x - 9 * k, y - 62 * k, x + 9 * k, y - 44 * k), fill=col)
    for l, w in ((((0, -40), (-3, -4)), 15), (((-3, -6), (-20, 40)), 11), (((-3, -6), (12, 12), (16, 42)), 11), (((0, -36), (20, -12)), 8), (((0, -36), (-18, -14)), 8)): d.line([(x + a * k, y + b * k) for a, b in l], fill=col, width=int(w * k), joint='curve')
for k in range(12):
    im, d = toile(128, 128, (70, 72, 76))
    if k == 0: rond(d, R, W, 10); d.rounded_rectangle((c - 180, c - 38, c + 180, c + 38), 8, fill=W)
    elif k == 1: r = F_ / 2; P = [(c + r * 1.0 * math.cos(math.radians(22.5 + 45 * i)), c + r * math.sin(math.radians(22.5 + 45 * i))) for i in range(8)]; d.polygon(P, fill=W); d.polygon([(c + (x - c) * .94, c + (y - c) * .94) for x, y in P], fill=R); texte(d, c, c, 'STOP', LS, 170, W)
    elif k in (2, 4, 9, 6):
        P = [(6, 40), (F_ - 7, 40), (c, F_ - 30)] if k == 2 else [(6, F_ - 40), (F_ - 7, F_ - 40), (c, 30)]; g = (sum(p[0] for p in P) / 3, sum(p[1] for p in P) / 3)
        if k == 4: d.rounded_rectangle((4, 4, F_ - 5, F_ - 5), 30, fill=W); d.rounded_rectangle((14, 14, F_ - 15, F_ - 15), 24, fill=B); d.polygon([(c, 70), (F_ - 80, F_ - 90), (80, F_ - 90)], fill=W); pieton(d, c, c + 65, 2.0, N); [d.rectangle((120 + 56 * i, F_ - 122, 150 + 56 * i, F_ - 104), fill=N) for i in range(5)]
        else:
            d.polygon(P, fill=R); d.polygon([(g[0] + (x - g[0]) * .66, g[1] + (y - g[1]) * .66) for x, y in P], fill=W)
            if k == 9: pieton(d, c - 30, c + 90, 1.45, N); pieton(d, c + 45, c + 100, 1.2, N)
            if k == 6: d.arc((c - 62, c + 10, c + 62, c + 134), 20, 330, fill=N, width=22); d.polygon([(c + 74, c + 50), (c + 26, c + 60), (c + 62, c + 100)], fill=N)
    elif k in (3,): d.rounded_rectangle((4, 4, F_ - 5, F_ - 5), 26, fill=R); d.rounded_rectangle((16, 16, F_ - 17, F_ - 17), 20, fill=W); texte(d, c, 82, 'ZONE', LS, 84, N); d.ellipse((c - 158, 146, c + 158, 462), fill=R); d.ellipse((c - 116, 188, c + 116, 420), fill=W); texte(d, c, 304, '30', LS, 150, N)
    elif k == 5: rond(d, B, R, 48); d.line((c - 166, c - 166, c + 166, c + 166), fill=R, width=48)
    elif k == 7: d.rounded_rectangle((4, 4, F_ - 5, F_ - 5), 30, fill=W); d.rounded_rectangle((14, 14, F_ - 15, F_ - 15), 24, fill=B); texte(d, c, c, 'P', LS, 400, W)
    elif k == 8: d.rounded_rectangle((4, 4, F_ - 5, F_ - 5), 30, fill=W); d.rounded_rectangle((14, 14, F_ - 15, F_ - 15), 24, fill=B); [d.ellipse((x - 74, 230, x + 74, 378), outline=W, width=16) for x in (142, 370)]; d.line([(142, 304), (206, 196), (322, 196), (370, 304)], fill=W, width=15, joint='curve'); d.line([(206, 196), (250, 304), (322, 196)], fill=W, width=15); d.line([(142, 304), (250, 304)], fill=W, width=15); d.line([(300, 150), (350, 150)], fill=W, width=15); d.line([(180, 170), (226, 170)], fill=W, width=18); d.line([(310, 156), (326, 200)], fill=W, width=13)
    elif k == 10: rond(d, B, W, 12); d.line((c + 90, c - 100, c - 60, c + 60), fill=W, width=58); d.polygon([(c - 130, c + 130), (c - 120, c - 40), (c + 40, c + 120)], fill=W)
    elif k == 11: rond(d, W, R, 58); texte(d, c, c, '30', LS, 230, N)
    ranger(usure(im, .1), f'p{k}', 128, 128)
cur[0] = 0; cur[1] += cur[2] + 2; cur[2] = 0
# affiches originales : lune, tours, érables
def degrade(l, h, a, b, p=1.): t = (np.linspace(0, 1, h * 2) ** p)[:, None, None]; n = rng.rand(h * 2, l * 2, 1) * 10 - 5; return Image.fromarray(np.clip(np.array(a) * (1 - t) + np.array(b) * t + n, 0, 255).astype(np.uint8).repeat(1, 1))
def erable(d, x, y, r, a, col):
    P = []
    for i, (q, k) in enumerate(((0, 1), (16, .5), (34, .78), (52, .42), (74, .86), (98, .4), (126, .5), (160, .22))): P.append((q, k))
    Q = [(q, k) for q, k in P] + [(180, .2)] + [(360 - q, k) for q, k in P[:0:-1]]; d.polygon([(x + r * k * math.sin(math.radians(q) + a), y - r * k * math.cos(math.radians(q) + a)) for q, k in Q], fill=col); d.line((x, y, x - r * .7 * math.sin(a), y + r * .7 * math.cos(a)), fill=col, width=max(1, int(r * .07)))
def affiche(k, l, h, titre, sous):
    im = degrade(l, h, *(((13, 17, 40), (96, 26, 34)), ((214, 196, 160), (150, 92, 66)), ((10, 14, 30), (38, 46, 88)), ((60, 10, 16), (18, 14, 26)))[k]); d = ImageDraw.Draw(im); L, H = im.size; u = L / 100
    enc = (8, 8, 14); lune = (204, 44, 34); papier = (232, 218, 190)
    cx, cy, r = ((62, 46 if H > L else 26, 26 if H > L else 19), (50, 52, 33), (30, 40, 15), (50, 44, 30))[k]; d.ellipse(((cx - r) * u, (cy - r) * u, (cx + r) * u, (cy + r) * u), fill=lune if k != 2 else (226, 206, 170))
    if k == 0:
        for x, w, t in ((8, 13, 88), (24, 9, 104), (70, 14, 50), (87, 13, 96)): t *= H / u / 148; d.rectangle((x * u, t * u, (x + w) * u, H), fill=enc); [d.rectangle(((x + 2 + 3 * i) * u, (t + 4 + 5 * j) * u, (x + 3.3 + 3 * i) * u, (t + 6 + 5 * j) * u), fill=(255, 150, 60)) for i in range(int(w / 3.2)) for j in range(12) if rng.rand() < .13]
    if k == 1:
        d.line([(100 * u, 18 * u), (74 * u, 34 * u), (52 * u, 38 * u), (28 * u, 54 * u), (12 * u, 58 * u)], fill=(30, 18, 18), width=int(2.4 * u), joint='curve'); d.line([(74 * u, 34 * u), (60 * u, 62 * u), (44 * u, 74 * u)], fill=(30, 18, 18), width=int(1.6 * u))
        for _ in range(34): t = rng.rand(); erable(d, (96 - 86 * t + rng.normal(0, 5)) * u, (24 + 36 * t + abs(rng.normal(0, 14))) * u, rng.uniform(4, 8.5) * u, rng.uniform(-2.5, 2.5), ((126, 14, 20), (172, 34, 22), (92, 10, 18))[rng.randint(3)])
        for j in range(3): d.polygon([(0, (118 + 8 * j) * u)] + [(x * u, (112 + 8 * j + 5 * math.sin(x * .07 + j * 2)) * u) for x in range(0, 104, 4)] + [(L, H), (0, H)], fill=((58, 40, 48), (36, 28, 40), (18, 16, 28))[j])
    if k == 2:
        for j in range(5): d.polygon([(0, H)] + [(x * u, (74 + 13 * j + 6 * math.sin(x * .09 + j * 1.7) + 3 * math.sin(x * .23 + j)) * u) for x in range(0, 104, 2)] + [(L, H)], fill=tuple(int(v * (1 - j * .17)) for v in (70, 84, 140)))
        d.rectangle((66 * u, 38 * u, 77 * u, 100 * u), fill=enc); [erable(d, rng.uniform(4, 96) * u, rng.uniform(56, 130) * u, rng.uniform(2.5, 5) * u, rng.uniform(-3, 3), (190, 36, 28)) for _ in range(12)]
    if k == 3:
        for x in (22, 50, 78): y = 62 + 10 * abs(x - 50) / 28; d.line((x * u, 0, x * u, y * u), fill=enc, width=int(u)); d.rounded_rectangle(((x - 9) * u, y * u, (x + 9) * u, (y + 26) * u), int(5 * u), fill=(250, 150, 62)); [d.line(((x - 9) * u, (y + 5 * i) * u, (x + 9) * u, (y + 5 * i) * u), fill=(150, 60, 24), width=int(.7 * u)) for i in range(1, 5)]; d.rectangle(((x - 6) * u, (y - 3) * u, (x + 6) * u, (y + 1) * u), fill=enc); d.rectangle(((x - 6) * u, (y + 25) * u, (x + 6) * u, (y + 29) * u), fill=enc)
    f = papier; y = H - 21 * u; texte(d, L / 2, y, titre, BB, 17 * u, f, L * .88); texte(d, L / 2, y + 12 * u, sous, IN, 4.6 * u, f, L * .86); d.rectangle((2.5 * u, 2.5 * u, L - 2.5 * u, H - 2.5 * u), outline=f, width=int(.7 * u)); return usure(im.filter(ImageFilter.GaussianBlur(.6)), .16)
for k, (t, s) in enumerate((('NUIT DE LA LUNE ROUGE', 'Place Rodin, au coucher du soleil'), ('FÊTE DES ÉRABLES', 'Tout le quartier, tout l’automne'), ('LA TOUR VEILLE', 'Cinéma en plein air, mail Rodin'), ('NUIT DES LANTERNES', "Chacun apporte la sienne"))): ranger(affiche(k, 256, 380, t, s), f'aff{k}', 256, 380)
im = affiche(0, 480, 330, 'NUIT DE LA LUNE ROUGE', 'Place Rodin, au coucher du soleil'); ranger(im, 'large', 480, 330)
# plan du quartier
im, d = toile(256, 380, (226, 214, 186)); M = 1024 / 620; P = lambda q: ((q[0] + 330) * M, (q[1] + 330) * M + 170)
for r in json.load(open(D + 'data/routes.json')):
    if r['w']: d.line([P(q) for q in r['l']], fill=(250, 246, 232), width=int(r['w'] * 2.4))
for b in json.load(open(D + 'data/batiments.json')):
    if all(-330 < q[0] < 290 and -330 < q[1] < 330 for q in b['r']): d.polygon([P(q) for q in b['r']], fill=(70, 62, 78) if b['h'] > 12 else (150, 128, 118))
d.rectangle((0, 0, 1024, 168), fill=(18, 30, 66)); texte(d, 512, 84, "PLAN DU BOIS-L'ABBÉ", BB, 130, (236, 226, 200), 940); d.rectangle((0, 1330, 1024, 1520), fill=(18, 30, 66)); x, y = P((30, 70)); d.ellipse((x - 22, y - 22, x + 22, y + 22), fill=(200, 30, 26)); texte(d, 512, 1420, 'Vous êtes ici', IN, 66, (236, 226, 200)); ranger(usure(im, .14), 'plan', 256, 380)
cur[0] = 0; cur[1] += cur[2] + 2; cur[2] = 0
for i, n in enumerate(O['arretsNoms']): im, d = toile(256, 48, (14, 40, 96)); d.rounded_rectangle((16, 16, 176, 176), 24, fill=(238, 238, 234)); d.rounded_rectangle((46, 42, 146, 134), 14, fill=(14, 40, 96)); d.rectangle((58, 56, 134, 92), fill=(238, 238, 234)); [d.ellipse((x - 12, 126, x + 12, 150), fill=(14, 40, 96)) for x in (70, 122)]; texte(d, 600, 96, n, IN, 92, (240, 240, 236), 790); ranger(im, f'arret{i}', 256, 48)
im, d = toile(128, 64, (52, 54, 58)); [d.line([(a, b) for a, b in l], fill=(226, 226, 222), width=22, joint='curve') for l in (((70, 40), (60, 210)), ((70, 44), (150, 60), (140, 110), (66, 124)), ((66, 124), (160, 140), (150, 200), (60, 212)), ((200, 210), (256, 40), (310, 212)), ((222, 150), (296, 146)), ((352, 212), (362, 44), (440, 66), (430, 118), (360, 130), (452, 210)))]; ranger(im, 'bar', 128, 64)
im, d = toile(96, 128, (118, 120, 112)); d.rectangle((10, 10, 373, 501), outline=(80, 82, 76), width=6); d.line((192, 10, 192, 501), fill=(70, 72, 66), width=6); [d.line((40 + 200 * s, 60 + 14 * i, 150 + 200 * s, 60 + 14 * i), fill=(76, 78, 72), width=6) for i in range(7) for s in (0, 1)]; d.polygon([(260, 250), (320, 250), (290, 195)], fill=(200, 160, 30)); ranger(usure(im, .3), 'armoire', 96, 128)
im, d = toile(96, 128, (228, 170, 22)); d.rectangle((40, 90, 344, 130), fill=(20, 20, 22)); d.rectangle((60, 200, 324, 420), fill=(238, 232, 210)); texte(d, 192, 250, 'LEVÉE', LS, 60, (30, 40, 80)); texte(d, 192, 340, 'MINUIT', LS, 60, (30, 40, 80)); ranger(usure(im, .2), 'poste', 96, 128)
im, d = toile(96, 128, (10, 10, 12)); [texte(d, 192, 70 + 74 * i, t, IN, 46, (255, 140, 30), 350) for i, t in enumerate(('PROCHAIN BUS', 'à minuit', '- - -', 'bonne nuit', "Bois-l'Abbé"))]; ranger(im, 'led', 96, 128)
im, d = toile(256, 40, (230, 230, 224)); texte(d, 512, 80, 'AFFICHAGE LIBRE', LS, 92, (24, 24, 28)); ranger(im, 'libre', 256, 40)
im, d = toile(96, 96, (12, 12, 14)); [d.ellipse((60, 60 - 0, 324, 324), fill=(255, 255, 255))]; ranger(im, 'feu', 96, 96)
for i, (t, col) in enumerate((('Place Rodin', (236, 236, 230)), ('Champigny-Centre', (236, 236, 230)), ('Collège Boileau', (236, 236, 230)), ('Chennevières', (236, 236, 230)))): im, d = toile(256, 44, col); d.rectangle((8, 8, 1015, 167), outline=(30, 30, 34), width=6); texte(d, 470, 88, t, LS, 96, (24, 24, 28), 820); d.polygon([(940, 40), (1000, 88), (940, 136)], fill=(24, 24, 28)); ranger(usure(im), f'dir{i}', 256, 44)
at.save(D + 'tex/mobilier-atlas.webp', quality=88, method=6); print('bas', cur[1] + cur[2])
# grillages : 0 vert à mailles, 1 barreaudage, 2 losanges ; une texture alpha, trois bandes empilées
g = Image.new('L', (512 * 2, 768 * 2), 0); d = ImageDraw.Draw(g)
for x in range(0, 1024, 32): d.line((x + 8, 0, x + 8, 511), fill=255, width=4)
for y in range(8, 512, 126): d.line((0, y, 1023, y), fill=255, width=6); d.line((0, y + 9, 1023, y + 9), fill=255, width=5)
for x in range(0, 1024, 64): d.rectangle((x + 20, 520, x + 34, 1016), fill=255)
for y in (560, 968): d.rectangle((0, y, 1023, y + 22), fill=255)
for x in range(-512, 1536, 64): d.line((x, 1032, x + 500, 1532), fill=255, width=5); d.line((x + 500, 1032, x, 1532), fill=255, width=5)
g = g.resize((512, 768), Image.LANCZOS); im = Image.merge('RGBA', [Image.new('L', g.size, 255)] * 3 + [g]); im.save(D + 'tex/mobilier-grille.webp', lossless=True, exact=True)
# voitures
T = sys.argv[1]; Image.open(T + '/coul.png').save(D + 'tex/mobilier-autos.webp', quality=86, alpha_quality=90, method=6, exact=True); Image.open(T + '/nr.png').save(D + 'tex/mobilier-autos-n.webp', quality=88, method=6)
bin_ = b''; M = []
for n in ('citadine', 'compacte', 'berline', 'monospace', 'suv', 'ludospace', 'fourgon'):
    q = np.load(f'{T}/{n}.npz'); L = []
    for k in range(3):
        p, no, t, f = (q[c + str(k)] for c in 'pntf'); t = np.stack([t[:, 0], 1 - t[:, 1]], 1); o = [len(p), f.size, len(bin_)]
        for a in ((p * 5000).round().astype('<i2'), np.clip(no * 127, -127, 127).round().astype('i1'), np.clip(t * 65535, 0, 65535).round().astype('<u2'), f.reshape(-1).astype('<u2')): bin_ += a.tobytes(); bin_ += b'\0' * (-len(bin_) % 4)
        L.append(o)
    M.append(dict(nom=n, dims=[round(float(v), 3) for v in q['dims']], niv=L))
open(D + 'data/mobilier-autos.bin', 'wb').write(bin_); json.dump(dict(cases=C, autos=M), open(D + 'data/mobilier-atlas.json', 'w'), separators=(',', ':')); print(len(bin_), [os.path.getsize(D + 'tex/mobilier-' + s + '.webp') for s in ('atlas', 'grille', 'autos', 'autos-n')])
at.resize((1000, 1000)).save(T + '/../atl.jpg')
