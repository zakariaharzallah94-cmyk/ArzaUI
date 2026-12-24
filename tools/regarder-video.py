#!/usr/bin/env python3
"""Regarder une vidéo : python3 tools/regarder-video.py <lien ou fichier> <dossier> [secondes entre deux images] [langue]
Sort planche-*.jpg (images horodatées) et texte.txt (mm:ss phrase). Tout reste sur la machine, sans clé."""
import sys, os, glob, subprocess, json
src, D = sys.argv[1], sys.argv[2]; pas = float(sys.argv[3]) if len(sys.argv) > 3 else 0; lang = sys.argv[4] if len(sys.argv) > 4 else 'fr'
os.makedirs(D, exist_ok=True); V = src
if '://' in src:
    V = f'{D}/v.mp4'
    if not os.path.exists(V): subprocess.run(['yt-dlp', '--js-runtimes', 'node', '-q', '--no-playlist', '-f', 'mp4/best', '-o', V, src], check=True)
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
