import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AspectRatio, CustomSvgLayer, CustomSvgSpec } from '../../types/project';

interface DynamicSvgSceneProps {
  spec: CustomSvgSpec;
  primaryColor: string;
  accentColor: string;
  isDark: boolean;
  aspectRatio: AspectRatio;
  fontFamily: string;
}

function resolveColor(
  token: string | undefined,
  primaryColor: string,
  accentColor: string,
  isDark: boolean,
  fallback = 'none',
): string {
  if (!token) return fallback;
  if (token === 'primary') return primaryColor;
  if (token === 'accent') return accentColor;
  if (token === 'text') return isDark ? '#FFFFFF' : '#0F172A';
  if (token === 'muted') return isDark ? '#CBD5E1' : '#64748B';
  return token;
}

function getLayerCenter(layer: CustomSvgLayer): { cx: number; cy: number } {
  if (typeof layer.cx === 'number' && typeof layer.cy === 'number') {
    return { cx: layer.cx, cy: layer.cy };
  }
  if (typeof layer.x === 'number' && typeof layer.y === 'number') {
    return {
      cx: layer.x + (layer.width ?? 0) / 2,
      cy: layer.y + (layer.height ?? 0) / 2,
    };
  }
  return { cx: 300, cy: 160 };
}

export const DynamicSvgScene: React.FC<DynamicSvgSceneProps> = ({
  spec,
  primaryColor,
  accentColor,
  isDark,
  aspectRatio,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isWide = aspectRatio === '16:9';

  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });

  return (
    <div
      style={{
        width: '100%',
        maxWidth: isWide ? 680 : 800,
        borderRadius: 32,
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.94)',
        border: isDark ? '1.5px solid rgba(255,255,255,0.18)' : '1.5px solid #E2E8F0',
        boxShadow: '0 24px 56px rgba(15, 23, 42, 0.16)',
        backdropFilter: 'blur(12px)',
        padding: 24,
        opacity: pop,
        transform: `scale(${0.92 + pop * 0.08})`,
        fontFamily,
      }}
    >
      {spec.title && (
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: isDark ? '#E2E8F0' : '#475569',
            marginBottom: 8,
            textAlign: 'center',
            letterSpacing: '0.02em',
          }}
        >
          {spec.title}
        </div>
      )}

      <svg
        viewBox={spec.viewBox || '0 0 600 320'}
        style={{ width: '100%', height: isWide ? 300 : 360, overflow: 'visible' }}
      >
        {spec.layers.map((layer, idx) => {
          const speed = layer.speed ?? 1;
          const fill = resolveColor(layer.fill, primaryColor, accentColor, isDark, 'none');
          const stroke = resolveColor(layer.stroke, primaryColor, accentColor, isDark, 'none');
          const { cx, cy } = getLayerCenter(layer);

          let transform = '';
          let opacity = layer.opacity ?? 1;
          let strokeDasharray: string | undefined;
          let strokeDashoffset: number | undefined;

          switch (layer.motion) {
            case 'bob': {
              const dy = Math.sin((frame * speed + idx * 10) / 14) * 7;
              transform = `translate(0, ${dy})`;
              break;
            }
            case 'drive': {
              const dx = interpolate(frame, [0, 95], [-60, 140 * speed], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const dy = Math.sin(frame / 4) * 1.5;
              transform = `translate(${dx}, ${dy})`;
              break;
            }
            case 'spin': {
              const deg = frame * 6 * speed;
              transform = `rotate(${deg}, ${cx}, ${cy})`;
              break;
            }
            case 'pulse': {
              const sc = 1 + Math.sin((frame * speed + idx * 8) / 10) * 0.1;
              transform = `translate(${cx}, ${cy}) scale(${sc}) translate(${-cx}, ${-cy})`;
              break;
            }
            case 'draw': {
              const drawOffset = interpolate(frame, [6 + idx * 4, 42 + idx * 4], [600, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              strokeDasharray = '600';
              strokeDashoffset = drawOffset;
              break;
            }
            case 'pop': {
              const sp = spring({
                frame: Math.max(0, frame - 4 - idx * 5),
                fps,
                config: { damping: 12, stiffness: 150 },
              });
              opacity = opacity * sp;
              transform = `translate(${cx}, ${cy}) scale(${0.7 + sp * 0.3}) translate(${-cx}, ${-cy})`;
              break;
            }
            default:
              break;
          }

          const common = {
            fill,
            stroke,
            strokeWidth: layer.strokeWidth ?? (stroke !== 'none' ? 3 : 0),
            strokeLinecap: 'round' as const,
            strokeLinejoin: 'round' as const,
            strokeDasharray,
            strokeDashoffset,
            opacity,
          };

          return (
            <g key={layer.id || idx} transform={transform}>
              {layer.kind === 'path' && layer.d && <path d={layer.d} {...common} />}
              {layer.kind === 'rect' && (
                <rect
                  x={layer.x ?? 0}
                  y={layer.y ?? 0}
                  width={layer.width ?? 60}
                  height={layer.height ?? 40}
                  rx={layer.rx ?? 8}
                  {...common}
                />
              )}
              {layer.kind === 'circle' && (
                <circle cx={layer.cx ?? 100} cy={layer.cy ?? 100} r={layer.r ?? 24} {...common} />
              )}
              {layer.kind === 'ellipse' && (
                <ellipse
                  cx={layer.cx ?? 100}
                  cy={layer.cy ?? 100}
                  rx={layer.r ?? 40}
                  ry={layer.ry ?? 24}
                  {...common}
                />
              )}
              {layer.kind === 'line' && (
                <line
                  x1={layer.x1 ?? 0}
                  y1={layer.y1 ?? 0}
                  x2={layer.x2 ?? 100}
                  y2={layer.y2 ?? 0}
                  {...common}
                />
              )}
              {layer.kind === 'text' && layer.text && (
                <text
                  x={layer.x ?? 300}
                  y={layer.y ?? 160}
                  fontSize={layer.fontSize ?? 22}
                  fontWeight={800}
                  textAnchor="middle"
                  fill={fill === 'none' ? (isDark ? '#FFFFFF' : '#0F172A') : fill}
                  opacity={opacity}
                >
                  {layer.text}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
