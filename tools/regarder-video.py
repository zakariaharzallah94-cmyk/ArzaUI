#!/usr/bin/env python3
"""Regarder une vidéo : python3 tools/regarder-video.py <lien ou fichier> <dossier> [secondes entre deux images] [langue]
Sort planche-*.jpg (images horodatées) et texte.txt (mm:ss phrase). Tout reste sur la machine, sans clé."""
import sys, os, glob, subprocess, json, re
src, D = sys.argv[1], sys.argv[2]; pas = float(sys.argv[3]) if len(sys.argv) > 3 else 0; lang = sys.argv[4] if len(sys.argv) > 4 else 'fr'
os.makedirs(D, exist_ok=True); V = src
def diaporama(compte, num):
    from PIL import Image
    curl = lambda u, f: subprocess.run(['curl', '-sS', '-L', '-m', '30', '--compressed', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', '-e', 'https://www.tiktok.com/', '-o', f, u], check=True)
    curl(f'https://www.tiktok.com/{compte}/video/{num}', f'{D}/page.html')
    j = json.loads(re.search(r'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>', open(f'{D}/page.html', errors='ignore').read(), re.S).group(1))
    it = j['__DEFAULT_SCOPE__']['webapp.video-detail']['itemInfo']['itemStruct']; L = []
    for n, i in enumerate(it['imagePost']['images'], 1):
        f = f'{D}/photo-{n:02d}.img'; curl(i['imageURL']['urlList'][0], f); L.append(Image.open(f).convert('RGB'))
    for p in range(0, len(L), 3):
        T = [i.resize((round(i.width * 1100 / i.height), 1100)) for i in L[p:p + 3]]; o = Image.new('RGB', (sum(i.width for i in T), 1100)); x = 0
        for i in T: o.paste(i, (x, 0)); x += i.width
        o.save(f'{D}/planche-{p // 3 + 1:02d}.jpg', quality=88)
    open(f'{D}/texte.txt', 'w').write(it.get('desc', '') + '\nFIN\n'); print(f'diaporama, {len(L)} photos')
if '://' in src:
    V = f'{D}/v.mp4'
    if not os.path.exists(V):
        r = subprocess.run(['yt-dlp', '--js-runtimes', 'node', '-q', '--no-playlist', '-f', 'mp4/best', '-o', V, src], capture_output=True, text=True)
        if r.returncode:
            m = re.search(r'tiktok\.com/(@[\w.-]+)/photo/(\d+)', r.stderr)
            if not m: sys.exit(r.stderr)
            diaporama(*m.groups()); sys.exit()
i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', V], capture_output=True, text=True, check=True).stdout)
d = float(i['format']['duration']); v = next(s for s in i['streams'] if s['codec_type'] == 'video'); son = any(s['codec_type'] == 'audio' for s in i['streams']); pas = pas or max(1, round(d / 80, 1)); F = f'{D}/images'
if not os.path.isdir(F): os.makedirs(F); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V, '-vf', f'fps=1/{pas},scale=-2:480', '-q:v', '4', f'{F}/%04d.jpg'], check=True)
from PIL import Image, ImageDraw
L = sorted(glob.glob(f'{F}/*.jpg')); w, h = Image.open(L[0]).size; H = 260; W = round(w * H / h); c = max(1, 1900 // (W + 4)); n = c * 4
for p in range(0, len(L), n):
    o = Image.new('RGB', (c * (W + 4), 4 * (H + 4)))
    for k, f in enumerate(L[p:p + n]):
        x, y, t = k % c * (W + 4), k // c * (H + 4), (p + k) * pas; o.paste(Image.open(f).resize((W, H)), (x, y)); g = ImageDraw.Draw(o); g.rectangle((x, y, x + 36, y + 13), fill=0); g.text((x + 3, y + 1), f'{int(t // 60)}:{int(t % 60):02d}', fill=(255, 220, 60))
    o.save(f'{D}/planche-{p // n + 1:02d}.jpg', quality=85)
print(f"{d:.0f} s, {v['width']}x{v['height']}, {len(L)} images", flush=True)
if son:
    import wave, numpy as np
    from faster_whisper import WhisperModel
    a = f'{D}/a.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V, '-ac', '1', '-ar', '16000', a], check=True)
    w = wave.open(a); son16 = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    with open(f'{D}/texte.txt', 'w') as t:
        for s in WhisperModel('base', compute_type='int8', cpu_threads=2).transcribe(son16, language=lang, beam_size=1, vad_filter=True)[0]: t.write(f'{int(s.start // 60):02d}:{int(s.start % 60):02d} {s.text.strip()}\n'); t.flush()
        t.write('FIN\n')
