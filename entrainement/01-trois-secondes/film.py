"""Entraînement 1 « Trois secondes » : film.py <dossier> [t1,t2,… | k:N:pas]. Images 1080×1920 à 60 i/s, à partir des lumières de scene.py ; la craie, le cadran et l'écran sont peints ici."""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, '/home/user/ArzaUI/portfolio-sites/tools'); from circuits import lis
cv2.setNumThreads(2); ICI = os.path.dirname(os.path.abspath(__file__)); R = os.environ.get('PLAQUES', '/home/user/pub3d/entr1/'); PG = '/home/user/pub3d/entr1/p/'; L, H, IPS = 1080, 1920, 60; T = json.load(open(ICI + '/temps.json')); N = round(T['fin'] * IPS); rnd = np.random.default_rng(4)
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3; lin = lambda x: np.power(np.maximum(x, 0), 2.2)
def ress(x, f=2.2, a=5.5): return 0. if x <= 0 else 1 - np.exp(-a * x) * np.cos(f * 6.283 * x)
def cles(t, K):
    if t <= K[0][0]: return np.array(K[0][1], float)
    for (a, u), (b, v) in zip(K, K[1:]):
        if t < b: return np.array(u, float) + (np.array(v, float) - np.array(u, float)) * dou((t - a) / (b - a))
    return np.array(K[-1][1], float)
def exr(n):
    p = f'{R}{n}.npy'
    if not os.path.exists(p): np.save(p, np.nan_to_num(lis(f'{R}{n}.exr')).astype(np.float16))
    return np.load(p).astype(np.float32)
G = ('lampe', 'rouge', 'ciel'); P = {g: exr(g + '-noir') for g in G}; D = {g: np.maximum(exr(g + '-blanc') - P[g], 0) / .8 for g in G}; SH, SW = P['lampe'].shape[:2]; RP = json.load(open(R + 'reperes.json')); Y, X = np.mgrid[0:SH, 0:SW].astype(np.float32); E = SW / 1350
q4 = lambda k: np.float32(np.float32(RP[k]) * [SW, SH]); carre = lambda w, h: np.float32([[0, 0], [w, 0], [w, h], [0, h]])
# ---------- la craie : posée sur le plan de l'ardoise, 10 000 pixels par mètre ----------
TW, TH = 1000, 1800; MT = cv2.getPerspectiveTransform(carre(TW, TH), q4('table')); ANT = lambda s: ImageFont.truetype('/home/user/ArzaUI/assets/fonts/Anton-400.ttf', s)
def bruit(h, w, s, g=rnd): b = cv2.GaussianBlur(g.normal(0, 1, (h, w)).astype(np.float32), (0, 0), s); return b / b.std()
GR = bruit(TH * 2, TW * 2, .9); GR2 = bruit(TH * 2, TW * 2, 5); GR3 = bruit(TH * 2, TW * 2, 40); YY, XX = np.mgrid[0:TH * 2, 0:TW * 2].astype(np.float32); DX, DY = bruit(TH * 2, TW * 2, 7) * 1.5 + bruit(TH * 2, TW * 2, 26) * 1.6, bruit(TH * 2, TW * 2, 7) * 1.5 + bruit(TH * 2, TW * 2, 26) * 1.6
def craie(m, dens=.62):   # m : dessin net 0..1 (deux fois plus grand) -> trait de craie : bords mangés, grain de l'ardoise, hachures
    m = cv2.remap(m, XX + DX, YY + DY, cv2.INTER_LINEAR); hach = .5 + .5 * np.sin((XX * .82 + YY * .58) / 5.2 + GR2 * .7 + GR3 * 2); bord = m - cv2.GaussianBlur(m, (0, 0), 7); c = dens + .20 * hach + .42 * np.clip(bord, 0, 1) - .5 + GR * .30 + GR2 * .12; t = m * np.clip(c * 3.2 + .5, .06, 1)
    return cv2.resize(t + .10 * cv2.GaussianBlur(m, (0, 0), 16) * np.clip(1 + GR2 * .3, 0, 2), (TW, TH), interpolation=cv2.INTER_AREA)
def mots(lignes):   # (texte, x, y, taille, interlettre)
    im = Image.new('L', (TW * 2, TH * 2)); d = ImageDraw.Draw(im)
    for tx, x, y, s, sp in lignes:
        f = ANT(s * 2); cx = x * 2
        for ch in tx: d.text((cx, y * 2), ch, 255, f, anchor='ls'); cx += f.getlength(ch) + sp * 2
    return np.asarray(im, np.float32) / 255
