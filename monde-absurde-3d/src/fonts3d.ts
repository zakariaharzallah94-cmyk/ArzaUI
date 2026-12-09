import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

/*
 * Polices des textures 3D (textes dessinés dans des canvas : écrans, étiquettes, toise, pancartes…).
 * Installées seulement sur la machine, Chrome ne les avait pas toujours prêtes : selon l'onglet de rendu, les premières
 * images dessinaient le texte dans une police de remplacement (fine, sans graisse), et une texture dessinée une seule
 * fois restait fausse pour tout l'onglet. On les charge donc comme FontFace (fichiers de public/fonts) et la couche 3D
 * n'est montée qu'une fois qu'elles sont prêtes.
 */
const FACES: [string, string, string][] = [
  ['Lilita One', 'fonts/LilitaOne-400.ttf', '400'],
  ['Fredoka', 'fonts/Fredoka-600.ttf', '600'],
  ['Fredoka', 'fonts/Fredoka-700.ttf', '700'],
];

let ready = false;
let loading: Promise<void> | null = null;
const loadFaces = () => {
  if (!loading)
    loading = Promise.all(
      FACES.map(([family, file, weight]) =>
        new FontFace(family, `url(${staticFile(file)})`, { weight }).load().then((face) => {
          document.fonts.add(face);
        }),
      ),
    ).then(() => {
      ready = true;
    });
  return loading;
};

/* Vrai quand les polices sont chargées ; le rendu de l'image attend jusque-là (delayRender). */
export const useFonts3D = () => {
  const [ok, setOk] = useState(ready);
  const [handle] = useState(() => (ready ? null : delayRender('Polices des textures 3D')));
  useEffect(() => {
    if (ok) return;
    let alive = true;
    loadFaces()
      .catch((e) => console.error('Polices 3D', e))
      .then(() => {
        if (alive) setOk(true);
      });
    return () => {
      alive = false;
    };
  }, [ok]);
  /* libéré après le montage de la scène : <ThreeCanvas> a alors posé son propre delayRender */
  useEffect(() => {
    if (ok && handle !== null) continueRender(handle);
  }, [ok, handle]);
  return ok;
};
