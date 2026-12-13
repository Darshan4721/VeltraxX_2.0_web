import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const STEP_DEG = 72;
const CYLINDER_RADIUS_EM = 0.88;
const EASE_OUT_UI = 'cubic-bezier(0.22, 1, 0.36, 1)';

function getReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Genuine 3D curved cylindrical drum for one mechanical numeral.
 * Clean borderless tile interior so two digits sit naturally inside frosted dark squares.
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

    if (nextChar === committedCharRef.current) return;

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
        const anim = fadeEl.animate([{ opacity: 0.55 }, { opacity: 1 }], {
          duration: 140,
          easing: EASE_OUT_UI
        });
        animRef.current = anim;
      }
      return;
    }

    setPrevChar(committedCharRef.current);
    setIsRolling(true);

    if (wheel && typeof wheel.animate === 'function') {
      wheel.style.transform = 'rotateX(0deg)';
      const effectiveDuration = Math.max(140, Math.min(440, Number(durationMs) || 360));
      const anim = wheel.animate(
        [{ transform: 'rotateX(0deg)' }, { transform: `rotateX(-${STEP_DEG}deg)` }],
        { duration: effectiveDuration, easing: EASE_OUT_UI, fill: 'forwards' }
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
        if (animRef.current === anim) animRef.current = null;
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

  const centerFaceChar = isRolling ? prevChar : nextChar;
  const topFaceChar = isRolling ? nextChar : '';

  return (
    <div
      className="arena-drum-viewport relative select-none inline-block"
      style={boxStyle}
      aria-label={label ? `${label}: ${nextChar}` : undefined}
      data-digit={nextChar}
      data-rolling={isRolling ? 'true' : 'false'}
    >
      <div
        ref={fadeRef}
        className="w-full h-full relative z-10 flex items-center justify-center"
        style={{ perspective: '860px' }}
      >
        <div
          ref={wheelRef}
          className="arena-drum-wheel relative w-full h-full flex items-center justify-center"
          style={{ transformOrigin: '50% 50% 0px' }}
        >
          {topFaceChar ? (
            <div
              aria-hidden="true"
              className="arena-drum-face vx-font-timer absolute inset-0 flex items-center justify-center font-extrabold leading-none tabular-nums"
              style={{
                color,
                transform: `rotateX(${STEP_DEG}deg) translateZ(${CYLINDER_RADIUS_EM}em)`
              }}
            >
              {topFaceChar}
            </div>
          ) : null}

          <div
            className={`arena-drum-face vx-font-timer absolute inset-0 flex items-center justify-center font-extrabold leading-none tabular-nums transition-opacity duration-200 ${
              isRolling ? 'opacity-25' : 'opacity-100'
            }`}
            style={{
              color,
              transform: `rotateX(0deg) translateZ(${CYLINDER_RADIUS_EM}em)`
            }}
          >
            {centerFaceChar}
          </div>
        </div>
      </div>
    </div>
  );
}
