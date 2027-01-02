# Images fixes tirées des rendus : couleurs de la cape et des lunettes, tissage, piscine la nuit, eau. À relancer quand un film est prêt.
import cv2, numpy as np, os, glob
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; D = '/home/user/pub3d/dix/'
def net(p, sat, w=None):
    i = cv2.imread(p).astype(np.float32) / 255
    if w and i.shape[1] != w: i = cv2.resize(i, (w, round(i.shape[0] * w / i.shape[1])), interpolation=cv2.INTER_LANCZOS4)
    i = i + (i - cv2.GaussianBlur(i, (0, 0), 1.1)) * .35; l = (i @ np.array([.0722, .7152, .2126], np.float32))[..., None]; return np.clip(l + (i - l) * sat, 0, 1)
def ecrit(o, i, q=84): cv2.imwrite(S + o, (i * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(o, i.shape[1], i.shape[0], os.path.getsize(S + o) // 1024, 'Ko')
for c in ('nuit', 'sapin', 'safran', 'ivoire', 'encre'): ecrit(f'cape/img/{c}.webp', net(D + f'var/cape-{c}/haut_0160.webp', 1.12))
for c in ('miel', 'encre', 'sapin', 'grenade'): ecrit(f'lunettes/img/{c}.webp', net(D + f'var/lunp-{c}/large_0160.webp', 1.22))
def film(nom, fmt, n, o, sat, w=None):
    p = D + f'rendus/{nom}/{fmt}_{n:04d}.webp'
    if os.path.exists(p): ecrit(o, net(p, sat, w))
    else: print('attente', p)
film('cape', 'haut', 160, 'cape/img/fuchsia.webp', 1.12, 900)
film('cape', 'large', 18, 'cape/img/tissage.webp', 1.12, 1600)
film('piscine', 'large', 160, 'piscine/img/nuit.webp', 1, 1600)
def coupe(nom, essais, o, sat, w=None):
    for fmt, n, (x, y, l, h) in essais:
        p = D + f'rendus/{nom}/{fmt}_{n:04d}.webp'
        if os.path.exists(p):
            i = net(p, sat); H, L = i.shape[:2]; i = i[int(y * H):int((y + h) * H), int(x * L):int((x + l) * L)]
            if w: i = cv2.resize(i, (w, round(i.shape[0] * w / i.shape[1])), interpolation=cv2.INTER_LANCZOS4)
            return ecrit(o, i)
    print('attente', o)
coupe('lagrive', [('large', 24, (0, 0, 1, 1)), ('haut', 21, (0, .42, 1, .375))], 'lagrive/img/bosse.webp', 1.1, 1080)
coupe('piscine', [('large', 93, (0, 0, 1, 1)), ('haut', 93, (0, .3, 1, .4))], 'piscine/img/eau.webp', 1.1, 960)
