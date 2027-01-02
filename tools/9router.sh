#!/usr/bin/env bash
# Relance 9router (decolua/9router, MIT) sur 127.0.0.1:20128, branché sur FreeLLMAPI (modèles gratuits, sans clé).
# Usage : bash tools/9router.sh   — puis modèle « free/nvidia/nemotron-3.5-lightning:free », clé dans /home/user/9router/cle.json
set -e
D=/home/user/9router; U=http://127.0.0.1:20128; J=$D/cookies.txt
mkdir -p $D
[ -x $D/node_modules/.bin/9router ] || npm install --prefix $D 9router@0.6.3 --ignore-scripts --no-audit --no-fund
curl -s -m 3 -o /dev/null http://localhost:3001/ || bash "$(dirname "$0")/../freellmapi/install.sh" --apply >/dev/null 2>&1
if ! curl -s -m 3 -o /dev/null $U/api/version; then
  (cd $D && NODE_USE_ENV_PROXY=1 nohup node_modules/.bin/9router -H 127.0.0.1 -p 20128 -n --skip-update -l > serveur.log 2>&1 &)
  for i in $(seq 30); do curl -s -m 2 -o /dev/null $U/api/version && break; sleep 1; done
fi
curl -s -m 10 -c $J -H 'Content-Type: application/json' -d '{"password":"123456"}' $U/api/auth/login >/dev/null
if ! curl -s -m 10 -b $J $U/api/providers | grep -q 'FreeLLMAPI local'; then
  N=$(curl -s -m 10 -b $J -H 'Content-Type: application/json' \
    -d '{"name":"FreeLLMAPI","prefix":"free","apiType":"chat","baseUrl":"http://127.0.0.1:3001/v1","type":"openai-compatible"}' \
    $U/api/provider-nodes | python3 -c "import sys,json;print(json.load(sys.stdin)['node']['id'])")
  python3 -c "
import json;k=[l.split('=',1)[1].strip() for l in open('/root/.hermes/.env') if l.startswith('FREELLMAPI_KEY=')][0]
print(json.dumps({'provider':'$N','name':'FreeLLMAPI local','apiKey':k}))" \
  | curl -s -m 20 -b $J -H 'Content-Type: application/json' --data @- $U/api/providers >/dev/null
fi
[ -s $D/cle.json ] || { curl -s -m 10 -b $J -H 'Content-Type: application/json' -d '{"name":"local"}' $U/api/keys > $D/cle.json; chmod 600 $D/cle.json; }
echo "9router prêt : $U (tableau de bord), API $U/v1"
