import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  Series,
  continueRender,
  delayRender,
  interpolate,
} from 'remotion';
import {
  getTotalDurationFrames,
  resolveAssetUrl,
  type ProjectConfig,
} from '../types/project';
import { SceneRenderer } from './scenes/SceneRenderer';
import { ALL_GOOGLE_FONTS_URL } from './styles';

export interface PromoVideoProps {
  project: ProjectConfig;
  assetBaseUrl?: string;
}

export const PromoVideo: React.FC<PromoVideoProps> = ({ project, assetBaseUrl = '' }) => {
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const id = 'pvs-google-fonts';
    if (!document.getElementById(id)) {
      const handle = delayRender('Loading Google Fonts');
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = ALL_GOOGLE_FONTS_URL;

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        continueRender(handle);
      };

      const timer = window.setTimeout(finish, 2500);
      link.onload = () => {
        void document.fonts.ready.then(() => {
          window.clearTimeout(timer);
          finish();
        });
      };
      link.onerror = () => {
        window.clearTimeout(timer);
        finish();
      };
      document.head.appendChild(link);
    }
  }, []);

  const totalFrames = getTotalDurationFrames(project.scenes);
  const bgmSrc = resolveAssetUrl(project.audio.bgmUrl, assetBaseUrl);

  // Precompute per-scene VO active windows for smooth sidechain-style BGM ducking
  const sceneWindows = React.useMemo(() => {
    let cursor = 0;
    return project.scenes.map((scene) => {
      const start = cursor;
      const voStart = start + 4;
      const voEnd = voStart + Math.round((scene.audioDurationSec || 4) * (project.context.fps || 30));
      cursor += Math.max(60, scene.durationFrames || 150);
      return { voStart, voEnd };
    });
  }, [project.scenes, project.context.fps]);

  const computeDuckedBgmVolume = (frame: number): number => {
    const fadeIn = interpolate(frame, [0, 24], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      frame,
      [Math.max(30, totalFrames - 48), totalFrames],
      [1, 0],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      },
    );

    if (!project.audio.autoDucking) {
      return project.audio.bgmVolume * Math.min(fadeIn, fadeOut);
    }

    let speechActivity = 0;
    for (const w of sceneWindows) {
      if (frame >= w.voStart - 6 && frame <= w.voEnd + 10) {
        const attack = interpolate(frame, [w.voStart - 6, w.voStart + 4], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const release = interpolate(frame, [w.voEnd, w.voEnd + 10], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        speechActivity = Math.max(speechActivity, Math.min(attack, release));
      }
    }

    const baseTarget = interpolate(
      speechActivity,
      [0, 1],
      [project.audio.bgmSwellVolume, project.audio.bgmVolume],
    );
    return baseTarget * Math.min(fadeIn, fadeOut);
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A' }}>
      {bgmSrc && project.audio.bgmEnabled !== false ? (
        <Audio src={bgmSrc} volume={computeDuckedBgmVolume} loop />
      ) : null}

      <Series>
        {project.scenes.map((scene, idx) => {
          const sfxPath =
            scene.sfxCue !== 'none' ? project.sfxUrls?.[scene.sfxCue] : undefined;
          const sfxSrc = resolveAssetUrl(sfxPath, assetBaseUrl);
          const voSrc = resolveAssetUrl(scene.audioUrl, assetBaseUrl);
          const durFrames = Math.max(60, Math.round(scene.durationFrames || 150));

          return (
            <Series.Sequence key={scene.id} durationInFrames={durFrames}>
              <SceneRenderer
                scene={scene}
                sceneIndex={idx}
                project={project}
                assetBaseUrl={assetBaseUrl}
              />

              {sfxSrc ? (
                <Sequence from={scene.sfxCue === 'cta' ? 18 : 6}>
                  <Audio src={sfxSrc} volume={project.audio.sfxVolume} />
                </Sequence>
              ) : null}

              {voSrc ? (
                <Sequence from={4}>
                  <Audio src={voSrc} volume={project.audio.voVolume} />
                </Sequence>
              ) : null}
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
