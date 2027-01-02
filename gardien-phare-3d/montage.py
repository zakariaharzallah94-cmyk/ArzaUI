#!/usr/bin/env python3
"""Montage « Le gardien du phare » (3D Blender) : 35 rendus fixes + profondeur -> plans animés à 24 i/s.

Parallaxe réelle : la carte de profondeur de chaque rendu (D##.png, 0,2/distance) fait glisser le premier plan
plus que le fond pendant les mouvements de caméra. Les effets (faisceau, flamme, vapeur, vagues) sont posés aux
positions exportées par Blender (renders/<dossier>/meta.json).
Ancien en-tête (version 2D) :

Animation sans vidéo IA : zoom / panoramique lent (Ken Burns) avec légère parallaxe (le bas de l'image glisse plus
que le haut), effets procéduraux (flamme qui vacille, faisceau du phare qui tourne, pluie, éclairs doux, brume,
vagues qui ondulent, souvenirs en sépia où l'écharpe rouge garde sa couleur, lampe qui s'éteint, vapeur du thé),
puis rendu « pellicule » : étalonnage chaud délavé, halo des lumières, grain, vignettage, scintillement, poussières,
léger flottement de l'image. Coupes franches, fondus sur les souvenirs et la fin. Tout est déterministe.

Usage :
  python3 montage.py                       # vidéo muette -> out/video-muette.mp4 (puis son.py pour le son)
  python3 montage.py --stills 0,30,300     # images fixes -> out/stills/fNNNN.png
  python3 montage.py --test                # avec les images de test (img-test/) au lieu de img/
Entrées : renders/final/P01.png … P35.png + D##.png + meta.json, timing.json (timing.py, d'après la voix).
"""
import argparse
import json
import math
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import shots as S

W, H, FPS = 1080, 1920, 24
ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = '/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf'
LW, LH = W // 4, H // 4  # basse résolution pour les lumières (lisses de toute façon)
ASPECT = H / W

RENDERS = os.path.join(ROOT, 'renders', os.environ.get('RENDERS', 'final'))
META = json.load(open(os.path.join(RENDERS, 'meta.json'))) if os.path.exists(os.path.join(RENDERS, 'meta.json')) else {}
PARAMS = {}
for _k, _m in META.items():
    _p = {}
    if 'lantern' in _m and _m['lantern'][2] > 0:
        _p['beam'] = tuple(_m['lantern'][:2])
    if _m.get('flames'):
        _p['flame'] = tuple(_m['flames'][0][:2])
    if _m.get('cups'):
        _p['steam'] = [tuple(c[:2]) for c in _m['cups']]
    if 'horizon' in _m:
        _p['horizon'] = min(max(_m['horizon'], 0.05), 0.95)
    PARAMS[int(_k)] = _p
for _n, _extra in {19: dict(strikes=[0.25, 1.15]), 21: dict(strikes=[0.15], flash=0.35), 3: dict(glow_at=(0.5, 0.45)),
                   30: dict(sub_y=0.2), 1: dict(sub_y=0.81)}.items():
    PARAMS.setdefault(_n, {}).update(_extra)
DISSOLVE = {10: 10, 13: 10, 35: 12}  # plan -> nombre d'images de fondu enchaîné à son entrée
KEYWORDS = {'jules': (232, 96, 76), 'lumière': (247, 200, 120), 'phare': (247, 200, 120)}

MOVES = {  # zoom début, zoom fin, décalage x début, fin, décalage y début, fin (fractions de l'image)
    'in': (1.00, 1.07, 0, 0, 0, 0),
    'out': (1.07, 1.00, 0, 0, 0, 0),
    'l': (1.07, 1.07, 0.02, -0.02, 0, 0),
    'r': (1.07, 1.07, -0.02, 0.02, 0, 0),
    'up': (1.07, 1.07, 0, 0, 0.02, -0.02),
    'down': (1.07, 1.07, 0, 0, -0.02, 0.02),
    'still': (1.03, 1.05, 0, 0, 0, 0),
}
PARALLAX = 16.0  # décalage maximal (px de sortie) entre le premier plan et le fond, d'un bout à l'autre du plan
PRE = 1.12  # marge pour le zoom et la parallaxe (rendus en 1242×2208 = 1,15× le cadre)


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return 0.7 * u + 0.3 * (u * u * (3 - 2 * u))


