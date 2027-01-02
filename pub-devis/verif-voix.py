# Relit chaque réplique avec faster-whisper. Usage : /home/user/voix/venv/bin/python verif-voix.py <src.json> [n° …]
import hashlib, json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('small', compute_type='int8')
src = json.load(open(sys.argv[1]))
choix = [int(x) for x in sys.argv[2:]] or range(1, len(src['lignes']) + 1)
for n in choix:
    qui, t, *_ = src['lignes'][n - 1]
    f = f"/home/user/voix/cache/{src['nom']}/{hashlib.md5((qui + t).encode()).hexdigest()[:10]}n.wav"
    a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-']), np.float32)
    print(n, f'{len(a) / 16000:.2f}s |', t, '→', ' '.join(x.text.strip() for x in m.transcribe(a, language='fr')[0]))
