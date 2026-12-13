import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const STEP_DEG = 64;
const CYLINDER_RADIUS_EM = 1.05;
const EASE_OUT_UI = 'cubic-bezier(0.22, 1, 0.36, 1)';

function getReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Genuine 3D curved cylindrical drum for one mechanical numeral.
 * Outgoing digit rolls smoothly downward (0deg -> -64deg); incoming enters cleanly
 * from above (+64deg -> 0deg) along the same horizontal drum axis with zero overlap.
 */
export default function MechanicalDigitDrum({
  digit = '0',
  color = '#00E5FF',
  shadowColor = '#111116',
  label = '',
  isNightDimmed = false,
  instant = false,
  durationMs = 380,
  size = 'stage'
}) {
  const nextChar = String(digit ?? '0');
  const [prevChar, setPrevChar] = useState(nextChar);
  const [isRolling, setIsRolling] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(getReducedMotion);

  const wheelRef = useRef(null);
  const fadeRef = useRef(null);
  const animRef = useRef(null);
  const committedCharRef = useRef(nextChar);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useLayoutEffect(() => {
    const wheel = wheelRef.current;
    const fadeEl = fadeRef.current;

    if (nextChar === committedCharRef.current) {
      return;
    }

    if (animRef.current) {
      try {
        animRef.current.cancel();
      } catch {}
      animRef.current = null;
    }

    if (instant || reducedMotion) {
      committedCharRef.current = nextChar;
      setPrevChar(nextChar);
      setIsRolling(false);
      if (wheel) wheel.style.transform = 'rotateX(0deg)';
      if (reducedMotion && fadeEl && typeof fadeEl.animate === 'function') {
        const anim = fadeEl.animate(
          [{ opacity: 0.55 }, { opacity: 1 }],
          { duration: 150, easing: EASE_OUT_UI }
        );
        animRef.current = anim;
      }
      return;
    }

    setPrevChar(committedCharRef.current);
    setIsRolling(true);

    if (wheel && typeof wheel.animate === 'function') {
      wheel.style.transform = 'rotateX(0deg)';
      const effectiveDuration = Math.max(140, Math.min(440, Number(durationMs) || 380));
      const anim = wheel.animate(
        [
          { transform: 'rotateX(0deg)' },
          { transform: `rotateX(-${STEP_DEG}deg)` }
        ],
        {
          duration: effectiveDuration,
          easing: EASE_OUT_UI,
          fill: 'forwards'
        }
      );
      animRef.current = anim;
      anim.onfinish = () => {
        if (animRef.current !== anim) return;
        animRef.current = null;
        committedCharRef.current = nextChar;
        setPrevChar(nextChar);
        setIsRolling(false);
        try {
          anim.cancel();
        } catch {}
        if (wheel) wheel.style.transform = 'rotateX(0deg)';
      };
      anim.oncancel = () => {
        if (animRef.current === anim) {
          animRef.current = null;
        }
      };
    } else {
      committedCharRef.current = nextChar;
      setPrevChar(nextChar);
      setIsRolling(false);
    }

    return () => {
      if (animRef.current) {
        try {
          animRef.current.cancel();
        } catch {}
      }
    };
  }, [nextChar, instant, reducedMotion, durationMs]);

  const isCompactSize = size === 'compact';
  const boxStyle = isCompactSize
    ? {
        width: 'clamp(2.1rem, 8.8vw, 3.6rem)',
        height: 'clamp(3.1rem, 12.8vw, 5.1rem)',
        fontSize: 'clamp(1.5rem, 6.4vw, 2.8rem)',
        backgroundColor: isNightDimmed ? '#0B0C12' : '#0D0D11',
        boxShadow: `3px 3px 0px 0px ${shadowColor}`
      }
    : {
        width: 'clamp(2.25rem, 10.6vw, 7.6rem)',
        height: 'clamp(3.4rem, 15.2vw, 10.6rem)',
        fontSize: 'clamp(1.85rem, 8.2vw, 6.45rem)',
        backgroundColor: isNightDimmed ? '#0B0C12' : '#0D0D11',
        boxShadow: `4px 4px 0px 0px ${shadowColor}`
      };

  const centerFaceChar = isRolling ? prevChar : nextChar;
  const topFaceChar = isRolling ? nextChar : '';

  return (
    <div
      className="arena-drum-viewport relative rounded-xl sm:rounded-2xl border-2 border-[#111116] select-none shrink-0"
      style={boxStyle}
      aria-label={label ? `${label}: ${nextChar}` : undefined}
      data-digit={nextChar}
      data-rolling={isRolling ? 'true' : 'false'}
    >
      {/* Subtle machined side detents */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-3.5 rounded-r bg-white/15 z-30"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-3.5 rounded-l bg-white/15 z-30"
      />

      {/* Horizontal mechanical split reflection hairline */}
      <span
        aria-hidden="true"
        className="absolute left-1.5 right-1.5 top-1/2 h-px bg-white/[0.06] z-25 pointer-events-none"
      />

      {/* Curved 3D rotating cylinder wheel */}
      <div
        ref={fadeRef}
        className="w-full h-full relative z-10 flex items-center justify-center"
        style={{ perspective: '920px' }}
      >
        <div
          ref={wheelRef}
          className="arena-drum-wheel relative w-full h-full flex items-center justify-center"
          style={{ transformOrigin: '50% 50% 0px' }}
        >
          {/* Entering / Upper Face (+64deg) rendered cleanly during active transition only */}
          {topFaceChar ? (
            <div
              aria-hidden="true"
              className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tabular-nums"
              style={{
                color,
                textShadow: `0 0 22px ${color}33`,
                transform: `rotateX(${STEP_DEG}deg) translateZ(${CYLINDER_RADIUS_EM}em)`
              }}
            >
              {topFaceChar}
            </div>
          ) : null}

          {/* Primary Center Face (0deg) */}
          <div
            className={`arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tabular-nums transition-opacity duration-200 ${
              isRolling ? 'opacity-25' : 'opacity-100'
            }`}
            style={{
              color,
              textShadow: `0 0 24px ${color}38`,
              transform: `rotateX(0deg) translateZ(${CYLINDER_RADIUS_EM}em)`
            }}
          >
            {centerFaceChar}
          </div>
        </div>
      </div>

      {/* Curved cylindrical depth shadow */}
      <div aria-hidden="true" className="arena-drum-cylinder-shade absolute inset-0 z-20 rounded-xl sm:rounded-2xl" />
    </div>
  );
}
