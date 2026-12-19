#!/usr/bin/env bash
# Fait faire une tâche à l'agent gratuit Hermes (modèles gratuits via FreeLLMAPI) et n'affiche que l'essentiel.
# Usage : tools/ouvrier.sh [-C dossier] [-m modèle] [-n tours_max] [-t secondes] "consigne précise"
set -u
DIR=$PWD; MODEL=""; TOURS=30; DUREE=900
while getopts "C:m:n:t:" o; do case $o in C) DIR=$OPTARG;; m) MODEL=$OPTARG;; n) TOURS=$OPTARG;; t) DUREE=$OPTARG;; *) exit 2;; esac; done
shift $((OPTIND-1)); CONSIGNE=${1:?consigne manquante}
HERMES=/home/user/nousresearch/hermes-venv/bin/hermes
GW=/home/user/ArzaUI/freellmapi
LOGS=$HOME/.hermes/ouvrier-logs; mkdir -p "$LOGS"; LOG=$LOGS/$(date +%Y%m%d-%H%M%S).log
up() { curl -s -m 3 -o /dev/null -w "%{http_code}" localhost:3001/v1/models -H "Authorization: Bearer $(cat "$GW/.unified-key")"; }
if [ "$(up)" != 200 ]; then
  bash "$GW/install.sh" --apply >/dev/null 2>&1
  for i in $(seq 1 30); do sleep 2; [ "$(up)" = 200 ] && break; done
  [ "$(up)" = 200 ] || { echo "ÉCHEC : FreeLLMAPI ne démarre pas (voir $GW/data/server.log)"; exit 1; }
fi
MODELES=${MODEL:-"nvidia/nemotron-3-ultra-550b-a55b:free nvidia/nemotron-3.5-lightning:free openrouter/free"}
for M in $MODELES; do
  echo "== modèle $M — $(date +%T)" >>"$LOG"
  timeout "$DUREE" "$HERMES" chat -Q --in "$DIR" -m "$M" --max-turns "$TOURS" -q "$CONSIGNE" >>"$LOG" 2>&1
  code=$?
  if [ $code = 0 ] && ! tail -5 "$LOG" | grep -qiE "error|HTTP [45][0-9][0-9]|rate.?limit"; then
    echo "OK ($M) — journal complet : $LOG"; grep -v '^session_id:' "$LOG" | tail -15
    git -C "$DIR" rev-parse 2>/dev/null && { echo "--- fichiers modifiés :"; git -C "$DIR" status --short | head -30; }
    exit 0
  fi
  echo "échec avec $M (code $code), modèle suivant…" | tee -a "$LOG"
done
echo "ÉCHEC — journal : $LOG"; tail -8 "$LOG"; exit 1
