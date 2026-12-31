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
TX = {'trouve': (craie(mots([('TROUVE', 24, 196, 118, 2), ('LE', 24, 328, 118, 2), ('NUMÉRO', 24, 460, 118, 2)])), BLC), 'trait': (craie(trace(np.stack([24 + 372 * u, 488 + 7 * np.sin(u * 5) - 10 * u], -1), 11), .75), RGE),
      'rate': (craie(mots([('RATÉ !', 22, 262, 158, 1)]), .70), RGE), 'client': (craie(mots([('TON CLIENT', 24, 378, 80, 2), ('AUSSI.', 24, 470, 80, 2)])), BLC), 'mieux': (craie(mots([('0,8 s', 22, 330, 186, 1)]), .72), BLC),
      'tien': (craie(mots([('ET LE', 24, 262, 156, 2), ('TIEN ?', 24, 440, 156, 2)]), .70), BLC)}
ORD = np.clip((np.mgrid[0:TH, 0:TW][1] / 470 * .55 + .45 * ((np.mgrid[0:TH, 0:TW][0] - 70) / 134 % 1)), 0, 1.4).astype(np.float32); FUM = cv2.resize(np.clip(GR3 * .5 + .5, 0, 1.6), (TW, TH))
def table_craie(t):   # (alpha, couleur) de toute la craie à l'instant t, dans le plan de l'ardoise
    A = np.zeros((TH, TW), np.float32); C = np.zeros((TH, TW, 3), np.float32)
    for n, a, b, da in T['craie']:
        if t < a: continue
        m, c = TX[n]; p = (t - a) / da; k = np.clip((p * 1.25 - ORD) / .10, 0, 1) if p < 1.2 else 1.
        if t >= b:   # la main passe : il reste un voile
            v = (t - b) / .20; w = np.clip((v * 1.5 - np.mgrid[0:TH, 0:TW][1] / 480) / .25, 0, 1).astype(np.float32); f = cv2.GaussianBlur(cv2.blur(m, (91, 9)), (0, 0), 6) * FUM * .09 * max(0., 1 - max(0, t - b - .2) / 2.5) ; q = m * k * (1 - w) + f * w
        else: q = m * k
        C = C * (1 - q[..., None]) + c * q[..., None]; A = A + q - A * q
    return A, C
# ---------- le cadran ----------
CW = 900; Yc, Xc = np.mgrid[0:CW, 0:CW].astype(np.float32) - CW / 2 + .5; RAY = np.hypot(Xc, Yc) / (CW / 2); ANG = np.arctan2(Xc, -Yc) % (2 * np.pi); MC = cv2.getPerspectiveTransform(carre(CW, CW), q4('cadran'))
def fond_cadran():
    im = Image.new('L', (CW * 2, CW * 2)); d = ImageDraw.Draw(im); c = CW
    for i in range(60): a = i / 60 * 2 * np.pi; r0, r1, w = (.80, .955, 16) if i % 20 == 0 else (.865, .955, 9) if i % 10 == 0 else (.905, .955, 5); d.line([(c + c * r0 * np.sin(a), c - c * r0 * np.cos(a)), (c + c * r1 * np.sin(a), c - c * r1 * np.cos(a))], 255, w)
    m = np.asarray(im.resize((CW, CW), Image.LANCZOS), np.float32) / 255; im = Image.new('L', (CW, CW)); d = ImageDraw.Draw(im)
    for ch, a in (('3', 0), ('1', 120), ('2', 240)): a = np.radians(a); d.text((CW / 2 + CW / 2 * .60 * np.sin(a), CW / 2 - CW / 2 * .60 * np.cos(a)), ch, 255, ANT(178), anchor='mm')
    return m, np.asarray(im, np.float32) / 255
