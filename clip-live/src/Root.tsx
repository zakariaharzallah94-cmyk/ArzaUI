import React from 'react';
import { Composition } from 'remotion';
import { Clip } from './Clip';
import clip from './clip.json';

export const RemotionRoot: React.FC = () => <Composition id="ClipLive" component={Clip} width={1080} height={1920} fps={30} durationInFrames={clip.duration} />;
