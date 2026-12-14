import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AspectRatio, MotionBackdrop as MotionBackdropType, SceneObjectType } from '../../types/project';

interface MotionBackdropProps {
  mode: MotionBackdropType;
  primaryColor: string;
  accentColor: string;
  isDark: boolean;
  orbAmplitude: number;
}

const FLOATING_BLOCKS = [
  { x: '8%', y: '16%', size: 64, radius: 16, speed: 26, rot: 18, color: 'primary' },
  { x: '86%', y: '18%', size: 48, radius: 999, speed: 32, rot: -24, color: 'accent' },
  { x: '14%', y: '74%', size: 54, radius: 12, speed: 29, rot: 35, color: 'accent' },
  { x: '82%', y: '72%', size: 72, radius: 20, speed: 24, rot: -15, color: 'primary' },
  { x: '50%', y: '12%', size: 36, radius: 10, speed: 35, rot: 45, color: 'primary' },
  { x: '90%', y: '46%', size: 42, radius: 999, speed: 28, rot: 10, color: 'accent' },
] as const;

const PARTICLES = [
  { left: '10%', delay: 0, speed: 1.1, size: 10 },
  { left: '22%', delay: 18, speed: 0.9, size: 14 },
  { left: '36%', delay: 9, speed: 1.3, size: 8 },
  { left: '48%', delay: 27, speed: 1.0, size: 12 },
  { left: '62%', delay: 6, speed: 1.25, size: 9 },
  { left: '74%', delay: 21, speed: 0.85, size: 15 },
  { left: '88%', delay: 13, speed: 1.15, size: 11 },
  { left: '94%', delay: 33, speed: 0.95, size: 8 },
];

export const MotionBackdrop: React.FC<MotionBackdropProps> = ({
  mode,
  primaryColor,
  accentColor,
  isDark,
  orbAmplitude,
}) => {
  const frame = useCurrentFrame();

  if (mode === 'clean') {
    return null;
  }

  if (mode === 'orbs') {
    const orbFloat1 = Math.sin(frame / 28) * orbAmplitude;
    const orbFloat2 = Math.cos(frame / 34) * (orbAmplitude * 1.2);
    return (
      <>
        <div
          style={{
            position: 'absolute',
            top: -120 + orbFloat1,
            right: -120,
            width: 520,
            height: 520,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${primaryColor}40 0%, transparent 70%)`,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 80 + orbFloat2,
            left: -140,
            width: 560,
            height: 560,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${accentColor}30 0%, transparent 70%)`,
            pointerEvents: 'none',
          }}
        />
      </>
    );
  }

  if (mode === 'blocks') {
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {FLOATING_BLOCKS.map((b, idx) => {
          const dy = Math.sin((frame + idx * 14) / b.speed) * (14 + orbAmplitude * 0.6);
          const dr = Math.cos((frame + idx * 10) / (b.speed * 1.2)) * 12;
          const col = b.color === 'primary' ? primaryColor : accentColor;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: b.x,
                top: b.y,
                width: b.size,
                height: b.size,
                borderRadius: b.radius,
                border: `2.5px solid ${col}${isDark ? '55' : '38'}`,
                backgroundColor: `${col}${isDark ? '18' : '10'}`,
                transform: `translate(-50%, -50%) translateY(${dy}px) rotate(${b.rot + dr}deg)`,
              }}
            />
          );
        })}
      </div>
    );
  }

  if (mode === 'circles') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {[0, 1, 2, 3].map((ring) => {
          const cycle = ((frame + ring * 30) % 120) / 120;
          const scale = 0.4 + cycle * 1.5;
          const opacity = interpolate(cycle, [0, 0.2, 1], [0, isDark ? 0.26 : 0.18, 0]);
          const col = ring % 2 === 0 ? primaryColor : accentColor;
          return (
            <div
              key={ring}
              style={{
                position: 'absolute',
                width: 640,
                height: 640,
                borderRadius: '50%',
                border: `2px solid ${col}`,
                opacity,
                transform: `scale(${scale})`,
              }}
            />
          );
        })}
      </div>
    );
  }

  // particles
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {PARTICLES.map((p, idx) => {
        const progress = ((frame * p.speed + p.delay * 6) % 140) / 140;
        const yPct = 108 - progress * 116;
        const xWobble = Math.sin((frame + idx * 12) / 18) * 14;
        const opacity = interpolate(progress, [0, 0.15, 0.85, 1], [0, 0.55, 0.55, 0]);
        const col = idx % 2 === 0 ? primaryColor : accentColor;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: p.left,
              top: `${yPct}%`,
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              backgroundColor: col,
              opacity: isDark ? opacity * 0.85 : opacity * 0.5,
              transform: `translateX(${xWobble}px)`,
              boxShadow: `0 0 ${p.size * 1.5}px ${col}`,
            }}
          />
        );
      })}
    </div>
  );
};

