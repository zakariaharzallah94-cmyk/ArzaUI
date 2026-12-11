#!/bin/bash
# Assemblage sur une machine sans GPU : la scène 3D (out/couche-3d.mp4, rendue à part)
# + la couche textes/audio, puis normalisation à -14 LUFS.
# Sur une machine avec GPU, « npm run render » fait tout en une passe.
set -euo pipefail
CHROME=${CHROME:-/opt/pw-browsers/chromium_headless_shell}

# 1. Couche textes + audio, fond transparent, pleine résolution (déjà rendue pendant la 3D ? on la garde si complète).
NF=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
if [ -f out/couche-textes.mov ] && [ "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 out/couche-textes.mov | tr -d ,)" = "$NF" ]; then
  echo "couche textes déjà rendue ($NF images) : gardée"
else
  REMOTION_LAYER=overlay npx remotion render src/index.ts TempsEcran out/couche-textes.mov \
    --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png \
    --concurrency=4 --browser-executable="$CHROME" --log=error
fi

# 2. Superposition (scène 3D en pleine résolution + grain de film léger, graine fixe) + audio brut, haut débit.
ffmpeg -v error -y -i out/couche-3d.mp4 -i out/couche-textes.mov -filter_complex \
  "[0:v]scale=1080:1920:flags=lanczos,noise=c0s=5:c0f=t+u:all_seed=7[bg];[bg][1:v]overlay=0:0:format=auto,format=yuv420p[v]" \
  -map "[v]" -map 1:a -frames:v $(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])") -c:v libx264 -crf 14 -maxrate 35M -bufsize 70M -preset slow -tune film -profile:v high -r 30 -c:a pcm_s16le out/brut.mov

# 3. Normalisation à -14 LUFS par un gain constant (le silence de l'arrêt du temps reste un silence).
LUFS=$(ffmpeg -hide_banner -i out/brut.mov -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
GAIN=$(python3 -c "print(round(-14 - ($LUFS), 2))")
echo "mesuré : $LUFS LUFS -> gain $GAIN dB"
ffmpeg -v error -y -i out/brut.mov -c:v copy -af "volume=${GAIN}dB,alimiter=limit=0.89:level=false,apad" -t $(python3 -c "import json;print(json.load(open('src/voice.json'))['duration']/30)") \
  -ar 48000 -c:a aac -b:a 192k -movflags +faststart out/temps-ecran.mp4
rm -f out/brut.mov
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration -of compact out/temps-ecran.mp4
