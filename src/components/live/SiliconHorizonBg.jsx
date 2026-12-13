import React, { useEffect, useId, useMemo, useState } from 'react';

const STARS = (() => {
  const list = [];
  for (let i = 0; i < 64; i += 1) {
    const cx = Math.round((((Math.sin(i * 997) * 10000) % 1380) + 1380) % 1380 + 30);
    const cy = Math.round((((Math.cos(i * 733) * 10000) % 410) + 410) % 410 + 22);
    const r = Number((0.9 + ((i * 7) % 11) / 10).toFixed(2));
    const delay = `${(((i * 13) % 48) / 10).toFixed(1)}s`;
    const dur = `${(4.2 + (i % 5) * 0.7).toFixed(1)}s`;
    list.push({ cx, cy, r, delay, dur });
  }
  return list;
})();

/**
 * Single continuous architectural SVG landscape ("Silicon Horizon") inspired by
 * Coimbatore ridges & circuit geometry. Uses continuous OKLab interpolated tokens
 * across Sunrise, Bright Daylight, Sunset, and Starlit Nighttime (Coimbatore IST).
 */
export default function SiliconHorizonBg({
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

  const horizonFadeOpacity = useMemo(() => {
    if (!theme) return 0;
    return theme.phaseName === 'DAWN' || theme.phaseName === 'DUSK' ? 0.55 : 0.28;
  }, [theme]);

  if (!theme) return null;

  const pauseMotion = freezeDecorative || tabHidden;
  const skyGradId = `sky-${uid}`;
  const horizonGlowId = `horizon-glow-${uid}`;
  const sunGlowId = `sun-halo-${uid}`;
  const moonGlowId = `moon-halo-${uid}`;
  const moonMaskId = `moon-crescent-${uid}`;
  const gridPatternId = `silicon-grid-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${
        pauseMotion ? 'arena-tab-paused' : ''
      }`}
    >
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={theme.skyTop} />
            <stop offset="52%" stopColor={theme.skyMid} />
            <stop offset="100%" stopColor={theme.skyLow} />
          </linearGradient>

          <radialGradient id={horizonGlowId} cx="50%" cy="100%" r="70%">
            <stop offset="0%" stopColor={theme.sunColor} stopOpacity="0.45" />
            <stop offset="55%" stopColor={theme.skyLow} stopOpacity="0.2" />
            <stop offset="100%" stopColor={theme.skyLow} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={sunGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="40%" stopColor={theme.sunColor} stopOpacity="0.45" />
            <stop offset="100%" stopColor={theme.sunColor} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={moonGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
          </radialGradient>

          <mask id={moonMaskId}>
            <rect x="-40" y="-40" width="80" height="80" fill="white" />
            <circle cx="12" cy="-9" r="20" fill="black" />
          </mask>

          <pattern id={gridPatternId} width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M 72 0 L 0 0 0 72"
              fill="none"
              stroke={theme.gridInk}
              strokeOpacity={theme.isDark ? 0.09 : 0.06}
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.4" fill={theme.gridInk} fillOpacity={theme.isDark ? 0.16 : 0.1} />
          </pattern>
        </defs>

        {/* Continuous Atmospheric Sky Field */}
        <rect x="0" y="0" width="1440" height="720" fill={`url(#${skyGradId})`} />

        {/* Solar Atmospheric Horizon Bloom */}
        <ellipse
          cx={theme.sun.x}
          cy="495"
          rx="540"
          ry="180"
          fill={`url(#${horizonGlowId})`}
          style={{ opacity: theme.sun.opacity * horizonFadeOpacity }}
        />

        {/* Subtle Architectural Wafer Grid */}
        <rect x="0" y="0" width="1440" height="520" fill={`url(#${gridPatternId})`} />

        {/* Atmospheric Starfield (emerges during sunset -> night -> pre-dawn) */}
        <g style={{ opacity: theme.starOpacity }}>
          {STARS.map((s, idx) => (
            <circle
              key={idx}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill={idx % 5 === 0 ? '#D8FBFF' : idx % 7 === 0 ? '#FFF6CC' : '#F8FAFC'}
              className="arena-sky-star"
              style={{
                animationDelay: s.delay,
                animationDuration: s.dur
              }}
            />
          ))}
          {theme.starOpacity > 0.45 && (
            <line
              x1="280"
              y1="95"
              x2="342"
              y2="115"
              stroke="#E9E4D4"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="arena-sky-shooting-star"
            />
          )}
        </g>

        {/* Continuous Orbital Sun */}
        <g
          transform={`translate(${theme.sun.x.toFixed(1)}, ${theme.sun.y.toFixed(1)})`}
          style={{ opacity: theme.sun.opacity }}
        >
          <circle cx="0" cy="0" r="118" fill={`url(#${sunGlowId})`} />
          <circle cx="0" cy="0" r="32" fill={theme.sunColor} />
        </g>

        {/* Continuous Orbital Crescent Moon */}
        <g
          transform={`translate(${theme.moon.x.toFixed(1)}, ${theme.moon.y.toFixed(1)})`}
          style={{ opacity: theme.moon.opacity }}
        >
          <circle cx="0" cy="0" r="64" fill={`url(#${moonGlowId})`} />
          <circle cx="0" cy="0" r="23" fill={theme.moonColor} mask={`url(#${moonMaskId})`} />
        </g>

        {/* Daytime Soft Drifting Clouds */}
        <g style={{ opacity: Math.min(0.85, theme.cloudOpacity * 1.45) }}>
          <g className="arena-sky-cloud arena-sky-cloud-slow">
            <rect x="130" y="148" width="168" height="22" rx="11" fill="#FFFFFF" fillOpacity="0.45" />
            <rect x="172" y="132" width="96" height="18" rx="9" fill="#FFFFFF" fillOpacity="0.35" />
          </g>
          <g className="arena-sky-cloud arena-sky-cloud-mid">
            <rect x="1040" y="168" width="192" height="24" rx="12" fill="#FFFFFF" fillOpacity="0.4" />
            <rect x="1090" y="152" width="108" height="18" rx="9" fill="#FFFFFF" fillOpacity="0.3" />
          </g>
        </g>

        {/* Far Coimbatore Ridge Horizon Layer */}
        <path
          d="M 0 512 L 195 454 L 385 488 L 610 434 L 835 476 L 1065 440 L 1280 478 L 1440 448 L 1440 720 L 0 720 Z"
          fill={theme.horizon}
        />

        {/* Mid Architectural Silicon Escarpment */}
        <path
          d="M 0 564 L 160 532 L 320 554 L 520 510 L 720 546 L 930 508 L 1140 544 L 1310 520 L 1440 544 L 1440 720 L 0 720 Z"
          fill={theme.ridgeBack}
        />

        {/* Subtle VLSI Bus Traces along Ridge */}
        <g stroke={theme.gridInk} strokeOpacity={theme.isDark ? 0.28 : 0.16} strokeWidth="1.5" fill="none">
          <path d="M 80 584 H 260 L 292 612 H 480" />
          <path d="M 960 612 H 1165 L 1195 582 H 1360" />
          <circle cx="260" cy="584" r="3" fill={theme.hoursColor} fillOpacity="0.65" />
          <circle cx="1165" cy="612" r="3" fill={theme.minutesColor} fillOpacity="0.65" />
        </g>

        {/* Deep Foreground Silicon Plane */}
        <path
          d="M 0 620 L 220 598 L 460 622 L 730 594 L 1010 618 L 1240 596 L 1440 614 L 1440 720 L 0 720 Z"
          fill={theme.deepSilhouette}
        />
      </svg>
    </div>
  );
}
