import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const STEP_DEG = 48;
const CYLINDER_RADIUS_EM = 1.18;
const EASE_OUT_UI = 'cubic-bezier(0.23, 1, 0.32, 1)';

function getReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Genuine 3D curved cylindrical drum for one mechanical numeral.
 * Outgoing digit rolls downward (0deg -> -48deg); incoming enters from above (+48deg -> 0deg)
 * along the exact same translateZ(1.18em) cylinder surface.
 */
export default function MechanicalDigitDrum({
  digit = '0',
  color = '#00E5FF',
  shadowColor = '#111116',
  label = '',
  isNightDimmed = false,
  instant = false,
  durationMs = 400,
  maxDigit = 9,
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

    if (instant) {
      committedCharRef.current = nextChar;
      setPrevChar(nextChar);
      setIsRolling(false);
      if (wheel) wheel.style.transform = 'rotateX(0deg)';
      return;
    }

    if (reducedMotion) {
      committedCharRef.current = nextChar;
      setPrevChar(nextChar);
      setIsRolling(false);
      if (fadeEl && typeof fadeEl.animate === 'function') {
        const anim = fadeEl.animate(
          [{ opacity: 0.45 }, { opacity: 1 }],
          { duration: 160, easing: EASE_OUT_UI }
        );
        animRef.current = anim;
      }
      return;
    }

    // Start 3D cylinder roll: wheel turns 0deg -> -STEP_DEG so outgoing rotates down and incoming settles center
    setPrevChar(committedCharRef.current);
    setIsRolling(true);

    if (wheel && typeof wheel.animate === 'function') {
      wheel.style.transform = 'rotateX(0deg)';
      const effectiveDuration = Math.max(120, Math.min(450, Number(durationMs) || 400));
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

  const base = maxDigit + 1;
  const parsedCurr = /^\d$/.test(nextChar) ? Number(nextChar) : 0;
  const upcomingPeek = /^\d$/.test(nextChar) ? String((parsedCurr - 1 + base) % base) : '';
  const passedPeek = /^\d$/.test(prevChar) ? String((Number(prevChar) + 1) % base) : '';

  const isLaunchSize = size === 'launch';
  const isCompactSize = size === 'compact';
  const boxStyle = isLaunchSize
    ? {
        width: 'clamp(7.2rem, 20vw, 12.5rem)',
        height: 'clamp(9.4rem, 26vw, 16rem)',
        fontSize: 'clamp(4.8rem, 15vw, 9.8rem)',
        backgroundColor: isNightDimmed ? '#0D0E14' : '#0D0D11',
        boxShadow: `6px 6px 0px 0px ${shadowColor}`
      }
    : isCompactSize
      ? {
          width: 'clamp(2.15rem, 9.5vw, 3.6rem)',
          height: 'clamp(3.2rem, 13.5vw, 5.1rem)',
          fontSize: 'clamp(1.55rem, 7vw, 2.85rem)',
          backgroundColor: isNightDimmed ? '#0D0E14' : '#0D0D11',
          boxShadow: `3px 3px 0px 0px ${shadowColor}`
        }
      : {
          width: 'clamp(2.55rem, 11.2vw, 7.6rem)',
          height: 'clamp(3.85rem, 15.8vw, 10.6rem)',
          fontSize: 'clamp(1.95rem, 8.6vw, 6.4rem)',
          backgroundColor: isNightDimmed ? '#0D0E14' : '#0D0D11',
          boxShadow: `4px 4px 0px 0px ${shadowColor}`
        };

  const centerFaceChar = isRolling ? prevChar : nextChar;
  const topFaceChar = isRolling ? nextChar : upcomingPeek;
  const topHorizonChar = isRolling ? upcomingPeek : '';
  const bottomFaceChar = isRolling ? passedPeek : passedPeek;

  return (
    <div
      className="arena-drum-viewport relative rounded-xl sm:rounded-2xl border-2 sm:border-3 border-[#111116] select-none"
      style={boxStyle}
      aria-label={label ? `${label}: ${nextChar}` : undefined}
      data-digit={nextChar}
      data-rolling={isRolling ? 'true' : 'false'}
    >
      {/* Subtle machined side detents */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-3 rounded-r bg-white/15 z-30"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-3 rounded-l bg-white/15 z-30"
      />

      {/* Multi-face 3D rotating cylinder wheel */}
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
          {/* Upper Horizon Face (+96deg) */}
          {topHorizonChar ? (
            <div
              aria-hidden="true"
              className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums opacity-12"
              style={{
                color,
                transform: `rotateX(${STEP_DEG * 2}deg) translateZ(${CYLINDER_RADIUS_EM}em)`
              }}
            >
              {topHorizonChar}
            </div>
          ) : null}

          {/* Entering / Upper Face (+48deg) */}
          <div
            aria-hidden="true"
            className={`arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums ${
              isRolling ? 'opacity-95' : 'opacity-14'
            }`}
            style={{
              color,
              transform: `rotateX(${STEP_DEG}deg) translateZ(${CYLINDER_RADIUS_EM}em)`
            }}
          >
            {topFaceChar}
          </div>

          {/* Primary Center Face (0deg) */}
          <div
            className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums"
            style={{
              color,
              transform: `rotateX(0deg) translateZ(${CYLINDER_RADIUS_EM}em)`
            }}
          >
            {centerFaceChar}
          </div>

          {/* Lower Receding Face (-48deg) */}
          <div
            aria-hidden="true"
            className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums opacity-14"
            style={{
              color,
              transform: `rotateX(-${STEP_DEG}deg) translateZ(${CYLINDER_RADIUS_EM}em)`
            }}
          >
            {bottomFaceChar}
          </div>
        </div>
      </div>

      {/* Curved cylindrical depth shadow */}
      <div aria-hidden="true" className="arena-drum-cylinder-shade absolute inset-0 z-20 rounded-xl sm:rounded-2xl" />
    </div>
  );
}