def trace(pts, ep): m = np.zeros((TH * 2, TW * 2), np.uint8); cv2.polylines(m, [np.round(np.float32(pts) * 2 * 16).astype(np.int32)], False, 255, int(ep * 2), cv2.LINE_AA, 4); return m.astype(np.float32) / 255
BLC, RGE = np.float32([.86, .84, .80]), np.float32([1.05, .060, .045]); u = np.linspace(0, 1, 60)
RAT = mots([('RATÉ !', 34, 254, 146, 1)]); BLOC = np.zeros((TH * 2, TW * 2), np.uint8); cv2.fillPoly(BLOC, [np.int32([[20, 176], [800, 160], [812, 548], [28, 560]])], 255, cv2.LINE_AA); BLOC = BLOC.astype(np.float32) / 255 * (1 - cv2.dilate(RAT, np.ones((9, 9), np.uint8)))
TX = {'trouve': (craie(mots([('TROUVE', 24, 196, 118, 2), ('LE', 24, 328, 118, 2), ('NUMÉRO', 24, 460, 118, 2)])), BLC), 'trait': (craie(trace(np.stack([24 + 372 * u, 488 + 7 * np.sin(u * 5) - 10 * u], -1), 11), .75), RGE),
      'bloc': (craie(BLOC, .80), RGE), 'rate': (craie(RAT, .78), BLC), 'client': (craie(mots([('TON CLIENT', 24, 378, 80, 2), ('AUSSI', 24, 470, 80, 2)])), BLC), 'encore': (craie(mots([('ON', 24, 214, 108, 2), ('RECOMMENCE', 24, 324, 80, 1)])), BLC), 'nouveau': (craie(mots([('NOUVEAU', 24, 236, 112, 1), ('SITE', 22, 412, 166, 3)]), .70), BLC), 'mieux': (craie(mots([('TROUVÉ EN', 24, 178, 84, 1), ('0,8 s', 20, 372, 172, 1)]), .74), BLC),
      'pa': (craie(mots([('SITE COMPLET', 24, 172, 70, 1)]), .76), BLC), 'pb': (craie(mots([('1 000 €', 20, 336, 138, 0)]), .78), BLC), 'pc': (craie(mots([('TOUT COMPRIS', 24, 432, 71, 1)]), .76), BLC), 'pd': (craie(trace(np.stack([24 + 372 * u, 462 + 7 * np.sin(u * 5) - 9 * u], -1), 11), .78), RGE), 'tien': (craie(mots([('ET LE', 24, 262, 156, 2), ('TIEN ?', 24, 440, 156, 2)]), .70), BLC)}
