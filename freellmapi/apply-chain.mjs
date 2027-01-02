#!/usr/bin/env node
// Applique l'ordre de la chaîne de bascule à la chaîne ACTIVE de FreeLLMAPI.
//
// Pourquoi : la config déclarative (FREEAPI_CONFIG_PATH) n'écrit les priorités
// que dans la table historique `fallback_config`, alors que le routeur lit la
// chaîne du profil actif ("Default"), où un modèle nouvellement ajouté arrive
// en DERNIER. Sans cette étape, le modèle principal serait essayé en dernier.
// Ce script passe par l'API du tableau de bord (PUT /api/fallback), qui écrit
// dans la chaîne active. Idempotent : peut être relancé à chaque démarrage.
//
// Usage : node apply-chain.mjs [chemin/.env] [chemin/freellmapi.config.json]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = process.argv[2] ?? join(here, '.env');
const cfgPath = process.argv[3] ?? join(here, 'freellmapi.config.json');

const env = {};
for (const raw of readFileSync(envPath, 'utf8').split('\n')) {
  const line = raw.replace(/\s+#.*$/, '').trim();
  if (!line || line.startsWith('#') || !line.includes('=')) continue;
  const i = line.indexOf('=');
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
}
const base = process.env.FREELLMAPI_URL ?? `http://127.0.0.1:${env.PORT || 3001}`;
const wanted = JSON.parse(readFileSync(cfgPath, 'utf8')).fallback ?? [];

async function call(path, opts = {}, token) {
  const res = await fetch(base + path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${opts.method ?? 'GET'} ${path} → ${res.status} ${body?.error?.message ?? ''}`);
  return body;
}

// Attendre que le serveur réponde (jusqu'à 60 s)
for (let i = 0; ; i++) {
  try { await call('/api/ping'); break; } catch (e) {
    if (i >= 60) throw new Error(`FreeLLMAPI injoignable sur ${base}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

const { token } = await call('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
});

const chain = await call('/api/fallback', {}, token);
const key = (p, m) => `${p}\u0000${m}`;
const rank = new Map(wanted.map((w, i) => [key(w.platform, w.modelId), i]));

// Les modèles voulus d'abord (dans l'ordre de la config), puis le reste tel quel.
const ordered = [...chain].sort((a, b) => {
  const ra = rank.get(key(a.platform, a.modelId)) ?? Infinity;
  const rb = rank.get(key(b.platform, b.modelId)) ?? Infinity;
  return ra !== rb ? ra - rb : a.priority - b.priority;
});

await call('/api/fallback', {
  method: 'PUT',
  body: JSON.stringify(ordered.map((m, i) => ({
    modelDbId: m.modelDbId,
    priority: i + 1,
    enabled: rank.has(key(m.platform, m.modelId)) ? true : m.enabled,
  }))),
}, token);

const head = ordered.filter((m) => rank.has(key(m.platform, m.modelId)));
console.log(`✔ Chaîne de bascule appliquée (${head.length} modèles en tête) :`);
head.slice(0, 6).forEach((m, i) => console.log(`  ${i + 1}. ${m.platform}/${m.modelId}`));
if (head.length > 6) console.log(`  … puis ${head.length - 6} autres, puis le reste du catalogue`);
