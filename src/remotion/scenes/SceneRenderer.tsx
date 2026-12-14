import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { resolveAssetUrl, type ProjectConfig, type SceneItem } from '../../types/project';
import { DynamicSvgScene } from '../components/DynamicSvgScene';
import { LaptopFrame, PhoneFrame } from '../components/DeviceFrames';
import { SceneFrame } from '../components/SceneFrame';
import { TopicVisuals } from '../components/TopicVisuals';
import { getSpacingTokens, resolveVideoStyle } from '../styles';

interface SceneRendererProps {
  scene: SceneItem;
  sceneIndex: number;
  project: ProjectConfig;
  assetBaseUrl: string;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  sceneIndex,
  project,
  assetBaseUrl,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { primaryColor, accentColor, aspectRatio, brandName, tagline, handleOrWebsite, dmKeyword, logoAssetId } =
    project.context;

  const isWide = aspectRatio === '16:9';
  const isSquare = aspectRatio === '1:1';
  const isDark = scene.variant === 'dark';
  const { theme, font, animation, density, corners, textMult } = resolveVideoStyle(project.context);
  const spacing = getSpacingTokens(
    density,
    aspectRatio,
    project.subtitles.enabled,
    project.subtitles.bottomOffset,
  );
  const cardSurface = theme.getCardStyle(isDark, primaryColor);

  const findAssetUrl = (assetId?: string) => {
    if (!assetId) return undefined;
    const found = project.assets.find((a) => a.id === assetId);
    return found ? resolveAssetUrl(found.url, assetBaseUrl) : undefined;
  };

  const screenshotUrl = findAssetUrl(scene.screenshotAssetId);
  const logoUrl = findAssetUrl(logoAssetId);
  const activeVisual =
    scene.visualType && scene.visualType !== 'auto' ? scene.visualType : undefined;
  const customSvg =
    scene.customSvg && Array.isArray(scene.customSvg.layers) && scene.customSvg.layers.length > 0
      ? scene.customSvg
      : undefined;
  const layoutStyle = scene.layoutStyle ?? 'standard';

  const renderCustomOrTopicVisual = () => {
    if (customSvg && !screenshotUrl) {
      return (
        <DynamicSvgScene
          spec={customSvg}
          primaryColor={primaryColor}
          accentColor={accentColor}
          isDark={isDark}
          aspectRatio={aspectRatio}
          fontFamily={font.bodyFamily}
        />
      );
    }
    if (activeVisual && !screenshotUrl) {
      return (
        <TopicVisuals
          visualType={activeVisual}
          primaryColor={primaryColor}
          accentColor={accentColor}
          isDark={isDark}
          aspectRatio={aspectRatio}
          fontFamily={font.bodyFamily}
          label={scene.subheadline || scene.badge}
        />
      );
    }
    return null;
  };

