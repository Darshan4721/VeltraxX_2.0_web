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
  const boxStyle = isLaunchSize
    ? {
        width: 'clamp(5.4rem, 15vw, 8.2rem)',
        height: 'clamp(6.8rem, 19vw, 10.4rem)',
        fontSize: 'clamp(3.6rem, 10.5vw, 6.2rem)',
        backgroundColor: isNightDimmed ? '#11131A' : '#14141B'
      }
    : {
        width: 'clamp(2.35rem, 8.8vw, 5.4rem)',
        height: 'clamp(3.3rem, 11.8vw, 7.3rem)',
        fontSize: 'clamp(1.65rem, 6.2vw, 4.35rem)',
        backgroundColor: isNightDimmed ? '#11131A' : '#14141B'
      };

  const centerFaceChar = isRolling ? prevChar : nextChar;
  const topFaceChar = isRolling ? nextChar : upcomingPeek;
  const topHorizonChar = isRolling ? upcomingPeek : '';
  const bottomFaceChar = isRolling ? passedPeek : passedPeek;

  return (
    <div
      className="arena-drum-viewport relative rounded-xl sm:rounded-2xl border border-white/12 shadow-[inset_0_2px_8px_rgba(0,0,0,0.72)] select-none"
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
              className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums opacity-20"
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
              isRolling ? 'opacity-95' : 'opacity-22'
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
            className="arena-drum-face absolute inset-0 flex items-center justify-center font-mono font-black leading-none tracking-tight tabular-nums opacity-22"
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
