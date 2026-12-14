import React, { useEffect, useLayoutEffect, useState } from 'react';

function getReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Glitch-Free 3D Cylindrical Mechanical Digit Drum:
 * - Keyed CSS keyframes (forwards fill) eliminate WAAPI onfinish opacity/transform snap flashes.
 * - Soft gradient aperture mask clips incoming/outgoing glyphs cleanly at top & bottom boundaries.
 * - Ignores parent 250ms re-renders when the digit itself has not changed.
 * - Falls back to soft opacity crossfade under prefers-reduced-motion: reduce.
 */
export default function MechanicalDigitDrum({
  digit = '0',
  color = '#00E5FF',
  label = '',
  instant = false,
  durationMs = 360,
  compact = false
}) {
  const nextChar = String(digit ?? '0');
  const [reducedMotion, setReducedMotion] = useState(getReducedMotion);
  const [roll, setRoll] = useState(() => ({
    current: nextChar,
    prev: nextChar,
    rollId: 0,
    mode: 'idle' // 'idle' | 'roll' | 'reduced'
  }));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useLayoutEffect(() => {
    setRoll((curr) => {
      if (curr.current === nextChar) return curr;
      const mode = instant ? 'idle' : reducedMotion ? 'reduced' : 'roll';
      return {
        current: nextChar,
        prev: curr.current,
        rollId: curr.rollId + 1,
        mode
      };
    });
  }, [nextChar, instant, reducedMotion]);

  const effectiveDuration = Math.max(160, Math.min(460, Number(durationMs) || 360));
  const boxStyle = compact
    ? {
        width: '0.82em',
        height: '1.18em',
        fontSize: 'clamp(1.6rem, 4.2vw, 2.95rem)'
      }
    : {
        width: '0.82em',
        height: '1.18em',
        fontSize: 'clamp(1.85rem, 6.4vw, 4.75rem)'
      };

  const isRolling = roll.mode === 'roll' && roll.rollId > 0;
  const isReducedFade = roll.mode === 'reduced' && roll.rollId > 0;

  return (
    <div
      className="vx-drum-window select-none"
      style={boxStyle}
      aria-label={label ? `${label}: ${nextChar}` : undefined}
      data-digit={nextChar}
      data-rolling={isRolling ? 'true' : 'false'}
    >
      {isRolling ? (
        <span
          key={`out-${roll.rollId}`}
          aria-hidden="true"
          className="vx-drum-anim-out vx-font-timer absolute inset-0 flex items-center justify-center font-extrabold leading-none tabular-nums pointer-events-none"
          style={{ color, animationDuration: `${effectiveDuration}ms` }}
        >
          {roll.prev}
        </span>
      ) : null}

      <span
        key={isRolling || isReducedFade ? `in-${roll.rollId}` : 'static'}
        className={`${
          isRolling ? 'vx-drum-anim-in' : isReducedFade ? 'vx-drum-anim-reduced' : ''
        } vx-font-timer absolute inset-0 flex items-center justify-center font-extrabold leading-none tabular-nums`}
        style={
          isRolling
            ? { color, animationDuration: `${effectiveDuration}ms` }
            : { color }
        }
      >
        {roll.current}
      </span>
    </div>
  );
}
