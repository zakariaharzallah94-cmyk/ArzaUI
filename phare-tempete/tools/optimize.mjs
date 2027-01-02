// Optimise les modèles et textures téléchargés (raw/) pour le web : maillages simplifiés + compressés (meshopt),
// textures en WebP. Sortie : public/assets/models/*.glb et public/assets/tex/*.webp
// Usage : node tools/optimize.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, simplify, prune, textureCompress, meshopt, reorder, quantize, center } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const OUT_M = 'public/assets/models';
const OUT_T = 'public/assets/tex';
fs.mkdirSync(OUT_M, { recursive: true });
fs.mkdirSync(OUT_T, { recursive: true });

// [nom, ratio de simplification (1 = aucune), taille des textures]
const MODELS = [
  ['metal_jerrycan', 1, 512],
  ['portable_generator', 0.6, 512],
  ['lightbulb_01', 1, 256],
  ['lifebuoy', 1, 512],
  ['ocean_buoy', 1, 512],
  ['wooden_crate_01', 1, 512],
  ['vintage_oil_lamp', 1, 256],
  ['power_box_01', 0.7, 512],
  ['rock_moss_set_01', 0.3, 1024],
  ['coastal_cliff_01', 0.03, 1024],
  ['coast_rocks_01', 0.02, 1024],
  ['coast_rocks_03', 0.02, 1024],
  ['vintage_radio_transceiver', 0.5, 512],
];

for (const [name, ratio, size] of MODELS) {
  const src = `raw/models/${name}/${name}.gltf`;
  if (!fs.existsSync(src)) { console.log('absent', name); continue; }
  const doc = await io.read(src);
  const ops = [dedup(), weld()];
  if (ratio < 1) ops.push(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 }));
  ops.push(
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82 }),
    reorder({ encoder: MeshoptEncoder }),
    quantize(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  await doc.transform(...ops);
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices();
    tris += (idx ? idx.getCount() : p.getAttribute('POSITION').getCount()) / 3;
  }
  const out = `${OUT_M}/${name}.glb`;
  await io.write(out, doc);
  console.log(`${name}: ${Math.round(tris)} triangles, ${(fs.statSync(out).size / 1e6).toFixed(2)} Mo`);
}

// Textures de matériaux : WebP 1024 (couleur q82, normales q90 pour éviter les marches).
for (const f of fs.readdirSync('raw/tex')) {
  const src = path.join('raw/tex', f);
  const base = f.replace(/\.jpg$/, '');
  const isNormal = /_nor$|waternormals/.test(base);
  const out = `${OUT_T}/${base}.webp`;
  await sharp(src).resize(1024, 1024, { fit: 'fill' }).webp({ quality: isNormal ? 90 : 80 }).toFile(out);
}
const tot = fs.readdirSync(OUT_T).reduce((s, f) => s + fs.statSync(path.join(OUT_T, f)).size, 0);
console.log(`textures : ${(tot / 1e6).toFixed(2)} Mo`);