LG_ = {'trouve': [(60, 215), (215, 340), (320, 475)], 'bloc': [(60, 300)], 'rate': [(90, 270)], 'client': [(300, 385), (390, 480)], 'encore': [(100, 222), (240, 335)], 'nouveau': [(110, 245), (250, 425)], 'mieux': [(80, 184), (200, 390)], 'tien': [(100, 270), (285, 450)], 'pa': [(70, 178)], 'pb': [(195, 342)], 'pc': [(350, 440)], 'pd': [(440, 490)], 'trait': [(440, 540)]}
def ordre(n):   # 0..1 : moment où chaque point est écrit
    L_ = LG_[n]; m = (TX[n][0].max(0) > .3).nonzero()[0]; x0, x1 = m[0] - 4, m[-1] + 4; o = np.ones((TH, TW), np.float32) * 9; xx = np.clip((np.arange(TW) - x0) / (x1 - x0), 0, 1).astype(np.float32); cu = [0] + [(L_[i][1] + L_[i + 1][0]) // 2 for i in range(len(L_) - 1)] + [TH]
    for i in range(len(L_)): o[cu[i]:cu[i + 1]] = (i + xx) / len(L_)
    return o
ORD = {n: ordre(n) for n in TX}; FUM = cv2.resize(np.clip(GR3 * .5 + .5, 0, 1.6), (TW, TH))
def table_craie(t):   # (alpha, couleur) de toute la craie à l'instant t, dans le plan de l'ardoise
    A = np.zeros((TH, TW), np.float32); C = np.zeros((TH, TW, 3), np.float32)
    for n, a, b, da in T['craie']:
        if t < a: continue
        m, c = TX[n]; p = (t - a) / da; k = np.clip((p * 1.12 - ORD[n]) / .06, 0, 1) if p < 1.2 else 1.
        if t >= b:   # la main passe : il reste un voile
            w = born((t - b) / (.02 if n in ('trouve', 'trait') and b < 9 or n in ('nouveau', 'encore') else .07)); f = cv2.GaussianBlur(cv2.blur(m, (91, 9)), (0, 0), 6) * FUM * (.028 if c is BLC else .006) * max(0., 1 - max(0, t - b - .2) / .9) ; q = m * k * (1 - w) + f * w
        else: q = m * k
        C = C * (1 - q[..., None]) + c * q[..., None]; A = A + q - A * q
    return A, C
# ---------- le cadran ----------
CW = 900; Yc, Xc = np.mgrid[0:CW, 0:CW].astype(np.float32) - CW / 2 + .5; RAY = np.hypot(Xc, Yc) / (CW / 2); ANG = np.arctan2(Xc, -Yc) % (2 * np.pi); MC = cv2.getPerspectiveTransform(carre(CW, CW), q4('cadran'))
def fond_cadran():
    im = Image.new('L', (CW * 2, CW * 2)); d = ImageDraw.Draw(im); c = CW
    for i in range(60): a = i / 60 * 2 * np.pi; r0, r1, w = (.80, .955, 16) if i % 20 == 0 else (.865, .955, 9) if i % 10 == 0 else (.905, .955, 5); d.line([(c + c * r0 * np.sin(a), c - c * r0 * np.cos(a)), (c + c * r1 * np.sin(a), c - c * r1 * np.cos(a))], 255, w)
    m = np.asarray(im.resize((CW, CW), Image.LANCZOS), np.float32) / 255; im = Image.new('L', (CW, CW)); d = ImageDraw.Draw(im)
    for ch, a in (('1', 120), ('2', 240)): a = np.radians(a); d.text((CW / 2 + CW / 2 * .60 * np.sin(a), CW / 2 - CW / 2 * .60 * np.cos(a)), ch, 255, ANT(178), anchor='mm')
    return m, np.asarray(im, np.float32) / 255
GRAD, CHI = fond_cadran(); CH = {}
for c_ in '30': _i = Image.new('L', (CW, 240)); ImageDraw.Draw(_i).text((CW / 2, 120), c_, 255, ANT(178), anchor='mm'); CH[c_] = np.asarray(_i, np.float32) / 255
def haut(t):   # le chiffre du haut bascule : 3 au départ, 0 quand le temps est fini
    B = [(T['sonne'] - .04, '0'), (T['remonte'] + .02, '3'), (T['voix']['E5'] + 2.08, '0'), (T['recharge'], '3')]; c, k = '3', 1.
    for a, n in B:
        p = (t - a) / .16
        if p >= .5: c = n
        if 0 < p < 1: k = max(.04, abs(np.cos(p * np.pi)))
    o = np.zeros((CW, CW), np.float32); y0 = int(CW / 2 - CW / 2 * .60 - 120); o[y0:y0 + 240] = cv2.warpAffine(CH[c], np.float32([[1, 0, 0], [0, k, 120 * (1 - k)]]), (CW, 240), flags=cv2.INTER_AREA); return o
LIS = np.clip((1 - RAY) * CW / 4, 0, 1)
def cadran(reste, flash, ch):   # reste : fraction qui reste (1 = trois secondes) → (peinture, lumière propre)
    a = reste * 2 * np.pi; k = np.clip((a - ANG) * RAY * CW / 2 * .7 + .5, 0, 1) * np.clip((.985 - RAY) * CW / 3, 0, 1) if reste > .002 else np.zeros_like(RAY); k = np.maximum(k, flash * np.clip((.985 - RAY) * CW / 3, 0, 1) * np.clip((RAY - .80) * CW / 6, 0, 1)) if flash else k
    T_ = np.float32([.012, .012, .014]) * (1 - k[..., None]) + np.float32([.80, .022, .018]) * k[..., None]; z = np.maximum(np.maximum(GRAD, CHI), ch)[..., None]; T_ = T_ * (1 - z) + np.float32([.88, .84, .76]) * z
    def barre(dx=0, dy=0, fl=0):
        im = np.zeros((CW, CW), np.uint8); c = CW / 2 - .5; s, co = np.sin(a), np.cos(a); p = lambda r, l: (c + dx + CW / 2 * (r * s + l * co), c + dy + CW / 2 * (-r * co + l * s)); cv2.fillPoly(im, [np.round(np.float32([p(-.20, -.028), p(-.20, .028), p(.90, .009), p(.90, -.009)]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); cv2.circle(im, (int((c + dx) * 16), int((c + dy) * 16)), int(CW * .043 * 16), 255, -1, cv2.LINE_AA, 4); m = im.astype(np.float32) / 255; return cv2.GaussianBlur(m, (0, 0), fl) if fl else m
    T_ *= 1 - .62 * barre(9, 15, 8)[..., None]; b = barre()[..., None]; T_ *= 1 - .88 * np.clip(cv2.GaussianBlur(b[..., 0], (0, 0), 5) * 3, 0, 1)[..., None]; T_ = T_ * (1 - b) + np.float32([.90, .88, .82]) * b; c_ = np.clip((.030 - RAY) * CW / 3, 0, 1)[..., None]; T_ = T_ * (1 - c_) + np.float32([.03, .03, .03]) * c_
    return T_ * LIS[..., None], (k * (1 - np.maximum(z[..., 0], b[..., 0])) * LIS)[..., None] * np.float32([1., .018, .012])
# ---------- l'écran ----------
EW, EH = 720, 1572; ME = cv2.getPerspectiveTransform(carre(EW, EH), q4('ecran')); png = lambda n: lin(cv2.imread(f'{PG}{n}.png').astype(np.float32)[..., ::-1] / 255)
VX = cv2.imread(PG + 'vieux.png')[..., ::-1]; VX = np.vstack([VX, VX[-300:]]); V2 = cv2.imread(PG + 'vieux2.png')[..., ::-1]; VE = VX.shape[1] / 980; V1 = cv2.resize(VX, None, fx=EW / VX.shape[1], fy=EW / VX.shape[1], interpolation=cv2.INTER_AREA); NF = cv2.resize(png('neuf'), (EW, EH), interpolation=cv2.INTER_AREA); AP, A2, *VI = (cv2.resize(png(n), (EW, EH), interpolation=cv2.INTER_AREA) for n in ['appel', 'appel2'] + [f'vide{i}' for i in range(5)] + ['plein', 'ecrisF'] + [f'ecris{i}' for i in range(10)]); ye, xe = np.mgrid[0:EH, 0:EW].astype(np.float32); ra = 92
def heure(W):
    b = Image.new('L', (EW, 100)); d = ImageDraw.Draw(b); d.text((92, 48), '21:47', 255, ImageFont.truetype('/home/user/ArzaUI/pub-fuite/public/Figtree.ttf', 38), anchor='lm'); d.rounded_rectangle((EW - 128, 36, EW - 76, 60), 7, outline=255, width=3); d.rectangle((EW - 122, 42, EW - 100, 54), 255); m = (np.asarray(b, np.float32) / 255)[..., None]; W = W.copy(); W[:100] = W[:100] * (1 - m) + .86 * m; return W
NF, AP, A2 = map(heure, (NF, AP, A2)); VI = [heure(W) for W in VI]
_d = np.hypot(np.maximum(np.abs(xe - EW / 2 + .5) - (EW / 2 - ra), 0), np.maximum(np.abs(ye - EH / 2 + .5) - (EH / 2 - ra), 0)); ARR = np.clip(ra - _d + .5, 0, 1); ILE = np.clip(26 - np.hypot(np.maximum(np.abs(xe - EW / 2) - 78, 0), ye - 48) + .5, 0, 1)
NOIR = np.float32([.010, .0035, .005]) * (1 + 2.2 * np.exp(-((xe - EW * .5) ** 2 / 9e4 + (ye - EH * .42) ** 2 / 3e5)))[..., None]
BAR = 100; _b = Image.new('RGB', (EW, BAR), (226, 231, 238)); _d2 = ImageDraw.Draw(_b); _f = ImageFont.truetype('/home/user/ArzaUI/pub-fuite/public/Figtree.ttf', 38); _d2.text((92, 48), '21:47', (20, 24, 32), _f, anchor='lm'); _d2.rounded_rectangle((EW - 128, 36, EW - 76, 60), 7, outline=(20, 24, 32), width=3); _d2.rectangle((EW - 122, 42, EW - 100, 54), (20, 24, 32)); BARRE = lin(np.asarray(_b, np.float32) / 255)
def vieux(y, z, cx, flou, seul=False):   # page de 980 de large, haut y, agrandie z autour de cx ; flou = chemin parcouru pendant la pose
    w = 980 / z; I_, e_ = (V1, EW / 980) if z < 1.25 else (V2 if seul else VX, VE); m = np.float32([[EW / w, 0, -(cx * 980 - w * cx) * EW / w], [0, EW / w, BAR - y * EW / w]]); m[:, :2] /= e_
    if z < 1.05 and flou > 8:
        k = int(min(flou * .5, 62) * e_) | 1; a = int(round(y * e_)) - BAR; o = cv2.blur(V1[np.clip(np.arange(a - k, a + EH + k), 0, len(V1) - 1)], (1, k))[k:k + EH]
    else: o = cv2.warpAffine(I_, m, (EW, EH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    o = lin(o.astype(np.float32) / 255); o[:BAR] = BARRE; return o
def pvieux(t): return cles(t, T['page'])
def pousse(V, W, p, y=100, sens='haut'):   # la page suivante chasse la précédente ; le haut (heure, en-tête) ne bouge pas
    k = 1 - (1 - born(p)) ** 4; M = EW if sens == 'cote' else EH - y; a = int(round(M * k)); top = (W if k > .4 else V)[:y]
    if a <= 0 or a >= M: return W if a >= M else V
    if sens == 'cote': return np.vstack([top, np.hstack([V[y:, a:], W[y:, :a]])])
    return np.vstack([top, V[y + a:], W[y:y + a]] if sens == 'haut' else [top, W[EH - a:], V[y:EH - a]])
def sonnerie(V, dt, yb=.568):   # ronds qui partent de l'icône pendant l'appel
    d = np.hypot(xe - EW * .5, ye - EH * .2094); o = 0
    for a in (0, .42, .84, 1.26): u = (dt - a) / .9; o = o + (np.exp(-((d - 122 - 50 * sort(u)) / 6) ** 2) * (1 - u) ** 1.2 * .55 * (d > 122) if 0 < u < 1 else 0)
    V = V + (o[..., None] * np.float32([1, 1, 1]) if np.ndim(o) else 0); m = np.zeros((90, EW), np.uint8); y0 = int(EH * yb) - 45
    for i in range(19): h = 5 + 30 * abs(np.sin(dt * 9 + i * 1.7) * np.sin(dt * 5.3 + i * .9)) * np.exp(-((i - 9) / 6.5) ** 2); x = EW / 2 + (i - 9) * 19; cv2.line(m, (int(x * 16), int((45 - h) * 16)), (int(x * 16), int((45 + h) * 16)), 255, 8, cv2.LINE_AA, 4)
    V[y0:y0 + 90] = np.maximum(V[y0:y0 + 90], (m.astype(np.float32) / 255)[..., None] * .80); return V
def page(t):
    y, z, cx = cles(t, T['page']); V = vieux(y, z, cx, abs(cles(t + .006, T['page'])[0] - cles(t - .006, T['page'])[0]) * .75) * .66; a = (t - T['cercle']) / .22
    if 0 < a and t < T['remonte']:   # le numéro était là : on l'entoure au feutre rouge
        w = 980 / z; e = EW / w; X0, Y0 = (T['num'][0] - (cx * 980 - w * cx)) * e, BAR + (T['num'][1] - y) * e; q = np.linspace(-2.2, -2.2 + 6.7 * sort(a), 80); m = np.zeros((EH, EW), np.uint8); pt = np.stack([X0 + T['zm'] / 2.7 * (184 + 5 * np.sin(q * .5)) * np.cos(q) + 4, Y0 + T['zm'] / 2.7 * (76 + 6 * np.cos(q * .5)) * np.sin(q)], -1); cv2.polylines(m, [np.round(pt * 16).astype(np.int32)], False, 255, 13, cv2.LINE_AA, 4); el = np.clip((1 - np.hypot((xe - X0 - 4) / (T['zm'] / 2.7 * 186), (ye - Y0) / (T['zm'] / 2.7 * 78))) * 14, 0, 1)[..., None]; g_ = el * born(a); W = vieux(y, z, cx, 0, True) * .66; V = (V * (1 - g_) + W * g_) * (1 - .34 * (1 - el) * born(a)); m = (cv2.GaussianBlur(m, (0, 0), .8).astype(np.float32) / 255)[..., None]; V = V * (1 - m) + np.float32([.86, .012, .010]) * m
    return V
CWD, CHT = 336, 482; CARTES = [lin(cv2.resize(cv2.imread(f'/home/user/ArzaUI/portfolio-sites/portfolio/img/w-{n}.webp'), (CWD, CHT), interpolation=cv2.INTER_AREA).astype(np.float32)[..., ::-1] / 255) for n in ('boxe', 'piscine', 'horloger', 'cape', 'bains', 'restaurant', 'vauquelot', 'lunettes', 'altana', 'chocolatier', 'electricien', 'verre')]
FNA = np.float32([.006, .0015, .002]); BANDE = np.ones((6 * 496 + EH, EW, 3), np.float32) * FNA; _y, _x = np.mgrid[0:CHT, 0:CWD]; _c = np.clip(16 - np.hypot(np.maximum(np.abs(_x - CWD / 2 + .5) - CWD / 2 + 16, 0), np.maximum(np.abs(_y - CHT / 2 + .5) - CHT / 2 + 16, 0)) + .5, 0, 1)[..., None]
for i, c_ in enumerate(CARTES): x0, y0 = 17 + 350 * (i % 2), 496 * (i // 2); BANDE[y0:y0 + CHT, x0:x0 + CWD] = c_ * _c + FNA * (1 - _c)
RES = lin(cv2.resize(cv2.imread('/home/user/ArzaUI/portfolio-sites/portfolio/img/w-restaurant.webp'), (1097, EH), interpolation=cv2.INTER_CUBIC).astype(np.float32)[..., ::-1] / 255); TETE = 176
def arza(t):   # la page d'ARZA : cases vides, puis les sites défilent, un doigt en ouvre un, et on écrit son métier
    VIDE, (PLEIN, FINI, *EC) = VI[sum(t >= q for q in T['quoi'])], VI[5:]; d = t - T['v6']
    if d >= -.02:
        n = int(born((d - .05) / 1.0) * 9); u = (.25 + .65 * dou(d / .5)) * np.clip((ye / EH - .478) / .01, 0, 1)[..., None]; W = EC[n] * (1 - u) + FINI * u; k = dou((d - 1.10) / .2)
        if k > 0: s = (ye > EH * (1 - k))[..., None]; W = W * (1 - s) + FINI * s
        return pousse(PLEIN, W, (d + .02) / .30, TETE, 'cote')
    sc = float(cles(t, T['grille'])[0]); mv = abs(float(cles(t + .006, T['grille'])[0]) - float(cles(t - .006, T['grille'])[0])) * .75; h0 = 830 - sc; V = np.roll(VIDE, -int(sc), 0) if 0 < sc < EH else VIDE.copy(); lum = .62 + .38 * born(sc / 500)
    if sc: V[max(0, EH - int(sc)):] = FNA
    a = int(round(-h0)); B_ = BANDE[np.clip(np.arange(a - 90, a + EH + 90), 0, len(BANDE) - 1)]; B_ = (cv2.blur(B_, (1, int(mv) | 1)) if mv > 4 else B_)[90:90 + EH]; m = (ye[:, 0] >= h0)[:, None, None]; V = V * (1 - m) + B_ * lum * m; V[:TETE] = VIDE[:TETE]
    if sc < 60:
        for q in T['quoi']:   # chaque paire de chiffres qui manque fait battre la case
            if -.02 < t - q < .34: V = np.roll(presse(np.roll(V, int(sc), 0), np.roll(V, int(sc), 0), t - q, .75, -.038), -int(sc), 0)
    if sc >= 630: V[TETE:TETE + 24] *= np.linspace(.2, 1, 24)[:, None, None]
    o = t - T['ouvre']
    if o > 0:   # la carte touchée s'agrandit et devient le site
        k = dou(o / .26); x0, y0, x1, y1 = [u + (v - u) * k for u, v in zip((367, 188, 703, 670), (0, 0, EW, EH))]; e = (y1 - y0) / EH; W = cv2.warpAffine(RES, np.float32([[e, 0, (x0 + x1) / 2 - 1097 * e / 2], [0, e, y0]]), (EW, EH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); m = (np.clip(xe - x0, 0, 1) * np.clip(x1 - xe, 0, 1) * np.clip(ye - y0, 0, 1) * np.clip(y1 - ye, 0, 1))[..., None]; u = dou((o - .22) / .16); V = V * (1 - m) * (1 - .6 * k) + (W * (1 - u) + PLEIN * u) * m
        if o > .75: V = presse(V, PLEIN, o - .80, .10)
    return V
def presse(V, N, dt, f=.55, g=.055):   # le bouton s'enfonce sous le doigt et s'éclaire
    if not -.05 < dt < 1.2: return V
    c = 1 - g * np.exp(-((dt - .04) / .05) ** 2); x0, y0, x1, y1 = [int(v * EW / 390) for v in (8, 258, 382, 412)]; b = N[y0:y1, x0:x1]; hh, ww = b.shape[:2]; b = cv2.warpAffine(b, np.float32([[c, 0, ww * (1 - c) / 2], [0, c, hh * (1 - c) / 2]]), (ww, hh), borderMode=cv2.BORDER_REPLICATE); V = V.copy(); V[y0:y1, x0:x1] = b * (1 + f * np.exp(-(max(dt, 0) / .16) ** 2) * (dt > 0) * np.clip((b[..., :1] - .35) * 6, 0, 1)); return V
_r = np.random.default_rng(21); GOU = [(_r.uniform(-.05, 1.1), _r.uniform(0, 1), _r.uniform(.17, .26), _r.uniform(.60, 1.02), i % 3 == 0) for i in range(150)]
def pluie(V, t):   # vraies gouttes sur les ardoises : elles tombent, s'écrasent, éclaboussent
    m = np.zeros((EH, EW), np.uint8); n = m.copy(); P4 = lambda x, y: (int(x * 16), int(y * 16))
    for x, ph, du, ys, pres in GOU:
        u = t / (du + .30) + ph; c = np.floor(u); k = (u - c) * (du + .30); x0 = ((x + c * .377) % 1.1 - .05) * EW; y1 = ys * EH; lo = 74 if pres else 46
        if k < du: y = y1 - (du - k) * (4300 if pres else 3000); cv2.line(n if pres else m, P4(x0 + (y1 - y) * .07, y), P4(x0 + (y1 - y + lo) * .07, y - lo), 150 if pres else 190, 3 if pres else 2, cv2.LINE_AA, 4)
        else:
            e = (k - du) / .30; f = int(235 * (1 - e) ** 1.3); q = .5 + .9 * (ys - .58); cv2.ellipse(m, P4(x0, y1), P4((4 + 21 * e) * q * 1.6, (1.5 + 7 * e) * q * 1.6), 0, 0, 360, f, 2, cv2.LINE_AA, 4)
            for j in (-1, 0, 1): cv2.circle(m, P4(x0 + j * 20 * e * q * 1.5, y1 - (34 - 7 * abs(j)) * q * 1.6 * (e * 2.2 - 2.2 * e * e)), int(2.1 * q * 16), f, -1, cv2.LINE_AA, 4)
    m = (m.astype(np.float32) * .62 + cv2.GaussianBlur(n, (0, 0), 1.6).astype(np.float32) * .50) / 255 * np.clip((ye / EH - .505) / .05, 0, 1); return V + m[..., None] * np.float32([.62, .70, .80])
def ecran(t):
    if t < T['dechire']:
        V = page(t)
        if T['appel'] <= t < T['remonte'] + .30: d = t - T['appel']; V = pousse(V, sonnerie(AP, d), d / .28) if t < T['remonte'] else pousse(sonnerie(AP, d), V, (t - T['remonte']) / .28, 100, 'bas')
        return V
    N_ = presse(NF, NF, t - T['tape'])
    V = pluie(N_, t) * .92
    if t >= T['appel2']: d = t - T['appel2']; V = pousse(V, sonnerie(A2, d, .532), d / .28)
    if t >= T['vide']: V = pousse(V, arza(t), (t - T['vide']) / .30)
    if t >= T['reprise']: V = pousse(V, page(0.), (t - T['reprise']) / .19)
    return V
# ---------- le doigt : trois lumières rendues par doigt.py ----------
DR = '/home/user/pub3d/entr1/doigt/'; DO = json.load(open(DR + 'doigt.json')) if os.path.exists(DR + 'doigt.json') else None
if DO: _p = {n: cv2.imread(f'{DR}doigt-{n}.png', -1).astype(np.float32) / 65535 for n in ('lampe', 'rouge', 'ecran')}; DA = _p['lampe'][..., 3]; DC = {n: np.dstack([lin(p[..., 2::-1]) * DA[..., None], DA]) for n, p in _p.items()}; DM = max(np.linalg.norm(q4('ecran')[1] - q4('ecran')[0]) / .0665 / DO['ppm'] * E * 0 + 1, 0)
def doigt(S, t, w, Ve):   # posé dans le plan de l'écran ; ombre douce qui s'écarte quand il se lève
    x, y, h = cles(t, T['doigt'])
    if not DO or x > 1.3: return S
    e = np.linalg.norm(q4('ecran')[1] - q4('ecran')[0]) / .0665 / DO['ppm'] * (1 + .05 * h); p = cv2.perspectiveTransform(np.float32([[[x * EW, y * EH]]]), ME)[0, 0]; a = np.radians(-4 + 5 * (y - .5)); c, s = np.cos(a) * e, np.sin(a) * e; X0, Y0 = DO['x'], DO['y']; M = np.float32([[c, -s, p[0] - c * X0 + s * Y0], [s, c, p[1] - s * X0 - c * Y0]])
    om = lambda dx, dy, fl: cv2.GaussianBlur(cv2.warpAffine(DA, M + np.float32([[0, 0, dx * E], [0, 0, dy * E]]), (SW, SH), flags=cv2.INTER_AREA), (0, 0), fl * E)
    S = S * (1 - (.60 - .20 * h) * om(-58 - 40 * h, 34 + 30 * h, 19 + 16 * h)[..., None]) * (1 - .74 * (1 - h) * om(-9, 8, 5)[..., None])
    li = float(Ve.mean()) * 4; q = sum(k * cv2.warpAffine(DC[n], M, (SW, SH), flags=cv2.INTER_AREA) for n, k in (('lampe', w[0] * 1.25), ('rouge', min(w[1], 1.1) * .12), ('ecran', li))); al = cv2.warpAffine(DA, M, (SW, SH), flags=cv2.INTER_AREA)[..., None]; q = q[..., :3] * DOSE; q = q.mean(-1, keepdims=True) * .22 + q * .78; return S * (1 - al) + q
DOSE = np.float32([.74, .82, .90])
_g = np.random.default_rng(9); _n = lambda s, a: cv2.GaussianBlur(_g.normal(0, 1, (EH + 80, 1)).astype(np.float32), (1, 0), sigmaX=1, sigmaY=s)[40:40 + EH, 0] * a
COUP = EW * (.50 + .10 * np.sin(np.linspace(0, 5, EH))) + _n(26, 200) + _n(6, 30) + _n(1.2, 5); FIB = COUP + 15 + np.abs(_n(5, 26)) + _n(1, 3); OLD = None
def dechire(S, t):   # l'ancien site est une feuille : elle se fend de haut en bas et les deux moitiés s'envolent
    global OLD
    p = (t - T['dechire']) / .46
    if not 0 <= p < 1: return S
    if OLD is None: OLD = page(0.) * 1.0; OLD = OLD * (1 - ILE[..., None])
    G_ = np.clip(COUP[:, None] - xe + .5, 0, 1); F_ = np.clip(FIB[:, None] - xe + .5, 0, 1); fb = np.float32([.60, .58, .55])
    for co, al, sg in ((OLD, 1 - G_, 1), (OLD * G_[..., None] + fb * (F_ - G_)[..., None], F_, -1)):
        a = sg * (.30 * sort(p * 1.5) * .5 + .55 * ent(p)); dx = sg * EW * (.02 * born(p * 6) + 1.9 * p ** 2.2); dy = EH * (-.05 * np.sin(p * 3.1) + .30 * p ** 3); cx, cy = EW / 2, EH * .98; c, s = np.cos(a), np.sin(a); A = np.float64([[c, -s, cx - c * cx + s * cy + dx], [s, c, cy - s * cx - c * cy + dy], [0, 0, 1]]); al = al * ARR; Q = cv2.warpPerspective(np.dstack([co * al[..., None], al]).astype(np.float32), ME @ A, (SW, SH), flags=cv2.INTER_LINEAR)
        o = cv2.GaussianBlur(cv2.warpPerspective(al.astype(np.float32), ME @ np.float64([[1, 0, -22 - 60 * p], [0, 1, 26 + 40 * p], [0, 0, 1]]) @ A, (SW, SH)), (0, 0), (10 + 16 * p) * E)[..., None]; S = S * (1 - .62 * o * (1 - Q[..., 3:])); S = S * (1 - Q[..., 3:]) + Q[..., :3] * (1 - .25 * p)
    return S
MSK = cv2.warpPerspective(ARR, ME, (SW, SH), flags=cv2.INTER_AREA)[..., None]; AURA = {}
def reste(t):   # l'aiguille avance par petits crans
    c = lambda x: (lambda n, f: (n + ress(f * 1.9, 1.3, 7)) / 10)(np.floor(x * 10), x * 10 % 1)
    if t < T['sonne']: return max(0, 1 - c(t) / 3) if t < 2.98 else 0.
    if t < T['remonte']: return -.036 * ress((t - T['sonne']) / .3, 1.2, 6)   # elle dépasse le zéro, qui reste lisible
    if t < T['depart']: return -.036 + 1.036 * dou((t - T['remonte']) / (T['depart'] - .10 - T['remonte']))
    r1 = 1 - c(min(t - T['depart'], T['tape'] - T['depart'])) / 3; v = T['voix']['E5']
    if t > v: r1 = max(-.036, r1 - c(t - v) / 3)
    a = T['recharge']; r1 = r1 + (1 - r1) * dou((t - a) / .34)
    return r1   # plein sur le prix, comme à la première image
POU = [(rnd.uniform(0, 1), rnd.uniform(0, 1), rnd.normal(0, 1), rnd.uniform(-1.7, -.5), rnd.uniform(.6, 2.6)) for _ in range(260)]
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
VIG = 1 - .42 * np.clip(np.hypot((np.mgrid[0:H, 0:L][1] - L / 2) / L * 1.05, (np.mgrid[0:H, 0:L][0] - H * .46) / H) - .38, 0, 1)[..., None].astype(np.float32) * 1.6
def camera(t):   # matrice plaque → image
    x, y, z, ro, inc = cles(t, T['cam']); s = t - T['sonne']; tr = np.exp(-max(0, s) * 4.5) if 0 <= s < .75 else 0; x += 5 * np.sin(t * 1.7) + 9 * tr * np.sin(s * 170); y += 4 * np.sin(t * 1.3 + 1) + 7 * tr * np.cos(s * 143); ro += .12 * np.sin(t * 1.1) + .45 * tr * np.sin(s * 120)
    for a in T['chocs']: z += .022 * np.exp(-max(0, t - a) * 9) * born((t - a) / .05)
    e = 1080 / 1350 * z / E; a = np.radians(ro); c, si = np.cos(a) * e, np.sin(a) * e; A = np.float64([[c, -si, 540 - c * x * E + si * y * E], [si, c, 960 - si * x * E - c * y * E], [0, 0, 1]]); pe = np.eye(3); pe[2, 1] = inc / 1920; pe[2, 2] = 1 - inc / 2; return pe @ A
def image(t):
    w = cles(t, T['lum']); s = t - T['sonne']; al = max(0., 1 - s / 1.6) * (.62 + .38 * np.cos(s * 2 * np.pi * 2.6)) if 0 <= s < 1.6 else 0.; w = w * [1 - .35 * al, 1, 1 - .4 * al]; w[1] += .55 * al
    S = sum(float(w[i]) * P[g] for i, g in enumerate(G)); Di = sum(float(w[i]) * D[g] for i, g in enumerate(G))
    m_ = np.clip(Di.sum(-1, keepdims=True) * 6, 0, 1); S = S * (1 - m_ * np.float32([.02, .22, .20])); A, C = table_craie(t); C = cv2.warpPerspective(C, MT, (SW, SH), flags=cv2.INTER_AREA); S = S * (1 - .5 * cv2.warpPerspective(A, MT, (SW, SH), flags=cv2.INTER_AREA)[..., None]) + C * (Di * 1.12 + .06)
    tr = np.exp(-max(0, s) * 4) * np.sin(s * 210) * 2.6 if 0 <= s < .9 else 0.; r_ = reste(t); fl = (.5 + .5 * np.cos(s * 2 * np.pi * 2.6)) * .8 if 0 <= s < .96 else .75 * np.exp(-((t - T['compris']) / .30) ** 2) if t > T['compris'] else 0.; pe, lu = cadran(r_, fl, haut(t)); S += cv2.warpPerspective(pe, MC, (SW, SH), flags=cv2.INTER_AREA) * Di; LU = cv2.warpPerspective(lu, MC, (SW, SH), flags=cv2.INTER_AREA) * (.30 + .75 * fl); S += LU
    cx, cy = q4('cadran').mean(0); 
    if tr:   # le chronomètre vibre sur l'ardoise
        d = np.hypot(X - cx, Y - cy) / (330 * E); f = np.clip((1.25 - d) / .3, 0, 1); a = np.radians(tr) * f; S = cv2.remap(np.float32(S), np.float32(cx + (X - cx) * np.cos(a) - (Y - cy) * np.sin(a) + 5 * tr / 2.6 * f), np.float32(cy + (X - cx) * np.sin(a) + (Y - cy) * np.cos(a)), cv2.INTER_LINEAR)
    V = ecran(t) * (1 - ILE[..., None]) + ILE[..., None] * .001; Ve = cv2.warpPerspective(V, ME, (SW, SH), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE); S = S * (1 - MSK) + (Ve + S * 1.0) * MSK
    p = cv2.resize(Ve * MSK + LU * 2.2, (SW // 8, SH // 8), interpolation=cv2.INTER_AREA); S += cv2.resize(cv2.GaussianBlur(p, (0, 0), 9), (SW, SH)) * .10 * (1 - MSK) * np.float32([1, 1, 1]) + cv2.resize(cv2.GaussianBlur(p, (0, 0), 3), (SW, SH)) * .05
    S = dechire(S, t); S = doigt(S, t, w, Ve * MSK)
    M = camera(t); dv = np.abs(camera(t + 1 / 120) - camera(t - 1 / 120)); mv = np.abs((lambda a, b: a[:2] / a[2] - b[:2] / b[2])(camera(t + 1 / 120) @ [SW / 2, SH * .15, 1], camera(t - 1 / 120) @ [SW / 2, SH * .15, 1])).max(); n = 1 if mv < 3 else 5
    I = sum(cv2.warpPerspective(S, camera(t + (i - (n - 1) / 2) / n / 120) if n > 1 else M, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) for i in range(n)) / n
    I = I * VIG; l_ = I.max(-1, keepdims=True); I = I * (l_ + .006) / (l_ + .040); b = cv2.resize(cv2.GaussianBlur(cv2.resize(np.clip(I - .75, 0, 1.4), (L // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 7), (L, H)); I = courbe(np.maximum(I * 1.52 - .055, 0) + b * .28); g = np.random.default_rng(int(t * IPS) % 24).normal(0, .010, (H, L, 1)).astype(np.float32)
    return (np.clip(I + g * (1 - I * .6), 0, 1)[..., ::-1] * 255 + .5).astype(np.uint8)
if __name__ == '__main__':
    O = sys.argv[1]; os.makedirs(O, exist_ok=True); a = sys.argv[2] if len(sys.argv) > 2 else f'0:{N}:1'
    if ':' in a:   # k:n:p = tous les p-ièmes morceaux de 40 images, gardés dans <dossier>/mmmm.mp4
        import subprocess; k, n, p = map(int, a.split(':'))
        for m in range(k * 40, n, p * 40):
            f = f'{O}/{m:04d}.mp4'
            if os.path.exists(f): continue
            q = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{L}x{H}', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '9', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709', f + '.t.mp4'], stdin=subprocess.PIPE)
            for i in range(m, min(n, m + 40)): q.stdin.write(image(i / IPS).tobytes())
            q.stdin.close(); q.wait(); os.replace(f + '.t.mp4', f); print(m, flush=True)
    else:
        V = [cv2.resize(image(float(t)), (432, 768), interpolation=cv2.INTER_AREA) if len(a.split(',')) > 1 else image(float(t)) for t in a.split(',')]; cv2.imwrite(O + '/pl.jpg', np.vstack([np.hstack((V[i:i + 5] + [np.zeros_like(V[0])] * 5)[:5]) for i in range(0, len(V), 5)]) if len(V) > 1 else V[0], [1, 90])
