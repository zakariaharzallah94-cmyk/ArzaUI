import { ContactShadows, Environment, useGLTF } from '@react-three/drei';
import { ThreeCanvas } from '@remotion/three';
import React, { useMemo } from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Box3, Color, type Mesh, MeshPhysicalMaterial, type MeshStandardMaterial, type Object3D, Vector3 } from 'three';

/*
 * Objets 3D Kenney (CC0, assets/models-kenney) dans le studio, finition « pâte à modeler » satinée : forme, texture et
 * couleurs d'origine gardées, matière remplacée ; `recolor` repeint une matière Kenney (nom → couleur de la palette).
 * Taille en mètres (plus grande dimension) : croissant 0,15 · tasse 0,12 · pizza 0,3 · lampe de chevet 0,45 ·
 * chaise 0,9 · lit 2. Copier le .glb (et Textures/ pour la nourriture) dans public/models/.
 * Démo : `npm run kit3d` → out/kit-3d.png. Pas de <Suspense> à soi : celui de <ThreeCanvas> attend le chargement.
 */
export const KenneyProp: React.FC<{
  file: string;
  size: number;
  position?: [number, number, number];
  rotationY?: number;
  recolor?: Record<string, string>;
}> = ({ file, size, position = [0, 0, 0], rotationY = 0, recolor }) => {
  const { scene } = useGLTF(staticFile(`models/${file}`));
  const key = JSON.stringify(recolor ?? {});
  const { obj, scale, offset } = useMemo(() => {
    const paint: Record<string, string> = JSON.parse(key);
    const o = scene.clone(true);
    o.traverse((c: Object3D) => {
      const m = c as Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const src = m.material as MeshStandardMaterial;
      const tint = paint[src.name];
      m.material = new MeshPhysicalMaterial({
        color: tint ? new Color(tint) : src.color.clone(),
        map: tint ? null : src.map,
        roughness: 0.45,
        clearcoat: 0.3,
        clearcoatRoughness: 0.45,
        sheen: 0.25,
      });
    });
    const box = new Box3().setFromObject(o);
    const dim = box.getSize(new Vector3());
    const k = size / Math.max(dim.x, dim.y, dim.z);
    const ctr = box.getCenter(new Vector3());
    return { obj: o, scale: k, offset: [-ctr.x * k, -box.min.y * k, -ctr.z * k] as [number, number, number] };
  }, [scene, size, key]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} scale={scale} position={offset} />
    </group>
  );
};

const Props: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group rotation={[0, -0.35 + f * 0.01, 0]}>
      <KenneyProp file="croissant.glb" size={0.16} position={[-0.11, 0, 0.06]} rotationY={0.5} />
      <KenneyProp file="cup-coffee.glb" size={0.12} position={[0.12, 0, 0.02]} rotationY={-0.4} />
      <KenneyProp file="lampRoundTable.glb" size={0.42} position={[0.02, 0, -0.28]} recolor={{ lamp: '#ffd84d', metal: '#6a5cff' }} />
    </group>
  );
};

export const Kit3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #7a6cff, #2a1f8f 75%)' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 34, position: [0, 0.55, 1.35] }} onCreated={({ camera }) => camera.lookAt(0, 0.16, -0.1)} shadows dpr={1}>
        <ambientLight intensity={0.5} />
        <spotLight position={[1.2, 2.4, 1.6]} angle={0.45} penumbra={0.8} intensity={30} castShadow color={'#fff1dc'} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.015} />
        <pointLight position={[-1.5, 1, -1]} intensity={6} color={'#5ff2c8'} />
        {/* Pas de <Suspense> à soi : celui de <ThreeCanvas> attend le chargement (delayRender). */}
        <Environment files={staticFile('hdri/studio_small_09_1k.hdr')} environmentIntensity={0.5} />
        <Props />
        <ContactShadows position={[0, 0.001, 0]} opacity={0.55} scale={1.6} blur={2.2} far={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
