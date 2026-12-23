"""Atlas dessinés par code : ouvertures, vitrines, enseignes génériques (maisons-atlas.webp + masque lumière/verre) et décalques (maisons-decal.webp).
Écrit aussi src/maisons-atlas.js (rectangles UV). Lancer avec /home/user/pub3d/boislabbe/venv/bin/python."""
import os, json, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
J = os.path.dirname(os.path.abspath(__file__)) + '/../'; OUT = J + 'public/assets/tex/'; rng = np.random.default_rng(11)
F = lambda n, s: ImageFont.truetype({'m': '/usr/share/fonts/opentype/montserrat/Montserrat-ExtraBold.otf', 'b': '/usr/share/fonts/opentype/montserrat/Montserrat-Black.otf', 'p': '/usr/local/share/fonts/arza/Poppins-800.ttf', 'a': '/usr/local/share/fonts/arza/ArchivoBlack-400.ttf', 't': '/usr/local/share/fonts/arza/Anton-400.ttf', 'n': '/usr/local/share/fonts/arza/BebasNeue-400.ttf', 'f': '/usr/local/share/fonts/arza/Fredoka-700.ttf', 'i': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 'o': '/usr/share/fonts/opentype/montserrat/Montserrat-Medium.otf'}[n], s)
T = 2048; A = np.zeros((T, T, 3), np.float32); M = np.zeros((T, T, 3), np.float32); UV = {}
def bruit(h, w, k, oct=4):
    a = np.zeros((h, w), np.float32); amp = 1; s = 0
    for o in range(oct): a += amp * cv2.resize(rng.random((max(2, k * 2 ** o * h // max(h, w) + 1), max(2, k * 2 ** o * w // max(h, w) + 1))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); s += amp; amp *= .55
    return a / s
def pose(nom, x, y, im, e, g): # e = part lumineuse, g = verre
    h, w = im.shape[:2]; A[y:y + h, x:x + w] = np.clip(im, 0, 1); M[y:y + h, x:x + w, 0] = e; M[y:y + h, x:x + w, 1] = g; m = 1.5
    UV[nom] = [round((x + m) / T, 5), round(1 - (y + h - m) / T, 5), round((x + w - m) / T, 5), round(1 - (y + m) / T, 5)]
def deg(h, w, a, b): t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]; return (np.array(a, np.float32) * (1 - t) + np.array(b, np.float32) * t) * np.ones((h, w, 1), np.float32)
R = lambda im, x0, y0, x1, y1, c: im.__setitem__((slice(max(0, int(y0)), max(0, int(y1))), slice(max(0, int(x0)), max(0, int(x1)))), c)

def rideau(w, h, c, plis=9, om=.45):
    x = np.linspace(0, plis * 2 * math.pi, w, dtype=np.float32) + bruit(1, w, 6)[0] * 4; s = .5 + .5 * np.sin(x); return np.array(c, np.float32) * ((1 - om) + om * s)[None, :, None] * np.linspace(1.05, .75, h, dtype=np.float32)[:, None, None]
def fen(k):
    S = 256; lit = k < 8; g = np.ones((S, S), np.float32)
    if lit:
        fond = [((1., .72, .38), (.72, .40, .17)), ((1., .80, .52), (.9, .58, .28)), ((1., .66, .30), (.55, .27, .10)), ((1., .90, .70), (.72, .62, .42)), ((1., .60, .28), (.42, .19, .08)), ((.95, .38, .20), (.42, .10, .05)), ((.36, .52, .9), (.10, .16, .36)), ((.45, .22, .09), (.10, .05, .03))][k]; im = deg(S, S, *fond); yy, xx = np.mgrid[0:S, 0:S]
        cx = [90, 128, 150, 128, 175, 100, 128, 128][k]; im = im * (.55 + .75 * np.exp(-((xx - cx) ** 2 + (yy - 60) ** 2) / 9000.))[..., None]
        if k == 0: R(im, 30, 150, 110, 256, (.20, .10, .05)); R(im, 150, 120, 215, 256, (.30, .15, .07)); R(im, 158, 128, 206, 170, (.55, .33, .16))
        if k == 3: R(im, 10, 40, 246, 100, (.62, .52, .38)); [R(im, a, 44, a + 54, 96, (.75, .64, .47)) for a in (14, 74, 134, 194)]; R(im, 0, 190, 256, 256, (.35, .30, .24)); R(im, 100, 150, 130, 190, (.3, .22, .2))
        if k == 4:
            cv2.fillPoly(im, [np.array([[150, 60], [200, 60], [215, 105], [135, 105]])], (1.0, .85, .55)); R(im, 173, 105, 178, 190, (.12, .06, .03)); R(im, 130, 190, 225, 256, (.15, .07, .03))
            for a in range(14): cv2.ellipse(im, (60, 200), (8, 60 + int(rng.integers(0, 25))), int(rng.integers(-60, 60)), 180, 360, (.10, .08, .03), 3)
        if k == 6: R(im, 70, 130, 190, 205, (.75, .88, 1.)); R(im, 60, 205, 200, 256, (.05, .06, .12))
        if k == 7: cv2.circle(im, (150, 185), 34, (.9, .42, .12), -1); im = cv2.GaussianBlur(im, (0, 0), 12); R(im, 146, 185, 154, 215, (.8, .6, .4)); cv2.ellipse(im, (150, 176), (4, 9), 0, 0, 360, (1, .9, .6), -1)
        if k in (0, 2, 4, 5): c = [(.95, .62, .32), 0, (.80, .45, .20), 0, (.75, .32, .12), (.75, .16, .08)][k]; b = 62 if k != 2 else 84; im[:, :b] = rideau(b, S, c, 4) * .8; im[:, S - b:] = rideau(b, S, c, 4) * .75
        if k == 1: v = rideau(S, S, (1., .82, .55), 13, .3); im = im * .35 + v * .7
        if k == 2: R(im, 0, 0, 256, 8, .2)
        e = np.full((S, S), .95, np.float32)
    else:
        im = deg(S, S, (.055, .07, .13), (.02, .025, .05)); e = np.zeros((S, S), np.float32)
        if k in (8, 11): v = rideau(S, S, (.20, .20, .24), 12, .4); im = im * .3 + v * .75
        if k == 9: b = 70; im[:, :b] = rideau(b, S, (.22, .17, .16), 4) * .7; im[:, S - b:] = rideau(b, S, (.22, .17, .16), 4) * .7
        if k == 12: [R(im, 0, y, 256, y + 7, (.17, .17, .19)) for y in range(0, 150, 9)]
        if k == 13: im[:] = 0; [R(im, 0, y, 256, y + 11, np.array((.30, .30, .31)) * (.8 + .2 * rng.random())) for y in range(0, 256, 13)]; g[:] = 0
        if k == 14: im = deg(S, S, (.02, .02, .03), (.01, .01, .02)); g[:] = .2; [cv2.fillPoly(im, [np.array([[-5, y], [261, y + d], [261, y + d + 44], [-5, y + 46]])], tuple((np.array((.20, .15, .10)) * f).tolist())) for y, d, f in ((14, 10, 1), (84, -14, .8), (150, 8, 1.1), (214, -4, .7))]
    if k == 15: im = deg(S, S, (.10, .13, .22), (.05, .06, .11)); e[:] = 0
    # cadre PVC, ombre portée intérieure
    fr = np.array((.80, .79, .76), np.float32) if k not in (5, 10) else np.array((.30, .20, .13), np.float32); q = 13; om = np.ones((S, S), np.float32); om[:q + 10] = .5; om = cv2.GaussianBlur(om, (0, 0), 6)
    im = im * om[..., None]
    if k != 13:
        for x0, x1 in ((0, q), (S - q, S), (S // 2 - q + 2, S // 2 + q - 2)): im[:, x0:x1] = fr * (.72 if x0 else .9); e[:, x0:x1] = 0; g[:, x0:x1] = 0
        for y0, y1 in ((0, q), (S - q, S)): im[y0:y1] = fr * (.62 if not y0 else 1); e[y0:y1] = 0; g[y0:y1] = 0
        for x in (q, S // 2 + q - 2): im[q:S - q, x:x + 3] *= .5
        im[S // 2 - 12:S // 2 + 6, S // 2 - 2:S // 2 + 2] = .45
    return im, e, g
for k in range(16): pose(f'fen{k}', (k % 8) * 256, (k // 8) * 256, *fen(k))

def porte(k):
    w, h = 192, 384; c = np.array([(.17, .10, .06), (.62, .62, .60), (.10, .16, .13)][k], np.float32); im = np.ones((h, w, 3), np.float32) * c * (.85 + .3 * bruit(h, w, 10))[..., None]; e = np.zeros((h, w), np.float32); g = np.zeros((h, w), np.float32)
    R(im, 0, 0, w, 10, c * .6); R(im, 0, 0, 10, h, c * 1.2); R(im, w - 10, 0, w, h, c * .7)
    def pan(x0, y0, x1, y1): R(im, x0, y0, x1, y1, c * .5); R(im, x0 + 4, y0 + 4, x1, y1, c * 1.35); R(im, x0 + 4, y0 + 4, x1 - 4, y1 - 4, c * .95)
    if k == 0: [pan(*p) for p in ((28, 200, 88, 350), (104, 200, 164, 350), (28, 120, 88, 185), (104, 120, 164, 185))]; R(im, 30, 30, 162, 100, (.95, .60, .28)); e[30:100, 30:162] = .8; g[30:100, 30:162] = 1; [R(im, x, 30, x + 4, 100, c * .8) for x in (62, 95, 128)]
    if k == 1: pan(24, 230, 168, 360); R(im, 24, 28, 168, 210, (.07, .09, .15)); g[28:210, 24:168] = 1; R(im, 94, 28, 99, 210, c)
    if k == 2: [R(im, 20, y, 172, y + 3, c * .5) for y in range(30, 370, 17)]; R(im, 78, 60, 114, 120, (.95, .66, .33)); e[60:120, 78:114] = .8
    R(im, w - 34, 196, w - 26, 226, (.7, .66, .55)); return im, e, g
for k in range(3): pose(f'porte{k}', k * 192, 512, *porte(k))
def garage(k):
    w = h = 384; c = np.array([(.70, .69, .66), (.23, .18, .15)][k], np.float32); im = np.ones((h, w, 3), np.float32) * c * (.88 + .22 * bruit(h, w, 8))[..., None]; z = np.zeros((h, w), np.float32)
    if k == 0:
        for y in range(0, h, 77): R(im, 0, y, w, y + 3, c * .45); R(im, 0, y + 3, w, y + 7, c * 1.25)
        for y in range(0, h, 77):
            for x in range(14, w - 20, 92): R(im, x, y + 16, x + 78, y + 18, c * .6); R(im, x, y + 62, x + 78, y + 64, c * 1.2)
    else: [R(im, x, 0, x + 2, h, c * .4) for x in range(0, w, 22)]
    R(im, w // 2 - 14, 230, w // 2 + 14, 238, (.12, .12, .12)); im *= (1 - .35 * np.linspace(0, 1, h)[:, None, None] ** 6); return im, z, z
for k in range(2): pose(f'garage{k}', 576 + k * 384, 512, *garage(k))
def dblporte():
    w, h = 320, 384; im = deg(h, w, (.95, .74, .46), (.55, .36, .20)); e = np.full((h, w), .85, np.float32); g = np.ones((h, w), np.float32); R(im, 0, 250, w, h, (.30, .20, .13)); R(im, 60, 90, 120, 200, (.7, .56, .4)); R(im, 200, 70, 270, 230, (.55, .40, .28))
    for x0, x1 in ((0, 12), (152, 168), (308, 320)): im[:, x0:x1] = (.13, .14, .16); e[:, x0:x1] = 0; g[:, x0:x1] = 0
    for y0, y1 in ((0, 12), (78, 88), (260, 268), (372, 384)): im[y0:y1] = (.13, .14, .16); e[y0:y1] = 0; g[y0:y1] = 0
    for x in (138, 176): R(im, x, 170, x + 6, 250, (.75, .74, .7)); e[170:250, x:x + 6] = 0
    return im, e, g
pose('dbl', 1344, 512, *dblporte())
# crépi de lumière des appartements lointains, ampoule, papier washi, blanc chaud
pose('blanc', 1664, 512, np.ones((96, 96, 3), np.float32), 1, 0); pose('croix', 1760, 512, np.zeros((96, 96, 3), np.float32) + .02, 0, .3)
im = np.zeros((96, 96, 3), np.float32) + .015; e = np.zeros((96, 96), np.float32)
for y in range(4, 96, 8):
    for x in range(4, 96, 8):
        if (32 <= x < 64) or (32 <= y < 64): cv2.circle(im, (x, y), 3, (.10, 1., .42), -1); cv2.circle(e, (x, y), 4, 1., -1)
pose('croix', 1760, 512, im, e, 0)
im = np.ones((96, 160, 3), np.float32) * (.055, .065, .13); im *= (.8 + .4 * bruit(96, 160, 30))[..., None]; pose('toile', 1856, 512, im, 0, 0)
im = np.ones((160, 160, 3), np.float32) * .55; im[:, ::20] *= .5; im[::20] *= .5; pose('grille', 1664, 624, im, 0, 0)

def etagere(k):
    w, h = 512, 256; im = deg(h, w, (.40, .37, .33), (.22, .20, .18)); n = [5, 4, 4, 5][k]; H = h // n
    P = [[(.78, .16, .12), (.85, .62, .12), (.16, .35, .62), (.2, .5, .25), (.8, .78, .72), (.55, .25, .5)], [(.10, .28, .12), (.38, .16, .06), (.5, .42, .1), (.12, .12, .16), (.55, .08, .06)], [(.72, .45, .20), (.82, .58, .28), (.62, .34, .14)], [(.90, .92, .92), (.45, .78, .55), (.35, .62, .85), (.92, .75, .35), (.9, .5, .55)]][k]
    for j in range(n):
        y1 = (j + 1) * H - 9; R(im, 0, j * H, w, j * H + 12, im[j * H, 0] * .35); x = 3
        while x < w - 6:
            c = np.array(P[rng.integers(len(P))], np.float32) * rng.uniform(.7, 1.1); rep = int(rng.integers(2, 6)); l = [int(rng.integers(14, 28)), int(rng.integers(10, 14)), int(rng.integers(34, 60)), int(rng.integers(14, 24))][k]; t = [rng.uniform(.55, .88), rng.uniform(.72, .9), rng.uniform(.3, .5), rng.uniform(.4, .75)][k] * H
            for q in range(rep):
                if x + l > w - 4: break
                if k == 1: R(im, x + 1, y1 - t * .68, x + l - 1, y1, c); R(im, x + l // 2 - 2, y1 - t, x + l // 2 + 2, y1 - t * .6, c * .9); R(im, x + 1, y1 - t * .45, x + l - 1, y1 - t * .2, (.75, .70, .55)); R(im, x + 2, y1 - t * .66, x + 4, y1 - 2, c * 2 + .1)
                elif k == 2: cv2.ellipse(im, (x + l // 2, int(y1 - t * .5)), (l // 2 - 1, int(t * .5)), 0, 0, 360, tuple(c.tolist()), -1); [cv2.line(im, (x + a, int(y1 - t * .8)), (x + a + 6, int(y1 - t * .35)), tuple((c * 1.35).tolist()), 2) for a in range(8, l - 10, 10)]
                else: R(im, x, y1 - t, x + l - 1, y1, c); R(im, x + 2, y1 - t * .7, x + l - 3, y1 - t * .4, np.clip(c * 1.7 + .12, 0, 1)); R(im, x + l - 3, y1 - t, x + l - 1, y1, c * .5)
                x += l
            x += int(rng.integers(0, 5))
        R(im, 0, y1, w, y1 + 4, (.80, .78, .74)); [R(im, a, y1 + 1, a + 14, y1 + 8, (.92, .88, .6)) for a in range(6, w, 38)]
    return im * .95, .55, 0
for k in range(4): pose(f'etag{k}', k * 512, 896, *etagere(k))
def bande(k):
    w, h = 512, 256; e = np.zeros((h, w), np.float32); g = np.ones((h, w), np.float32)
    if k == 0:
        im = deg(h, w, (1., .84, .58), (.62, .44, .26)); [R(im, x, 26, x + 90, 34, (1.3, 1.25, 1.1)) for x in (20, 200, 380)]; R(im, 0, 170, w, h, (.36, .24, .15)); [R(im, x, 120, x + 46, 200, (.28, .20, .15)) for x in (40, 150, 260, 400)]; R(im, 130, 60, 330, 130, (.10, .20, .14)); [R(im, x, 60 + int(rng.integers(0, 30)), x + 26, 110, np.array((.8, .5, .3)) * rng.uniform(.6, 1.1)) for x in range(350, 500, 32)]; e[:] = .8
    else: im = deg(h, w, (.07, .09, .16), (.03, .035, .07)); [R(im, 0, y, int(w * (.5 if k == 1 else 1)), y + 5, (.17, .17, .18)) for y in range(0, 130, 8)]
    for x in range(0, w, 128): im[:, max(0, x - 5):x + 6] = (.70, .69, .66); e[:, max(0, x - 5):x + 6] = 0; g[:, max(0, x - 5):x + 6] = 0
    for y in ((0, 9), (84, 91), (h - 9, h)): im[y[0]:y[1]] = (.68, .67, .64); e[y[0]:y[1]] = 0; g[y[0]:y[1]] = 0
    im[:, -6:] = .68; e[:, -6:] = 0; return im, e, g
for k in range(2): pose(f'bande{k}', k * 512, 1152, *bande(k))
def vitrail():
    w, h = 512, 256; S = 90; p = rng.random((S, 2)) * (w, h); yy, xx = np.mgrid[0:h, 0:w]; d = np.stack([np.hypot(xx - a, yy - b) for a, b in p]); o = np.sort(d, 0); i = d.argmin(0); C = np.array([(.75, .10, .07), (.95, .45, .10), (.10, .14, .42), (.98, .72, .30), (.45, .05, .10), (.16, .22, .55), (.9, .28, .08)], np.float32)[rng.integers(0, 7, S)]
    im = C[i] * (.6 + .5 * bruit(h, w, 12))[..., None]; pl = (o[1] - o[0]) < 5; im[pl] = .02; e = np.where(pl, 0, .8).astype(np.float32); return im, e, .6
pose('vitrail', 1024, 1152, *vitrail())
def poly(): # translucide de gymnase
    w, h = 512, 256; im = deg(h, w, (.60, .56, .48), (.44, .38, .30)); im *= (.75 + .25 * np.abs(np.sin(np.arange(w) * math.pi / 16)))[None, :, None]; return im, .35, .3
pose('poly', 1536, 1152, *poly())

# enseignes 512×128 (4:1) ; les deux premières font 1024×128
def ens(w, fond, dess, e_fond=.55, e_txt=1., sale=.25):
    S = 2; im = Image.new('RGB', (w * S, 128 * S), tuple(int(255 * v) for v in fond)); m = Image.new('L', im.size, int(255 * e_fond)); dess(ImageDraw.Draw(im), ImageDraw.Draw(m), w * S, 128 * S)
    im = np.asarray(im.resize((w, 128), Image.LANCZOS), np.float32) / 255; m = np.asarray(m.resize((w, 128), Image.LANCZOS), np.float32) / 255
    d = bruit(128, w, 9, 5); cou = bruit(1, w, 60)[0][None] * np.linspace(1, .2, 128)[:, None]; s = 1 - sale * (np.clip(d - .35, 0, 1) + .8 * np.clip(cou - .5, 0, 1)); im = im * s[..., None]; b = np.ones((128, w), np.float32); b[:3] = .3; b[-3:] = .3; b[:, :3] = .3; b[:, -3:] = .3
    return im * b[..., None], m * s * b, .15
def txt(t, f, s, c, xy=(.5, .5), e=255, anc='mm', trait=None):
    def q(d, m, w, h): p = (w * xy[0], h * xy[1]); fo = F(f, s * 2); k = dict(anchor=anc, font=fo); d.text(p, t, fill=c, **k); m.text(p, t, fill=e, **k)
    return q
def multi(*L):
    def q(d, m, w, h): [l(d, m, w, h) for l in L]
    return q
def croix(x, c, e=255):
    def q(d, m, w, h): a = h * .3; b = h * .1; X = w * x; Y = h / 2; [(d.rectangle(r, fill=c), m.rectangle(r, fill=e)) for r in ((X - a, Y - b, X + a, Y + b), (X - b, Y - a, X + b, Y + a))]
    return q
def rect(x0, y0, x1, y1, c, e): return lambda d, m, w, h: (d.rectangle((x0 * w, y0 * h, x1 * w, y1 * h), fill=c), m.rectangle((x0 * w, y0 * h, x1 * w, y1 * h), fill=e))
E_ = {}
E_['epicerie'] = (1024, (.42, .045, .04), multi(txt('ÉPICERIE', 'p', 43, (214, 150, 60), (.13, .5)), txt('•', 'p', 40, (240, 220, 190), (.262, .5)), txt('CONFISERIE', 'p', 43, (244, 232, 214), (.40, .5)), txt('•', 'p', 40, (240, 220, 190), (.54, .5)), txt('BOISSONS', 'p', 43, (214, 150, 60), (.67, .5)), txt('•', 'p', 40, (240, 220, 190), (.80, .5)), txt('FRAIS', 'p', 43, (244, 232, 214), (.905, .5))), .28)
E_['supermarche'] = (1024, (.36, .50, .10), multi(txt('SUPERMARCHÉ', 'm', 74, (250, 246, 232), (.36, .5)), rect(.66, .15, .665, .85, (240, 240, 220), 120), txt('Bois-l’Abbé', 'o', 50, (240, 240, 224), (.83, .5))), .5)
E_['pharmacie'] = (512, (.62, .64, .62), multi(txt('Pharmacie', 'f', 60, (70, 150, 40), (.5, .47)), croix(.09, (30, 235, 110)), croix(.91, (30, 235, 110))), .62)
E_['boulangerie'] = (512, (.27, .055, .04), multi(txt('Boulangerie', 'f', 60, (250, 214, 150), (.5, .42)), txt('PAIN · VIENNOISERIE', 'o', 20, (230, 170, 110), (.5, .82))), .22)
E_['boucherie'] = (512, (.03, .03, .05), multi(txt('BOUCHERIE', 'm', 62, (226, 232, 255), (.5, .42)), txt('AGNEAU · BŒUF · VOLAILLE', 'i', 22, (255, 120, 90), (.5, .82))), .06)
E_['bar'] = (512, (.025, .03, .035), multi(txt('BAR', 'a', 84, (255, 236, 214), (.32, .47)), txt('CAFÉ', 'a', 46, (255, 126, 50), (.70, .36)), txt('LOTO · JEUX', 'i', 24, (150, 230, 190), (.70, .74))), .05)
E_['bazar'] = (512, (.72, .40, .03), multi(txt('BAZAR', 'b', 76, (24, 34, 84), (.5, .5))), .42)
E_['meubles'] = (512, (.72, .40, .03), multi(txt('MEUBLES', 'b', 62, (24, 34, 84), (.36, .5)), txt('LOT', 'b', 66, (150, 26, 22), (.83, .5))), .4)
E_['grill'] = (512, (.05, .02, .02), multi(txt('GRILL', 't', 80, (255, 92, 40), (.3, .5)), txt('Tacos · Sandwichs', 'f', 30, (255, 214, 120), (.72, .5))), .06)
E_['banque'] = (512, (.05, .11, .24), multi(txt('BANQUE', 'm', 64, (240, 244, 255), (.5, .5))), .3)
E_['poste'] = (512, (.80, .55, .05), multi(txt('POSTE', 'm', 72, (24, 40, 96), (.5, .5))), .55)
E_['coiffure'] = (512, (.10, .035, .12), multi(txt('Coiffure', 'f', 66, (255, 170, 214), (.5, .48))), .12)
E_['laverie'] = (512, (.03, .17, .22), multi(txt('LAVERIE', 'n', 92, (190, 250, 255), (.5, .54))), .28)
E_['primeur'] = (512, (.05, .14, .06), multi(txt('Alimentation', 'f', 54, (246, 236, 190), (.5, .40)), txt('GÉNÉRALE', 'o', 26, (246, 200, 120), (.5, .80))), .16)
E_['analyses'] = (512, (.60, .60, .58), multi(txt('LABORATOIRE', 'm', 30, (182, 182, 178), (.5, .28)), txt('D’ANALYSES', 'm', 30, (176, 176, 172), (.5, .53)), txt('MÉDICALES', 'm', 30, (182, 182, 178), (.5, .78))), 0)
E_['solidaire'] = (512, (.66, .66, .64), multi(txt('ÉPICERIE SOLIDAIRE', 'm', 38, (30, 52, 110), (.5, .5))), .35)
E_['orthopedie'] = (512, (.03, .26, .12), multi(txt('ORTHOPÉDIE', 'm', 42, (236, 250, 240), (.5, .3)), txt('MATÉRIEL MÉDICAL', 'm', 34, (236, 250, 240), (.5, .72))), .3)
E_['pharm2'] = (512, (.14, .52, .32), multi(txt('Pharmacie', 'f', 54, (250, 255, 250), (.27, .5)), txt('du Bois-l’Abbé', 'f', 46, (250, 255, 250), (.72, .5))), .75)
x, y = 0, 1408
for n, (w, *a) in E_.items():
    if x + w > T: x, y = 0, y + 128
    pose('e_' + n, x, y, *ens(w, *a)); x += w
print('fin enseignes', x, y)
# affiches abstraites (sans marque) 128×176 en bas
def affiche(k):
    w, h = 128, 128; C = [((.78, .70, .55), (.55, .08, .06)), ((.10, .12, .25), (.85, .42, .15)), ((.70, .68, .62), (.10, .16, .30)), ((.60, .10, .08), (.86, .78, .60))][k % 4]; im = Image.new('RGB', (w * 2, h * 2), tuple(int(v * 255) for v in C[0])); d = ImageDraw.Draw(im); c = tuple(int(v * 255) for v in C[1])
    [d.ellipse((40, 30, 216, 206), fill=c), d.polygon([(0, 256), (130, 40), (256, 256)], fill=c), d.rectangle((30, 40, 226, 150), fill=c), [d.line((0, q, 256, q - 90), fill=c, width=18) for q in range(20, 380, 48)]][k % 4]
    t = ['LOTO DU QUARTIER', 'FÊTE DE LA PLACE', 'COURS DU SOIR', 'BROCANTE'][k % 4]; d.rectangle((0, 196, 256, 256), fill=tuple(int(v * 255) for v in C[0])); d.text((128, 226), t, font=F('t', 30), fill=c, anchor='mm')
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; return a * (.7 + .4 * bruit(h, w, 6))[..., None], .12, 0
for k in range(4): pose(f'aff{k}', 1824 + (k % 2) * 112, 624 + (k // 2) * 132, *[cv2.resize(affiche(k)[0], (112, 128)), .12, 0])
im8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
cv2.imwrite(OUT + 'maisons-atlas.webp', im8(A)[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88]); m = cv2.resize(M, (1024, 1024), interpolation=cv2.INTER_AREA); cv2.imwrite(OUT + 'maisons-masque.webp', im8(m)[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86])

# ---------- décalques (alpha) 2048×1024
W, Hh = 2048, 1024; D = np.zeros((Hh, W, 4), np.float32); UD = {}
def posed(n, x, y, im): h, w = im.shape[:2]; D[y:y + h, x:x + w] = im; UD[n] = [round((x + 1.5) / W, 5), round(1 - (y + h - 1.5) / Hh, 5), round((x + w - 1.5) / W, 5), round(1 - (y + 1.5) / Hh, 5)]
def tag(k):
    w, h = 512, 176; S = 2; P = [((.92, .92, .95), (.03, .03, .05)), ((.75, .10, .09), (.02, .02, .03)), ((.10, .12, .20), None), ((.86, .84, .78), (.45, .05, .07)), ((.95, .45, .12), (.05, .03, .04)), ((.05, .05, .07), None), ((.30, .36, .62), (.02, .02, .05)), ((.85, .86, .88), None)][k]
    im = np.zeros((h * S, w * S, 3), np.float32); a = np.zeros((h * S, w * S), np.float32); n = int(rng.integers(5, 8)); r = np.random.default_rng(50 + k); st = []; x = 60
    for i in range(n): # pseudo-lettres : boucles et crochets, illisibles exprès
        l = (w * S - 120) / n; q = r.integers(0, 4); u = np.linspace(0, 1, 40); cx = x + l * .5; cy = h * S * .5; H = h * S * .32
        if q == 0: X = cx + l * .42 * np.cos(u * 5.2 + .8); Y = cy + H * np.sin(u * 5.2 + .8)
        elif q == 1: X = cx + l * .4 * (2 * u - 1) + l * .12 * np.sin(u * 9); Y = cy + H * np.where(u < .5, 1 - 4 * u, 4 * u - 3)
        elif q == 2: X = cx + l * .38 * np.sin(u * 6.3); Y = cy - H + 2 * H * u
        else: X = cx - l * .3 + l * .7 * np.clip(u * 2 - 1, 0, 1) ; Y = cy - H + 2 * H * np.clip(u * 2, 0, 1) - H * .6 * np.clip(u * 2 - 1, 0, 1) ** 2
        st.append(np.stack([X + r.normal(0, 3), Y + r.normal(0, 8)], 1).astype(np.int32)); x += l
    st.append(np.array([[50, int(h * S * .88)], [int(w * S * .5), int(h * S * .8)], [w * S - 60, int(h * S * .9)]], np.int32)); e = 26 if P[1] else 12
    if P[1]: [cv2.polylines(a, [s], False, 1., e + 20, cv2.LINE_AA) for s in st[:-1]]; im[:] = P[1]; b = a.copy(); b[:] = 0; [cv2.polylines(b, [s], False, 1., e, cv2.LINE_AA) for s in st[:-1]]; g = np.linspace(1.1, .6, h * S)[:, None, None]; im = im * (1 - b[..., None]) + np.array(P[0], np.float32) * g * b[..., None]
    else: im[:] = P[0]; [cv2.polylines(a, [s], False, 1., e, cv2.LINE_AA) for s in st]
    for q in range(7): X = int(r.integers(60, w * S - 60)); Y = int(h * S * r.uniform(.5, .75)); L = int(r.integers(30, 110)); cv2.line(a, (X, Y), (X, Y + L), .8, 4, cv2.LINE_AA) if a[Y, X] > .5 else None
    a = np.clip(cv2.GaussianBlur(a, (0, 0), 2.2) * 1.15, 0, 1) * (.78 + .3 * bruit(h * S, w * S, 40)); a = np.clip(a, 0, .96); o = np.dstack([im, a]); return cv2.resize(o, (w, h), interpolation=cv2.INTER_AREA)
for k in range(8): posed(f'tag{k}', (k % 4) * 512, (k // 4) * 176, tag(k))
NOMS = ['GROUPE SCOLAIRE ANATOLE FRANCE', 'ÉCOLE MATERNELLE ANATOLE FRANCE', 'COLLÈGE ELSA TRIOLET', 'COLLÈGE NICOLAS BOILEAU', 'GROUPE SCOLAIRE JACQUES-SOLOMON', 'ÉGLISE JEAN-XXIII', 'MAIRIE ANNEXE DU BOIS-L’ABBÉ', 'GYMNASE LÉO LAGRANGE', 'GYMNASE LÉON LAGRANGE', 'MAISON POUR TOUS JOSÉPHINE BAKER', 'POLICE', 'CRÈCHE DÉPARTEMENTALE RODIN', 'GYMNASE JEAN GUIMIER', 'CENTRE MUNICIPAL LA COLLINE', 'MÉDIATHÈQUE', 'MOSQUÉE AL AMINE', 'CRÈCHE VILLA LORRAINE', 'LYCÉE GABRIEL PÉRI']
for k, t in enumerate(NOMS):
    im = Image.new('L', (2048, 96), 0); fo = F('m', 74); L = fo.getlength(t); fo = F('m', int(74 * min(1, 2000 / L))); L = fo.getlength(t); ImageDraw.Draw(im).text((24, 48), t, font=fo, fill=255, anchor='lm'); a = np.asarray(im.resize((1024, 48), Image.LANCZOS), np.float32) / 255; o = np.dstack([np.ones((48, 1024, 3), np.float32), a]); x, y = (k % 2) * 1024, 352 + (k // 2) * 48; posed(f'n{k}', x, y, o); q = UD[f'n{k}']; q[2] = round((x + min(1022, L / 2 + 24)) / W, 5); q.append(round(min(1022, L / 2 + 24) / 48, 2))
def tache(k):
    h = w = 240; a = bruit(h, w, 6, 5); yy, xx = np.mgrid[0:h, 0:w] / 240.; b = np.clip(1 - np.abs(xx - .5) * 2, 0, 1) ** .5
    if k == 0: c = bruit(1, w, 50, 3)[0]; L = np.clip((c - .38) * 2.6, 0, 1); al = np.clip(1 - yy / np.maximum(.05, L), 0, 1) * .75 * b; col = (.03, .03, .03)
    if k == 1: al = np.clip((a - .42) * 4, 0, .8) * b * np.clip((yy - .25) * 1.6, 0, 1); col = (.05, .075, .03)
    if k == 2:
        al = np.zeros((h, w), np.float32)
        for q in range(4):
            p = [rng.uniform(60, 180), rng.uniform(0, 40)]; d = rng.uniform(1, 2)
            for s in range(60): r = [p[0] + rng.normal(0, 4) + (d - 1.5) * 3, p[1] + rng.uniform(2, 5)]; cv2.line(al, tuple(map(int, p)), tuple(map(int, r)), .9, 1 + (s < 20), cv2.LINE_AA); p = r
        col = (.02, .02, .02)
    if k == 3: al = np.clip((a - .5) * 6, 0, .85) * b * np.clip(1 - np.abs(yy - .5) * 2, 0, 1) ** .4; col = (.30, .28, .26)
    return np.dstack([np.ones((h, w, 3), np.float32) * col, al.astype(np.float32)])
for k in range(4): posed(f'tache{k}', k * 240, 784, tache(k))
import subprocess
# bourrage des couleurs sous alpha nul, pour éviter les liserés
rgb = D[:, :, :3].copy(); al = D[:, :, 3]
for s in (2, 4, 8): b = cv2.GaussianBlur(al, (0, 0), s) + 1e-4; f = cv2.GaussianBlur(rgb * al[..., None], (0, 0), s) / b[..., None]; k = (al < .02)[..., None] & (rgb.sum(2, keepdims=True) == 0); rgb = np.where(k, f, rgb)
cv2.imwrite(OUT + 'maisons-decal.webp', np.dstack([im8(rgb)[:, :, ::-1], im8(al)]), [cv2.IMWRITE_WEBP_QUALITY, 88])
open(J + 'src/maisons-atlas.js', 'w').write('// Généré par tools/maisons_atlas.py : [u0, v0, u1, v1]\nexport const UV = ' + json.dumps(UV, separators=(',', ':')) + ';\nexport const UD = ' + json.dumps(UD, separators=(',', ':')) + ';\n')
for f in ('atlas', 'masque', 'decal'): print(f, os.path.getsize(f'{OUT}maisons-{f}.webp') // 1024, 'Ko')
R_ = J + 'raw/maisons/'; cv2.imwrite(R_ + 'atlas.jpg', im8(A)[::2, ::2, ::-1]); g = np.full((Hh, W, 3), .45); cv2.imwrite(R_ + 'decal.jpg', im8(g * (1 - al[..., None]) + rgb * al[..., None])[::1, ::1, ::-1][::2, ::2])
