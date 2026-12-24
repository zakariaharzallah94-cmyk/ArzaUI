# Dessine les pièces plates et les gravures de la montre « Tierce » : python3 tierce-pieces.py <dossier de travail> → pieces.json, cadran.png, relief.exr-like .npy, fond.png
import sys, json, math, os
import numpy as np
from shapely.geometry import Point, LineString, Polygon, box
from shapely.ops import unary_union
from shapely import affinity as AF
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]; PI = math.pi
def cercle(c, r, q=48): return Point(c).buffer(r, q)
def lisse(g, r): return g.buffer(-r, 24).buffer(2 * r, 24).buffer(-r, 24)
def pt(c, r, a): return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))
def boucles(g):
    L = []
    for p in ([g] if g.geom_type == 'Polygon' else list(g.geoms)):
        for k, a in enumerate([p.exterior] + list(p.interiors)):
            c = list(a.coords)[:-1]; q = [c[0]]
            for x in c[1:]:
                if math.dist(x, q[-1]) > 2e-4: q.append(x)
            if len(q) > 2: L.append([[round(u, 5), round(v, 5)] for u, v in q])
    return L
def dents(r, n, h):  # denture d'horlogerie, tête arrondie
    P = []
    for i in range(n):
        a = 2 * PI * i / n; p = 2 * PI / n
        for u, k in ((-.26, 0), (-.235, .55), (-.15, .88), (0, 1), (.15, .88), (.235, .55), (.26, 0)): P.append(pt((0, 0), r - h + h * k, a + u * p))
    return Polygon(P).buffer(0)
def roue(r, n, bras=5, h=None, jante=.17, moyeu=.20, large=.075, courbe=.0):
    h = h or 2 * PI * r / n * .62; g = dents(r, n, h); vide = cercle((0, 0), r - h - jante * r).difference(cercle((0, 0), moyeu * r)); B = []
    for i in range(bras):
        a = 2 * PI * i / bras; q = [pt((0, 0), t * r, a + courbe * math.sin(PI * t)) for t in np.linspace(0, .97, 14)]; B.append(LineString(q).buffer(large * r))
    v = vide.difference(unary_union(B)); v = v.buffer(-.045 * r, 16).buffer(.045 * r, 16); return g.difference(v).difference(cercle((0, 0), .035 * r))
C0 = (0., .02); BA = pt(C0, .42, 2.24); T3 = pt(C0, .28, .70); F4 = pt(T3, .24, -.61); E5 = pt(F4, .225, -1.75); B = (0., -.46); dv = np.array(B) - np.array(E5); dv = dv / np.linalg.norm(dv); P6 = tuple(np.array(E5) + dv * .152)
G = {}
G['barillet'] = roue(.36, 84, 0, jante=.99) if False else dents(.36, 84, .017).difference(cercle((0, 0), .03)); G['rochet'] = roue(.25, 48, 6, jante=.20, moyeu=.34, large=.085, courbe=.5)
G['centre'] = roue(.235, 80, 5); G['moyenne'] = roue(.20, 75, 5); G['seconde'] = roue(.19, 70, 5)
# roue d'échappement à talons
P = []; n = 15
for i in range(n):
    a = 2 * PI * i / n
    for u, r in ((0, .084), (.10, .086), (.235, .113), (.36, .117), (.33, .108), (.30, .098), (.36, .088), (.55, .084)): P.append(pt((0, 0), r, a + u * 2 * PI / n))