def smooth(a, b, x):
    u = np.clip((x - a) / (b - a), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def hash01(*k):
    """Nombre pseudo-aléatoire déterministe dans [0, 1)."""
    h = 2166136261
    for v in k:
        h = ((h ^ (int(v) & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 1274126177) & 0xFFFFFFFF
    return (h & 0xFFFFFF) / float(0x1000000)


# ------------------------------------------------------------------------------------------------ timing
def load_timing():
    p = os.path.join(ROOT, 'timing.json')
    if os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    t, shots = 0.0, []
    for _ in S.SHOTS:  # provisoire (pas encore de voix) : 1,9 s par plan
        shots.append([round(t, 3), round(t + 1.9, 3)])
        t += 1.9
    return {'shots': shots, 'groups': [], 'duration': round(t + 0.8, 3)}


# ------------------------------------------------------------------------------------------------ images
class Images:
    def __init__(self, folder):
        self.folder, self.cache = folder, {}

    def get(self, n):
        if n not in self.cache:
            if len(self.cache) > 3:
                self.cache.pop(next(iter(self.cache)))
            path = os.path.join(self.folder, f'P{n:02d}.png')
            if not os.path.exists(path):
                raise FileNotFoundError(f'rendu du plan {n} manquant : {path}')
            im = cv2.cvtColor(cv2.imread(path, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)
            h, w = im.shape[:2]
            s = max(W / w, H / h) * PRE
            interp = cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4
            im = cv2.resize(im, (round(w * s), round(h * s)), interpolation=interp)
            dp = os.path.join(self.folder, f'D{n:02d}.png')
            depth = None
            if os.path.exists(dp):
                d = cv2.imread(dp, cv2.IMREAD_UNCHANGED).astype(np.float32)
                if d.ndim == 3:
                    d = d[..., 0]
                d = cv2.resize(d, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR)
                lo, hi = np.percentile(d, 2), np.percentile(d, 98)
                d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1.2)
                # point de netteté : la profondeur du centre de l'image reste immobile
                ch, cw = d.shape[0] // 2, d.shape[1] // 2
                focus = float(np.median(d[ch - ch // 4:ch + ch // 4, cw - cw // 4:cw + cw // 4]))
                depth = (d - focus).astype(np.float32)
            self.cache[n] = (im, depth)
        return self.cache[n]


# ------------------------------------------------------------------------------------------------ précalculs
_ly, _lx = np.mgrid[0:LH, 0:LW].astype(np.float32)
LX, LY = (_lx + 0.5) / LW, (_ly + 0.5) / LH
_yy = np.arange(H, dtype=np.float32)
_xx = np.arange(W, dtype=np.float32)
GX, GY = np.meshgrid(_xx, _yy)
_r = np.sqrt(((GX - W / 2) / (W / 2)) ** 2 + ((GY - H / 2) / (H / 2)) ** 2 * 0.62)
VIGNETTE = (1.0 - 0.30 * np.clip(_r / 1.25, 0, 1) ** 2.4)[..., None].astype(np.float32)
del _r

_rng = np.random.default_rng(1950)
GRAIN = [_rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32) for _ in range(12)]


def _fbm(seed, h, w, octaves=5):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gh, gw = max(2, h >> (5 - o)), max(2, w >> (5 - o))
        g = rng.random((gh, gw)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


MIST = _fbm(7, LH, LW * 3)
STEAM = _fbm(11, LH * 2, LW)


# ------------------------------------------------------------------------------------------------ caméra
def view(shot, u, frame_idx):
    """Matrice (sortie -> source) du plan à l'avancement u, avec flottement de pellicule."""
    z0, z1, x0, x1, y0, y1 = MOVES[shot['move']]
    e = ease(u)
    z = z0 + (z1 - z0) * e
    dx = x0 + (x1 - x0) * e
    dy = y0 + (y1 - y0) * e
    fx, fy = PARAMS.get(shot['n'], {}).get('focus', (0.5, 0.5))
    return z, dx, dy, fx, fy


def warp(src, depth, shot, u, frame_idx):
    hs, ws = src.shape[:2]
    z, dx, dy, fx, fy = view(shot, u, frame_idx)
    k = PRE / z
    cx = ws * (fx + (0.5 - fx) / z) + dx * W * k
    cy = hs * (fy + (0.5 - fy) / z) + dy * H * k
    half_w, half_h = W / 2 * k, H / 2 * k
    cx = min(max(cx, half_w * 1.03), ws - half_w * 1.03)
    cy = min(max(cy, half_h * 1.03), hs - half_h * 1.03)
    t = frame_idx / FPS
    gx = 0.5 * math.sin(t * 2.1 + 0.3) + 0.25 * math.sin(t * 5.3 + 1.1)
    gy = 0.45 * math.sin(t * 1.7 + 2.0) + 0.2 * math.sin(t * 4.1)
    A = np.float32([[k, 0, cx - W / 2 * k + gx * k], [0, k, cy - H / 2 * k + gy * k]])
    geo = (cx, cy, k, ws, hs)
    if depth is None:
        out = cv2.warpAffine(src, A, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
        return out, geo
    rel = cv2.warpAffine(depth, A, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    p = (ease(u) - 0.5) * PARALLAX * k  # en pixels source
    map_x = GX * k + A[0, 2]
    map_y = GY * k + A[1, 2]
    mv = shot['move']
    if mv in ('l', 'r'):
        map_x = map_x + (1 if mv == 'r' else -1) * p * rel
    elif mv in ('up', 'down'):
        map_y = map_y + (1 if mv == 'down' else -1) * p * rel
    else:  # travelling avant/arrière : le premier plan grossit plus vite que le fond
        sgn = 1 if mv in ('in', 'still') else -1
        map_x = map_x - sgn * p * rel * (GX - W / 2) / (W / 2) * 0.8
        map_y = map_y - sgn * p * rel * (GY - H / 2) / (H / 2) * 0.8
    out = cv2.remap(src, map_x.astype(np.float32), map_y.astype(np.float32), cv2.INTER_CUBIC,
                    borderMode=cv2.BORDER_REFLECT)
    return out, geo


def to_screen(pos, geo):
    """Position (fraction de l'image source) -> fraction de l'écran, en suivant le cadrage du plan."""
    cx, cy, k, ws, hs = geo
    return ((pos[0] * ws - cx) / k + W / 2) / W, ((pos[1] * hs - cy) / k + H / 2) / H


# ------------------------------------------------------------------------------------------------ effets
def screen(img, layer, color, amount):
    add = cv2.resize(layer, (W, H), interpolation=cv2.INTER_LINEAR)[..., None] * (np.float32(color) * amount)
    return 1.0 - (1.0 - img) * (1.0 - np.clip(add, 0, 1))


def radial(px, py, sigma):
    d2 = (LX - px) ** 2 + ((LY - py) * ASPECT) ** 2
    return np.exp(-d2 / (2 * sigma * sigma)).astype(np.float32)


def fx_flame(img, t, pos):
    f = 0.80 + 0.10 * math.sin(t * 38.3) + 0.07 * math.sin(t * 61.0 + 1.3) + 0.05 * math.sin(t * 95.5 + 0.4)
    img = screen(img, radial(pos[0], pos[1], 0.16), (1.0, 0.62, 0.26), 0.42 * f)
    return screen(img, radial(pos[0], pos[1], 0.035), (1.0, 0.85, 0.55), 0.55 * f)


def fx_beam(img, t, pos, period=6.0):
    psi = 2 * math.pi * t / period + 0.9
    dirx, toward = math.cos(psi), math.sin(psi)
    vx, vy = LX - pos[0], (LY - pos[1]) * ASPECT
    dist = np.sqrt(vx * vx + vy * vy) + 1e-4
    ang = np.arctan2(vy, vx)
    target = 0.035 if dirx >= 0 else math.pi - 0.035
    dang = np.angle(np.exp(1j * (ang - target))).astype(np.float32)
    width = 0.045 + 0.10 * (1 - abs(dirx))
    beam = np.exp(-dang * dang / (2 * width * width)) * np.exp(-dist / 0.85) * abs(dirx) ** 0.6
    beam *= 0.75 + 0.5 * cv2.resize(MIST, (LW, LH))  # rayon « dans la brume »
    flare = np.exp(-dist * dist / (2 * 0.025 ** 2)) * (0.5 + 0.5 * max(toward, 0) ** 3)
    halo = np.exp(-dist * dist / (2 * 0.10 ** 2)) * 0.6 * max(toward, 0) ** 2
    img = screen(img, beam.astype(np.float32), (1.0, 0.93, 0.72), 0.40)
    return screen(img, (flare + halo).astype(np.float32), (1.0, 0.95, 0.80), 0.75)


def fx_glow(img, pos, amount=0.30):
    return screen(img, radial(pos[0], pos[1], 0.22), (1.0, 0.78, 0.45), amount)


def fx_rain(img, frame_idx):
    t = frame_idx / FPS
    layer = np.zeros((H, W), np.uint8)
    for i in range(240):
        sx, sy, sl = hash01(i, 1), hash01(i, 2), hash01(i, 3)
        speed = 1900 + 900 * sl
        x = (sx * (W + 400) - t * speed * 0.26) % (W + 400) - 200
        y = (sy * (H + 400) + t * speed) % (H + 400) - 200
        L = 45 + 55 * sl
        cv2.line(layer, (int(x), int(y)), (int(x - L * 0.26), int(y + L)), 255 if sl > 0.5 else 170, 2, cv2.LINE_AA)
    layer = cv2.GaussianBlur(layer, (3, 3), 0).astype(np.float32) / 255.0
    return np.clip(img * (1 - 0.18 * layer[..., None]) + layer[..., None] * np.float32((0.78, 0.84, 0.95)) * 0.30, 0, 1)


def fx_lightning(img, local_t, strikes, flash=1.0):
    env = 0.0
    for s in strikes:
        d = local_t - s
        for off, a in ((0.0, 1.0), (0.13, 0.6)):
            dd = d - off
            if 0 <= dd < 0.6:
                env = max(env, a * (dd / 0.04 if dd < 0.04 else math.exp(-(dd - 0.04) / 0.10)))
    env *= flash
    if env <= 0:
        return img
    return np.clip(img * (1 + 0.55 * env) + np.float32((0.70, 0.78, 0.95)) * 0.20 * env, 0, 1)


def fx_mist(img, t, amount=0.16):
    off = int(t * 9) % (LW * 2)
    layer = MIST[:, off:off + LW]
    band = (0.6 + 0.4 * np.sin(LY * math.pi)).astype(np.float32)
    return screen(img, layer * band, (0.86, 0.89, 0.96), amount)


def fx_waves(img, t, horizon):
    ramp = smooth(horizon * H, horizon * H + 0.12 * H, _yy)
    dxr = ramp * (2.0 * np.sin(2 * np.pi * (_yy / 38.0 + 0.30 * t)) + 1.0 * np.sin(2 * np.pi * (_yy / 15.0 - 0.55 * t)))
    dyc = 0.9 * np.sin(2 * np.pi * (_xx / 150.0 + 0.22 * t))
    map_x = GX + dxr[:, None]
    map_y = GY + ramp[:, None] * dyc[None, :]
    return cv2.remap(img, map_x.astype(np.float32), map_y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def fx_sepia(img):
    lum = img[..., 0] * 0.30 + img[..., 1] * 0.59 + img[..., 2] * 0.11
    sep = lum[..., None] * np.float32((1.07, 0.91, 0.68)) + np.float32((0.05, 0.03, 0.0))
    red = np.clip((img[..., 0] - np.maximum(img[..., 1], img[..., 2]) - 0.12) / 0.15, 0, 1)
    red = cv2.GaussianBlur(red, (0, 0), 2)[..., None]  # l'écharpe rouge reste rouge
    soft = cv2.GaussianBlur(sep, (0, 0), 1.6)
    out = (sep * 0.65 + soft * 0.35) * (1 - red) + img * red
    return np.clip(out * (0.9 + 0.1 * VIGNETTE), 0, 1)


def fx_steam(img, t, cups):
    acc = np.zeros((LH, LW), np.float32)
    off = int(t * 40) % LH
    tex = STEAM[off:off + LH, :]  # la fenêtre descend dans la texture : la vapeur monte
    for (px, py) in cups:
        wob = 0.012 * np.sin(LY * 40 + t * 2.0)
        band = np.exp(-((LX - px - wob) ** 2) / (2 * 0.028 ** 2)) * smooth(py, py - 0.16, LY) * smooth(py - 0.20, py - 0.10, LY)
        acc += band * tex
    return screen(img, np.clip(acc, 0, 1), (1.0, 0.98, 0.94), 0.55)


def bloom(img, amount):
    small = cv2.resize(img, (LW, LH), interpolation=cv2.INTER_AREA)
    hi = np.clip(small - 0.58, 0, 1) * 2.0
    hi = cv2.GaussianBlur(hi, (0, 0), 5)
    up = cv2.resize(hi, (W, H), interpolation=cv2.INTER_LINEAR)
    return 1.0 - (1.0 - img) * (1.0 - np.clip(up * np.float32((1.0, 0.85, 0.65)) * amount, 0, 1))


def film(img, frame_idx):
    """Étalonnage chaud délavé, vignettage, scintillement, grain, poussières."""
    lum = img[..., 0:1] * 0.3 + img[..., 1:2] * 0.59 + img[..., 2:3] * 0.11
    img = lum + 0.96 * (img - lum)
    img = img * np.float32((1.02, 1.0, 0.97)) * 0.97 + np.float32((0.012, 0.010, 0.008))
    t = frame_idx / FPS
    flick = 1.0 + 0.010 * math.sin(t * 47.0) + 0.008 * math.sin(t * 13.7 + 0.5)
    img = img * VIGNETTE * flick
    gi = frame_idx // 2  # grain renouvelé une image sur deux (« en deux », comme l'animation de l'époque)
    g = GRAIN[gi % len(GRAIN)]
    g = np.roll(g, (int(hash01(gi, 9) * 400), int(hash01(gi, 8) * 300)), axis=(0, 1))
    g = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)
    img = img + g[..., None] * 0.016 * (0.6 + 0.4 * (1 - lum))
    out = np.clip(img * 255.0, 0, 255).astype(np.uint8)
    # poussières : quelques points rares, une fine rayure de temps en temps
    if hash01(frame_idx, 3) < 0.30:
        for j in range(1 + int(hash01(frame_idx, 4) * 2)):
            x, y = int(hash01(frame_idx, 10 + j) * W), int(hash01(frame_idx, 20 + j) * H)
            r = 1 + int(hash01(frame_idx, 30 + j) * 2.5)
            c = (52, 40, 30) if hash01(frame_idx, 40 + j) < 0.7 else (236, 228, 210)
            cv2.circle(out, (x, y), r, c, -1, cv2.LINE_AA)
    if hash01(frame_idx // 2, 77) < 0.04:
        x = int(hash01(frame_idx // 2, 78) * W)
        cv2.line(out, (x, 0), (x + 6, H), (226, 218, 200), 1, cv2.LINE_AA)
    return out


# ------------------------------------------------------------------------------------------------ sous-titres
_font_cache = {}


def subtitle_image(text, size=86):
    key = (text, size)
    if key in _font_cache:
        return _font_cache[key]
    font = ImageFont.truetype(FONT, size)
    words = text.split()
    lines, cur = [], ''
    for w in words:  # deux lignes au plus, 860 px de large au plus
        test = (cur + ' ' + w).strip()
        if font.getlength(test) > 860 and cur:
            lines.append(cur)
            cur = w
        else:
            cur = test
    lines.append(cur)
    pad, lh = 40, int(size * 1.18)
    wmax = int(max(font.getlength(l) for l in lines)) + 2 * pad
    hmax = lh * len(lines) + 2 * pad
    base = Image.new('RGBA', (wmax, hmax), (0, 0, 0, 0))
    shadow = Image.new('RGBA', (wmax, hmax), (0, 0, 0, 0))
    ds, d = ImageDraw.Draw(shadow), ImageDraw.Draw(base)
    for i, line in enumerate(lines):
        y = pad + i * lh
        x = (wmax - font.getlength(line)) / 2
        ds.text((x + 3, y + 6), line, font=font, fill=(20, 12, 6, 170))
        # mot par mot pour colorer les mots-clés
        cx = x
        for wi, w in enumerate(line.split(' ')):
            token = w.strip('.,…?!;:«»').lower()
            col = KEYWORDS.get(token, (255, 244, 220))
            d.text((cx, y), w, font=font, fill=col + (255,), stroke_width=5, stroke_fill=(36, 22, 12, 255))
            cx += font.getlength(w + ' ')
    shadow = shadow.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(shadow, base)
    arr = np.asarray(img).astype(np.float32) / 255.0
    _font_cache[key] = arr
    return arr


def draw_subtitles(img, t, groups, sub_y):
    for g in groups:
        if g['s'] - 0.05 <= t < g['e']:
            a = min(1.0, (t - g['s'] + 0.05) / 0.12, (g['e'] - t) / 0.10)
            if a <= 0:
                continue
            arr = subtitle_image(g['t'])
            h, w = arr.shape[:2]
            lift = int(10 * (1 - min(1.0, (t - g['s'] + 0.05) / 0.2)))
            y0 = int(sub_y * H - h / 2) + lift
            x0 = int(W / 2 - w / 2)
            y1, x1 = max(y0, 0), max(x0, 0)
            sub = arr[y1 - y0:y1 - y0 + min(h, H - y1), x1 - x0:x1 - x0 + min(w, W - x1)]
            region = img[y1:y1 + sub.shape[0], x1:x1 + sub.shape[1]]
            al = sub[..., 3:4] * a
            img[y1:y1 + sub.shape[0], x1:x1 + sub.shape[1]] = region * (1 - al) + sub[..., :3] * al
    return img


# ------------------------------------------------------------------------------------------------ rendu d'une image
def shot_frame(images, shot, local_t, dur, frame_idx):
    n = shot['n']
    prm = PARAMS.get(n, {})
    u = local_t / max(dur, 1e-3)
    src, depth = images.get(n)
    img8, geo = warp(src, depth, shot, u, frame_idx)
    img = img8.astype(np.float32) / 255.0
    t = frame_idx / FPS
    fx = shot['fx']
    if 'waves' in fx:
        img = fx_waves(img, t, prm.get('horizon', 0.6))
    if 'sepia' in fx:
        img = fx_sepia(img)
    if 'mist' in fx:
        img = fx_mist(img, t)
    if 'beam' in fx:
        img = fx_beam(img, t, to_screen(prm.get('beam', (0.5, 0.3)), geo))
    if 'flame' in fx:
        img = fx_flame(img, t, to_screen(prm.get('flame', (0.5, 0.5)), geo))
    if 'glow' in fx:
        img = fx_glow(img, to_screen(prm.get('glow_at', (0.5, 0.45)), geo))
    if 'steam' in fx:
        img = fx_steam(img, t, [to_screen(c, geo) for c in prm.get('steam', [(0.45, 0.55)])])
    if 'rain' in fx:
        img = fx_rain(img, frame_idx)
    if 'lightning' in fx:
        img = fx_lightning(img, local_t, prm.get('strikes', [0.3]), prm.get('flash', 1.0))
    if 'darken' in fx:
        img = img * (1.0 - 0.72 * float(smooth(0.15, 0.85, u)))
    img = bloom(img, 0.35 if 'glow' in fx or 'flame' in fx else 0.12)
    return img


def render_frame(images, timing, frame_idx):
    t = frame_idx / FPS
    spans = timing['shots']
    k = 0
    while k + 1 < len(spans) and t >= spans[k + 1][0]:
        k += 1
    shot = S.SHOTS[k]
    s0, s1 = spans[k]
    img = shot_frame(images, shot, t - s0, s1 - s0, frame_idx)
    nd = DISSOLVE.get(shot['n'], 0)
    if nd and k > 0 and t - s0 < nd / FPS:  # fondu enchaîné depuis le plan précédent
        prev = S.SHOTS[k - 1]
        p0, p1 = spans[k - 1]
        a = smooth(0.0, 1.0, (t - s0) / (nd / FPS))
        img = shot_frame(images, prev, t - p0, p1 - p0 + nd / FPS, frame_idx) * (1 - a) + img * a
    end = timing['duration']
    if t > end - 0.9:  # fin : fondu au noir (la vidéo repart d'une allumette dans le noir)
        img = img * float(1 - smooth(end - 0.9, end - 0.05, t))
    sub_y = PARAMS.get(shot['n'], {}).get('sub_y', 0.70)
    img = draw_subtitles(img, t, timing.get('groups', []), sub_y)
    return film(np.clip(img, 0, 1), frame_idx)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--test', action='store_true')
    ap.add_argument('--stills', default='')
    ap.add_argument('--out', default=os.path.join(ROOT, 'out', 'video-muette.mp4'))
    ap.add_argument('--part', default='', help='k/n : ne rendre que la k-ième part sur n (rendu en parallèle)')
    ap.add_argument('--frames', default='', help='a:b : ne rendre que les images a à b-1')
    args = ap.parse_args()
    images = Images(RENDERS)
    timing = load_timing()
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    if args.stills:
        os.makedirs(os.path.join(ROOT, 'out', 'stills'), exist_ok=True)
        for f in [int(x) for x in args.stills.split(',') if x]:
            out = render_frame(images, timing, f)
            cv2.imwrite(os.path.join(ROOT, 'out', 'stills', f'f{f:04d}.png'), cv2.cvtColor(out, cv2.COLOR_RGB2BGR))
            print('image', f)
        return
    total = int(round(timing['duration'] * FPS))
    a, b = 0, total
    out_path = args.out
    if args.part:
        k, n = (int(x) for x in args.part.split('/'))
        a, b = total * (k - 1) // n, total * k // n
        out_path = args.out.replace('.mp4', f'-part{k}.mp4')
    if args.frames:  # plage d'images a:b (pour refaire un passage)
        a, b = (int(x) for x in args.frames.split(':'))
        out_path = args.out.replace('.mp4', f'-f{a}-{b}.mp4')
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '24M', '-bufsize', '48M', '-tune', 'film', '-pix_fmt', 'yuv420p', out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        proc.stdin.write(render_frame(images, timing, f).tobytes())
        if (f - a) % 120 == 0:
            print(f'{out_path}: {f - a}/{b - a}', flush=True)
    proc.stdin.close()
    proc.wait()
    print('ok', out_path, b - a, 'images')


if __name__ == '__main__':
    main()
