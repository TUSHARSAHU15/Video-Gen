import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface PhoneFrameProps {
  screenshotUrl?: string;
  appTitle: string;
  bullets: string[];
  primaryColor: string;
  accentColor: string;
  width?: number;
  height?: number;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  screenshotUrl,
  appTitle,
  bullets,
  primaryColor,
  accentColor,
  width = 430,
  height = 760,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });
  const imgZoom = interpolate(frame, [0, 180], [1, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tiltY = interpolate(pop, [0, 1], [-8, -2]);
  const tiltX = interpolate(pop, [0, 1], [6, 1]);

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 48,
        padding: 14,
        background: 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)',
        boxShadow: '0 32px 70px rgba(15, 23, 42, 0.35), inset 0 0 0 2px rgba(255,255,255,0.12)',
        transform: `perspective(1200px) rotateY(${tiltY}deg) rotateX(${tiltX}deg) translateY(${(1 - pop) * 32}px) scale(${0.92 + pop * 0.08})`,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* Notch */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 112,
          height: 24,
          borderRadius: 999,
          backgroundColor: '#020617',
          zIndex: 10,
        }}
      />

      {/* Screen */}
      <div
        style={{
          flex: 1,
          borderRadius: 36,
          overflow: 'hidden',
          backgroundColor: '#F8FAFC',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {screenshotUrl ? (
          <Img
            src={screenshotUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${imgZoom})`,
            }}
          />
        ) : (
          <div
            style={{
              flex: 1,
              padding: '58px 24px 24px',
              background: `linear-gradient(170deg, ${primaryColor}14 0%, #FFFFFF 55%, ${accentColor}16 100%)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div
              style={{
                borderRadius: 20,
                padding: '18px 20px',
                background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                color: '#FFFFFF',
                boxShadow: '0 14px 28px rgba(15, 23, 42, 0.16)',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, letterSpacing: '0.06em' }}>
                LIVE APP PREVIEW
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{appTitle}</div>
            </div>

            {(bullets.length > 0 ? bullets : ['Real-time updates', 'Instant alerts', 'Zero manual work'])
              .slice(0, 4)
              .map((item, idx) => {
                const itemPop = spring({
                  frame: Math.max(0, frame - 10 - idx * 8),
                  fps,
                  config: { damping: 14 },
                });
                return (
                  <div
                    key={`${idx}-${item}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 18,
                      padding: '16px 18px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 6px 16px rgba(15, 23, 42, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      opacity: itemPop,
                      transform: `translateY(${(1 - itemPop) * 14}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        backgroundColor: `${primaryColor}18`,
                        color: primaryColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: 16,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 700, color: '#0F172A', lineHeight: 1.35 }}>
                      {item}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};

interface LaptopFrameProps {
  screenshotUrl?: string;
  title: string;
  primaryColor: string;
  accentColor: string;
  metrics: { label: string; value: string }[];
  bullets: string[];
  width?: number;
  height?: number;
}

export const LaptopFrame: React.FC<LaptopFrameProps> = ({
  screenshotUrl,
  title,
  primaryColor,
  accentColor,
  metrics,
  bullets,
  width = 860,
  height = 540,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });
  const imgZoom = interpolate(frame, [0, 180], [1, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tiltX = interpolate(pop, [0, 1], [6, 1.5]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `perspective(1200px) rotateX(${tiltX}deg) translateY(${(1 - pop) * 28}px) scale(${0.93 + pop * 0.07})`,
      }}
    >
      {/* Browser / Laptop Lid */}
      <div
        style={{
          width,
          height,
          borderRadius: 24,
          backgroundColor: '#0F172A',
          padding: 12,
          boxShadow: '0 30px 70px rgba(15, 23, 42, 0.34), inset 0 0 0 2px rgba(255,255,255,0.12)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top browser bar */}
        <div
          style={{
            height: 34,
            backgroundColor: '#1E293B',
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
            display: 'flex',
            alignItems: 'center',
            padding: '0 14px',
            gap: 8,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#EF4444' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10B981' }} />
          <div
            style={{
              marginLeft: 12,
              flex: 1,
              height: 20,
              borderRadius: 6,
              backgroundColor: '#0F172A',
              color: '#94A3B8',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              padding: '0 12px',
              fontWeight: 600,
            }}
          >
            {title}
          </div>
        </div>

        {/* Viewport */}
        <div
          style={{
            flex: 1,
            backgroundColor: '#F8FAFC',
            borderBottomLeftRadius: 14,
            borderBottomRightRadius: 14,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {screenshotUrl ? (
            <Img
              src={screenshotUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${imgZoom})`,
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                padding: 26,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                background: 'linear-gradient(155deg, #F8FAFC 0%, #EEF2FF 100%)',
              }}
            >
              <div style={{ display: 'flex', gap: 14 }}>
                {(metrics.length > 0
                  ? metrics
                  : [
                      { label: 'Active Users', value: '1,250+' },
                      { label: 'Automation', value: '98.4%' },
                      { label: 'Time Saved', value: '12 hrs/wk' },
                    ]
                )
                  .slice(0, 3)
                  .map((m, idx) => (
                    <div
                      key={`${idx}-${m.label}`}
                      style={{
                        flex: 1,
                        backgroundColor: '#FFFFFF',
                        borderRadius: 16,
                        padding: '18px 18px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 6px 18px rgba(15, 23, 42, 0.05)',
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B' }}>{m.label}</div>
                      <div
                        style={{
                          fontSize: 32,
                          fontWeight: 800,
                          color: idx === 0 ? primaryColor : idx === 1 ? '#10B981' : accentColor,
                          marginTop: 6,
                        }}
                      >
                        {m.value}
                      </div>
                    </div>
                  ))}
              </div>

              <div
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 18,
                  padding: 20,
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 150, paddingTop: 12 }}>
                  {[38, 56, 49, 72, 65, 88, 96].map((pct, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${pct}%`,
                        borderRadius: 10,
                        background:
                          i === 6
                            ? `linear-gradient(180deg, ${primaryColor}, ${accentColor})`
                            : `${primaryColor}30`,
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {(bullets.length > 0 ? bullets : ['Unified Control', 'Instant Reports', 'Zero Friction'])
                    .slice(0, 3)
                    .map((b, i) => (
                      <span
                        key={i}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 999,
                          backgroundColor: `${primaryColor}14`,
                          color: primaryColor,
                          fontSize: 15,
                          fontWeight: 700,
                        }}
                      >
                        • {b}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Laptop Base */}
      <div
        style={{
          width: width + 80,
          height: 16,
          borderBottomLeftRadius: 14,
          borderBottomRightRadius: 14,
          background: 'linear-gradient(180deg, #475569 0%, #1E293B 100%)',
          boxShadow: '0 10px 25px rgba(15,23,42,0.28)',
        }}
      />
    </div>
  );
};
