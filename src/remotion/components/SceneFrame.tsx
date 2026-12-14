import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type {
  ProjectContext,
  ProjectSubtitlesConfig,
  SceneObjectType,
  SceneThemeVariant,
} from '../../types/project';
import { getSpacingTokens, resolveVideoStyle } from '../styles';
import { MotionBackdrop, SceneObjectOverlay } from './AnimatedObjects';
import { Subtitles } from './Subtitles';

interface SceneFrameProps {
  sceneIndex: number;
  totalScenes: number;
  badge: string;
  headline?: string;
  subheadline?: string;
  captionText: string;
  audioDurationSec: number;
  durationFrames: number;
  variant: SceneThemeVariant;
  objectType?: SceneObjectType;
  objectLabel?: string;
  context: ProjectContext;
  subtitlesConfig: ProjectSubtitlesConfig;
  children: React.ReactNode;
}

export const SceneFrame: React.FC<SceneFrameProps> = ({
  sceneIndex,
  totalScenes,
  badge,
  headline,
  subheadline,
  captionText,
  audioDurationSec,
  durationFrames,
  variant,
  objectType,
  objectLabel,
  context,
  subtitlesConfig,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { primaryColor, accentColor, aspectRatio } = context;
  const {
    theme,
    font,
    animation,
    transitionStyle,
    motionBackdrop,
    headlineAnimation,
    density,
    corners,
    textMult,
    showProgressBar,
    showBadge,
  } = resolveVideoStyle(context);

  const enter = spring({
    frame,
    fps,
    config: animation.springConfig,
  });

  const fadeIn =
    transitionStyle === 'cut'
      ? 1
      : interpolate(frame, [0, animation.enterFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const fadeOut =
    transitionStyle === 'cut'
      ? 1
      : interpolate(
          frame,
          [Math.max(animation.enterFrames, durationFrames - animation.exitFrames), durationFrames],
          [1, 0],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          },
        );
  const opacity = Math.min(fadeIn, fadeOut);
  const stageSlideY =
    transitionStyle === 'cut'
      ? 0
      : interpolate(frame, [0, animation.enterFrames], [animation.slideDistance, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const frameSlideX =
    transitionStyle === 'slide'
      ? interpolate(frame, [0, animation.enterFrames], [70, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }) +
        interpolate(
          frame,
          [Math.max(animation.enterFrames, durationFrames - animation.exitFrames), durationFrames],
          [0, -70],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          },
        )
      : 0;

  const frameScale =
    transitionStyle === 'zoom'
      ? interpolate(frame, [0, animation.enterFrames], [0.94, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }) *
        interpolate(
          frame,
          [Math.max(animation.enterFrames, durationFrames - animation.exitFrames), durationFrames],
          [1, 1.04],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          },
        )
      : 1;

  const isDark = variant === 'dark';
  const isWide = aspectRatio === '16:9';
  const isSquare = aspectRatio === '1:1';

  const bgGradient = theme.getBackground(variant, primaryColor, accentColor);
  const spacing = getSpacingTokens(
    density,
    aspectRatio,
    subtitlesConfig.enabled,
    subtitlesConfig.bottomOffset,
  );

  const patternImage =
    theme.pattern === 'dots'
      ? isDark
        ? 'radial-gradient(rgba(255,255,255,0.10) 1.5px, transparent 1.5px)'
        : 'radial-gradient(rgba(79,70,229,0.08) 1.5px, transparent 1.5px)'
      : theme.pattern === 'grid'
        ? isDark
          ? 'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)'
          : 'linear-gradient(to right, rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.05) 1px, transparent 1px)'
        : undefined;

  return (
    <AbsoluteFill
      style={{
        background: bgGradient,
        overflow: 'hidden',
        opacity,
        transform:
          frameSlideX !== 0 || frameScale !== 1
            ? `translateX(${frameSlideX}px) scale(${frameScale})`
            : undefined,
        fontFamily: font.bodyFamily,
      }}
    >
      {/* Subtle background pattern */}
      {patternImage && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: patternImage,
            backgroundSize: theme.pattern === 'grid' ? '48px 48px' : '36px 36px',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Motion Backdrop (Orbs, Blocks, Circles, Particles, or Clean) */}
      <MotionBackdrop
        mode={
          context.motionBackdrop
            ? motionBackdrop
            : theme.showOrbs
              ? 'orbs'
              : 'clean'
        }
        primaryColor={primaryColor}
        accentColor={accentColor}
        isDark={isDark}
        orbAmplitude={animation.orbAmplitude}
      />

      {/* Top segmented progress bar */}
      {showProgressBar && (
        <div
          style={{
            position: 'absolute',
            top: spacing.topProgressTop,
            left: isWide ? 64 : 44,
            right: isWide ? 64 : 44,
            display: 'flex',
            gap: 8,
            zIndex: 30,
          }}
        >
          {Array.from({ length: totalScenes }).map((_, idx) => {
            const isPast = idx < sceneIndex;
            const isActive = idx === sceneIndex;
            const pct = isPast
              ? 100
              : isActive
                ? Math.min(100, (frame / Math.max(1, durationFrames)) * 100)
                : 0;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 999,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    backgroundColor: isDark ? theme.darkBadgeText : primaryColor,
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Category Pill */}
      {showBadge && badge && (
        <div
          style={{
            position: 'absolute',
            top: spacing.badgeTop,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            transform: `translateY(${(1 - enter) * -12}px) scale(${0.94 + enter * 0.06})`,
            zIndex: 25,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: isWide ? '8px 20px' : '10px 24px',
              borderRadius: corners.badgeRadius,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.14)' : `${primaryColor}18`,
              border: isDark
                ? '1.5px solid rgba(255,255,255,0.24)'
                : `1.5px solid ${primaryColor}30`,
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
              backdropFilter: theme.glassCards ? 'blur(10px)' : undefined,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: isDark ? theme.darkBadgeText : primaryColor,
              }}
            />
            <span
              style={{
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 20 : 24) * textMult),
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: isDark ? theme.darkBadgeText : primaryColor,
              }}
            >
              {badge}
            </span>
          </div>
        </div>
      )}

      {/* Main Stage */}
      <div
        style={{
          position: 'absolute',
          top: spacing.stageTop,
          bottom: spacing.stageBottom,
          left: spacing.sidePadding,
          right: spacing.sidePadding,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translateY(${stageSlideY}px)`,
          zIndex: 15,
        }}
      >
        {(headline || subheadline) && (
          <div
            style={{
              textAlign: 'center',
              marginBottom: spacing.headerMarginBottom,
              padding: '0 16px',
              maxWidth: isWide ? 1200 : 960,
            }}
          >
            {headline && (
              <div
                style={{
                  fontFamily: font.headingFamily,
                  fontSize: Math.round((isWide ? 58 : isSquare ? 52 : 64) * textMult),
                  fontWeight: 800,
                  lineHeight: 1.18,
                  letterSpacing: '-0.02em',
                  color: isDark ? '#FFFFFF' : '#0F172A',
                }}
              >
                {(() => {
                  const cleanHeadline = headline.replace(/\*\*/g, '');
                  if (headlineAnimation === 'typewriter') {
                    return (
                      <>
                        {cleanHeadline.slice(
                          0,
                          Math.max(
                            1,
                            Math.round(
                              interpolate(
                                frame,
                                [2, Math.min(36, Math.max(18, cleanHeadline.length))],
                                [0, cleanHeadline.length],
                                {
                                  extrapolateLeft: 'clamp',
                                  extrapolateRight: 'clamp',
                                },
                              ),
                            ),
                          ),
                        )}
                        <span style={{ opacity: frame % 18 < 10 ? 1 : 0, color: accentColor }}>|</span>
                      </>
                    );
                  }
                  if (headlineAnimation === 'words') {
                    return cleanHeadline.split(/\s+/).map((word, wIdx, arr) => {
                      const wSpring = spring({
                        frame: Math.max(0, frame - 2 - wIdx * 3),
                        fps,
                        config: animation.springConfig,
                      });
                      return (
                        <span
                          key={`${wIdx}-${word}`}
                          style={{
                            display: 'inline-block',
                            marginRight: wIdx < arr.length - 1 ? '0.26em' : 0,
                            opacity: wSpring,
                            transform: `translateY(${(1 - wSpring) * 14}px)`,
                          }}
                        >
                          {word}
                        </span>
                      );
                    });
                  }
                  if (headlineAnimation === 'masked-line') {
                    const reveal = spring({
                      frame: Math.max(0, frame - 2),
                      fps,
                      config: { damping: 18, stiffness: 140 },
                    });
                    return (
                      <div style={{ overflow: 'hidden', display: 'inline-block' }}>
                        <div
                          style={{
                            transform: `translateY(${(1 - reveal) * 105}%)`,
                            opacity: Math.min(1, reveal * 1.4),
                          }}
                        >
                          {cleanHeadline}
                        </div>
                      </div>
                    );
                  }
                  if (headlineAnimation === 'highlight') {
                    const hasMarkers = /\*\*[^*]+\*\*/.test(headline);
                    const normalized = hasMarkers
                      ? headline
                      : (() => {
                          const parts = cleanHeadline.split(/\s+/);
                          if (parts.length <= 2) return `**${cleanHeadline}**`;
                          const head = parts.slice(0, -2).join(' ');
                          const tail = parts.slice(-2).join(' ');
                          return `${head} **${tail}**`;
                        })();
                    const segments = normalized.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
                    const sweep = spring({
                      frame: Math.max(0, frame - 8),
                      fps,
                      config: { damping: 16, stiffness: 130 },
                    });
                    return segments.map((seg, idx) => {
                      if (seg.startsWith('**') && seg.endsWith('**')) {
                        const inner = seg.slice(2, -2);
                        return (
                          <span
                            key={idx}
                            style={{
                              position: 'relative',
                              display: 'inline-block',
                              padding: '0 10px',
                              margin: '0 2px',
                              color: isDark ? '#0F172A' : '#FFFFFF',
                              zIndex: 1,
                            }}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                inset: '4px 0',
                                borderRadius: 12,
                                background: `linear-gradient(135deg, ${accentColor}, ${primaryColor})`,
                                transformOrigin: 'left center',
                                transform: `scaleX(${sweep})`,
                                zIndex: -1,
                              }}
                            />
                            {inner}
                          </span>
                        );
                      }
                      return <span key={idx}>{seg}</span>;
                    });
                  }
                  return cleanHeadline;
                })()}
              </div>
            )}
            {subheadline && (
              <div
                style={{
                  fontFamily: font.bodyFamily,
                  fontSize: Math.round((isWide ? 26 : 28) * textMult),
                  fontWeight: 700,
                  color: isDark ? '#CBD5E1' : '#475569',
                  marginTop: 10,
                }}
              >
                {subheadline}
              </div>
            )}
          </div>
        )}
        {children}
      </div>

      <SceneObjectOverlay
        objectType={objectType}
        objectLabel={objectLabel}
        primaryColor={primaryColor}
        accentColor={accentColor}
        isDark={isDark}
        aspectRatio={aspectRatio}
        fontFamily={font.bodyFamily}
      />

      <Subtitles
        text={captionText}
        audioDurationSec={audioDurationSec}
        config={subtitlesConfig}
        variant={variant}
        aspectRatio={aspectRatio}
        fontFamily={font.bodyFamily}
      />
    </AbsoluteFill>
  );
};
