// Petites fonctions partagées : bornes, interpolations, bruit de valeur déterministe (relief de l'île).
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

function hash2(ix, iz) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

// Somme de bruits (≈ -1..1)
export function fbm2(x, z, oct = 4) {
  let s = 0, a = 0.5, norm = 0;
  for (let i = 0; i < oct; i++) {
    s += (noise2(x, z) * 2 - 1) * a;
    norm += a;
    const nx = x * 1.6 + z * 1.2, nz = -x * 1.2 + z * 1.6;
    x = nx + 17.3; z = nz - 9.1;
    a *= 0.5;
  }
  return s / norm;
}

// Générateur pseudo-aléatoire reproductible (placement des rochers, de la pluie…)
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909);
    s ^= s >>> 16;
    return (s >>> 0) / 4294967296;
  };
}

// Distance d'un point à un segment (plan XZ) + paramètre le long du segment
export function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz), 0, 1);
  const dx = px - (ax + vx * t), dz = pz - (az + vz * t);
  return [Math.hypot(dx, dz), t];
}
