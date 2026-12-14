import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import type { AspectRatio, ProjectSubtitlesConfig } from '../../types/project';

interface SubtitlesProps {
  text: string;
  audioDurationSec: number;
  config: ProjectSubtitlesConfig;
  variant: 'light' | 'dark' | 'warm';
  aspectRatio: AspectRatio;
  fontFamily?: string;
}

export const Subtitles: React.FC<SubtitlesProps> = ({
  text,
  audioDurationSec,
  config,
  variant,
  aspectRatio,
  fontFamily = "'Noto Sans Devanagari', 'Inter', sans-serif",
}) => {
  const frame = useCurrentFrame();

  if (!config.enabled || !text.trim()) {
    return null;
  }

  const words = text.trim().split(/\s+/);
  const startFrame = 4;
  const endFrame = startFrame + Math.max(20, audioDurationSec * 30);
  const progress = interpolate(frame, [startFrame, endFrame], [0, words.length], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Chunk into 4 words at a time for punchy, creator-style captions that don't crowd the screen
  const CHUNK_SIZE = 4;
  const activeWordIndex = Math.min(words.length - 1, Math.max(0, Math.floor(progress)));
  const chunkIndex = Math.floor(activeWordIndex / CHUNK_SIZE);
  const chunkStart = chunkIndex * CHUNK_SIZE;
  const visibleWords = words.slice(chunkStart, chunkStart + CHUNK_SIZE);

  const enterOpacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const enterY = interpolate(frame, [0, 8], [10, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isWide = aspectRatio === '16:9';
  const scaledBottom = isWide ? Math.min(config.bottomOffset, 96) : Math.min(config.bottomOffset, 180);
  const sideInset = isWide ? 160 : 40;
  const isDark = variant === 'dark';

  const containerStyle: React.CSSProperties =
    config.style === 'pill'
      ? {
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(15, 23, 42, 0.92)',
          border: isDark
            ? '1.5px solid rgba(165, 180, 252, 0.35)'
            : '1.5px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 24,
          padding: isWide ? '14px 26px' : '16px 28px',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.28)',
          backdropFilter: 'blur(12px)',
          width: 'auto',
          maxWidth: '94%',
          textAlign: 'center',
        }
      : config.style === 'bold'
        ? {
            backgroundColor: 'transparent',
            padding: '10px 16px',
            width: '100%',
            textAlign: 'center',
            textShadow: '0 4px 18px rgba(0,0,0,0.88), 0 2px 4px rgba(0,0,0,0.96)',
          }
        : {
            backgroundColor: 'rgba(15, 23, 42, 0.62)',
            borderRadius: 16,
            padding: '12px 22px',
            width: 'auto',
            maxWidth: '92%',
            textAlign: 'center',
          };

  return (
    <div
      style={{
        position: 'absolute',
        bottom: scaledBottom,
        left: sideInset,
        right: sideInset,
        display: 'flex',
        justifyContent: 'center',
        opacity: enterOpacity,
        transform: `translateY(${enterY}px)`,
        zIndex: 30,
        pointerEvents: 'none',
      }}
    >
      <div style={containerStyle}>
        <p
          style={{
            fontFamily,
            fontSize: isWide ? Math.round(config.fontSize * 0.95) : Math.round(config.fontSize * 1.12),
            fontWeight: config.style === 'bold' ? 800 : 700,
            lineHeight: 1.38,
            letterSpacing: '0.01em',
            margin: 0,
            wordBreak: 'keep-all',
          }}
        >
          {visibleWords.map((word, localIdx) => {
            const idx = chunkStart + localIdx;
            const isSpoken = progress >= idx + 0.15;
            const isActive = progress >= idx && progress < idx + 1.05;
            const baseColor =
              config.style === 'bold' && variant === 'light'
                ? 'rgba(15, 23, 42, 0.5)'
                : 'rgba(226, 232, 240, 0.55)';
            const spokenColor =
              config.style === 'bold' && variant === 'light' ? '#0F172A' : config.textColor;

            return (
              <span
                key={`${idx}-${word}`}
                style={{
                  display: 'inline-block',
                  marginRight: localIdx < visibleWords.length - 1 ? 12 : 0,
                  color: isActive ? config.highlightColor : isSpoken ? spokenColor : baseColor,
                  transform: isActive ? 'scale(1.08)' : 'scale(1)',
                }}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
};
