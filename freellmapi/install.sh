#!/usr/bin/env bash
# Installe FreeLLMAPI (github.com/tashfeenahmed/freellmapi) et configure la
# bascule automatique vers des modèles gratuits quand la limite est atteinte.
#
#   ./install.sh            → Docker si disponible, sinon Node.js (depuis GitHub)
#   ./install.sh --docker   → force Docker
#   ./install.sh --node     → force Node.js (clone + build du dépôt GitHub)
#   ./install.sh --apply    → régénère la config et réapplique la chaîne (après édition de .env)
#   ./install.sh --agents   → en plus, branche les outils de code détectés
#                             (Codex, Aider, OpenCode, Goose, Qwen Code, Crush…)
#                             Combinable : ./install.sh --docker --agents
set -euo pipefail
cd "$(dirname "$0")"
HERE="$PWD"
REPO_URL="https://github.com/tashfeenahmed/freellmapi.git"
SRC_DIR="$HERE/src"
MODE=auto
AGENTS=0
for arg in "$@"; do
  case "$arg" in
    --agents) AGENTS=1 ;;
    *) MODE="$arg" ;;
  esac
done

info() { printf '\033[1;34m▸ %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

command -v node >/dev/null || die "Node.js 20+ est requis (https://nodejs.org)."
node -e 'process.exit(+process.versions.node.split(".")[0] >= 20 ? 0 : 1)' || die "Node.js 20+ est requis."

# 1. .env : création + secrets générés
if [ ! -f .env ]; then
  cp .env.example .env
  info ".env créé à partir de .env.example"
fi
set_env() { # set_env KEY VALUE (seulement si vide)
  if grep -qE "^$1=\s*$" .env; then
    sed -i.bak "s|^$1=.*|$1=$2|" .env && rm -f .env.bak
  fi
}
set_env ENCRYPTION_KEY "$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
set_env ADMIN_PASSWORD "$(node -e 'console.log(require("crypto").randomBytes(12).toString("base64url"))')"
chmod 600 .env

# 2. Config déclarative
node generate-config.mjs .env freellmapi.config.json

PORT="$(grep -E '^PORT=' .env | cut -d= -f2 | tr -d ' ')"; PORT="${PORT:-3001}"

start_docker() {
  info "Démarrage via Docker (image ghcr.io/tashfeenahmed/freellmapi)"
  docker compose up -d --pull always
}

start_node() {
  if [ -d "$SRC_DIR/.git" ]; then
    info "Mise à jour de FreeLLMAPI depuis GitHub"
    git -C "$SRC_DIR" pull --ff-only
  else
    info "Clonage de FreeLLMAPI depuis GitHub"
    git clone --depth 1 "$REPO_URL" "$SRC_DIR"
  fi
  if [ "${SKIP_BUILD:-0}" != 1 ] || [ ! -f "$SRC_DIR/server/dist/index.js" ]; then
    info "Installation des dépendances et build (quelques minutes)"
    (cd "$SRC_DIR" && npm ci --no-audit --no-fund && npm run build:server && npm run build -w client)
  fi
  pkill -f "$SRC_DIR/server/dist/index.js" 2>/dev/null || true
  mkdir -p "$HERE/data"
  info "Démarrage du serveur (journal : $HERE/data/server.log)"
  ( set -a; . "$HERE/.env"; set +a
    cd "$SRC_DIR"
    NODE_ENV=production FREEAPI_CONFIG_PATH="$HERE/freellmapi.config.json" \
      nohup node "$SRC_DIR/server/dist/index.js" >"$HERE/data/server.log" 2>&1 & )
}

case "$MODE" in
  --apply)
    if docker compose ps -q freellmapi 2>/dev/null | grep -q .; then docker compose restart freellmapi
    elif [ -d "$SRC_DIR" ]; then SKIP_BUILD=1 start_node; fi ;;
  --docker) start_docker ;;
  --node)   start_node ;;
  auto)
    if command -v docker >/dev/null && docker info >/dev/null 2>&1; then start_docker; else start_node; fi ;;
  *) die "Option inconnue : $MODE" ;;
esac

# 3. Ordre de la chaîne (principal → gratuits) dans la chaîne active
FREELLMAPI_URL="http://127.0.0.1:$PORT" node apply-chain.mjs .env freellmapi.config.json

# 4. Clé unifiée
KEY="$(FREELLMAPI_URL="http://127.0.0.1:$PORT" node -e '
const fs=require("fs");const env=Object.fromEntries(fs.readFileSync(".env","utf8").split("\n")
  .map(l=>l.replace(/\s+#.*$/,"").trim()).filter(l=>l&&!l.startsWith("#")&&l.includes("="))
  .map(l=>[l.slice(0,l.indexOf("=")),l.slice(l.indexOf("=")+1)]));
(async()=>{const b=process.env.FREELLMAPI_URL;
const {token}=await (await fetch(b+"/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:env.ADMIN_EMAIL,password:env.ADMIN_PASSWORD})})).json();
const r=await (await fetch(b+"/api/settings/api-key",{headers:{authorization:"Bearer "+token}})).json();
console.log(r.apiKey)})().catch(e=>{console.error(e.message);process.exit(1)})')"

[ -n "$KEY" ] || die "Impossible de récupérer la clé unifiée."
( umask 077; printf '%s' "$KEY" > .unified-key )

# 5. Outils de code (option --agents) : seulement ceux installés sur la machine.
#    Chaque configuration existante est sauvegardée avant modification.
#    Claude Code n'est volontairement PAS reconfiguré : utilise bin/claude-free.
if [ "$AGENTS" = 1 ]; then
  for pair in codex:codex aider:aider opencode:opencode goose:goose qwen:qwen crush:crush \
              kilocode:kilo hermes:hermes openclaw:openclaw pi:pi; do
    bin="${pair%%:*}"; agent="${pair##*:}"
    if command -v "$bin" >/dev/null; then
      info "Configuration de $bin"
      npx -y freellmapi "setup-$agent" --url "http://localhost:$PORT" --api-key "$KEY" \
        || echo "  ⚠ échec pour $bin (ignoré)"
    fi
  done
  [ -d "$HOME/.continue" ] && npx -y freellmapi setup-continue --url "http://localhost:$PORT" --api-key "$KEY" || true
fi

cat <<MSG

✅ FreeLLMAPI est prêt.

  Tableau de bord : http://localhost:$PORT   (identifiants : ADMIN_EMAIL / ADMIN_PASSWORD dans .env)
  Endpoint OpenAI : http://localhost:$PORT/v1
  Clé unifiée     : $KEY   (aussi dans .unified-key)

  Utilise  model="auto"  : le modèle principal est essayé en premier, puis
  bascule automatique vers les modèles gratuits dès qu'il atteint sa limite.

  Limite Claude Code atteinte ?  →  $HERE/bin/claude-free
  Limite Codex atteinte ?        →  $HERE/bin/codex-free
  (astuce : ajoute $HERE/bin à ton PATH pour taper juste « claude-free »)
MSG
