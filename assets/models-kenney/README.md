# Modèles 3D Kenney (CC0)

Kits officiels de [Kenney](https://kenney.nl) : **Furniture Kit** (140 meubles : lits, lampes, bureaux, écrans, chaises,
bibliothèques, plantes…) et **Food Kit 2.0** (200 aliments : croissant, tasse de café, pizza, donut, gâteau, verre…).
Licence **CC0 1.0** (domaine public, voir `License.txt` de chaque kit) : usage commercial libre, crédit non obligatoire.
Format GLB (le kit food partage `Textures/colormap.png` : garder le dossier à côté des .glb). Aperçu : `Preview.png`.

Usage dans une scène React Three Fiber : composant **`KenneyProp`** du projet modèle (`effet-zeigarnik-3d/src/kit-3d.tsx`,
testé : `npm run kit3d` → `out/kit-3d.png`) :
1. copier le .glb (et `Textures/` pour la nourriture) dans `public/models/` du projet ;
2. `<KenneyProp file="croissant.glb" size={0.16} position={[x, y, z]} />` — `size` = plus grande dimension en mètres
   (croissant 0,15 · tasse 0,12 · pizza 0,3 · lampe de chevet 0,45 · chaise 0,9 · lit 2) ; le modèle est recentré, posé
   au sol, en finition satinée « pâte à modeler » ; `recolor={{ wood: '#ffd84d', carpet: '#6a5cff' }}` repeint une matière
   (noms : `gltf-transform inspect fichier.glb`) ;
3. **ne pas** l'entourer de son propre `<Suspense>` : celui de `<ThreeCanvas>` attend le chargement (sinon image vide) ;
4. ombres projetées sans rayures : `shadow-bias={-0.0004}` et `shadow-normalBias={0.015}` sur la lumière qui projette.
Pour un composant éditable : `npx gltfjsx public/models/x.glb -t` ; pour alléger : `gltf-transform optimize in.glb out.glb`.
