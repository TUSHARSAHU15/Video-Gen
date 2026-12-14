import React from 'react';
import { Composition } from 'remotion';
import { getDimensions, getTotalDurationFrames, type ProjectConfig } from '../types/project';
import { PromoVideo, type PromoVideoProps } from './PromoVideo';

const FALLBACK_PROJECT: ProjectConfig = {
  id: 'default',
  name: 'Default Project',
  updatedAt: new Date().toISOString(),
  context: {
    prompt: '',
    brandName: 'SmartApp',
    tagline: 'Work Smarter. Grow Faster.',
    targetAudience: 'SaaS Teams',
    language: 'English',
    handleOrWebsite: '@smartapp',
    dmKeyword: 'DEMO',
    primaryColor: '#4F46E5',
    accentColor: '#F59E0B',
    aspectRatio: '9:16',
    fps: 30,
  },
  audio: {
    engine: 'gemini',
    voice: 'Puck',
    voVolume: 1,
    bgmVolume: 0.13,
    bgmSwellVolume: 0.23,
    sfxVolume: 0.18,
    autoDucking: true,
  },
  subtitles: {
    enabled: true,
    style: 'pill',
    fontSize: 34,
    bottomOffset: 210,
    textColor: '#FFFFFF',
    highlightColor: '#FBBF24',
  },
  assets: [],
  scenes: [
    {
      id: 'scene-1',
      template: 'hero',
      variant: 'dark',
      badge: 'Introducing',
      headline: 'SmartApp',
      subheadline: 'Work Smarter. Grow Faster.',
      bullets: ['Fast Setup', 'Cloud Sync'],
      metrics: [],
      ttsText: 'Meet SmartApp.',
      captionText: 'Meet SmartApp.',
      voiceStyle: 'upbeat',
      sfxCue: 'none',
      audioDurationSec: 3,
      durationFrames: 120,
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PromoVideo"
      component={PromoVideo as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={120}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ project: FALLBACK_PROJECT, assetBaseUrl: '' } as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const typedProps = props as unknown as PromoVideoProps;
        const proj = typedProps.project ?? FALLBACK_PROJECT;
        const dims = getDimensions(proj.context.aspectRatio);
        return {
          width: dims.width,
          height: dims.height,
          fps: proj.context.fps || 30,
          durationInFrames: getTotalDurationFrames(proj.scenes),
        };
      }}
    />
  );
};
