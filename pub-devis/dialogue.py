# Dialogue à deux voix (VoxCPM2, local, gratuit) → public/dialogue.wav + src/dialogue.json (débuts/fins à 60 i/s).
# Usage : /home/user/voix/venv/bin/python dialogue.py dialogue-src.json
import hashlib, json, os, subprocess, sys
import soundfile as sf
import torch
from voxcpm import VoxCPM

REFS = {
    "B": ("/home/user/voix/ref.wav", "(A young French man, warm, confident and energetic voice, fast-paced social media ad tone)Salut ! Je te montre un petit accessoire pour ta voiture. Franchement, il change tout au quotidien."),
    "A": ("/home/user/voix/ref2.wav", "(A French man in his fifties, deep, tired, slightly gravelly voice, skeptical and blunt)Franchement, je suis crevé. Encore une journée sur le chantier et maintenant la paperasse."),
}
src = json.load(open(sys.argv[1]))
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
sr = model.tts_model.sample_rate
cache = f"/home/user/voix/cache/{src['nom']}"
os.makedirs(cache, exist_ok=True)

for qui, (ref, phrase) in REFS.items():
    if not os.path.exists(ref):
        torch.manual_seed(7)
        sf.write(ref, model.generate(text=phrase, cfg_value=2.0, inference_timesteps=10), sr)

coupe = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
t, temps, entrees, filtres = src.get("debut", 0.15), [], [], []
for i, (qui, texte, *extra) in enumerate(src["lignes"]):
    cle = qui + texte
    h = hashlib.md5(cle.encode()).hexdigest()[:10]
    brut, net = f"{cache}/{h}.wav", f"{cache}/{h}n.wav"
    if not os.path.exists(brut) or open(brut + ".txt").read() != cle:
        torch.manual_seed(7)
        ton = "(friendly, casual conversation between colleagues)" if qui == "B" else "(tired, weary, casual conversation)"
        sf.write(brut, model.generate(text=ton + texte, reference_wav_path=REFS[qui][0], cfg_value=2.0, inference_timesteps=10), sr)
        open(brut + ".txt", "w").write(cle)
    vitesse = src.get("vitesse", 1.08)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", brut, "-af", f"{coupe},atempo={vitesse}", net], check=True)
    d = sf.info(net).duration
    temps.append({"qui": qui, "texte": texte, "a": round(t * 60), "b": round((t + d) * 60)})
    ms = int(t * 1000)
    entrees += ["-i", net]
    filtres.append(f"[{i}:a]adelay={ms}|{ms}[v{i}]")
    print(f"{i + 1} {qui} {d:.2f} s  {texte}")
    t += d + src.get("pause", 0.22) + (extra[0] if extra else 0)

fin = t + src.get("fin", 2.0)
mix = "".join(f"[v{i}]" for i in range(len(temps)))
filtres.append(f"{mix}amix=inputs={len(temps)}:normalize=0,apad=whole_dur={fin},loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000")
subprocess.run(["ffmpeg", "-v", "error", "-y", *entrees, "-filter_complex", ";".join(filtres), "-ac", "2", "-t", str(fin), "public/dialogue.wav"], check=True)
json.dump({"duree": round(fin * 60), "lignes": temps}, open("src/dialogue.json", "w"), ensure_ascii=False, indent=1)
print("durée", round(fin, 2), "s")
