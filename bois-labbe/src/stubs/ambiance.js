import * as THREE from 'three';
export async function creer(ctx) {
  const d = new THREE.DirectionalLight(0xff6a5a, 2.2); d.position.copy(ctx.lune).multiplyScalar(300); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, far: 700 }); d.shadow.bias = -.0005;
  ctx.scene.add(d, d.target, new THREE.HemisphereLight(0x3a4c86, 0x120a12, 1.6)); ctx.scene.background = new THREE.Color(0x10121f); ctx.scene.fog = new THREE.FogExp2(0x161a2c, .0032);
  return { maj() { d.target.position.copy(ctx.camera.position); d.position.copy(ctx.camera.position).addScaledVector(ctx.lune, 300); } };
}
