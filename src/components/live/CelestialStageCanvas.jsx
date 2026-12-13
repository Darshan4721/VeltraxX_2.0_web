import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Lock } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import SiliconHorizonBg from './SiliconHorizonBg';
import {
  computeAuthoritativeRemainingMs,
  formatClockDigits,
  getSiliconHorizonTheme
} from '../../lib/arenaClock';

function DigitColon({ compact = false, isSprint = false, isDark = true }) {
  const heightStyle = compact
    ? { height: 'clamp(3.1rem, 12.8vw, 5.1rem)', fontSize: 'clamp(1.6rem, 6vw, 2.8rem)' }
    : { height: 'clamp(3.4rem, 15.2vw, 10.6rem)', fontSize: 'clamp(1.8rem, 7.5vw, 5.4rem)' };

  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-center justify-center font-mono font-black select-none leading-none -translate-y-[0.06em] px-0.5 sm:px-1.5 ${
        isSprint ? 'text-[#FF2E93]' : isDark ? 'text-white/75' : 'text-[#111116]'
      }`}
      style={heightStyle}
    >
      :
    </div>
  );
}

/**
 * Shared Continuous Coimbatore IST Sky + Mechanical 3D Rolling Clock Stage.
 * Used cleanly across Public Countdown (/live), VIP Launch Pad (/admin/clock/launch),
 * and Admin Clock Monitor (/admin/clock/control) with a single clock math & visual core.
 */
export default function CelestialStageCanvas({
  eventState,
  serverOffsetMs = 0,
  previewOverride = null,
  mode = 'public',
  isPublicAndReady = true,
  nightDimmed = false,
  compact = false,
  freezeDecorative = false,
  heroTitle = '',
  heroSubtitle = ''
}) {
  const prefersReducedMotion = useReducedMotion();
  const [tickNow, setTickNow] = useState(() => Date.now());
  const [skyTick, setSkyTick] = useState(0);
  const [instantRoll, setInstantRoll] = useState(true);
  const prevFormattedRef = useRef('');

  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setSkyTick((v) => v + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const authSnap = computeAuthoritativeRemainingMs(
    eventState,
    serverOffsetMs,
    tickNow,
    previewOverride
  );
  const { digits, formatted, totalSeconds } = formatClockDigits(authSnap.remainingMs);

  // Instant update on first paint or multi-second server sync jumps; smooth roll on steady 1s ticks
  useEffect(() => {
    const prev = prevFormattedRef.current;
    if (!prev) {
      setInstantRoll(true);
    } else {
      const parseSec = (f) => {
        const parts = String(f).split(':').map(Number);
        return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : 0;
      };
      const delta = Math.abs(parseSec(prev) - totalSeconds);
      setInstantRoll(delta > 2);
    }
    prevFormattedRef.current = formatted;
  }, [formatted, totalSeconds]);

  const utcNow = useMemo(
    () => Date.now() + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0),
    [skyTick, serverOffsetMs]
  );

  const phasePreset = previewOverride?.active ? previewOverride.phasePreset || null : null;
  const horizonTheme = useMemo(
    () =>
      getSiliconHorizonTheme(utcNow, {
        phasePreset,
        nightDimmed
      }),
    [utcNow, phasePreset, nightDimmed]
  );

  const isRunning = authSnap.status === 'RUNNING';
  const isSprint = isRunning && authSnap.remainingMs > 0 && authSnap.remainingMs <= 3600 * 1000;
  const hoursColor = isSprint ? '#FF2E93' : horizonTheme.hoursColor;
  const minutesColor = isSprint ? '#FFE500' : horizonTheme.minutesColor;
  const secondsColor = isSprint ? '#FF1744' : horizonTheme.secondsColor;

  const drumSize = compact ? 'compact' : 'stage';

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-center overflow-hidden">
      {/* Continuous SVG/CSS Sunrise -> Daytime -> Sunset -> Nighttime Environment */}
      <SiliconHorizonBg
        theme={horizonTheme}
        freezeDecorative={freezeDecorative || Boolean(previewOverride?.freezeSky)}
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 flex flex-col items-center justify-center gap-5">
        {heroTitle && (
          <div className="text-center space-y-1.5">
            <h1
              className={`text-2xl sm:text-4xl md:text-5xl font-black tracking-tight ${
                horizonTheme.isDark ? 'text-white' : 'text-[#111116]'
              }`}
            >
              {heroTitle}
            </h1>
            {heroSubtitle && (
              <p
                className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-widest ${
                  horizonTheme.isDark ? 'text-white/75' : 'text-[#111116]/75'
                }`}
              >
                {heroSubtitle}
              </p>
            )}
          </div>
        )}

        <AnimatePresence mode="wait">
          {mode === 'public' && !isPublicAndReady ? (
            <motion.div
              key="public-standby-lock"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-xl"
            >
              <div className="bg-[#0D0D11]/95 text-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] p-8 sm:p-12 text-center flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
                  <Lock className="w-7 h-7 text-[#111116]" />
                </div>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  VELTRAXX 2.0 ARENA
                </h2>
                <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[#FFE500]">
                  Stage Broadcast Standby
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="mechanical-clock-chassis"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex flex-col items-center"
            >
              {/* Double-Bezel Machined Obsidian Stage Frame */}
              <div
                className={`rounded-3xl p-2 sm:p-3 border-3 border-[#111116] bg-[#16171F]/92 shadow-[8px_8px_0px_0px_#111116] ${
                  isSprint ? 'ring-2 ring-[#FF2E93]/70' : ''
                }`}
              >
                <div
                  className="bg-[#08090E] border border-white/10 rounded-2xl px-3 sm:px-6 md:px-8 py-4 sm:py-6 md:py-8 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)]"
                  aria-label={`Remaining Time ${formatted}`}
                >
                  <div className="flex items-start justify-center gap-1.5 sm:gap-3 md:gap-4">
                    {/* HOURS */}
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <MechanicalDigitDrum
                          digit={digits[0]}
                          color={hoursColor}
                          shadowColor="#00E5FF"
                          label="Hours tens"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                        <MechanicalDigitDrum
                          digit={digits[1]}
                          color={hoursColor}
                          shadowColor="#00E5FF"
                          label="Hours ones"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                      </div>
                      <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-white/60 mt-2.5 sm:mt-3.5">
                        HOURS
                      </span>
                    </div>

                    <DigitColon compact={compact} isSprint={isSprint} isDark />

                    {/* MINUTES */}
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <MechanicalDigitDrum
                          digit={digits[2]}
                          color={minutesColor}
                          shadowColor="#B6FF00"
                          label="Minutes tens"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                        <MechanicalDigitDrum
                          digit={digits[3]}
                          color={minutesColor}
                          shadowColor="#B6FF00"
                          label="Minutes ones"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                      </div>
                      <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-white/60 mt-2.5 sm:mt-3.5">
                        MINUTES
                      </span>
                    </div>

                    <DigitColon compact={compact} isSprint={isSprint} isDark />

                    {/* SECONDS */}
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <MechanicalDigitDrum
                          digit={digits[4]}
                          color={secondsColor}
                          shadowColor="#FF2E93"
                          label="Seconds tens"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                        <MechanicalDigitDrum
                          digit={digits[5]}
                          color={secondsColor}
                          shadowColor="#FF2E93"
                          label="Seconds ones"
                          isNightDimmed={horizonTheme.isDark}
                          instant={instantRoll}
                          size={drumSize}
                        />
                      </div>
                      <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-white/60 mt-2.5 sm:mt-3.5">
                        SECONDS
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
