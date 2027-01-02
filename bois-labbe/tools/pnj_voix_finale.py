# Garde la meilleure prise : coupe, chaleur, légère réverbération, −16 LUFS → son/pnj-bienvenue.mp3, et cale les lèvres (src/pnj-paroles.js)
# /home/user/voix/venv/bin/python tools/pnj_voix_finale.py <numéro de prise> [vitesse]
import json, re, subprocess, sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
D = '/home/user/voix/cache/muwweiz'; J = '/home/user/ArzaUI/bois-labbe'; k = sys.argv[1]; vit = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
coupe = 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/{k}.wav', '-af', f'{coupe},highpass=f=55,equalizer=f=130:t=q:w=1:g=2.5,equalizer=f=320:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1:g=1.5,atempo={vit},acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120', '-ac', '1', '-ar', '48000', f'{D}/net.wav'], check=True)
x, sr = sf.read(f'{D}/net.wav'); n = len(x); rng = np.random.default_rng(2)
t = np.arange(int(1.1 * sr)) / sr; ir = rng.normal(size=len(t)) * np.exp(-t / .23) * np.clip((t - .012) / .02, 0, 1); f = np.fft.rfft(ir); fr = np.fft.rfftfreq(len(ir), 1 / sr); ir = np.fft.irfft(f * (1 / (1 + (fr / 2600) ** 2)) * (fr / (fr + 180)), len(ir)); ir /= np.sqrt((ir ** 2).sum())
L = n + len(ir) + int(.06 * sr); X = np.fft.rfft(np.r_[np.zeros(int(.06 * sr)), x], L); y = np.r_[np.zeros(int(.06 * sr)), x, np.zeros(L)][:L] + .13 * np.fft.irfft(X * np.fft.rfft(ir, L), L)
fin = int(.06 * sr) + n + int(.75 * sr); y = y[:fin] * np.r_[np.ones(fin - int(.4 * sr)), np.linspace(1, 0, int(.4 * sr)) ** 2]; sf.write(f'{D}/rev.wav', y / np.abs(y).max() * .7, sr)
m = json.loads(re.search(r'\{[^{}]*\}', subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{D}/rev.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr)[0])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/rev.wav', '-af', f"loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},aresample=44100", '-ac', '1', '-b:a', '112k', f'{J}/public/assets/son/pnj-bienvenue.mp3'], check=True)
a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{J}/public/assets/son/pnj-bienvenue.mp3', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-']), np.float32)
W = [w for s in WhisperModel('small', compute_type='int8').transcribe(a, language='fr', beam_size=5, word_timestamps=True)[0] for w in s.words]; print([(w.word, round(w.start, 2), round(w.end, 2)) for w in W])
e = np.sqrt(np.convolve(a ** 2, np.ones(320) / 320, 'same')); on = np.where(e > .06 * e.max())[0]; d0, d1 = on[0] / 16000, min(on[-1] / 16000, (.06 + n / sr)); print('voix de', round(d0, 2), 'à', round(d1, 2), 'durée du fichier', round(len(a) / 16000, 2))
# « bienvenue » / « au bois l'abbé » : phonèmes répartis dans chaque groupe (poids = durée relative)
c = W[0].end if W else d0 + (d1 - d0) * .45; P1 = [('PP', .7, 1), ('I', .6, .75), ('E', 1.1, .75), ('FF', .8, 1), ('E', .6, .6), ('nn', .7, .7), ('U', 1.3, 1)]; P2 = [('O', 1.1, .85), ('PP', .7, 1), ('U', .6, .85), ('aa', 1.1, .95), ('DD', .6, .7), ('aa', 1.0, .85), ('PP', .8, 1), ('E', 1.6, .9)]
b = W[1].start if len(W) > 1 else c; V = []
for P, s, f_ in ((P1, d0, c), (P2, b, d1)):
    T = sum(p[1] for p in P); q = s
    for nom, poids, force in P: V.append([round(q + poids / T * (f_ - s) * .45, 3), nom, force]); q += poids / T * (f_ - s)
open(f'{J}/src/pnj-paroles.js', 'w').write('// Calage des lèvres sur son/pnj-bienvenue.mp3 (écrit par tools/pnj_voix_finale.py)\nexport const DUREE = %.2f;\nexport const VISEMES = %s;\n' % (d1 + .12, json.dumps(V)))
print(open(f'{J}/src/pnj-paroles.js').read())