GRAD, CHI = fond_cadran(); LIS = np.clip((1 - RAY) * CW / 4, 0, 1)
def cadran(reste, flash):   # reste : fraction qui reste (1 = trois secondes) → (peinture, lumière propre)
    a = reste * 2 * np.pi; k = np.clip((a - ANG) * RAY * CW / 2 * .7 + .5, 0, 1) * np.clip((.985 - RAY) * CW / 3, 0, 1) if reste > .002 else np.zeros_like(RAY); k = np.maximum(k, flash * np.clip((.985 - RAY) * CW / 3, 0, 1)) if flash else k
    T_ = np.float32([.012, .012, .014]) * (1 - k[..., None]) + np.float32([.80, .022, .018]) * k[..., None]; z = np.maximum(GRAD, CHI)[..., None]; T_ = T_ * (1 - z) + np.float32([.88, .84, .76]) * z
    def barre(dx=0, dy=0, fl=0):
        im = np.zeros((CW, CW), np.uint8); c = CW / 2 - .5; s, co = np.sin(a), np.cos(a); p = lambda r, l: (c + dx + CW / 2 * (r * s + l * co), c + dy + CW / 2 * (-r * co + l * s)); cv2.fillPoly(im, [np.round(np.float32([p(-.20, -.028), p(-.20, .028), p(.90, .009), p(.90, -.009)]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); cv2.circle(im, (int((c + dx) * 16), int((c + dy) * 16)), int(CW * .043 * 16), 255, -1, cv2.LINE_AA, 4); m = im.astype(np.float32) / 255; return cv2.GaussianBlur(m, (0, 0), fl) if fl else m
    T_ *= 1 - .62 * barre(9, 15, 8)[..., None]; b = barre()[..., None]; T_ = T_ * (1 - b) + np.float32([.90, .88, .82]) * b; c_ = np.clip((.030 - RAY) * CW / 3, 0, 1)[..., None]; T_ = T_ * (1 - c_) + np.float32([.03, .03, .03]) * c_
    return T_ * LIS[..., None], (k * (1 - np.maximum(z[..., 0], b[..., 0])) * LIS)[..., None] * np.float32([1., .018, .012])
# ---------- l'écran ----------
EW, EH = 720, 1572; ME = cv2.getPerspectiveTransform(carre(EW, EH), q4('ecran')); png = lambda n: lin(cv2.imread(f'{PG}{n}.png').astype(np.float32)[..., ::-1] / 255)
VX = cv2.imread(PG + 'vieux.png')[..., ::-1]; VX = np.vstack([VX, VX[-300:]]); NF = cv2.resize(png('neuf'), (EW, EH), interpolation=cv2.INTER_AREA); AP, A2, VI = (cv2.resize(png(n), (EW, EH), interpolation=cv2.INTER_AREA) for n in ('appel', 'appel2', 'vide')); ye, xe = np.mgrid[0:EH, 0:EW].astype(np.float32); ra = 92
_d = np.hypot(np.maximum(np.abs(xe - EW / 2 + .5) - (EW / 2 - ra), 0), np.maximum(np.abs(ye - EH / 2 + .5) - (EH / 2 - ra), 0)); ARR = np.clip(ra - _d + .5, 0, 1); ILE = np.clip(26 - np.hypot(np.maximum(np.abs(xe - EW / 2) - 78, 0), ye - 48) + .5, 0, 1)
NOIR = np.float32([.010, .0035, .005]) * (1 + 2.2 * np.exp(-((xe - EW * .5) ** 2 / 9e4 + (ye - EH * .42) ** 2 / 3e5)))[..., None]
BAR = 100; _b = Image.new('RGB', (EW, BAR), (226, 231, 238)); _d2 = ImageDraw.Draw(_b); _f = ImageFont.truetype('/home/user/ArzaUI/pub-fuite/public/Figtree.ttf', 38); _d2.text((92, 48), '21:47', (20, 24, 32), _f, anchor='lm'); _d2.rounded_rectangle((EW - 128, 36, EW - 76, 60), 7, outline=(20, 24, 32), width=3); _d2.rectangle((EW - 122, 42, EW - 100, 54), (20, 24, 32)); BARRE = lin(np.asarray(_b, np.float32) / 255)
def vieux(y, z, cx, flou):   # page de 980 de large, haut y, agrandie z autour de cx
    w = 980 / z; h = w * EH / EW; o = 0; n = 1 if flou < 6 else 9
    for i in range(n): m = np.float32([[EW / w, 0, -(cx * 980 - w * cx) * EW / w], [0, EW / w, BAR - (y + (i / max(1, n - 1) - .5) * flou) * EW / w]]); o = o + cv2.warpAffine(VX, m, (EW, EH), flags=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    o = lin(o / n / 255); o[:BAR] = BARRE; return o
def pvieux(t): return cles(t, T['page'])
def ecran(t):
    if t < T['ferme'] + .30 or t > T['reprise']:
        tt = t if t < T['reprise'] else 0.; y, z, cx = pvieux(tt); dv = (pvieux(tt + .008)[0] - pvieux(tt - .008)[0]) * .9; V = vieux(y, z, cx, dv) * .86
        k = ent((t - T['ferme']) / .28) if t < T['reprise'] else 0
        if k <= 0: return V
        s = 1 - .30 * sort((t - T['ferme']) / .14); q = cv2.warpAffine(np.dstack([V * ARR[..., None], ARR]), np.float32([[s, 0, EW * (1 - s) / 2], [0, s, EH * (1 - s) / 2 - k * EH * 1.0]]), (EW, EH), flags=cv2.INTER_AREA); return NOIR * (1 - q[..., 3:]) + q[..., :3]
    if T['appel'] <= t < T['remonte'] + .30:   # le client appelle quelqu'un d'autre
        k = born((t - T['appel']) / .10); z = .80 + .20 * ress((t - T['appel']) / .30, .7, 6); v = ent((t - T['remonte']) / .26); q = cv2.warpAffine(np.dstack([AP * ARR[..., None], ARR]) * k, np.float32([[z, 0, EW * (1 - z) / 2], [0, z, EH * (1 - z) / 2 - v * EH]]), (EW, EH), flags=cv2.INTER_AREA); return NOIR * (1 - q[..., 3:]) + q[..., :3]
    p = (t - T['neuf']) / .34
    if p <= 0: return NOIR
    k = ress(p, .55, 6.5) if p < 1.6 else 1.; V = NF.copy(); dt = t - T['tape']
    if dt > -.05:
        c = 1 - .055 * np.exp(-((dt - .04) / .05) ** 2); x0, y0, x1, y1 = [int(v * EW / 390) for v in (18, 268, 372, 402)]; b = NF[y0:y1, x0:x1]; hh, ww = b.shape[:2]; m = np.float32([[c, 0, ww * (1 - c) / 2], [0, c, hh * (1 - c) / 2]]); b = cv2.warpAffine(b, m, (ww, hh), borderMode=cv2.BORDER_REPLICATE); V[y0:y1, x0:x1] = b
        if dt > 0: d = np.hypot(xe - EW * .5, ye - 335 * EW / 390); r_ = 60 + 900 * sort(dt / .55); o = (np.exp(-((d - r_) / 26) ** 2) * .55 + np.exp(-(d / 62) ** 2) * .8 * (dt < .22) * (1 - dt / .22)) * max(0, 1 - dt / .55); V = V + o[..., None] * np.float32([1, .62, .45])
    if k < .999 or p < 1.6: V = NOIR * (1 - (ye > EH * (1 - k))[..., None]) + cv2.warpAffine(V, np.float32([[1, 0, 0], [0, 1, EH * (1 - k)]]), (EW, EH), borderMode=cv2.BORDER_REPLICATE) * (ye > EH * (1 - k))[..., None]
    V = V * .92
    if t >= T['appel2']: k = born((t - T['appel2']) / .10); z = .80 + .20 * ress((t - T['appel2']) / .30, .7, 6); q = cv2.warpAffine(np.dstack([A2 * ARR[..., None], ARR]) * k, np.float32([[z, 0, EW * (1 - z) / 2], [0, z, EH * (1 - z) / 2]]), (EW, EH), flags=cv2.INTER_AREA); V = V * (1 - .75 * k) * (1 - q[..., 3:]) + q[..., :3]
    if t >= T['vide']: p = (t - T['vide']) / .34; k = ress(p, .55, 6.5) if p < 1.6 else 1.; h_ = EH * (1 - k); s = (ye > h_)[..., None]; W = VI * (.90 + .10 * np.cos((t - T['vide']) * 2 * np.pi * 1.4)); V = V * (1 - s) + s * cv2.warpAffine(W, np.float32([[1, 0, 0], [0, 1, h_]]), (EW, EH), borderMode=cv2.BORDER_REPLICATE)
    return V
MSK = cv2.warpPerspective(ARR, ME, (SW, SH), flags=cv2.INTER_AREA)[..., None]; AURA = {}
def reste(t):   # l'aiguille avance par petits crans
    c = lambda x: (lambda n, f: (n + ress(f * 1.9, 1.3, 7)) / 10)(np.floor(x * 10), x * 10 % 1)
    if t < T['sonne']: return max(0, 1 - c(t) / 3) if t < 2.98 else 0.
    if t < T['remonte']: return 0.
    if t < T['depart']: return dou((t - T['remonte']) / (T['depart'] - .10 - T['remonte']))
    if t < T['reprise']: return 1 - c(min(t - T['depart'], T['tape'] - T['depart'])) / 3
    return 1.
POU = [(rnd.uniform(0, 1), rnd.uniform(0, 1), rnd.normal(0, 1), rnd.uniform(-1.7, -.5), rnd.uniform(.6, 2.6)) for _ in range(260)]
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
VIG = 1 - .42 * np.clip(np.hypot((np.mgrid[0:H, 0:L][1] - L / 2) / L * 1.05, (np.mgrid[0:H, 0:L][0] - H * .46) / H) - .38, 0, 1)[..., None].astype(np.float32) * 1.6
def camera(t):   # matrice plaque → image
    x, y, z, ro, inc = cles(t, T['cam']); s = t - T['sonne']; tr = np.exp(-max(0, s) * 4.5) if 0 <= s < .75 else 0; x += 5 * np.sin(t * 1.7) + 9 * tr * np.sin(s * 170); y += 4 * np.sin(t * 1.3 + 1) + 7 * tr * np.cos(s * 143); ro += .12 * np.sin(t * 1.1) + .45 * tr * np.sin(s * 120)
    for a in T['chocs']: z += .022 * np.exp(-max(0, t - a) * 9) * (t >= a)
    e = 1080 / 1350 * z / E; a = np.radians(ro); c, si = np.cos(a) * e, np.sin(a) * e; A = np.float64([[c, -si, 540 - c * x * E + si * y * E], [si, c, 960 - si * x * E - c * y * E], [0, 0, 1]]); pe = np.eye(3); pe[2, 1] = inc / 1920; pe[2, 2] = 1 - inc / 2; return pe @ A
def image(t):
    w = cles(t, T['lum']); s = t - T['sonne']; al = max(0., 1 - s / 1.6) * (.62 + .38 * np.cos(s * 2 * np.pi * 2.6)) if 0 <= s < 1.6 else 0.; w = w * [1 - .55 * al, 1, 1 - .5 * al]; w[1] += 1.5 * al
    S = sum(float(w[i]) * P[g] for i, g in enumerate(G)); Di = sum(float(w[i]) * D[g] for i, g in enumerate(G))
    A, C = table_craie(t); C = cv2.warpPerspective(C, MT, (SW, SH), flags=cv2.INTER_AREA); S = S * (1 - .5 * cv2.warpPerspective(A, MT, (SW, SH), flags=cv2.INTER_AREA)[..., None]) + C * (Di + .06)
    tr = np.exp(-max(0, s) * 4) * np.sin(s * 210) * 2.6 if 0 <= s < .9 else 0.; r_ = reste(t); fl = .5 + .5 * np.cos(s * 2 * np.pi * 2.6) if 0 <= s < .96 else 0.; pe, lu = cadran(r_, fl); S += cv2.warpPerspective(pe, MC, (SW, SH), flags=cv2.INTER_AREA) * Di; LU = cv2.warpPerspective(lu, MC, (SW, SH), flags=cv2.INTER_AREA) * (.30 + .75 * fl); S += LU
    cx, cy = q4('cadran').mean(0); 
    if tr:   # le chronomètre vibre sur l'ardoise
        d = np.hypot(X - cx, Y - cy) / (330 * E); f = np.clip((1.25 - d) / .3, 0, 1); a = np.radians(tr) * f; S = cv2.remap(np.float32(S), np.float32(cx + (X - cx) * np.cos(a) - (Y - cy) * np.sin(a) + 5 * tr / 2.6 * f), np.float32(cy + (X - cx) * np.sin(a) + (Y - cy) * np.cos(a)), cv2.INTER_LINEAR)
    V = ecran(t) * (1 - ILE[..., None]) + ILE[..., None] * .001; Ve = cv2.warpPerspective(V, ME, (SW, SH), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE); S = S * (1 - MSK) + (Ve + S * 1.0) * MSK
    p = cv2.resize(Ve * MSK + LU * 2.2, (SW // 8, SH // 8), interpolation=cv2.INTER_AREA); S += cv2.resize(cv2.GaussianBlur(p, (0, 0), 9), (SW, SH)) * .10 * (1 - MSK) * np.float32([1, 1, 1]) + cv2.resize(cv2.GaussianBlur(p, (0, 0), 3), (SW, SH)) * .05
    if 0 < s < .9:   # la poussière de craie saute au premier coup de sonnette
        z = np.zeros((SH, SW), np.float32)
        for a, b, c, d, e in POU: x_ = (40 + 560 * a + c * 60 * s) * E; y_ = (170 + 430 * b + (d * 330 * s + 520 * s * s)) * E; cv2.circle(z, (int(x_ * 16), int(y_ * 16)), int(e * 16 * E), float(1 - s / .9), -1, cv2.LINE_AA, 4)
        S += cv2.GaussianBlur(z, (0, 0), .9)[..., None] * (Di * .55 + .05)
    M = camera(t); dv = np.abs(camera(t + 1 / 120) - camera(t - 1 / 120)); mv = np.abs((lambda a, b: a[:2] / a[2] - b[:2] / b[2])(camera(t + 1 / 120) @ [SW / 2, SH * .15, 1], camera(t - 1 / 120) @ [SW / 2, SH * .15, 1])).max(); n = 1 if mv < 3 else 5
    I = sum(cv2.warpPerspective(S, camera(t + (i - (n - 1) / 2) / n / 120) if n > 1 else M, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) for i in range(n)) / n
    I = I * VIG; b = cv2.resize(cv2.GaussianBlur(cv2.resize(np.clip(I - .75, 0, 1.4), (L // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 7), (L, H)); I = courbe(np.maximum(I * 1.36 - .020, 0) + b * .28); g = np.random.default_rng(int(t * IPS) % 24).normal(0, .010, (H, L, 1)).astype(np.float32)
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