  const renderLayoutOverride = () => {
    if (layoutStyle === 'standard' || scene.template === 'hero' || scene.template === 'cta') {
      return null;
    }

    const customVisualNode = renderCustomOrTopicVisual();

    if (layoutStyle === 'kinetic-statement') {
      const statementText = (scene.subheadline || scene.headline || brandName).replace(/\*\*/g, '');
      const underlineDraw = interpolate(frame, [8, 32], [420, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: spacing.sectionGap,
            width: '100%',
            maxWidth: isWide ? 1150 : 920,
            textAlign: 'center',
          }}
        >
          <div style={{ position: 'relative', display: 'inline-block', paddingBottom: 14 }}>
            <div
              style={{
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 72 : 76) * textMult),
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.03em',
                color: isDark ? theme.darkHighlight : primaryColor,
              }}
            >
              {statementText}
            </div>
            <svg
              viewBox="0 0 420 24"
              style={{
                position: 'absolute',
                left: '10%',
                right: '10%',
                bottom: 0,
                width: '80%',
                height: 18,
              }}
            >
              <path
                d="M 8 16 Q 210 2, 412 14"
                fill="none"
                stroke={accentColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="420"
                strokeDashoffset={underlineDraw}
              />
            </svg>
          </div>

          {customVisualNode}

          {scene.bullets.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
              {scene.bullets.slice(0, 4).map((b, idx) => {
                const sp = spring({
                  frame: Math.max(0, frame - 8 - idx * animation.staggerStep),
                  fps,
                  config: animation.springConfig,
                });
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '14px 26px',
                      borderRadius: 999,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : `${primaryColor}14`,
                      border: `1.5px solid ${primaryColor}35`,
                      color: isDark ? '#FFFFFF' : primaryColor,
                      fontFamily: font.bodyFamily,
                      fontSize: Math.round(26 * textMult),
                      fontWeight: 700,
                      opacity: sp,
                      transform: `scale(${0.85 + sp * 0.15})`,
                    }}
                  >
                    {b}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (layoutStyle === 'bento-grid') {
      const items =
        scene.bullets.length > 0
          ? scene.bullets.slice(0, 4)
          : ['Instant Setup', 'Live Sync', 'Smart Alerts', 'Zero Effort'];
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isWide ? '1.35fr 1fr' : '1fr 1fr',
            gap: spacing.gridGap,
            width: '100%',
            maxWidth: isWide ? 1160 : 900,
          }}
        >
          <div
            style={{
              gridRow: isWide ? 'span 2' : undefined,
              gridColumn: !isWide ? 'span 2' : undefined,
              borderRadius: corners.cardRadius,
              padding: 32,
              background: `linear-gradient(145deg, ${primaryColor}, ${accentColor})`,
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: isWide ? 320 : 210,
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.22)',
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, opacity: 0.85, letterSpacing: '0.06em' }}>
              {scene.badge || brandName.toUpperCase()}
            </div>
            <div style={{ fontFamily: font.headingFamily, fontSize: Math.round(42 * textMult), fontWeight: 800, lineHeight: 1.15 }}>
              {items[0]}
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, opacity: 0.9 }}>
              {scene.subheadline || tagline}
            </div>
          </div>

          {items.slice(1).map((item, idx) => {
            const sp = spring({
              frame: Math.max(0, frame - 6 - idx * animation.staggerStep),
              fps,
              config: animation.springConfig,
            });
            return (
              <div
                key={idx}
                style={{
                  borderRadius: corners.cardRadius,
                  padding: 26,
                  ...cardSurface,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 10,
                  opacity: sp,
                  transform: `translateY(${(1 - sp) * 18}px)`,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: corners.iconRadius,
                    backgroundColor: `${primaryColor}20`,
                    color: isDark ? theme.darkHighlight : primaryColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 800,
                  }}
                >
                  0{idx + 2}
                </div>
                <div style={{ fontFamily: font.bodyFamily, fontSize: Math.round(28 * textMult), fontWeight: 700, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                  {item}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (layoutStyle === 'timeline') {
      const steps =
        scene.bullets.length > 0
          ? scene.bullets.slice(0, 4)
          : ['Request in 1 Tap', 'Live Tracking', 'Arrive Safely'];
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            width: '100%',
            maxWidth: isWide ? 900 : 820,
            position: 'relative',
          }}
        >
          {steps.map((step, idx) => {
            const sp = spring({
              frame: Math.max(0, frame - 6 - idx * (animation.staggerStep + 3)),
              fps,
              config: animation.springConfig,
            });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: sp,
                  transform: `translateX(${(1 - sp) * 28}px)`,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 999,
                    background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    fontWeight: 800,
                    flexShrink: 0,
                    boxShadow: '0 10px 24px rgba(15, 23, 42, 0.2)',
                  }}
                >
                  {idx + 1}
                </div>
                <div
                  style={{
                    flex: 1,
                    borderRadius: corners.cardRadius,
                    padding: '22px 28px',
                    ...cardSurface,
                    fontFamily: font.bodyFamily,
                    fontSize: Math.round(30 * textMult),
                    fontWeight: 700,
                    color: isDark ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  {step}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (layoutStyle === 'spotlight') {
      const sp = spring({ frame, fps, config: animation.springConfig });
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
            width: '100%',
            maxWidth: isWide ? 960 : 840,
            transform: `scale(${0.92 + sp * 0.08}) rotate(-0.8deg)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex' }}>
              {['#F97316', '#06B6D4', '#8B5CF6', '#10B981'].map((bg, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    backgroundColor: bg,
                    border: '3px solid #FFFFFF',
                    marginLeft: idx === 0 ? 0 : -14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontSize: 18,
                    fontWeight: 800,
                  }}
                >
                  {['A', 'R', 'S', 'K'][idx]}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#FBBF24' }}>★★★★★</div>
          </div>

          <div
            style={{
              width: '100%',
              borderRadius: corners.cardRadius,
              padding: '34px 38px',
              ...cardSurface,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 42 : 46) * textMult),
                fontWeight: 800,
                color: isDark ? '#FFFFFF' : '#0F172A',
                lineHeight: 1.25,
              }}
            >
              &ldquo;{scene.subheadline || scene.bullets[0] || tagline}&rdquo;
            </div>
            {scene.bullets.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 }}>
                {scene.bullets.slice(0, 3).map((b, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '10px 20px',
                      borderRadius: 999,
                      backgroundColor: `${primaryColor}18`,
                      color: isDark ? theme.darkHighlight : primaryColor,
                      fontSize: 22,
                      fontWeight: 700,
                    }}
                  >
                    ✓ {b}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 'split'
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: isWide ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isWide ? 44 : 24,
          width: '100%',
          maxWidth: isWide ? 1220 : 900,
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {(scene.bullets.length > 0 ? scene.bullets : ['Fast & Reliable', 'Real-Time Sync']).slice(0, 4).map((b, idx) => {
            const sp = spring({
              frame: Math.max(0, frame - 6 - idx * animation.staggerStep),
              fps,
              config: animation.springConfig,
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '18px 24px',
                  borderRadius: corners.pillRadius,
                  ...cardSurface,
                  fontFamily: font.bodyFamily,
                  fontSize: Math.round(28 * textMult),
                  fontWeight: 700,
                  color: isDark ? '#FFFFFF' : '#0F172A',
                  opacity: sp,
                  transform: `translateX(${(1 - sp) * -22}px)`,
                }}
              >
                ✓ {b}
              </div>
            );
          })}
        </div>
        <div style={{ flex: 1.15, display: 'flex', justifyContent: 'center', width: '100%' }}>
          {customVisualNode || (
            <PhoneFrame
              screenshotUrl={screenshotUrl}
              appTitle={scene.badge || brandName}
              bullets={scene.bullets}
              primaryColor={primaryColor}
              accentColor={accentColor}
              width={isWide ? 330 : 440}
              height={isWide ? 560 : 740}
            />
          )}
        </div>
      </div>
    );
  };

  const renderTemplateContent = () => {
    const layoutOverride = renderLayoutOverride();
    if (layoutOverride) return layoutOverride;

    const customOrTopic = renderCustomOrTopicVisual();
    if (customOrTopic && (scene.template === 'hook' || scene.template === 'phone' || scene.template === 'laptop')) {
      if (scene.template === 'hook') {
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: spacing.sectionGap,
              width: '100%',
              maxWidth: isWide ? 1100 : 880,
            }}
          >
            {customOrTopic}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.gridGap }}>
              {(scene.bullets.length > 0 ? scene.bullets : ['Fast Pickup', 'Live Tracking']).map((bullet, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '16px 26px',
                    borderRadius: corners.pillRadius,
                    ...cardSurface,
                    fontFamily: font.bodyFamily,
                    fontSize: Math.round((isWide ? 28 : 30) * textMult),
                    fontWeight: 700,
                    color: isDark ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  {bullet}
                </div>
              ))}
            </div>
          </div>
        );
      }
      return customOrTopic;
    }
    switch (scene.template) {
      case 'hook': {
        const cardPop = spring({ frame, fps, config: animation.springConfig });
        const pulse = animation.id === 'minimal' ? 1 : 1 + Math.sin(frame / 10) * 0.025;
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: spacing.sectionGap,
              width: '100%',
              maxWidth: isWide ? 1100 : 880,
            }}
          >
            {activeVisual ? (
              <TopicVisuals
                visualType={activeVisual}
                primaryColor={primaryColor}
                accentColor={accentColor}
                isDark={isDark}
                aspectRatio={aspectRatio}
                fontFamily={font.bodyFamily}
                label={scene.subheadline || brandName}
              />
            ) : (
              <div
                style={{
                  padding: isWide ? '24px 44px' : '28px 46px',
                  borderRadius: corners.cardRadius,
                  background: isDark
                    ? cardSurface.backgroundColor
                    : `linear-gradient(135deg, ${primaryColor}16, ${accentColor}16)`,
                  border: `2px solid ${primaryColor}40`,
                  boxShadow: cardSurface.boxShadow,
                  backdropFilter: cardSurface.backdropFilter,
                  transform: `scale(${cardPop * pulse})`,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: font.headingFamily,
                    fontSize: Math.round((isWide ? 62 : 64) * textMult),
                    fontWeight: 800,
                    color: isDark ? theme.darkHighlight : primaryColor,
                    lineHeight: 1.16,
                  }}
                >
                  {scene.subheadline || brandName}
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: spacing.gridGap,
              }}
            >
              {(scene.bullets.length > 0 ? scene.bullets : ['Manual Chaos', 'Missed Updates']).map(
                (bullet, idx) => {
                  const bPop = spring({
                    frame: Math.max(0, frame - 6 - idx * animation.staggerStep),
                    fps,
                    config: animation.springConfig,
                  });
                  return (
                    <div
                      key={`${idx}-${bullet}`}
                      style={{
                        padding: '18px 30px',
                        borderRadius: corners.pillRadius,
                        ...cardSurface,
                        fontFamily: font.bodyFamily,
                        fontSize: Math.round((isWide ? 28 : 32) * textMult),
                        fontWeight: 700,
                        color: isDark ? '#FFFFFF' : '#0F172A',
                        opacity: bPop,
                        transform: `translateY(${(1 - bPop) * animation.slideDistance}px) rotate(${idx % 2 === 0 ? -1.1 : 1.1}deg)`,
                      }}
                    >
                      {bullet}
                    </div>
                  );
                },
              )}
            </div>
          </div>
        );
      }

      case 'problems': {
        const items = scene.bullets.length > 0 ? scene.bullets : ['Scattered workflows', 'Time-consuming tasks', 'Zero visibility'];
        return (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isWide ? `repeat(${Math.min(items.length, 3)}, minmax(0, 1fr))` : '1fr',
              gap: spacing.gridGap,
              width: '100%',
              maxWidth: isWide ? 1200 : 860,
            }}
          >
            {items.slice(0, 4).map((item, idx) => {
              const p = spring({
                frame: Math.max(0, frame - 5 - idx * animation.staggerStep),
                fps,
                config: animation.springConfig,
              });
              return (
                <div
                  key={`${idx}-${item}`}
                  style={{
                    borderRadius: corners.cardRadius,
                    padding: isWide ? spacing.cardPaddingWide : spacing.cardPaddingPortrait,
                    ...cardSurface,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    opacity: p,
                    transform: `translateY(${(1 - p) * animation.slideDistance}px) rotate(${idx % 2 === 0 ? -0.8 : 0.8}deg)`,
                  }}
                >
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: corners.iconRadius,
                      backgroundColor: '#FEE2E2',
                      color: '#EF4444',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 28,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    !
                  </div>
                  <div
                    style={{
                      fontFamily: font.bodyFamily,
                      fontSize: Math.round((isWide ? 28 : 34) * textMult),
                      fontWeight: 700,
                      color: isDark ? '#FFFFFF' : '#0F172A',
                      lineHeight: 1.32,
                    }}
                  >
                    {item}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case 'hero': {
        const emblemPop = spring({ frame, fps, config: animation.springConfig });
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: spacing.sectionGap,
              width: '100%',
              maxWidth: isWide ? 1150 : 880,
            }}
          >
            <div
              style={{
                width: isWide ? 140 : 164,
                height: isWide ? 140 : 164,
                borderRadius: corners.cardRadius + 10,
                background: logoUrl ? '#FFFFFF' : `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                boxShadow: '0 26px 60px rgba(15, 23, 42, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                padding: logoUrl ? 18 : 0,
                transform: `scale(${animation.scaleFrom + (1 - animation.scaleFrom) * emblemPop})`,
              }}
            >
              {logoUrl ? (
                <Img src={logoUrl} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              ) : (
                <span style={{ fontFamily: font.headingFamily, fontSize: 64, fontWeight: 800, color: '#FFFFFF' }}>
                  {brandName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 66 : 72) * textMult),
                fontWeight: 800,
                color: isDark ? '#FFFFFF' : '#0F172A',
                textAlign: 'center',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
              }}
            >
              {brandName}
            </div>

            <div
              style={{
                fontFamily: font.bodyFamily,
                fontSize: Math.round((isWide ? 30 : 34) * textMult),
                fontWeight: 600,
                color: isDark ? '#E2E8F0' : '#475569',
                textAlign: 'center',
                maxWidth: 820,
              }}
            >
              {scene.subheadline || tagline}
            </div>

            {scene.bullets.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 6 }}>
                {scene.bullets.slice(0, 4).map((chip, idx) => {
                  const chipPop = spring({
                    frame: Math.max(0, frame - 8 - idx * animation.staggerStep),
                    fps,
                    config: animation.springConfig,
                  });
                  return (
                    <div
                      key={`${idx}-${chip}`}
                      style={{
                        padding: '12px 22px',
                        borderRadius: corners.badgeRadius,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : `${primaryColor}15`,
                        border: isDark ? '1px solid rgba(255,255,255,0.22)' : `1px solid ${primaryColor}30`,
                        color: isDark ? theme.darkHighlight : primaryColor,
                        fontFamily: font.bodyFamily,
                        fontSize: Math.round(22 * textMult),
                        fontWeight: 700,
                        opacity: chipPop,
                        transform: `translateY(${(1 - chipPop) * animation.slideDistance}px)`,
                      }}
                    >
                      {chip}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'phone': {
        if (!screenshotUrl && activeVisual) {
          return (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: spacing.sectionGap,
                width: '100%',
              }}
            >
              <TopicVisuals
                visualType={activeVisual}
                primaryColor={primaryColor}
                accentColor={accentColor}
                isDark={isDark}
                aspectRatio={aspectRatio}
                fontFamily={font.bodyFamily}
                label={scene.subheadline || scene.badge}
              />
              {scene.bullets.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
                  {scene.bullets.slice(0, 3).map((b, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '14px 24px',
                        borderRadius: corners.pillRadius,
                        ...cardSurface,
                        color: isDark ? '#FFFFFF' : '#0F172A',
                        fontFamily: font.bodyFamily,
                        fontSize: Math.round(26 * textMult),
                        fontWeight: 700,
                      }}
                    >
                      ✓ {b}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        const phoneW = isWide ? 350 : isSquare ? 360 : 540;
        const phoneH = isWide ? 620 : isSquare ? 610 : 940;
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: isWide ? 'row' : 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isWide ? 48 : spacing.sectionGap,
              width: '100%',
            }}
          >
            <PhoneFrame
              screenshotUrl={screenshotUrl}
              appTitle={scene.badge || brandName}
              bullets={scene.bullets}
              primaryColor={primaryColor}
              accentColor={accentColor}
              width={phoneW}
              height={phoneH}
            />

            {isWide && scene.bullets.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.gridGap, maxWidth: 520 }}>
                {scene.bullets.slice(0, 4).map((b, idx) => {
                  const bPop = spring({
                    frame: Math.max(0, frame - 8 - idx * animation.staggerStep),
                    fps,
                    config: animation.springConfig,
                  });
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '18px 24px',
                        borderRadius: corners.pillRadius,
                        ...cardSurface,
                        color: isDark ? '#FFFFFF' : '#0F172A',
                        fontFamily: font.bodyFamily,
                        fontSize: Math.round(24 * textMult),
                        fontWeight: 700,
                        opacity: bPop,
                        transform: `translateX(${(1 - bPop) * animation.slideDistance * 1.2}px)`,
                      }}
                    >
                      ✓ {b}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'laptop': {
        if (!screenshotUrl && activeVisual) {
          return (
            <TopicVisuals
              visualType={activeVisual}
              primaryColor={primaryColor}
              accentColor={accentColor}
              isDark={isDark}
              aspectRatio={aspectRatio}
              fontFamily={font.bodyFamily}
              label={scene.subheadline || scene.badge}
            />
          );
        }

        const laptopW = isWide ? 940 : isSquare ? 800 : 960;
        const laptopH = isWide ? 530 : isSquare ? 450 : 600;
        return (
          <LaptopFrame
            screenshotUrl={screenshotUrl}
            title={`${brandName.toLowerCase().replace(/\s+/g, '')}.app/dashboard`}
            primaryColor={primaryColor}
            accentColor={accentColor}
            metrics={scene.metrics}
            bullets={scene.bullets}
            width={laptopW}
            height={laptopH}
          />
        );
      }

      case 'metrics': {
        const metrics =
          scene.metrics.length > 0
            ? scene.metrics
            : [
                { label: 'Setup Time', value: '10 Sec' },
                { label: 'Efficiency Boost', value: '3x' },
                { label: 'Data Accuracy', value: '100%' },
              ];
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: spacing.sectionGap,
              width: '100%',
              maxWidth: isWide ? 1150 : 880,
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isWide || metrics.length >= 2 ? `repeat(${Math.min(metrics.length, 3)}, minmax(0, 1fr))` : '1fr',
                gap: spacing.gridGap,
                width: '100%',
              }}
            >
              {metrics.slice(0, 3).map((m, idx) => {
                const mPop = spring({
                  frame: Math.max(0, frame - 5 - idx * animation.staggerStep),
                  fps,
                  config: animation.springConfig,
                });
                const scaleUp = interpolate(mPop, [0, 1], [animation.scaleFrom, 1]);
                const countProgress = interpolate(frame, [6 + idx * 5, 28 + idx * 5], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const animatedValue = (() => {
                  const match = m.value.match(/^([^\d.-]*)(\d+(?:\.\d+)?)(.*)$/);
                  if (!match) return m.value;
                  const [, prefix, numStr, suffix] = match;
                  const target = Number(numStr);
                  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
                  const current = (target * countProgress).toFixed(decimals);
                  return `${prefix}${current}${suffix}`;
                })();
                return (
                  <div
                    key={`${idx}-${m.label}`}
                    style={{
                      borderRadius: corners.cardRadius,
                      padding: isWide ? '34px 24px' : '32px 24px',
                      ...cardSurface,
                      textAlign: 'center',
                      opacity: mPop,
                      transform: `scale(${scaleUp})`,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: font.headingFamily,
                        fontSize: Math.round((isWide ? 62 : 68) * textMult),
                        fontWeight: 800,
                        color: idx % 2 === 0 ? (isDark ? theme.darkHighlight : primaryColor) : accentColor,
                      }}
                    >
                      {animatedValue}
                    </div>
                    <div
                      style={{
                        fontFamily: font.bodyFamily,
                        fontSize: Math.round(26 * textMult),
                        fontWeight: 700,
                        color: isDark ? '#E2E8F0' : '#475569',
                        marginTop: 8,
                      }}
                    >
                      {m.label}
                    </div>
                  </div>
                );
              })}
            </div>

            {scene.bullets.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
                {scene.bullets.slice(0, 4).map((b, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '12px 22px',
                      borderRadius: corners.pillRadius,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : `${primaryColor}14`,
                      color: isDark ? '#FFFFFF' : primaryColor,
                      fontFamily: font.bodyFamily,
                      fontSize: Math.round(22 * textMult),
                      fontWeight: 700,
                    }}
                  >
                    ✓ {b}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'cta': {
        const logoPop = spring({ frame: Math.max(0, frame - 5), fps, config: animation.springConfig });
        const dmPop = spring({ frame: Math.max(0, frame - 16), fps, config: animation.springConfig });
        return (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: spacing.sectionGap,
              width: '100%',
              maxWidth: isWide ? 1050 : 860,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: isWide ? 120 : 140,
                height: isWide ? 120 : 140,
                borderRadius: corners.cardRadius + 8,
                background: logoUrl ? '#FFFFFF' : `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                boxShadow: '0 24px 54px rgba(15, 23, 42, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                padding: logoUrl ? 14 : 0,
                transform: `scale(${logoPop})`,
              }}
            >
              {logoUrl ? (
                <Img src={logoUrl} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              ) : (
                <span style={{ fontFamily: font.headingFamily, fontSize: 54, fontWeight: 800, color: '#FFFFFF' }}>
                  {brandName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 60 : 68) * textMult),
                fontWeight: 800,
                color: isDark ? '#FFFFFF' : '#0F172A',
              }}
            >
              {brandName}
            </div>

            {handleOrWebsite && (
              <div
                style={{
                  fontFamily: font.bodyFamily,
                  fontSize: Math.round(32 * textMult),
                  fontWeight: 700,
                  color: isDark ? '#E2E8F0' : '#475569',
                }}
              >
                {handleOrWebsite}
              </div>
            )}

            <div
              style={{
                padding: '24px 52px',
                borderRadius: corners.badgeRadius,
                background: `linear-gradient(135deg, ${accentColor}, ${primaryColor})`,
                color: '#FFFFFF',
                fontFamily: font.headingFamily,
                fontSize: Math.round((isWide ? 34 : 38) * textMult),
                fontWeight: 800,
                boxShadow: '0 20px 45px rgba(15, 23, 42, 0.28)',
                transform: `scale(${dmPop})`,
              }}
            >
              {dmKeyword ? `DM "${dmKeyword}" Now →` : 'Get Started Today →'}
            </div>

            <div
              style={{
                fontFamily: font.bodyFamily,
                fontSize: Math.round(26 * textMult),
                fontWeight: 600,
                color: isDark ? '#CBD5E1' : '#64748B',
              }}
            >
              {scene.subheadline || tagline}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <SceneFrame
      sceneIndex={sceneIndex}
      totalScenes={project.scenes.length}
      badge={scene.badge}
      headline={scene.template === 'hero' || scene.template === 'cta' ? undefined : scene.headline}
      subheadline={
        scene.template === 'hook' || scene.template === 'hero' || scene.template === 'cta'
          ? undefined
          : scene.subheadline
      }
      captionText={scene.captionText}
      audioDurationSec={scene.audioDurationSec}
      durationFrames={scene.durationFrames}
      variant={scene.variant}
      objectType={scene.objectType}
      objectLabel={scene.objectLabel}
      context={project.context}
      subtitlesConfig={project.subtitles}
    >
      {renderTemplateContent()}
    </SceneFrame>
  );
};
