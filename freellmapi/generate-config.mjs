#!/usr/bin/env node
// Génère freellmapi.config.json à partir de .env.
// FreeLLMAPI applique ce fichier à chaque démarrage (FREEAPI_CONFIG_PATH) :
// clés, modèle principal, chaîne de bascule et stratégie de routage.
//
// Usage : node generate-config.mjs [chemin/.env] [chemin/sortie.json]
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = process.argv[2] ?? join(here, '.env');
const outPath = process.argv[3] ?? join(here, 'freellmapi.config.json');

const env = {};
for (const raw of readFileSync(envPath, 'utf8').split('\n')) {
  const line = raw.replace(/\s+#.*$/, '').trim();
  if (!line || line.startsWith('#')) continue;
  const i = line.indexOf('=');
  if (i < 0) continue;
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
}
const int = (k) => (Number.parseInt(env[k] ?? '', 10) > 0 ? Number.parseInt(env[k], 10) : null);

// Tous les fournisseurs connus de FreeLLMAPI. Une clé se déclare dans .env
// sous la forme <PLATEFORME>_API_KEY=... (ex. GROQ_API_KEY), plusieurs clés
// séparées par des virgules. Une plateforme inconnue est ignorée avec un
// avertissement (sinon FreeLLMAPI refuserait toute la config au démarrage).
const PLATFORMS = new Set([
  'aclide', 'speka', 'kenari', 'kiosapi', 'beatapi', 'halx', 'aisense', 'apinex',
  'onomeo', 'iteracompute', 'typhoon', 'plugsky', 'inferbase', 'simplellm', 'llmtr',
  'gizmo', 'blockrun', 'moondream', 'jamai', 'nabh', 'zro', 'novai', 'varosity', 'rime',
  'freetts', 'freeinference', 'freemodel', 'google', 'groq', 'cerebras', 'sail',
  'electronhub', 'experiential', 'router9', 'septor', 'clod', 'speechify', 'freeai',
  'blaze', 'lucidity', 'airforce', 'dreamprompting', 'waterfall', 'logfare', 'bai',
  'radeon', 'nvidia', 'mistral', 'openrouter', 'cohere', 'cloudflare', 'zhipu',
  'ollama', 'kilo', 'pollinations', 'ovh', 'llm7', 'huggingface', 'opencode', 'agnes',
  'reka', 'siliconflow', 'routeway', 'bazaarlink', 'ainative', 'aion', 'requesty',
  'navy', 'nara', 'sealion', 'orcarouter', 'unorouter', 'xkiro', 'anyapi',
  'powertokens', 'modelscope', 'aihorde', 'qianfan', 'volcengine', 'longcat', 'xfyun',
]);
// Fournisseurs utilisables sans clé (ENABLE_KEYLESS=true)
const KEYLESS = [
  { platform: 'kilo' },
  { platform: 'ovh' },
  { platform: 'aihorde', key: '0000000000' }, // clé anonyme documentée
];

// Chaîne gratuite, du plus capable au plus endurant. Le routeur saute
// automatiquement les modèles dont la clé n'est pas configurée.
const FREE_CHAIN = [
  ['google', 'gemini-3.5-flash'],
  ['openrouter', 'qwen/qwen3-coder:free'],
  ['nvidia', 'qwen/qwen3-coder-480b-a35b-instruct'],
  ['nvidia', 'deepseek-ai/deepseek-v4-pro'],
  ['nvidia', 'moonshotai/kimi-k2.6'],
  ['openrouter', 'moonshotai/kimi-k2.6:free'],
  ['cerebras', 'gpt-oss-120b'],
  ['groq', 'openai/gpt-oss-120b'],
  ['cerebras', 'zai-glm-4.7'],
  ['mistral', 'mistral-large-latest'],
  ['mistral', 'devstral-latest'],
  ['cohere', 'command-a-reasoning-08-2025'],
  ['groq', 'llama-3.3-70b-versatile'],
  ['google', 'gemini-3.1-flash-lite-preview'],
  ['zhipu', 'glm-4.5-flash'],
];

const config = {
  keys: [],
  fallback: [],
  // "priority" = ordre manuel strict : le 1er modèle disponible gagne ;
  // un 429/402/5xx le met en pause (cooldown) et le suivant prend le relais.
  routing: { strategy: 'priority' },
};

if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
  if (env.ADMIN_PASSWORD.length < 8) throw new Error('ADMIN_PASSWORD : 8 caractères minimum');
  config.admin = { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
}

const warnings = [];
for (const [name, value] of Object.entries(env)) {
  const m = /^([A-Z0-9_]+)_API_KEY$/.exec(name);
  if (!m || name === 'PRIMARY_API_KEY' || !value) continue;
  const platform = m[1].toLowerCase();
  if (!PLATFORMS.has(platform)) { warnings.push(`plateforme inconnue ignorée : ${name}`); continue; }
  value.split(',').map((k) => k.trim()).filter(Boolean)
    .forEach((key, i) => config.keys.push({ platform, key, label: i ? `free-${i + 1}` : 'free' }));
}
const keylessOn = (env.ENABLE_KEYLESS ?? 'true').toLowerCase() !== 'false';
const extraModels = [];
if (keylessOn) {
  for (const k of KEYLESS) {
    if (!config.keys.some((x) => x.platform === k.platform)) config.keys.push({ ...k, label: 'keyless' });
  }
  // Alias stable de Kilo : choisit lui-même un modèle gratuit disponible.
  // Sert de filet de sécurité sans clé, même quand le catalogue est périmé.
  extraModels.push({ platform: 'kilo', modelId: 'kilo-auto/free', displayName: 'Kilo Auto (gratuit, sans clé)', supportsTools: true, enabled: true, fallbackEnabled: true });
}

let priority = 1;
if (env.PRIMARY_BASE_URL && env.PRIMARY_MODEL) {
  const baseUrl = env.PRIMARY_BASE_URL.replace(/\/+$/, '');
  config.customProviders = [{
    baseUrl,
    apiKey: env.PRIMARY_API_KEY || undefined,
    label: env.PRIMARY_LABEL || 'Principal',
    models: [{
      model: env.PRIMARY_MODEL,
      displayName: `${env.PRIMARY_LABEL || 'Principal'} (${env.PRIMARY_MODEL})`,
      supportsTools: true,
      fallbackEnabled: true,
    }],
  }];
  const limits = { rpmLimit: int('PRIMARY_RPM_LIMIT'), rpdLimit: int('PRIMARY_RPD_LIMIT'), tpdLimit: int('PRIMARY_TPD_LIMIT') };
  if (Object.values(limits).some((v) => v !== null)) {
    extraModels.push({ platform: 'custom', modelId: env.PRIMARY_MODEL, endpoint: baseUrl, ...limits });
  }
  config.fallback.push({ platform: 'custom', modelId: env.PRIMARY_MODEL, endpoint: baseUrl, priority: priority++ });
}

for (const [platform, modelId] of FREE_CHAIN) {
  config.fallback.push({ platform, modelId, priority: priority++ });
}
if (keylessOn) config.fallback.push({ platform: 'kilo', modelId: 'kilo-auto/free', priority: priority++ });
if (extraModels.length) config.models = extraModels;

writeFileSync(outPath, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
chmodSync(outPath, 0o600);

const keyed = config.keys.filter((k) => k.label !== 'keyless');
const platforms = [...new Set(keyed.map((k) => k.platform))];
const keyless = config.keys.filter((k) => k.label === 'keyless').map((k) => k.platform);
console.log(`✔ ${outPath}`);
console.log(`  Modèle principal : ${config.customProviders ? env.PRIMARY_MODEL : '(aucun — gratuit uniquement)'}`);
console.log(`  Fournisseurs gratuits avec clé : ${platforms.length} (${keyed.length} clés)${platforms.length ? ` — ${platforms.join(', ')}` : ''}`);
if (keyless.length) console.log(`  Fournisseurs sans clé : ${keyless.join(', ')}`);
for (const w of warnings) console.warn(`  ⚠ ${w}`);
if (!platforms.length) console.warn('  ⚠ Aucune clé gratuite : ajoutes-en dans .env pour une vraie réserve (les fournisseurs sans clé sont très limités).');
