# Voix de MUWWEIZ (VoxCPM2 local, gratuit) : plusieurs prises, note par transcription locale (faster-whisper).
# /home/user/voix/venv/bin/python tools/pnj_voix.py   → /home/user/voix/cache/muwweiz/*.wav + notes.json
import difflib, json, os, re, subprocess, sys
import numpy as np, soundfile as sf, torch
from faster_whisper import WhisperModel
from voxcpm import VoxCPM
torch.set_num_threads(3)
D = "/home/user/voix/cache/muwweiz"
TONS = [
    "(A French man in his forties, very deep bass voice, warm, calm, mysterious, slow storyteller, close to the microphone)",
    "(A French man in his thirties, deep low velvety voice, warm and welcoming, quiet, mysterious, unhurried)",
    "(A mature French man, deep resonant chest voice, solemn and kind, slow, like an old guardian greeting a traveller)",
]
TEXTES = ["Bienvenue... au Bois-l'Abbé.", "Bienvenue au Bois l'Abbé.", "Bienvenue au bois labé."]
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False); sr = model.tts_model.sample_rate
oreille = WhisperModel("small", compute_type="int8")
norme = lambda t: re.sub(r"[^a-z]", "", t.lower().replace("é", "e").replace("è", "e").replace("ê", "e"))
notes = []
for i, (ton, texte, graine) in enumerate([(0, 0, 7), (1, 1, 21), (2, 1, 42), (0, 2, 99), (2, 0, 5), (1, 2, 12)][: int(sys.argv[1]) if len(sys.argv) > 1 else 6]):
    f = f"{D}/{i}.wav"
    if not os.path.exists(f):
        torch.manual_seed(graine); sf.write(f, model.generate(text=TONS[ton] + TEXTES[texte], cfg_value=2.0, inference_timesteps=14), sr)
    a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]), np.float32)
    lu = " ".join(x.text for x in oreille.transcribe(a, language="fr", beam_size=5)[0]).strip()
    # hauteur médiane (autocorrélation) : une voix grave est sous 110 Hz
    f0 = []
    for k in range(0, len(a) - 1024, 400):
        w = a[k:k + 1024]
        if np.sqrt((w ** 2).mean()) < .02: continue
        c = np.correlate(w - w.mean(), w - w.mean(), "full")[1023:]; p = 40 + int(np.argmax(c[40:260]))
        if c[p] > .5 * c[0]: f0.append(16000 / p)
    n = difflib.SequenceMatcher(None, norme(lu), norme("Bienvenue au bois l'abbé")).ratio()
    notes.append({"i": i, "note": round(n, 3), "lu": lu, "duree": round(len(a) / 16000, 2), "f0": round(float(np.median(f0)), 1) if f0 else None}); print(notes[-1], flush=True)
json.dump(notes, open(f"{D}/notes.json", "w"), ensure_ascii=False, indent=1)
