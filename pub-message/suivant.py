"""Minutage de la pub « Suivant » → src/suivant.json + public/voix-suivant.wav. Lancer avec /home/user/voix/venv/bin/python (mots repérés par faster-whisper) ; « brouillon » : durées estimées."""
import json, os, subprocess, sys
import numpy as np
D = '/home/user/voix/cache/arza-suivant/'; SR = 48000; brouillon = 'brouillon' in sys.argv
EST = dict(c1=1.0, c2=.95, c3=1.1, n1=1.5, n2=1.45, c4=1.0, c5=.95, n3=1.6, n4=1.2, n5=2.2); son, mots, dits = {}, {}, {}
PRISE = dict(B1=(42, 1.0), B2=(7, 1.0), B3=(42, 1.0), B5=(7, 1.0))  # bloc : prise retenue, vitesse
DEBUTS = dict(B1=dict(c1='c', c2='deux|2014', c3='non'), B2=dict(n1='trois|3', n2='même'), B3=dict(c4='ah', c5='ok|oké|okay'), B5=dict(n3='resto', n4='mille|1000|1', n5='écri'))
if not brouillon:
    for B, (g, vit) in PRISE.items():
        x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{D}{B[:2]}-{g}.wav', '-af', 'highpass=f=75', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).copy(); w = json.load(open(f'{D}{B[:2]}-{g}.json'))['mots']; e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); noms = list(DEBUTS[B]); idx = [next(i for i, m in enumerate(w) if i >= j and any(m[0].lower().lstrip('«').startswith(q) for q in DEBUTS[B][n].split('|'))) for j, n in enumerate(noms)]
        cr = [0] + [int(w[i - 1][2] * SR - .04 * SR) + int(np.argmin(e[int(w[i - 1][2] * SR - .04 * SR):int(w[i][1] * SR + .06 * SR) + 1])) for i in idx[1:]] + [len(x)]  # coupe au creux le plus calme entre deux mots
        for n, i, c0, c1 in zip(noms, idx, cr, cr[1:]):
            if n == '_': continue
            y = x[c0:c1]; f = np.nonzero(np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')) > .012)[0]; d0, d1 = max(0, f[0] - 240), min(len(y), f[-1] + 1400); y = y[d0:d1]
            y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={vit}', '-f', 'f32le', '-'], input=y.tobytes(), capture_output=True).stdout, np.float32).copy(); m = int(.012 * SR); y[:m // 2] *= np.linspace(0, 1, m // 2); y[-m:] *= np.linspace(1, 0, m); son[n] = y; EST[n] = len(y) / SR; fin = [k for k in idx if k > i][:1] or [len(w)]; dits[n] = [q[0].lower() for q in w[i:fin[0]]]; mots[n] = [round(max(0, q[1] - (c0 + d0) / SR) / vit, 3) for q in w[i:fin[0]]]
v = {}
def pose(n, a): v[n] = dict(a=round(a, 3), b=round(a + EST[n], 3)); return a + EST[n]
b = pose('c1', .10); b = pose('c2', max(b + .10, 1.12)); b = pose('c3', max(b + .10, 1.80))
T = dict(sw1=.06, sw2=round(v['c2']['a'] - .24, 3), part=round(v['c3']['a'] + .4, 3))
b = pose('n1', max(b + .04, 3.0)); T['choc1'] = v['n1']['a']; T['choc2'] = round(v['n1']['a'] + (mots['n1'][-2] if mots else .52 * EST['n1']), 3)
b = pose('n2', b + .10); T['rembob'] = v['n2']['a']; T['neuf'] = round(v['n2']['a'] + (mots['n2'][-2] if mots else .5 * EST['n2']), 3); T['tap'] = round(b - .12, 3)
b = pose('c4', T['tap'] + .62); b = pose('c5', b + .30); T['envoi'] = round(b - .12, 3)
b = pose('n3', b + .66); a, L = v['n3']['a'], EST['n3']; quand = lambda n, m, d: round(float(v[n]['a'] + next((q for q, x in zip(mots.get(n, []), dits.get(n, [])) if x.startswith(m)), d * EST[n])), 3); T['mots'] = [quand('n3', m, d) for m, d in (('resto', 0), ('gar', .27), ('bout', .5), ('par', .74))]
b = pose('n4', b + .22); T['prix'] = v['n4']['a']; T['compris'] = round(v['n4']['a'] + (mots['n4'][-2] if len(mots.get('n4', [])) > 2 else .62), 3); b = pose('n5', b + .62); T['ecris'] = v['n5']['a']; T['site'] = quand('n5', 'site', .3); T['avant'] = quand('n5', 'avant', .48); T['fin'] = round(b + .6, 3)
json.dump(dict(v=v, T=T), open('src/suivant.json', 'w'), indent=1); print({k: x for k, x in T.items()}); print({k: (x['a'], x['b']) for k, x in v.items()})
if not brouillon:
    import soundfile as sf
    piste = np.zeros(int(T['fin'] * SR) + SR)
    for n, x in son.items():
        niv = np.sqrt((x[np.abs(x) > .02] ** 2).mean()); i = int(v[n]['a'] * SR); piste[i:i + len(x)] += x * .16 / niv
    sf.write('public/voix-suivant.wav', piste[:int(T['fin'] * SR)], SR)
