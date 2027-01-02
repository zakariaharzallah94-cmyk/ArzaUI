import { loadFont } from '@remotion/google-fonts/Outfit';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import React from 'react';
import { AbsoluteFill, Composition, useCurrentFrame } from 'remotion';
import { Kit3D } from './kit-3d';
import { Entoure, FlashLumiere, FlecheDessinee, flotte, LottieEmoji, Rayons, Souligne, Surligne } from './kit';

/* Démonstration de la boîte à effets (src/kit.tsx) : `npm run kit` rend 3 images de contrôle dans out/. */
const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin'] });
const TXT: React.CSSProperties = { fontFamily, fontWeight: 900, fontSize: 92, color: '#fff', textAlign: 'center', lineHeight: 1.15 };

const SceneA: React.FC = () => {
  const f = useCurrentFrame();
  const fl = flotte(f, 'cerveau', 14);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #6a5cff, #2a1f8f 70%)' }}>
      <Rayons />
      <AbsoluteFill style={{ alignItems: 'center', top: 520 + fl.y, left: fl.x }}>
        <LottieEmoji code="1f9e0" size={340} />
      </AbsoluteFill>
      <AbsoluteFill style={{ top: 980, ...TXT }}>
        <div>
          TON <Surligne from={8} to={22}>CERVEAU</Surligne>
        </div>
        <div>
          SE <Souligne from={22} to={36}>TROMPE</Souligne>
        </div>
      </AbsoluteFill>
      <FlecheDessinee a={[230, 1500]} b={[420, 1250]} from={30} to={48} color="#ffd84d" />
    </AbsoluteFill>
  );
};

const SceneB: React.FC = () => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, #ffe9a8, #ffb98f)', justifyContent: 'center', ...TXT, color: '#1e1650' }}>
    <div>
      <Entoure from={10} to={28}>96</Entoure> / 100
    </div>
    <AbsoluteFill style={{ alignItems: 'center', top: 1180 }}>
      <LottieEmoji code="1f92f" size={260} />
    </AbsoluteFill>
  </AbsoluteFill>
);

export const KitDemo: React.FC = () => (
  <AbsoluteFill>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={70}>
        <SceneA />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: 'from-bottom' })} timing={linearTiming({ durationInFrames: 12 })} />
      <TransitionSeries.Sequence durationInFrames={50}>
        <SceneB />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 8 })} />
      <TransitionSeries.Sequence durationInFrames={20}>
        <AbsoluteFill style={{ background: '#ffd84d' }} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <FlashLumiere from={52} duration={30} />
  </AbsoluteFill>
);

export const KitRoot: React.FC = () => (
  <>
    <Composition id="KitDemo" component={KitDemo} durationInFrames={120} fps={30} width={1080} height={1920} />
    <Composition id="Kit3D" component={Kit3D} durationInFrames={60} fps={30} width={1080} height={1920} />
  </>
);