es = Polygon(P).buffer(0); v = cercle((0, 0), .068).difference(cercle((0, 0), .026)).difference(unary_union([LineString([(0, 0), pt((0, 0), .08, 2 * PI * i / 4)]).buffer(.0085) for i in range(4)])); G['echappement'] = es.difference(v.buffer(-.004).buffer(.004)).difference(cercle((0, 0), .006))
# ancre : pivot à l'origine, fourchette vers +x, bras vers la roue (-x)
lg = math.dist(P6, B); f = LineString([(0, 0), (lg - .075, 0)]).buffer(.012); fo = unary_union([LineString([(lg - .085, 0), (lg - .055, s * .022), (lg - .028, s * .022)]).buffer(.0075) for s in (-1, 1)]); br = [LineString([(0, 0), (-.045, s * .07), (-.075, s * .105)]).buffer(.013) for s in (-1, 1)]
G['ancre'] = lisse(unary_union([f, fo, cercle((0, 0), .024)] + br), .004).difference(cercle((0, 0), .008))
# balancier : jante, deux bras, moyeu
R = .205; G['balancier'] = cercle((0, 0), R).difference(cercle((0, 0), R - .023)).union(unary_union([LineString([(-R + .01, 0), (R - .01, 0)]).buffer(.0125), cercle((0, 0), .030)])).difference(cercle((0, 0), .008))
# ponts : union de disques et de bras, puis congés
def doigt(a, b, w): return LineString([a, b]).buffer(w)
bord = cercle((0, 0), .835, 96); jeu = .016
pb = unary_union([cercle(BA, .30), doigt(BA, C0, .115), doigt(BA, (-.62, .12), .20), doigt(BA, (-.10, .66), .17), cercle(C0, .105)]); pb = lisse(pb, .05).intersection(bord)
pt_ = unary_union([cercle(T3, .085), doigt(T3, (.40, .56), .11), doigt((.40, .56), (.70, .20), .10), cercle(F4, .072), doigt(F4, (.70, .16), .082), cercle(E5, .058), doigt(E5, (.70, -.14), .062), doigt((.70, .20), (.72, -.16), .085)]); pt_ = lisse(pt_, .035).intersection(bord).difference(pb.buffer(jeu))
coq = unary_union([cercle(B, .062), doigt(B, (-.30, -.52), .050), doigt((-.30, -.52), (-.56, -.42), .085), cercle((-.56, -.42), .125)]); coq = lisse(coq, .035).intersection(bord)
pa = unary_union([cercle(P6, .045), doigt(P6, (.42, -.44), .036), cercle((.44, -.46), .062)]); pa = lisse(pa, .02).intersection(bord).difference(pt_.buffer(jeu))
vis = dict(pb=[(-.70, .10), (-.05, .74)], pt=[(.40, .575), (.75, .22), (.755, -.17)], coq=[(-.61, -.44)], pa=[(.46, -.475)])
rub = dict(pb=[C0], pt=[T3, F4, E5], coq=[B], pa=[P6])
def perce(g, k): return g.difference(unary_union([cercle(q, .0275) for q in vis[k]] + [cercle(q, .034 if k != 'pa' else .024) for q in rub[k]]))
G['pont_barillet'] = perce(pb, 'pb').difference(cercle(BA, .262)); G['pont_rouage'] = perce(pt_, 'pt'); G['coq'] = perce(coq, 'coq'); G['pont_ancre'] = perce(pa, 'pa')
G['platine'] = cercle((0, 0), .84, 128).difference(cercle(B, .232)); G['vis'] = unary_union([cercle((0, 0), .0245).intersection(box(-1, s * .0045 if s > 0 else -1, 1, 1 if s > 0 else -.0045)) for s in (1, -1)])
json.dump(dict(pieces={k: boucles(g) for k, g in G.items()}, pos=dict(C0=C0, BA=BA, T3=T3, F4=F4, E5=E5, B=B, P6=P6), vis=vis, rubis={k: [list(q) for q in v] for k, v in rub.items()}, angle_ancre=math.atan2(dv[1], dv[0])), open(f'{D}/pieces.json', 'w'))
# ---------- cadran : relief (guilloché) et impression ----------
N = 3000; u = (np.arange(N) + .5) / N * 2 - 1; X, Y = np.meshgrid(u * .9, -u * .9); r = np.hypot(X, Y); t = np.arctan2(Y, X)
bx, by = X - B[0], Y - B[1]; rb = np.hypot(bx, by); tb = np.arctan2(by, bx)
onde = 132 * tb + 9 * np.sin(rb * 13); g = .5 + .5 * np.cos(onde); g = 1 - np.abs(np.sin(onde / 2)) ** .8  # rayons ondulés qui partent du balancier
seuil = lambda x, a, w: np.clip((x - a) / w, 0, 1)
g = g * seuil(rb, .27, .01) * (1 - seuil(r, .655, .004)); ca = np.hypot(X / .345, (Y - .352) / .118); H = .55 * g * np.clip(rb / .5, .35, 1.4) * seuil(ca, 1.0, .03)
az = 2 * PI * r * 210; H = np.where((r > .668) & (r < .80), .10 * (.5 + .5 * np.sin(az)), H); H += .35 * np.exp(-((r - .660) / .004) ** 2) + .35 * np.exp(-((ca - 1.0) / .022) ** 2); np.save(f'{D}/relief.npy', H.astype(np.float32))
S = 2; im = Image.new('L', (N * S // 1, N * S // 1), 0); d = ImageDraw.Draw(im); M = N * S; px = lambda x, y: ((x / .9 + 1) / 2 * M, (1 - y / .9) / 2 * M)
def trait(a, r0, r1, w): c, s = math.sin(a), math.cos(a); d.line([px(r0 * c, r0 * s), px(r1 * c, r1 * s)], fill=255, width=round(w * M / 1.8))
for i in range(300): (trait(2 * PI * i / 300, .782, .80 if i % 5 else .806, .0022 if i % 5 else .0048))
F_ = lambda n, s: ImageFont.truetype(f'{D}/{n}.ttf', round(s * M / 1.8))
def texte(s, y, f, esp):
    f = F_('Federo', f); w = [d.textlength(c, font=f) for c in s]; e = esp * M / 1.8; x = M / 2 - (sum(w) + e * (len(s) - 1)) / 2
    for c, k in zip(s, w): d.text((x, px(0, y)[1]), c, font=f, fill=255, anchor='ls'); x += k + e
texte('TIERCE', .336, .100, .026); texte('BESANÇON', .272, .040, .015)
im = im.resize((N, N), Image.LANCZOS); im.save(f'{D}/impression.png')
# ---------- fond gravé ----------
im = Image.new('L', (N, N), 0); f = F_('Federo', .056) if False else ImageFont.truetype(f'{D}/Federo.ttf', round(.062 * N / 1.8)); s = 'TIERCE  ·  BESANÇON  ·  SOIXANTE PAR AN  ·  21 600 ALTERNANCES  ·  ACIER 316L  ·  50 MÈTRES  ·  '; w = [f.getlength(c) + N * .0032 for c in s]; tot = sum(w); a = PI / 2
for c, k in zip(s, w):
    da = 2 * PI * k / tot; am = a - da / 2; g_ = Image.new('L', (200, 200), 0); ImageDraw.Draw(g_).text((100, 100), c, font=f, fill=255, anchor='mm' if c == '·' else 'ms'); g_ = g_.rotate(math.degrees(am) - 90, resample=Image.BICUBIC, center=(100, 100)); R_ = .655 / .9 * N / 2; x, y = N / 2 + R_ * math.cos(am), N / 2 - R_ * math.sin(am); im.paste(255, (round(x - 100), round(y - 100)), g_); a -= da
im.save(f'{D}/gravure.png')
# ---------- perlage de la platine ----------
n = 2048; Pz = np.zeros((n, n), np.float32); q = 46; yy, xx = np.mgrid[-34:35, -34:35]; rr = np.hypot(xx, yy); disque = rr < 32; h = .5 + .5 * np.sin(rr * 1.9 + 3 * np.arctan2(yy, xx)); lev = np.where(disque, .25 + .5 * h * (rr / 32), 0)
for j, y in enumerate(range(0, n, 40)):
    for x in range((j % 2) * 23, n, q):
        a0, a1, b0, b1 = max(0, y - 34), min(n, y + 35), max(0, x - 34), min(n, x + 35); m = disque[a0 - y + 34:a1 - y + 34, b0 - x + 34:b1 - x + 34]; Pz[a0:a1, b0:b1][m] = lev[a0 - y + 34:a1 - y + 34, b0 - x + 34:b1 - x + 34][m]
np.save(f'{D}/perlage.npy', Pz)
# aperçu
a = Image.new('RGB', (1500, 760), (225, 220, 210)); d = ImageDraw.Draw(a); J = json.load(open(f'{D}/pieces.json'))
def des(k, o, ang, co):
    for i, l in enumerate(J['pieces'][k]):
        c, s = math.cos(ang), math.sin(ang); d.line([(375 + 430 * (o[0] + x * c - y * s), 380 - 430 * (o[1] + x * s + y * c)) for x, y in l + l[:1]], fill=co, width=2)
for k, o, ang, co in (('platine', (0, 0), 0, (90, 90, 90)), ('barillet', BA, 0, (170, 110, 20)), ('centre', C0, 0, (170, 110, 20)), ('moyenne', T3, 0, (170, 110, 20)), ('seconde', F4, 0, (170, 110, 20)), ('echappement', E5, 0, (20, 60, 160)), ('ancre', P6, J['angle_ancre'], (20, 60, 160)), ('balancier', B, .4, (200, 60, 30)), ('pont_barillet', (0, 0), 0, (0, 0, 0)), ('pont_rouage', (0, 0), 0, (0, 0, 0)), ('coq', (0, 0), 0, (0, 0, 0)), ('pont_ancre', (0, 0), 0, (0, 0, 0))): des(k, o, ang, co)
hh = Image.fromarray((np.clip(H * 1.2, 0, 1) * 255).astype(np.uint8)).resize((740, 740), Image.LANCZOS).convert('RGB'); a.paste(hh, (755, 10)); a.paste((255, 60, 30), (755, 10), Image.open(f'{D}/impression.png').resize((740, 740), Image.LANCZOS)); a.save(f'{D}/apercu.png')
