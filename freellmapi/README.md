# FreeLLMAPI — bascule automatique vers des modèles gratuits

Installation et configuration de [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi),
une passerelle locale compatible OpenAI et Anthropic. Elle regroupe les offres gratuites
de dizaines de fournisseurs (Google, Groq, Cerebras, OpenRouter, NVIDIA, Mistral…)
derrière un seul endpoint `/v1`.

Avec cette configuration, ton **modèle principal** (payant ou non) est toujours essayé
en premier. Dès qu'il atteint sa limite (**429**, **402** crédits épuisés, ou erreur 5xx),
FreeLLMAPI **bascule automatiquement** sur la chaîne de modèles gratuits, sans erreur
côté client. Le modèle principal reprend la main une fois son quota réinitialisé.

```
requête (model="auto")
   │
   ▼
1. Modèle principal ──429/402/5xx──▶ mis en pause (cooldown 90 s → 10 min → 1 h → 1 jour)
   │ OK                                      │
   ▼                                         ▼
 réponse                   2. Gemini 3.5 Flash → 3. Qwen3 Coder → … (gratuits)
```

## Installation

Prérequis : **Node.js 20+**, et **Docker** (recommandé) ou git + npm.

```bash
cd freellmapi
cp .env.example .env     # puis remplis .env (voir ci-dessous)
./install.sh             # Docker si disponible, sinon build depuis GitHub
./install.sh --agents    # idem + branche les outils de code installés
```

`install.sh` :
1. génère `ENCRYPTION_KEY` et `ADMIN_PASSWORD` s'ils sont vides ;
2. construit `freellmapi.config.json` à partir de `.env` (`generate-config.mjs`) ;
3. démarre FreeLLMAPI (image Docker officielle, ou clone + build du dépôt GitHub dans `src/`) ;
4. applique l'ordre de la chaîne de bascule (`apply-chain.mjs`) ;
5. affiche la **clé unifiée** (`freellmapi-…`) et l'enregistre dans `.unified-key` ;
6. avec `--agents` : configure les outils de code trouvés sur ta machine (Codex, Aider,
   OpenCode, Goose, Qwen Code, Crush, Kilo Code, Continue…). Leur config est sauvegardée
   avant modification. Claude Code n'est volontairement **pas** touché (voir plus bas).

Après avoir modifié `.env` : `./install.sh --apply`.

## Configuration (`.env`)

| Variable | Rôle |
| --- | --- |
| `PRIMARY_BASE_URL`, `PRIMARY_API_KEY`, `PRIMARY_MODEL` | Modèle principal, essayé en premier (tout endpoint compatible OpenAI). Laisse vide pour n'utiliser que du gratuit. |
| `PRIMARY_RPM_LIMIT`, `PRIMARY_RPD_LIMIT`, `PRIMARY_TPD_LIMIT` | Facultatif. Bascule *avant* d'atteindre la vraie limite (par minute, par jour, tokens/jour). |
| `<FOURNISSEUR>_API_KEY` (74 fournisseurs, ex. `GROQ_API_KEY`) | Clés gratuites. Chaque ligne de `.env.example` donne le lien pour créer la clé. Plus tu en mets, plus la réserve est grande. Plusieurs clés pour un même fournisseur : `GROQ_API_KEY=clé1,clé2` (FreeLLMAPI alterne entre elles). |
| `ENABLE_KEYLESS` | `true` par défaut : active Kilo Gateway, OVH et AI Horde, qui marchent **sans aucune clé**. Filet de sécurité minimal (débit limité). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Compte du tableau de bord (http://localhost:3001). |

Exemple avec Claude (API Anthropic) en principal :

```env
PRIMARY_BASE_URL=https://api.anthropic.com/v1
PRIMARY_API_KEY=sk-ant-...
PRIMARY_MODEL=claude-sonnet-5-5
GOOGLE_API_KEY=AIza...
GROQ_API_KEY=gsk_...
```

La chaîne gratuite (dans `generate-config.mjs`, à réordonner si tu veux) :
Gemini 3.5 Flash → Qwen3 Coder → DeepSeek V4 Pro → Kimi K2.6 → GPT-OSS 120B → GLM-4.7 →
Mistral Large → Devstral → Command A → Llama 3.3 70B → … puis le reste du catalogue.
Les modèles sans clé configurée sont ignorés automatiquement.

## Utilisation

Endpoint : `http://localhost:3001/v1`, clé : la clé unifiée, modèle : `auto`.

```bash
curl http://localhost:3001/v1/chat/completions \
  -H "Authorization: Bearer freellmapi-..." -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Bonjour"}]}'
```

Chaque réponse indique quel modèle a servi la requête :
- `X-Routed-Via: custom/claude-sonnet-5-5`, le principal a répondu ;
- `X-Routed-Via: google/gemini-3.5-flash` + `X-Fallback-Trail: custom/... rate_limited`, bascule effectuée.

### Limite Claude Code ou Codex atteinte

```bash
./bin/claude-free     # Claude Code sur la réserve gratuite, pour cette session seulement
./bin/codex-free      # pareil pour Codex CLI
```

Ta config habituelle n'est pas modifiée : dès que ta limite est réinitialisée, tu relances
`claude` normalement. Ajoute `freellmapi/bin` à ton `PATH` pour taper juste `claude-free`.
Pour forcer un modèle précis : `FREELLMAPI_MODEL=google/gemini-3.5-flash ./bin/claude-free`.

### Autres outils (Cursor, Cline, Roo Code…)

```bash
npx freellmapi setup-cline --url http://localhost:3001 --api-key "$(cat .unified-key)"
```

Liste complète : [agents pris en charge](https://github.com/tashfeenahmed/freellmapi/blob/main/docs/en/clients/02-supported-agents.md).

## Bon à savoir

- **Retour au principal :** après un 429, le principal est mis en pause le temps indiqué
  par le fournisseur (`Retry-After`), sinon 90 s puis 10 min, 1 h et 1 jour en cas de
  récidive. Une petite pénalité de rang s'efface en 30 min au maximum. Le bouton
  *Clear all* (page Fallback → Router pressure) force un retour immédiat.
- **Sessions collantes :** une conversation reste 30 min sur le même modèle pour rester
  cohérente. Une nouvelle conversation repart du principal.
- **Pourquoi `apply-chain.mjs` ?** La config déclarative de FreeLLMAPI n'applique pas les
  priorités à la chaîne *active* (profil « Default »). Les nouveaux modèles y sont ajoutés
  en dernier, si bien que le principal serait essayé en dernier. Le script corrige l'ordre
  via l'API du tableau de bord. Il est idempotent.
- **Sécurité :** `.env`, `freellmapi.config.json` et `.unified-key` contiennent tes clés en clair. Ils
  sont exclus de git (`.gitignore`) et créés en `chmod 600`. Le serveur n'écoute que sur
  `127.0.0.1`.
- Les offres gratuites sont faites pour un usage personnel. Respecte les conditions de
  chaque fournisseur.
