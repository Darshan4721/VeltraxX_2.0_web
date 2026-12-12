import React, { useEffect, useId, useState } from 'react';

const NODES = [
  { cx: 140, cy: 160, r: 4, colorKey: 'hoursColor', delay: '0s' },
  { cx: 340, cy: 240, r: 3.5, colorKey: 'minutesColor', delay: '0.8s' },
  { cx: 1120, cy: 190, r: 4, colorKey: 'secondsColor', delay: '1.4s' },
  { cx: 1290, cy: 310, r: 3.5, colorKey: 'hoursColor', delay: '2.1s' },
  { cx: 220, cy: 710, r: 4, colorKey: 'secondsColor', delay: '0.5s' },
  { cx: 1210, cy: 730, r: 4, colorKey: 'minutesColor', delay: '1.7s' }
];

const STARS = [
  { cx: 190, cy: 95, r: 1.4, delay: '0s', dur: '4.6s' },
  { cx: 390, cy: 135, r: 1.1, delay: '1.2s', dur: '5.8s' },
  { cx: 610, cy: 72, r: 1.5, delay: '2.4s', dur: '5.0s' },
  { cx: 860, cy: 108, r: 1.2, delay: '0.6s', dur: '6.1s' },
  { cx: 1080, cy: 84, r: 1.6, delay: '1.9s', dur: '4.9s' },
  { cx: 1310, cy: 142, r: 1.2, delay: '3.1s', dur: '5.4s' }
];

/**
 * Procedural "Kinetic Silicon Die & Solar Wafer" SVG environment.
 * Continuous IST solar interpolation across Dawn, Day, Dusk, and Night.
 * Zero opaque boxes blocking the canvas; pauses decorative motion on hidden tab or reduced motion.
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
  const skyGradId = `v2-sky-${uid}`;
  const gridPatternId = `v2-grid-${uid}`;
  const waferDotId = `v2-wafer-dots-${uid}`;
  const moonMaskId = `v2-moon-${uid}`;
  const isDark = Boolean(theme.isDark);

  const canvasTop = isDark ? theme.skyTop : '#FBFBFB';
  const canvasMid = isDark ? theme.skyMid : theme.skyLow;
  const canvasBottom = isDark ? theme.skyLow : theme.skyMid;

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
          <linearGradient id={skyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={canvasTop} />
            <stop offset="55%" stopColor={canvasMid} />
            <stop offset="100%" stopColor={canvasBottom} />
          </linearGradient>

          <pattern id={gridPatternId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke={isDark ? '#00E5FF' : '#111116'}
              strokeOpacity={isDark ? 0.08 : 0.055}
              strokeWidth="1"
            />
          </pattern>

          <pattern id={waferDotId} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle
              cx="10"
              cy="10"
              r="1.3"
              fill={isDark ? '#FFE500' : '#111116'}
              fillOpacity={isDark ? 0.22 : 0.14}
            />
          </pattern>

          <mask id={moonMaskId}>
            <rect x="-50" y="-50" width="100" height="100" fill="white" />
            <circle cx="14" cy="-10" r="22" fill="black" />
          </mask>
        </defs>

        {/* Continuous Atmospheric Silicon Canvas */}
        <rect x="0" y="0" width="1440" height="900" fill={`url(#${skyGradId})`} />

        {/* Precision Swiss Engineering Grid */}
        <rect x="0" y="0" width="1440" height="900" fill={`url(#${gridPatternId})`} />

        {/* Nighttime Stars */}
        <g style={{ opacity: theme.starOpacity }}>
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill="#F8FAFC"
              className="arena-sky-star"
              style={{ animationDelay: s.delay, animationDuration: s.dur }}
            />
          ))}
        </g>

        {/* Orbital Solar 300mm Wafer Disc (moves continuously across IST day) */}
        <g
          transform={`translate(${theme.sun.x.toFixed(1)}, ${Math.min(540, theme.sun.y + 40).toFixed(1)})`}
          style={{ opacity: Math.max(0.18, theme.sun.opacity) }}
        >
          <circle
            cx="0"
            cy="0"
            r="148"
            fill="#FFE500"
            fillOpacity={isDark ? 0.14 : 0.88}
            stroke={isDark ? '#FFE500' : '#111116'}
            strokeWidth={isDark ? '2' : '3.5'}
          />
          <circle cx="0" cy="0" r="142" fill={`url(#${waferDotId})`} />
        </g>

        {/* Orbital Crescent Moon Wafer at Night */}
        <g
          transform={`translate(${theme.moon.x.toFixed(1)}, ${theme.moon.y.toFixed(1)})`}
          style={{ opacity: theme.moon.opacity }}
        >
          <circle
            cx="0"
            cy="0"
            r="28"
            fill={theme.moonColor}
            mask={`url(#${moonMaskId})`}
          />
        </g>

        {/* Top-Left Architectural Magenta Die Plane (Hero DNA) */}
        <g transform="translate(-55, 620) rotate(-14)">
          <rect
            x="0"
            y="0"
            width="360"
            height="240"
            rx="28"
            fill="#FF2E93"
            fillOpacity={isDark ? 0.22 : 0.9}
            stroke="#111116"
            strokeWidth="3"
          />
        </g>

        {/* Bottom-Right Electric Violet Silicon Shard */}
        <g transform="translate(1130, 640) rotate(12)">
          <rect
            x="0"
            y="0"
            width="360"
            height="250"
            rx="28"
            fill="#7B2FFF"
            fillOpacity={isDark ? 0.26 : 0.88}
            stroke="#111116"
            strokeWidth="3"
          />
        </g>

        {/* Precision PCB / IC Bus Traces Across Upper & Lower Margins */}
        <g
          fill="none"
          stroke={isDark ? '#00E5FF' : '#111116'}
          strokeOpacity={isDark ? 0.28 : 0.16}
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M 0 160 H 140 L 185 205 H 340" />
          <path d="M 1440 190 H 1120 L 1065 245 H 920" />
          <path d="M 0 710 H 220 L 265 665 H 410" />
          <path d="M 1440 730 H 1210 L 1165 685 H 1010" />
        </g>

        {/* Pulsing Telemetry Nodes on IC Traces */}
        {NODES.map((n, idx) => (
          <circle
            key={idx}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill={theme[n.colorKey] || '#00E5FF'}
            className="arena-sky-star"
            style={{ animationDelay: n.delay, animationDuration: '3.6s' }}
          />
        ))}
      </svg>
    </div>
  );
}
