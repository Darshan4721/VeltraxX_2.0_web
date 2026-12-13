import React, { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';

const RETICLE_NODES = [
  { x: 160, y: 150, color: '#00E5FF', delay: '0s' },
  { x: 1280, y: 150, color: '#FFE500', delay: '1.1s' },
  { x: 160, y: 750, color: '#FF2E93', delay: '0.6s' },
  { x: 1280, y: 750, color: '#B6FF00', delay: '1.7s' }
];

/**
 * Soulful Swiss-Silicon procedural SVG environment:
 * Precision wafer calibration rings driven by GPU GSAP rotation (auto-paused when hidden or reduced-motion),
 * hairline engineering grid, VLSI corner reticles, and continuous OKLab IST solar interpolation.
 */
export default function SiliconWaferAtlasBg({
  theme,
  freezeDecorative = false
}) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef(null);
  const outerRingRef = useRef(null);
  const innerRingRef = useRef(null);

  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const pauseMotion = freezeDecorative || tabHidden;

  useEffect(() => {
    if (pauseMotion || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;

    const ctx = gsap.context(() => {
      if (outerRingRef.current) {
        gsap.to(outerRingRef.current, {
          rotation: 360,
          duration: 96,
          repeat: -1,
          ease: 'none',
          svgOrigin: '720 450'
        });
      }
      if (innerRingRef.current) {
        gsap.to(innerRingRef.current, {
          rotation: -360,
          duration: 64,
          repeat: -1,
          ease: 'none',
          svgOrigin: '720 450'
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, [pauseMotion]);

  if (!theme) return null;

  const skyGradId = `v2-atelier-sky-${uid}`;
  const gridPatternId = `v2-atelier-grid-${uid}`;
  const isDark = Boolean(theme.isDark);

  const canvasTop = isDark ? '#080B13' : '#FBFBFB';
  const canvasMid = isDark ? '#0F1525' : theme.skyLow;
  const canvasBottom = isDark ? '#151E35' : theme.skyMid;

  return (
    <div
      ref={rootRef}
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

          <pattern id={gridPatternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke={isDark ? '#00E5FF' : '#111116'}
              strokeOpacity={isDark ? 0.065 : 0.04}
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect x="0" y="0" width="1440" height="900" fill={`url(#${skyGradId})`} />
        <rect x="0" y="0" width="1440" height="900" fill={`url(#${gridPatternId})`} />

        {/* Orbital Silicon Calibration Rings */}
        <circle
          ref={outerRingRef}
          cx="720"
          cy="450"
          r="520"
          fill="none"
          stroke={isDark ? '#FFE500' : '#111116'}
          strokeOpacity={isDark ? 0.1 : 0.065}
          strokeWidth="1.25"
          strokeDasharray="4 14"
        />
        <circle
          ref={innerRingRef}
          cx="720"
          cy="450"
          r="355"
          fill="none"
          stroke={isDark ? '#00E5FF' : '#111116'}
          strokeOpacity={isDark ? 0.16 : 0.09}
          strokeWidth="1.75"
          strokeDasharray="24 12 6 12"
        />

        {/* Continuous Solar / Lunar Wafer Mass */}
        <g style={{ opacity: Math.max(0.2, theme.sun.opacity) }}>
          <circle
            cx={theme.sun.x.toFixed(1)}
            cy={Math.min(460, theme.sun.y + 40).toFixed(1)}
            r="96"
            fill="#FFE500"
            fillOpacity={isDark ? 0.08 : 0.35}
          />
          <circle
            cx={theme.sun.x.toFixed(1)}
            cy={Math.min(460, theme.sun.y + 40).toFixed(1)}
            r="58"
            fill="none"
            stroke="#FFE500"
            strokeOpacity={isDark ? 0.28 : 0.85}
            strokeWidth="2"
          />
        </g>

        {/* VLSI Die Corner Alignment Crosshairs */}
        {RETICLE_NODES.map((node, i) => (
          <g key={i} transform={`translate(${node.x}, ${node.y})`} opacity={isDark ? 0.55 : 0.35}>
            <line x1="-14" y1="0" x2="14" y2="0" stroke={isDark ? '#FFFFFF' : '#111116'} strokeWidth="1.2" />
            <line x1="0" y1="-14" x2="0" y2="14" stroke={isDark ? '#FFFFFF' : '#111116'} strokeWidth="1.2" />
            <circle cx="0" cy="0" r="3" fill={node.color} className="arena-sky-star" style={{ animationDelay: node.delay, animationDuration: '4.2s' }} />
          </g>
        ))}
      </svg>
    </div>
  );
}
