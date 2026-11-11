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

// Fournisseurs gratuits : variable .env -> plateforme FreeLLMAPI
const FREE_KEYS = {
  GOOGLE_API_KEY: 'google',
  GROQ_API_KEY: 'groq',
  CEREBRAS_API_KEY: 'cerebras',
  OPENROUTER_API_KEY: 'openrouter',
  NVIDIA_API_KEY: 'nvidia',
  MISTRAL_API_KEY: 'mistral',
  COHERE_API_KEY: 'cohere',
  ZHIPU_API_KEY: 'zhipu',
};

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

for (const [name, platform] of Object.entries(FREE_KEYS)) {
  if (env[name]) config.keys.push({ platform, key: env[name], label: 'free' });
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
    config.models = [{ platform: 'custom', modelId: env.PRIMARY_MODEL, endpoint: baseUrl, ...limits }];
  }
  config.fallback.push({ platform: 'custom', modelId: env.PRIMARY_MODEL, endpoint: baseUrl, priority: priority++ });
}

for (const [platform, modelId] of FREE_CHAIN) {
  config.fallback.push({ platform, modelId, priority: priority++ });
}

writeFileSync(outPath, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
chmodSync(outPath, 0o600);

const freeCount = config.keys.length;
console.log(`✔ ${outPath}`);
console.log(`  Modèle principal : ${config.customProviders ? env.PRIMARY_MODEL : '(aucun — gratuit uniquement)'}`);
console.log(`  Fournisseurs gratuits configurés : ${freeCount}${freeCount ? ` (${config.keys.map((k) => k.platform).join(', ')})` : ''}`);
if (!freeCount) console.warn('  ⚠ Aucune clé gratuite : ajoutez-en au moins une dans .env pour que la bascule fonctionne.');
