#!/bin/bash
# Réinstalle toute la boîte à outils vidéo ARZA sur une machine neuve (relançable sans risque, ~3 min) :
# outils système, paquets Python et Node, polices, voix de secours piper, node_modules du projet modèle.
# Usage : bash tools/install-video-kit.sh        (Blender et Godot à part : tools/install-blender.sh, tools/install-godot.sh)
set -u
cd "$(dirname "$0")/.."
export DEBIAN_FRONTEND=noninteractive

# 1. Système : son (sox, rubberband = étirement de qualité), infos médias, musique (fluidsynth + soundfont General MIDI
#    FluidR3, MIT), polices emoji/Montserrat, potrace (dessin -> SVG), ImageMagick.
apt-get update -qq && apt-get install -y -qq --no-install-recommends ffmpeg sox libsox-fmt-mp3 rubberband-cli mediainfo \
  fluidsynth fluid-soundfont-gm fonts-noto-color-emoji fonts-montserrat potrace imagemagick >/dev/null || echo "apt : échec partiel"
apt-get clean

# 2. Python : voix (piper), calage mot à mot (faster-whisper), graphiques, analyse image/plans (OpenCV, PySceneDetect),
#    son (pyloudnorm, soundfile, pedalboard), musique MIDI (pretty_midi, mido), téléchargement de vidéos (yt-dlp).
pip install -q faster-whisper piper-tts matplotlib opencv-python-headless scenedetect pyloudnorm soundfile pedalboard \
  pretty_midi mido yt-dlp 2>&1 | grep -v "Running pip as the 'root' user" || true
pip cache purge -q >/dev/null 2>&1 || true

# 3. Node (global) : modèles 3D glTF (optimiser, convertir en composant React Three Fiber).
command -v gltf-transform >/dev/null && command -v gltfjsx >/dev/null || npm install -g --no-audit --no-fund @gltf-transform/cli gltfjsx >/dev/null

# 4. Polices (versionnées dans assets/fonts ; pour en ajouter : tools/install-fonts.sh).
mkdir -p /usr/local/share/fonts/arza && cp -f assets/fonts/*.ttf /usr/local/share/fonts/arza/ && fc-cache -f >/dev/null

# 5. Voix de secours piper (fr_FR : tom = voix actuelle ; upmc (pierre), mls, siwis = autres).
mkdir -p /opt/piper-voices
for v in tom/medium/fr_FR-tom-medium upmc/medium/fr_FR-upmc-medium mls/medium/fr_FR-mls-medium siwis/medium/fr_FR-siwis-medium; do
  for ext in onnx onnx.json; do
    f=/opt/piper-voices/$(basename "$v").$ext
    [ -s "$f" ] || curl -sfL -o "$f" "https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/$v.$ext" || echo "voix manquante : $f"
  done
done

# 6. node_modules du projet modèle (les nouveaux projets : cp -al ../effet-zeigarnik-3d/node_modules node_modules).
if [ ! -d effet-zeigarnik-3d/node_modules/remotion ]; then (cd effet-zeigarnik-3d && npm install --no-audit --no-fund >/dev/null); fi

for t in ffmpeg sox rubberband mediainfo fluidsynth potrace piper gltf-transform gltfjsx yt-dlp; do
  command -v "$t" >/dev/null || echo "MANQUE : $t"
done
python3 -c "import faster_whisper, cv2, scenedetect, pyloudnorm, pedalboard, pretty_midi" && echo "boîte à outils vidéo : OK"
