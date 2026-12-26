"""Voix de la pub « Suivant » (VoxCPM2 en local, gratuit) : une cliente (C) et un narrateur (B). Chaque bloc est dit d'une traite, plus naturel que des phrases isolées ; suivant.py le découpe.
Prises dans /home/user/voix/cache/arza-suivant/. Usage : voix-suivant.py [blocs…]"""
import difflib, json, os, re, subprocess, sys, time
import numpy as np, soundfile as sf, torch
from faster_whisper import WhisperModel
from voxcpm import VoxCPM
D = '/home/user/voix/cache/arza-suivant/'; os.makedirs(D, exist_ok=True); FEMME = '/home/user/voix/ref3.wav'
BLOCS = [
 ('B1', 'C', '(surprised, annoyed, talking to herself, fast)', "C'est quoi, ce site ? Deux mille quatorze ? Non, allez, suivant !"),
 ('B2', 'B', '(punchy, dry, fast)', 'Trois secondes. Cliente perdue. Même cliente, nouveau site.'),
 ('B3', 'C', '(impressed, delighted)', "Ah ouais, c'est propre ! OK, je lui écris."),
 ('B4', 'B', '(very energetic, fast, enthusiastic)', 'Resto, hôtel, garage, piscine, boutique : mille euros, tout compris. Écris-moi « site ».'),
 ('B5', 'B', '(very energetic, punchy, smiling)', 'Resto, garage, boutique : pareil. Mille euros, tout compris. Écris-moi « site », avant la prochaine cliente !')]
m = VoxCPM.from_pretrained('openbmb/VoxCPM2', load_denoiser=False); sr = m.tts_model.sample_rate; o = WhisperModel('small', compute_type='int8')
REF = {'B': '/home/user/voix/ref.wav', 'C': FEMME}; norme = lambda t: ' '.join(re.findall(r'[a-zà-ÿœ0-9]+', t.lower().replace('2014', 'deux mille quatorze').replace('1000', 'mille').replace('1 000', 'mille').replace('€', ' euros').replace('3 s', 'trois s').replace('okay', 'ok')))
for nom, q, ton, texte in BLOCS:
    if sys.argv[1:] and nom not in sys.argv[1:]: continue
    bons = 0
    for g in (7, 21, 42, 99):
        f = f'{D}{nom}-{g}'
        if not os.path.exists(f + '.json'):
            torch.manual_seed(g); w = m.generate(text=ton + texte, reference_wav_path=REF[q], cfg_value=2.0, inference_timesteps=10); sf.write(f + '.wav', w, sr)
            a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f + '.wav', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-']), np.float32)
            mots = [(x.word.strip(), round(x.start, 3), round(x.end, 3)) for s in o.transcribe(a, language='fr', beam_size=3, word_timestamps=True)[0] for x in s.words]; lu = ' '.join(x[0] for x in mots)
            json.dump(dict(texte=texte, lu=lu, mots=mots, note=round(difflib.SequenceMatcher(None, norme(lu), norme(texte)).ratio(), 2), duree=round(len(a) / 16000, 2)), open(f + '.json', 'w'), ensure_ascii=False)
        j = json.load(open(f + '.json')); print(f'{nom} {g} {j["note"]:.2f} {j["duree"]:.2f}s « {j["lu"]} » {time.strftime("%T")}', flush=True); bons += j['note'] > .9
        if bons == 2: break
print('FIN')
