// Compresse sol-maillage.bin (sortie de sol_export.py) avec meshopt : node tools/sol_compresse.mjs <brut.bin> <sortie.bin>
import fs from 'fs'; import { MeshoptEncoder as E } from 'meshoptimizer';
await E.ready; const [, , entree, sortie] = process.argv, f = fs.readFileSync(entree), b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), L = new DataView(b).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), o = 4 + L, blocs = []; let pos = 0;
const mettre = (d) => { const p = pos; blocs.push(Buffer.from(d)); const r = (4 - d.length % 4) % 4; blocs.push(Buffer.alloc(r)); pos += d.length + r; return [p, d.length]; };
for (const c of t['pavés']) {
  const S = new Uint8Array(c.nv * 16), p = new Uint8Array(b, o + c.p, c.nv * 6), n = new Uint8Array(b, o + c.n, c.nv * 2), m = new Uint8Array(b, o + c.m, c.nv), u = new Uint8Array(b, o + c.u, c.nv * 4);
  for (let i = 0; i < c.nv; i++) { S.set(p.subarray(i * 6, i * 6 + 6), i * 16); S.set(n.subarray(i * 2, i * 2 + 2), i * 16 + 6); S.set(u.subarray(i * 4, i * 4 + 4), i * 16 + 8); S[i * 16 + 12] = m[i]; }
  const I = new Uint8Array(b.slice(o + c.i, o + c.i + c.nt * 6)); c.s = mettre(E.encodeVertexBuffer(S, c.nv, 16)); c.i = mettre(E.encodeIndexBuffer(I, c.nt * 3, 2)); delete c.p; delete c.n; delete c.m; delete c.u;
}
t.meshopt = 1; let h = JSON.stringify(t); while ((Buffer.byteLength(h) + 4) % 4) h += ' '; const l = Buffer.alloc(4); l.writeUInt32LE(Buffer.byteLength(h)); fs.writeFileSync(sortie, Buffer.concat([l, Buffer.from(h), ...blocs])); console.log(fs.statSync(sortie).size);
