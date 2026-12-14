import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AspectRatio, SceneVisualType } from '../../types/project';

interface TopicVisualsProps {
  visualType: Exclude<SceneVisualType, 'auto'>;
  primaryColor: string;
  accentColor: string;
  isDark: boolean;
  aspectRatio: AspectRatio;
  fontFamily: string;
  label?: string;
}

export const TopicVisuals: React.FC<TopicVisualsProps> = ({
  visualType,
  primaryColor,
  accentColor,
  isDark,
  aspectRatio,
  fontFamily,
  label,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isWide = aspectRatio === '16:9';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.78)' : '#FFFFFF';
  const cardBorder = isDark ? '1.5px solid rgba(255,255,255,0.18)' : '1.5px solid #E2E8F0';
  const textMain = isDark ? '#FFFFFF' : '#0F172A';
  const textSub = isDark ? '#CBD5E1' : '#475569';

  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const containerW = isWide ? 640 : 760;
  const containerH = isWide ? 340 : 400;

  const wrapperStyle: React.CSSProperties = {
    width: '100%',
    maxWidth: containerW,
    height: containerH,
    borderRadius: 32,
    backgroundColor: cardBg,
    border: cardBorder,
    boxShadow: '0 24px 56px rgba(15, 23, 42, 0.16)',
    backdropFilter: 'blur(12px)',
    position: 'relative',
    overflow: 'hidden',
    padding: 28,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    transform: `scale(${0.92 + pop * 0.08})`,
    opacity: pop,
    fontFamily,
  };

  if (visualType === 'taxi-ride') {
    const drive = interpolate(frame, [0, 90], [60, 460], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const bounce = Math.sin(frame / 3) * 1.8;
    const wheelRot = frame * 18;
    const pinPulse = 1 + Math.sin(frame / 8) * 0.12;

    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: '#FEF08A',
                color: '#854D0E',
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              TAXI LIVE
            </span>
            <span style={{ fontSize: 22, fontWeight: 700, color: textMain }}>
              {label || 'Pickup in 2 min'}
            </span>
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: primaryColor }}>ON TIME</span>
        </div>

        <svg viewBox="0 0 600 220" style={{ width: '100%', height: 220 }}>
          {/* Road */}
          <rect x="20" y="148" width="560" height="44" rx="14" fill={isDark ? '#1E293B' : '#334155'} />
          <line
            x1="40"
            y1="170"
            x2="560"
            y2="170"
            stroke="#FDE047"
            strokeWidth="4"
            strokeDasharray="22 18"
            strokeDashoffset={-frame * 4}
          />

          {/* Pickup & Dropoff Pins */}
          <g transform={`translate(76, 118) scale(${pinPulse})`}>
            <circle cx="0" cy="0" r="14" fill={primaryColor} opacity="0.22" />
            <circle cx="0" cy="0" r="8" fill={primaryColor} />
          </g>
          <g transform={`translate(524, 118) scale(${pinPulse})`}>
            <circle cx="0" cy="0" r="14" fill={accentColor} opacity="0.22" />
            <circle cx="0" cy="0" r="8" fill={accentColor} />
          </g>

          {/* Moving Taxi Cab */}
          <g transform={`translate(${drive}, ${88 + bounce})`}>
            {/* Headlight beam */}
            <polygon points="118,38 178,24 178,56" fill="#FEF08A" opacity="0.32" />
            {/* Car Body */}
            <path
              d="M10 34 L28 12 L84 12 L104 34 L120 38 L120 56 L6 56 L6 38 Z"
              fill="#FACC15"
              stroke="#CA8A04"
              strokeWidth="2.5"
            />
            {/* Taxi Sign */}
            <rect x="44" y="2" width="26" height="10" rx="3" fill="#0F172A" />
            <text x="57" y="9.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FACC15">
              TAXI
            </text>
            {/* Windows */}
            <path d="M32 16 L54 16 L54 32 L18 32 Z" fill="#E0F2FE" />
            <path d="M60 16 L80 16 L96 32 L60 32 Z" fill="#E0F2FE" />
            {/* Wheels */}
            <g transform={`translate(30, 56) rotate(${wheelRot})`}>
              <circle cx="0" cy="0" r="13" fill="#0F172A" />
              <circle cx="0" cy="0" r="5" fill="#94A3B8" />
            </g>
            <g transform={`translate(94, 56) rotate(${wheelRot})`}>
              <circle cx="0" cy="0" r="13" fill="#0F172A" />
              <circle cx="0" cy="0" r="5" fill="#94A3B8" />
            </g>
          </g>
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>📍 Pickup Confirmed</span>
          <span>⚡ Instant Fare &amp; GPS</span>
        </div>
      </div>
    );
  }

  if (visualType === 'bus-route') {
    const busX = interpolate(frame, [0, 100], [40, 410], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const bounce = Math.sin(frame / 4) * 1.4;
    const wheelRot = frame * 14;

    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: `${primaryColor}20`,
                color: primaryColor,
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              BUS TRANSIT
            </span>
            <span style={{ fontSize: 22, fontWeight: 700, color: textMain }}>
              {label || 'Route 42 · Live ETA'}
            </span>
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: accentColor }}>4 MIN</span>
        </div>

        <svg viewBox="0 0 600 220" style={{ width: '100%', height: 220 }}>
          {/* Route Track */}
          <line x1="60" y1="176" x2="540" y2="176" stroke={isDark ? '#334155' : '#CBD5E1'} strokeWidth="8" strokeLinecap="round" />
          <line
            x1="60"
            y1="176"
            x2={Math.max(60, busX + 70)}
            y2="176"
            stroke={primaryColor}
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* 3 Bus Stops */}
          {[
            { x: 70, name: 'Stop A' },
            { x: 300, name: 'Stop B' },
            { x: 530, name: 'Stop C' },
          ].map((stop, idx) => {
            const passed = busX + 70 >= stop.x;
            return (
              <g key={idx} transform={`translate(${stop.x}, 176)`}>
                <circle
                  cx="0"
                  cy="0"
                  r="12"
                  fill={passed ? primaryColor : isDark ? '#1E293B' : '#FFFFFF'}
                  stroke={passed ? primaryColor : '#94A3B8'}
                  strokeWidth="4"
                />
                <text
                  x="0"
                  y="32"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill={textSub}
                >
                  {stop.name}
                </text>
              </g>
            );
          })}

          {/* Animated Bus */}
          <g transform={`translate(${busX}, ${72 + bounce})`}>
            <rect x="0" y="6" width="150" height="72" rx="14" fill={primaryColor} />
            <rect x="0" y="62" width="150" height="10" fill={accentColor} />
            {/* Windows */}
            <rect x="12" y="18" width="26" height="26" rx="5" fill="#E0F2FE" />
            <rect x="44" y="18" width="26" height="26" rx="5" fill="#E0F2FE" />
            <rect x="76" y="18" width="26" height="26" rx="5" fill="#E0F2FE" />
            <rect x="108" y="18" width="32" height="34" rx="6" fill="#BAE6FD" />
            {/* Headlight */}
            <circle cx="145" cy="58" r="5" fill="#FEF08A" />
            {/* Wheels */}
            <g transform={`translate(34, 80) rotate(${wheelRot})`}>
              <circle cx="0" cy="0" r="14" fill="#0F172A" />
              <circle cx="0" cy="0" r="6" fill="#CBD5E1" />
            </g>
            <g transform={`translate(116, 80) rotate(${wheelRot})`}>
              <circle cx="0" cy="0" r="14" fill="#0F172A" />
              <circle cx="0" cy="0" r="6" fill="#CBD5E1" />
            </g>
          </g>
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>🚌 Live Bus Location</span>
          <span>🔔 Stop Arrival Alerts</span>
        </div>
      </div>
    );
  }

  if (visualType === 'map-tracking' || visualType === 'food-delivery') {
    const pathProgress = interpolate(frame, [0, 90], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const dotX = interpolate(pathProgress, [0, 0.5, 1], [80, 300, 510]);
    const dotY = interpolate(pathProgress, [0, 0.5, 1], [155, 75, 130]);
    const pulse = 1 + Math.sin(frame / 7) * 0.18;

    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: `${primaryColor}20`,
              color: primaryColor,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            {visualType === 'food-delivery' ? 'EXPRESS DELIVERY' : 'LIVE GPS TRACKING'}
          </span>
          <span style={{ fontSize: 20, fontWeight: 800, color: accentColor }}>
            {label || (visualType === 'food-delivery' ? '15 MIN AWAY' : 'REAL-TIME')}
          </span>
        </div>

        <svg viewBox="0 0 600 220" style={{ width: '100%', height: 220 }}>
          {/* Subtle Map Grid */}
          {[50, 110, 170].map((y) => (
            <line key={y} x1="20" y1={y} x2="580" y2={y} stroke={isDark ? '#1E293B' : '#F1F5F9'} strokeWidth="3" />
          ))}
          {[120, 240, 360, 480].map((x) => (
            <line key={x} x1={x} y1="20" x2={x} y2="200" stroke={isDark ? '#1E293B' : '#F1F5F9'} strokeWidth="3" />
          ))}

          {/* Route Curve */}
          <path
            d="M 80 155 Q 240 40, 510 130"
            fill="none"
            stroke={isDark ? '#334155' : '#CBD5E1'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 80 155 Q 240 40, 510 130"
            fill="none"
            stroke={primaryColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="480"
            strokeDashoffset={480 * (1 - pathProgress)}
          />

          {/* Moving Beacon */}
          <g transform={`translate(${dotX}, ${dotY})`}>
            <circle cx="0" cy="0" r={20 * pulse} fill={accentColor} opacity="0.25" />
            <circle cx="0" cy="0" r="11" fill={accentColor} stroke="#FFFFFF" strokeWidth="3" />
          </g>
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>{visualType === 'food-delivery' ? '📦 Order Dispatched' : '📡 Live Route Sync'}</span>
          <span>✓ Pinpoint Accuracy</span>
        </div>
      </div>
    );
  }

  if (visualType === 'clinic-health') {
    const ecgOffset = interpolate(frame, [0, 75], [520, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const heartPulse = 1 + Math.sin(frame / 8) * 0.08;

    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: '#DCFCE7',
              color: '#166534',
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            SMART CLINIC
          </span>
          <span style={{ fontSize: 20, fontWeight: 800, color: primaryColor }}>
            {label || 'INSTANT BOOKING'}
          </span>
        </div>

        <svg viewBox="0 0 600 210" style={{ width: '100%', height: 210 }}>
          {/* Medical Cross Badge */}
          <g transform={`translate(95, 105) scale(${heartPulse})`}>
            <rect x="-42" y="-42" width="84" height="84" rx="22" fill={primaryColor} opacity="0.16" />
            <rect x="-10" y="-26" width="20" height="52" rx="6" fill={primaryColor} />
            <rect x="-26" y="-10" width="52" height="20" rx="6" fill={primaryColor} />
          </g>

          {/* Animated ECG Line */}
          <path
            d="M 165 110 L 235 110 L 255 60 L 275 155 L 295 82 L 315 110 L 395 110 L 415 55 L 435 150 L 455 88 L 475 110 L 560 110"
            fill="none"
            stroke={accentColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="520"
            strokeDashoffset={ecgOffset}
          />
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>🩺 Digital Prescriptions</span>
          <span>📅 Zero Wait Queue</span>
        </div>
      </div>
    );
  }

  if (visualType === 'school-edu') {
    const pct = Math.round(
      interpolate(frame, [8, 44], [0, 100], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );

    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: `${primaryColor}20`,
              color: primaryColor,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            SMART CAMPUS
          </span>
          <span style={{ fontSize: 22, fontWeight: 800, color: accentColor }}>{pct}% SYNCED</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '10px 0' }}>
          {[
            { title: 'Attendance & Alerts', w: Math.min(100, pct * 1.0) },
            { title: 'Fees & Digital Receipts', w: Math.min(100, pct * 0.92) },
            { title: 'Parent App Updates', w: Math.min(100, pct * 0.85) },
          ].map((row, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 700, color: textMain }}>
                <span>{row.title}</span>
                <span style={{ color: primaryColor }}>{Math.round(row.w)}%</span>
              </div>
              <div style={{ height: 14, borderRadius: 999, backgroundColor: isDark ? '#1E293B' : '#E2E8F0', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${row.w}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>🎓 Teacher &amp; Parent Sync</span>
          <span>⚡ 10-Sec Reports</span>
        </div>
      </div>
    );
  }

  if (visualType === 'ecommerce-cart') {
    const cartX = interpolate(pop, [0, 1], [-80, 0]);
    return (
      <div style={wrapperStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: `${primaryColor}20`,
              color: primaryColor,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            STOREFRONT
          </span>
          <span style={{ fontSize: 20, fontWeight: 800, color: '#10B981' }}>
            {label || 'ORDER CONFIRMED ✓'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', transform: `translateX(${cartX}px)` }}>
          <svg width="160" height="150" viewBox="0 0 160 150">
            <path d="M22 30 L42 30 L58 102 L126 102 L138 48 L48 48" fill="none" stroke={primaryColor} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="66" cy="124" r="11" fill={accentColor} />
            <circle cx="116" cy="124" r="11" fill={accentColor} />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: '12px 20px', borderRadius: 16, backgroundColor: `${primaryColor}16`, color: textMain, fontSize: 22, fontWeight: 800 }}>
              1-Click Checkout
            </div>
            <div style={{ padding: '12px 20px', borderRadius: 16, backgroundColor: `${accentColor}20`, color: textMain, fontSize: 22, fontWeight: 800 }}>
              Instant Tracking
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
          <span>🛍️ Smart Inventory</span>
          <span>💳 UPI &amp; Cards</span>
        </div>
      </div>
    );
  }

  // analytics-growth
  const bars = [42, 68, 56, 88, 100];
  return (
    <div style={wrapperStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            padding: '6px 14px',
            borderRadius: 999,
            backgroundColor: `${primaryColor}20`,
            color: primaryColor,
            fontSize: 18,
            fontWeight: 800,
          }}
        >
          ANALYTICS
        </span>
        <span style={{ fontSize: 22, fontWeight: 800, color: '#10B981' }}>
          {label || '+3.4x GROWTH'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 200, padding: '10px 24px 0', gap: 18 }}>
        {bars.map((val, idx) => {
          const grow = spring({
            frame: Math.max(0, frame - 6 - idx * 5),
            fps,
            config: { damping: 14, stiffness: 120 },
          });
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: `${val * grow}%`,
                borderRadius: '14px 14px 6px 6px',
                background:
                  idx === bars.length - 1
                    ? `linear-gradient(180deg, ${accentColor}, ${primaryColor})`
                    : `${primaryColor}${isDark ? '99' : '55'}`,
              }}
            />
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: textSub }}>
        <span>📈 Live Metrics</span>
        <span>⚡ Automated Reports</span>
      </div>
    </div>
  );
};
