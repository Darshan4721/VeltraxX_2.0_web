import React, { useEffect, useId, useState } from 'react';

/**
 * Clean, architectural "Swiss-Silicon" procedural SVG environment.
 * Continuous IST solar interpolation (Dawn -> Day -> Dusk -> Night) with
 * subtle wafer geometry and zero visual clutter behind the clock.
 */
export default function SiliconWaferAtlasBg({
  theme,
  freezeDecorative = false
}) {
  const uid = useId().replace(/:/g, '');
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  if (!theme) return null;

  const pauseMotion = freezeDecorative || tabHidden;
  const skyGradId = `v2-clean-sky-${uid}`;
  const gridPatternId = `v2-clean-grid-${uid}`;
  const isDark = Boolean(theme.isDark);

  const canvasTop = isDark ? '#090C14' : '#FBFBFB';
  const canvasMid = isDark ? '#0F1524' : theme.skyLow;
  const canvasBottom = isDark ? '#141C30' : theme.skyMid;

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${
        pauseMotion ? 'arena-tab-paused' : ''
      }`}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={canvasTop} />
            <stop offset="60%" stopColor={canvasMid} />
            <stop offset="100%" stopColor={canvasBottom} />
          </linearGradient>

          <pattern id={gridPatternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke={isDark ? '#00E5FF' : '#111116'}
              strokeOpacity={isDark ? 0.06 : 0.04}
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect x="0" y="0" width="1440" height="900" fill={`url(#${skyGradId})`} />
        <rect x="0" y="0" width="1440" height="900" fill={`url(#${gridPatternId})`} />

        {/* Subtle Architectural Wafer Rings */}
        <circle
          cx="720"
          cy="450"
          r="380"
          fill="none"
          stroke={isDark ? '#00E5FF' : '#111116'}
          strokeOpacity={isDark ? 0.08 : 0.06}
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
        <circle
          cx="720"
          cy="450"
          r="540"
          fill="none"
          stroke={isDark ? '#FFE500' : '#111116'}
          strokeOpacity={isDark ? 0.06 : 0.04}
          strokeWidth="1"
        />

        {/* Subtle Solar / Lunar Orb */}
        <circle
          cx={theme.sun.x.toFixed(1)}
          cy={Math.min(460, theme.sun.y + 40).toFixed(1)}
          r="64"
          fill="#FFE500"
          fillOpacity={isDark ? 0.08 : 0.28}
          style={{ opacity: Math.max(0.15, theme.sun.opacity) }}
        />
      </svg>
    </div>
  );
}
