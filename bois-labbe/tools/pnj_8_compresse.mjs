// Étape 8 : GLB compressé (meshopt) pour le jeu. node tools/pnj_8_compresse.mjs
import fs from 'node:fs';
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, prune, resample, reorder, quantize, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read('/home/user/pub3d/boislabbe/pnj/muwweiz-brut.glb'), R = doc.getRoot();
for (const m of R.listMeshes()) for (const p of m.listPrimitives()) {
  for (const s of p.listSemantics()) if (/^TEXCOORD_[2-9]|^COLOR_[1-9]|^TANGENT/.test(s)) p.setAttribute(s, null);
  for (const t of p.listTargets()) for (const s of t.listSemantics()) if (s !== 'POSITION' && s !== 'NORMAL') t.setAttribute(s, null);
}
// positions gardées en mètres (le vent et l'emblème s'en servent) ; le reste est réduit
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MATERIAL] }), weld(), resample({ tolerance: 2e-4 }), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }),
  quantize({ pattern: /^(NORMAL|TEXCOORD|COLOR|WEIGHTS|JOINTS)/, patternTargets: /^NORMAL$/, quantizeTexcoord: 14, quantizeColor: 8, quantizeNormal: 8, quantizeWeight: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = new URL('../public/assets/models/pnj-muwweiz.glb', import.meta.url).pathname; await io.write(out, doc); let tot = 0;
for (const n of R.listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) { const t = p.getIndices().getCount() / 3; tot += t; console.log(n.getName(), t, 'triangles', p.getAttribute('POSITION').getCount(), 'sommets', p.listTargets().length, 'formes', p.listSemantics().join(' ')); }
console.log('total', tot, 'triangles', (fs.statSync(out).size / 1024).toFixed(0), 'Ko', R.listAnimations().map((a) => a.getName() + ' ' + a.listChannels().length + ' pistes'));
