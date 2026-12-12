import React, { useEffect, useId, useState } from 'react';

const STARS = [
  { cx: 112, cy: 76, r: 1.5, delay: '0s', dur: '4.8s' },
  { cx: 218, cy: 132, r: 1.1, delay: '1.3s', dur: '6.2s' },
  { cx: 344, cy: 62, r: 1.6, delay: '2.1s', dur: '5.1s' },
  { cx: 468, cy: 108, r: 1.1, delay: '0.7s', dur: '5.8s' },
  { cx: 590, cy: 52, r: 1.4, delay: '3.2s', dur: '4.6s' },
  { cx: 742, cy: 84, r: 1.2, delay: '1.9s', dur: '6.5s' },
  { cx: 884, cy: 48, r: 1.7, delay: '0.4s', dur: '5.4s' },
  { cx: 1018, cy: 116, r: 1.1, delay: '2.7s', dur: '4.9s' },
  { cx: 1164, cy: 68, r: 1.5, delay: '1.1s', dur: '6.0s' },
  { cx: 1296, cy: 122, r: 1.3, delay: '3.6s', dur: '5.2s' },
  { cx: 1384, cy: 64, r: 1.1, delay: '2.4s', dur: '5.9s' },
  { cx: 158, cy: 204, r: 1.0, delay: '4.1s', dur: '6.4s' },
  { cx: 1244, cy: 210, r: 1.0, delay: '0.9s', dur: '5.6s' }
];

/**
 * Single continuous architectural SVG landscape ("Silicon Horizon") inspired by
 * Coimbatore ridges & circuit geometry. Uses continuous OKLab interpolated tokens
 * and pauses all decorative motion cleanly when tab is hidden or frozen in preview.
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

  if (!theme) return null;

  const pauseMotion = freezeDecorative || tabHidden;
  const skyGradId = `sky-${uid}`;
  const sunGlowId = `sun-halo-${uid}`;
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

          <radialGradient id={sunGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.sunColor} stopOpacity="0.48" />
            <stop offset="100%" stopColor={theme.sunColor} stopOpacity="0" />
          </radialGradient>

          <mask id={moonMaskId}>
            <rect x="-40" y="-40" width="80" height="80" fill="white" />
            <circle cx="11" cy="-8" r="19" fill="black" />
          </mask>

          <pattern id={gridPatternId} width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M 72 0 L 0 0 0 72"
              fill="none"
              stroke={theme.gridInk}
              strokeOpacity={theme.isDark ? 0.08 : 0.055}
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.4" fill={theme.gridInk} fillOpacity={theme.isDark ? 0.14 : 0.09} />
          </pattern>
        </defs>

        {/* Continuous Atmospheric Sky Field */}
        <rect x="0" y="0" width="1440" height="720" fill={`url(#${skyGradId})`} />

        {/* Architectural Wafer Micro-Grid Overlay (quiet negative space behind timer) */}
        <rect x="0" y="0" width="1440" height="520" fill={`url(#${gridPatternId})`} />

        {/* Sparse Asynchronous Stars */}
        <g style={{ opacity: theme.starOpacity }}>
          {STARS.map((s, idx) => (
            <circle
              key={idx}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill="#F5F3EC"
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
          <circle cx="0" cy="0" r="96" fill={`url(#${sunGlowId})`} />
          <circle cx="0" cy="0" r="30" fill={theme.sunColor} />
        </g>

        {/* Continuous Orbital Crescent Moon */}
        <g
          transform={`translate(${theme.moon.x.toFixed(1)}, ${theme.moon.y.toFixed(1)})`}
          style={{ opacity: theme.moon.opacity }}
        >
          <circle cx="0" cy="0" r="22" fill={theme.moonColor} mask={`url(#${moonMaskId})`} />
        </g>

        {/* Restrained Geometric Architectural Clouds */}
        <g style={{ opacity: theme.cloudOpacity }}>
          <g className="arena-sky-cloud arena-sky-cloud-slow">
            <rect x="130" y="156" width="148" height="16" rx="8" fill="#FFFFFF" fillOpacity="0.22" />
            <rect x="164" y="144" width="84" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.16" />
          </g>
          <g className="arena-sky-cloud arena-sky-cloud-mid">
            <rect x="1080" y="176" width="174" height="18" rx="9" fill="#FFFFFF" fillOpacity="0.2" />
            <rect x="1126" y="164" width="96" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.15" />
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

        {/* Subtle IC Bus Trace Lines along Mid Ridge */}
        <g stroke={theme.gridInk} strokeOpacity={theme.isDark ? 0.28 : 0.16} strokeWidth="1.5" fill="none">
          <path d="M 80 584 H 260 L 292 612 H 480" />
          <path d="M 960 612 H 1165 L 1195 582 H 1360" />
          <circle cx="260" cy="584" r="3" fill={theme.hoursColor} fillOpacity="0.45" />
          <circle cx="1165" cy="612" r="3" fill={theme.minutesColor} fillOpacity="0.45" />
        </g>

        {/* Deep Foreground Ground Plane */}
        <path
          d="M 0 620 L 220 598 L 460 622 L 730 594 L 1010 618 L 1240 596 L 1440 614 L 1440 720 L 0 720 Z"
          fill={theme.deepSilhouette}
        />
      </svg>
    </div>
  );
}
