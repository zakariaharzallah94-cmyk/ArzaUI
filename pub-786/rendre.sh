#!/bin/bash
# Rendu final : bash rendre.sh → out/786-adresse.mp4 (+ copie légère)
set -e; cd "$(dirname "$0")"
npx remotion render src/index.ts Vertical out/brut.mp4 --concurrency=4 --crf=16 --timeout=120000 --browser-executable=/opt/pw-browsers/chromium_headless_shell --log=error
ffmpeg -v error -y -i out/brut.mp4 -i public/son.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -shortest -movflags +faststart out/786-adresse.mp4
ffmpeg -v error -y -i out/786-adresse.mp4 -c:v libx264 -preset slow -crf 25 -c:a aac -b:a 160k -movflags +faststart out/786-adresse-leger.mp4
ls -la out/*.mp4; echo FINI