interface SceneObjectOverlayProps {
  objectType?: SceneObjectType;
  objectLabel?: string;
  primaryColor: string;
  accentColor: string;
  isDark: boolean;
  aspectRatio: AspectRatio;
  fontFamily: string;
}

export const SceneObjectOverlay: React.FC<SceneObjectOverlayProps> = ({
  objectType = 'none',
  objectLabel,
  primaryColor,
  accentColor,
  isDark,
  aspectRatio,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!objectType || objectType === 'none') {
    return null;
  }

  const isWide = aspectRatio === '16:9';
  const pop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 150 },
  });

  if (objectType === 'toast') {
    const label = objectLabel?.trim() || 'Automated in seconds';
    return (
      <div
        style={{
          position: 'absolute',
          top: isWide ? 116 : 168,
          right: isWide ? 64 : 44,
          zIndex: 28,
          opacity: pop,
          transform: `translateY(${(1 - pop) * -18}px) scale(${0.92 + pop * 0.08})`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 20px',
            borderRadius: 18,
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.96)',
            border: `1.5px solid ${primaryColor}55`,
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.18)',
            backdropFilter: 'blur(10px)',
            fontFamily,
          }}
        >
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              backgroundColor: primaryColor,
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            ✓
          </span>
          <span
            style={{
              fontSize: isWide ? 18 : 20,
              fontWeight: 700,
              color: isDark ? '#FFFFFF' : '#0F172A',
            }}
          >
            {label}
          </span>
        </div>
      </div>
    );
  }

  if (objectType === 'sparkle-burst') {
    const stars = [
      { left: '12%', top: '24%', delay: 4, size: 34, color: accentColor },
      { left: '84%', top: '26%', delay: 10, size: 40, color: primaryColor },
      { left: '16%', top: '68%', delay: 14, size: 28, color: primaryColor },
      { left: '82%', top: '66%', delay: 8, size: 36, color: accentColor },
    ];
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 22 }}>
        {stars.map((s, idx) => {
          const sp = spring({
            frame: Math.max(0, frame - s.delay),
            fps,
            config: { damping: 10, stiffness: 160 },
          });
          const twinkle = 0.85 + Math.sin((frame + idx * 12) / 10) * 0.15;
          const rot = Math.sin((frame + idx * 8) / 20) * 18;
          return (
            <svg
              key={idx}
              width={s.size}
              height={s.size}
              viewBox="0 0 32 32"
              style={{
                position: 'absolute',
                left: s.left,
                top: s.top,
                opacity: sp,
                transform: `translate(-50%, -50%) scale(${sp * twinkle}) rotate(${rot}deg)`,
              }}
            >
              <path
                d="M16 2 L19.5 12.5 L30 16 L19.5 19.5 L16 30 L12.5 19.5 L2 16 L12.5 12.5 Z"
                fill={s.color}
              />
            </svg>
          );
        })}
      </div>
    );
  }

  if (objectType === 'arrow') {
    const draw = interpolate(frame, [10, 34], [180, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const bob = Math.sin(frame / 14) * 5;
    return (
      <svg
        width="160"
        height="110"
        viewBox="0 0 160 110"
        style={{
          position: 'absolute',
          right: isWide ? 90 : 48,
          top: isWide ? 140 : 210,
          zIndex: 26,
          pointerEvents: 'none',
          transform: `translateY(${bob}px)`,
        }}
      >
        <path
          d="M140 14 C105 18, 65 44, 24 88"
          fill="none"
          stroke={accentColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="180"
          strokeDashoffset={draw}
        />
        <path
          d="M20 66 L22 90 L46 86"
          fill="none"
          stroke={accentColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={draw < 30 ? 1 : 0}
        />
      </svg>
    );
  }

  // Rigged SVG Mascot Character ('character-wave' or 'character-point')
  const isPointing = objectType === 'character-point';
  const bob = Math.sin(frame / 12) * 4;
  const waveAngle = isPointing ? -32 + Math.sin(frame / 10) * 6 : -22 + Math.sin(frame / 6) * 24;
  const blink = frame % 95 >= 90 ? 0.15 : 1;
  const bubbleText = objectLabel?.trim() || (isPointing ? 'Look at this!' : 'Hey there!');

  return (
    <div
      style={{
        position: 'absolute',
        left: isWide ? 56 : 28,
        bottom: isWide ? 44 : 185,
        zIndex: 28,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        pointerEvents: 'none',
        opacity: pop,
        transform: `translateY(${(1 - pop) * 32 + bob}px) scale(${0.85 + pop * 0.15})`,
      }}
    >
      {(objectLabel?.trim() || isPointing) && (
        <div
          style={{
            marginBottom: 8,
            marginLeft: 26,
            padding: '8px 14px',
            borderRadius: 14,
            backgroundColor: isDark ? '#FFFFFF' : '#0F172A',
            color: isDark ? '#0F172A' : '#FFFFFF',
            fontFamily,
            fontSize: 16,
            fontWeight: 700,
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.22)',
            whiteSpace: 'nowrap',
          }}
        >
          {bubbleText}
        </div>
      )}

      <svg width={isWide ? 148 : 132} height={isWide ? 168 : 150} viewBox="0 0 140 160">
        {/* Shadow */}
        <ellipse cx="70" cy="150" rx="38" ry="7" fill="rgba(15, 23, 42, 0.22)" />

        {/* Body / Hoodie */}
        <rect x="38" y="82" width="64" height="58" rx="24" fill={primaryColor} />
        <path d="M56 84 L70 98 L84 84" fill="none" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />

        {/* Left Arm */}
        <rect x="24" y="88" width="16" height="36" rx="8" fill={primaryColor} />

        {/* Animated Right Arm (Waving or Pointing) */}
        <g transform={`translate(102, 92) rotate(${waveAngle})`}>
          <rect x="-6" y="-34" width="16" height="38" rx="8" fill={primaryColor} />
          <circle cx="2" cy="-34" r="9" fill="#FDBA74" />
        </g>

        {/* Head */}
        <circle cx="70" cy="52" r="32" fill="#FED7AA" />
        {/* Hair */}
        <path
          d="M38 48 C38 22, 102 22, 102 48 C92 36, 48 36, 38 48 Z"
          fill="#1E293B"
        />

        {/* Eyes (with blink) */}
        <g transform={`translate(0, 52) scale(1, ${blink}) translate(0, -52)`}>
          <circle cx="58" cy="52" r="4.2" fill="#0F172A" />
          <circle cx="82" cy="52" r="4.2" fill="#0F172A" />
        </g>

        {/* Smile */}
        <path
          d="M59 64 Q70 73 81 64"
          fill="none"
          stroke="#9A3412"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
