#!/usr/bin/env python3
"""Contrôle d'une pub verticale avant de l'envoyer : une commande, un verdict.

Usage : python3 tools/controle-video.py <video.mp4> [dossier]      (10 à 30 s)
Sort OK / À CORRIGER / à regarder, et deux planches : <nom>-debut.jpg (0 à 3 s, une image toutes les 0,25 s)
et <nom>-tout.jpg (12 images, zones cachées par les boutons de TikTok en rouge).
Ne juge ni l'idée ni la beauté : c'est le travail de l'agent ads-tiktok, puis du relecteur.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw

V = sys.argv[1]; D = sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp(); os.makedirs(D, exist_ok=True)
N = os.path.splitext(os.path.basename(V))[0]; F = 30; W, H = 72, 128; mal, voir, bon = [], [], []
def run(*c, b=False): r = subprocess.run(c, capture_output=True); return r.stdout if b else (r.stdout + r.stderr).decode("utf8", "ignore")
def dire(ok, t, liste=mal): (bon if ok else liste).append(t)
def plages(m, mini):
    L, a = [], None
    for i, x in enumerate(list(m) + [False]):
        if x and a is None: a = i
        if not x and a is not None:
            if i - a >= mini: L.append((a, i))
            a = None
    return L

i = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", V, b=True))
v = next(s for s in i["streams"] if s["codec_type"] == "video"); a = next((s for s in i["streams"] if s["codec_type"] == "audio"), None)
d = float(i["format"]["duration"]); n, q = map(int, v["avg_frame_rate"].split("/")); ips = n / q; mo = int(i["format"]["size"]) / 1e6
dire((v["width"], v["height"]) == (1080, 1920), f"format {v['width']}x{v['height']}, {ips:.0f} i/s, {d:.1f} s, {mo:.0f} Mo")
dire(v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p", f"codec {v['codec_name']} {v['pix_fmt']}"); dire(mo < 280, f"poids {mo:.0f} Mo (limite iPhone ~287)")

g = np.frombuffer(run("ffmpeg", "-v", "error", "-i", V, "-vf", f"fps={F},scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-", b=True), np.uint8)
g = g[: len(g) // (W * H) * W * H].reshape(-1, H, W).astype(np.float32); lum = g.mean((1, 2)); dif = np.r_[0, np.abs(np.diff(g, axis=0)).mean((1, 2))]
haut = np.percentile(g[0], 99); dire(haut > 90, f"première image lisible (zones claires à {haut:.0f}/255)")
bouge = np.abs(g[min(len(g) - 1, 9)] - g[0]).mean(); dire(bouge > 1.2, f"ça bouge dès le départ (changement en 0,3 s : {bouge:.1f})")
ev = [k for k in range(1, len(dif)) if dif[k] > 6 and dif[k] == dif[max(0, k - 6): k + 7].max()]
gel = plages(np.array([np.abs(g[k] - g[max(0, k - 15)]).mean() < .9 for k in range(len(g))]), int(1.0 * F))
gel = [(x - 15, y) for x, y in gel]; dire(not gel, "passages figés de plus de 1,5 s : " + (", ".join(f"{max(0,x)/F:.1f} à {y/F:.1f} s" for x, y in gel) or "aucun"), voir)
sombre = plages(np.array([np.percentile(x, 99) < 70 for x in g]), int(.4 * F)); dire(not sombre, "écran presque noir : " + (", ".join(f"{x/F:.1f} à {y/F:.1f} s" for x, y in sombre) or "aucun"), voir)
s, der, fl = 0, lum[0], []
for k in range(1, len(lum)):
    if abs(lum[k] - der) > 25 and (np.sign(lum[k] - der) != s): fl.append(k); s = np.sign(lum[k] - der); der = lum[k]
    elif (lum[k] - der) * s > 0: der = lum[k]
pire = max((sum(1 for y in fl if x <= y < x + F) for x in fl), default=0) / 2; dire(pire <= 3, f"éclats de lumière : {pire:.0f} par seconde au plus (limite 3)")

if not a: mal.append("pas de son")
else:
    x = np.frombuffer(run("ffmpeg", "-v", "error", "-i", V, "-ac", "1", "-ar", "16000", "-f", "f32le", "-", b=True), np.float32); p = 320
    db = 20 * np.log10(np.sqrt((x[: len(x) // p * p].reshape(-1, p) ** 2).mean(1)) + 1e-6); son = np.flatnonzero(db > -35)
    t0 = son[0] * p / 16000 if len(son) else 99; dire(t0 <= .15, f"premier son à {t0:.2f} s (cible 0,15 au plus)")
    bl = plages(db < -45, int(.9 * 16000 / p)); bl = [(y, z) for y, z in bl if z * p / 16000 < d - .1]; dire(not bl, "blancs de plus de 0,9 s : " + (", ".join(f"{y*p/16000:.1f} à {z*p/16000:.1f} s" for y, z in bl) or "aucun"), voir)
    e = run("ffmpeg", "-hide_banner", "-nostats", "-i", V, "-af", "ebur128=peak=true", "-f", "null", "-"); e = e[e.rfind("Summary"):]
    I = float(re.search(r"I:\s+(-?[\d.]+)", e)[1]); P = float(re.search(r"Peak:\s+(-?[\d.]+)", e)[1]); dire(abs(I + 14) <= 1, f"volume {I:.1f} LUFS (cible -14)"); dire(P <= -.5, f"crête {P:.1f} dB (limite -0,5)")

def planche(ts, nom, col, zones=False):
    w, h = 270, 480; im = Image.new("RGB", (col * w, -(-len(ts) // col) * h))
    for k, t in enumerate(ts):
        r = run("ffmpeg", "-v", "error", "-ss", f"{max(0, min(t, d - .06)):.3f}", "-i", V, "-frames:v", "1", "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-", b=True)
        if len(r) < w * h * 3: continue
        u = Image.frombytes("RGB", (w, h), r[: w * h * 3]); c = ImageDraw.Draw(u, "RGBA")
        if zones: c.rectangle((235, 150, w, h), fill=(255, 0, 0, 60)); c.rectangle((0, 385, 234, h), fill=(255, 0, 0, 60))
        c.rectangle((0, 0, 52, 14), fill=(0, 0, 0, 170)); c.text((3, 1), f"{t:.2f} s", fill="white"); im.paste(u, (k % col * w, k // col * h))
    im.save(f"{D}/{N}-{nom}.jpg", quality=84)
planche([k * .25 for k in range(12)], "debut", 6); planche([d * (k + .5) / 12 for k in range(12)], "tout", 6, True)
t3 = sum(k <= 3 * F for k in ev); voir.append(f"gros changements d'image : {t3} dans les 3 premières secondes, {len(ev) / d:.1f} par seconde ensuite (cible : environ 1)")
print(f"== {N} : {'À CORRIGER' if mal else 'OK'}"); [print("  ✗", t) for t in mal]; [print("  ?", t) for t in voir]; print("  ✓", " | ".join(bon)); print("  planches :", D)
