import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { Lock, Trophy, Zap } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import { computeAuthoritativeRemainingMs, formatClockDigits } from '../../lib/arenaClock';

/**
 * Shared Neo-Brutalist VELTRAXX 2.0 Backdrop Layer:
 * Swiss Engineering Grid background, giant muted VELTRAXX watermark,
 * floating geometric shapes, lightning bolts, < > pill, and 3D exploded ASIC chip.
 */
export function ArenaNeoBrutalistBackdrop({ compact = false }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!wrapRef.current || compact) return;
    const mm = gsap.matchMedia();
    mm.add(
      { reduceMotion: '(prefers-reduced-motion: reduce)' },
      (ctx) => {
        if (ctx.conditions.reduceMotion) return;
        gsap.to('.vx-float-slow', {
          y: -8,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          stagger: 0.35
        });
      },
      wrapRef
    );
    return () => mm.revert();
  }, [compact]);

  return (
    <div ref={wrapRef} aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      {/* Fine Swiss Graph Paper Grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundSize: '36px 36px',
          backgroundImage:
            'linear-gradient(to right, rgba(17, 17, 22, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(17, 17, 22, 0.055) 1px, transparent 1px)'
        }}
      />

      {/* Giant Muted Watermark */}
      {!compact && (
        <div className="absolute bottom-6 left-2 sm:left-6 font-black tracking-tighter text-[5.2rem] sm:text-[9.5rem] lg:text-[13rem] leading-none text-[#111116]/[0.05]">
          VELTRAXX
        </div>
      )}

      {/* Corner Yellow Rings */}
      <div className="hidden sm:block absolute -top-16 -left-16 w-44 h-44 rounded-full border-[14px] border-[#FFE500]" />
      <div className="hidden sm:block absolute -bottom-20 -right-16 w-52 h-52 rounded-full border-[16px] border-[#FFE500]" />

      {/* Top-Left Lime Lightning Capsule & Pink Triangle */}
      <div className="vx-float-slow hidden sm:flex absolute top-[14%] left-[4%] md:left-[7%] w-28 h-14 bg-[#B6FF00] border-3 border-[#111116] rounded-2xl shadow-[5px_5px_0px_#111116] -rotate-[16deg] items-center justify-center">
        <Zap className="w-7 h-7 text-[#111116] fill-[#111116]" />
      </div>
      <div className="vx-float-slow hidden md:block absolute top-[5%] right-[24%]">
        <svg width="34" height="34" viewBox="0 0 36 36">
          <polygon points="4,30 16,4 32,26" fill="#FF2E93" stroke="#111116" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Bottom-Left 3D Pink Triangle + Slash Stripes + Pink Accent Line */}
      <div className="vx-float-slow hidden sm:block absolute bottom-[12%] left-[5%] md:left-[7%]">
        <svg width="108" height="104" viewBox="0 0 108 104" className="drop-shadow-[5px_5px_0px_#111116]">
          <polygon points="10,12 96,52 34,92" fill="#FF2E93" stroke="#111116" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="hidden md:flex items-center gap-4 absolute bottom-[13%] left-[21%]">
        <div className="flex gap-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="w-2.5 h-6 bg-[#111116] -skew-x-[24deg] rounded-xs" />
          ))}
        </div>
        <span className="w-16 h-1.5 bg-[#FF2E93] rounded-full" />
      </div>

      {/* Bottom-Right Lime Capsule & Three Pink Dots */}
      <div className="vx-float-slow hidden md:block absolute bottom-[10%] right-[22%] w-32 h-9 bg-[#B6FF00] border-3 border-[#111116] rounded-full shadow-[4px_4px_0px_#111116] -rotate-[18deg]" />
      <div className="hidden md:flex items-center gap-2 absolute bottom-[14%] right-[14%]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF2E93]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF2E93]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF2E93]" />
      </div>

      {/* Right Edge Cyan Code Pill & Solar Lightning Bolt */}
      <div className="vx-float-slow hidden lg:flex absolute top-[44%] right-[3.5%] px-4 py-2 bg-[#00E5FF] border-3 border-[#111116] rounded-xl shadow-[4px_4px_0px_#111116] -rotate-[12deg] font-mono text-base font-black text-[#111116]">
        &lt; &gt;
      </div>
      <div className="vx-float-slow hidden sm:block absolute bottom-[22%] right-[6%] md:right-[8%]">
        <svg width="78" height="96" viewBox="0 0 80 100" className="drop-shadow-[5px_5px_0px_#111116]">
          <polygon
            points="44,4 10,54 36,54 24,96 70,42 42,42"
            fill="#FFE500"
            stroke="#111116"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

/**
 * Brand Header Lockup matching uploaded screenshot (`VELTRAXX [2.0 •]`).
 */
export function VeltraxxWordmark({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3 select-none">
      <span
        className={`font-black tracking-tight text-[#111116] leading-none ${
          compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl md:text-6xl'
        }`}
      >
        VELTRAXX
      </span>
      <span
        className={`inline-flex items-center gap-1.5 bg-[#FFE500] text-[#111116] font-mono font-black border-3 border-[#111116] shadow-[3px_3px_0px_#111116] leading-none ${
          compact ? 'text-sm sm:text-base px-2.5 py-1 rounded-xl' : 'text-lg sm:text-2xl md:text-3xl px-3 sm:px-4 py-1 sm:py-1.5 rounded-2xl'
        }`}
      >
        <span>2.0</span>
        <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF2E93]" />
      </span>
    </div>
  );
}

/**
 * Shared 24H LIVE ARENA Visual Presentation Stage.
 * Renders the exact Neo-Brutalist Swiss-grid + Yellow-bordered Obsidian slab +
 * Magenta pill badge + Tilted backing cards + Exploded 3D Chip artwork.
 */
export default function CelestialStageCanvas({
  eventState,
  serverOffsetMs = 0,
  previewOverride = null,
  mode = 'public',
  isPublicAndReady = true,
  compact = false,
  heroTitle = '',
  heroSubtitle = '',
  badgeLabel = '24H LIVE ARENA'
}) {
  const prefersReducedMotion = useReducedMotion();
  const [tickNow, setTickNow] = useState(() => Date.now());
  const [instantRoll, setInstantRoll] = useState(true);
  const prevFormattedRef = useRef('');

  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const authSnap = computeAuthoritativeRemainingMs(
    eventState,
    serverOffsetMs,
    tickNow,
    previewOverride
  );
  const { digits, formatted, totalSeconds } = formatClockDigits(authSnap.remainingMs);

  useEffect(() => {
    const prev = prevFormattedRef.current;
    if (!prev) {
      setInstantRoll(true);
    } else {
      const parseSec = (f) => {
        const parts = String(f).split(':').map(Number);
        return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : 0;
      };
      setInstantRoll(Math.abs(parseSec(prev) - totalSeconds) > 2);
    }
    prevFormattedRef.current = formatted;
  }, [formatted, totalSeconds]);

  const isRunning = authSnap.status === 'RUNNING';
  const isSprint = isRunning && authSnap.remainingMs > 0 && authSnap.remainingMs <= 3600 * 1000;

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-center bg-[#FBFBFB] text-[#111116] overflow-hidden py-8 sm:py-12">
      <ArenaNeoBrutalistBackdrop compact={compact} />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-3 sm:px-6 flex flex-col items-center justify-center gap-5 sm:gap-7">
        {/* Top Wordmark + Optional Live Subtitle */}
        <div className="flex flex-col items-center text-center gap-2">
          <VeltraxxWordmark compact={compact} />
          {heroTitle && (
            <h1 className="font-mono text-sm sm:text-xl font-black uppercase tracking-wider text-[#111116] mt-1">
              {heroTitle}
            </h1>
          )}
          {heroSubtitle && (
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#111116]/70">
              {heroSubtitle}
            </p>
          )}
        </div>

        {/* Main Layered Neo-Brutalist Clock Chassis */}
        <div className="relative w-full max-w-4xl mx-auto pt-4">
          {/* Left Tilted Violet + Yellow Striped Plates Behind Chassis */}
          {!compact && (
            <>
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-5 bottom-0 w-36 h-40 bg-[#7B2FFF] border-3 border-[#111116] rounded-3xl shadow-[5px_5px_0px_#111116] -rotate-[16deg] z-0"
              />
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute -left-7 top-6 w-40 h-44 bg-[#FFE500] border-3 border-[#111116] rounded-3xl shadow-[5px_5px_0px_#111116] -rotate-[12deg] z-0 items-start p-5"
              >
                <div className="flex gap-1.5">
                  <span className="w-1.5 h-5 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                  <span className="w-1.5 h-5 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                  <span className="w-1.5 h-5 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                </div>
              </div>
            </>
          )}

          {/* Right Tilted Hot-Pink Plate + 3D Exploded ASIC Chip */}
          {!compact && (
            <>
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -right-4 -top-4 w-44 h-44 bg-[#FF2E93] border-3 border-[#111116] rounded-3xl shadow-[5px_5px_0px_#111116] rotate-[16deg] z-0"
              />
              <img
                src="/images/chip-stack-exploded-transparent.webp"
                alt=""
                aria-hidden="true"
                className="hidden sm:block absolute -right-6 -top-16 md:-right-10 md:-top-20 w-32 md:w-44 h-auto object-contain z-30 drop-shadow-[0_14px_22px_rgba(17,17,22,0.35)] rotate-[8deg] pointer-events-none select-none"
              />
            </>
          )}

          {/* Center Capsule Badge Overlapping Top Border of Obsidian Slab */}
          <div className="relative z-30 flex justify-center -mb-5">
            <div className="inline-flex items-center gap-2 px-5 sm:px-7 py-2 rounded-full bg-[#FF2E93] text-white border-3 border-[#111116] shadow-[4px_4px_0px_#111116] font-mono text-xs sm:text-sm font-black uppercase tracking-wider">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>{badgeLabel}</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'public' && !isPublicAndReady ? (
              <motion.div
                key="public-standby-lock"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-20 bg-[#0D0D11] text-white rounded-[2rem] border-4 border-[#FFE500] shadow-[0_10px_0_#111116,0_20px_42px_rgba(17,17,22,0.22)] ring-2 ring-[#111116] px-6 py-12 sm:py-16 text-center flex flex-col items-center gap-4 overflow-hidden"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
                  <Lock className="w-7 h-7 text-[#111116]" />
                </div>
                <p className="font-mono text-sm sm:text-lg font-black uppercase tracking-widest text-[#FFE500]">
                  Stage Broadcast Standby
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="neo-brutalist-obsidian-clock"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-20 bg-[#0D0D11] text-white rounded-[1.85rem] sm:rounded-[2.2rem] border-4 border-[#FFE500] shadow-[0_10px_0_#111116,0_22px_48px_rgba(17,17,22,0.25)] ring-2 ring-[#111116] px-3 sm:px-8 pt-10 sm:pt-12 pb-6 sm:pb-9 overflow-hidden"
                aria-label={`Remaining Time ${formatted}`}
              >
                {/* Subtle Warm Pink/Violet Rim Highlight Matching Concept Card */}
                <div
                  aria-hidden="true"
                  className="absolute -right-12 -top-12 w-72 h-72 rounded-full bg-[#FF2E93]/18 blur-3xl pointer-events-none"
                />

                {/* 3 Frosted Translucent Square Tiles: HOURS | MINS | SECS */}
                <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-5 max-w-3xl mx-auto">
                  {/* HOURS */}
                  <div className="bg-white/[0.045] border border-white/10 rounded-2xl py-4 sm:py-6 px-2 flex flex-col items-center justify-center">
                    <div className="flex items-center justify-center">
                      <MechanicalDigitDrum
                        digit={digits[0]}
                        color={isSprint ? '#FF2E93' : '#00E5FF'}
                        label="Hours tens"
                        instant={instantRoll}
                        compact={compact}
                      />
                      <MechanicalDigitDrum
                        digit={digits[1]}
                        color={isSprint ? '#FF2E93' : '#00E5FF'}
                        label="Hours ones"
                        instant={instantRoll}
                        compact={compact}
                      />
                    </div>
                    <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white/75 mt-2 sm:mt-3">
                      HOURS
                    </span>
                  </div>

                  {/* MINS */}
                  <div className="bg-white/[0.045] border border-white/10 rounded-2xl py-4 sm:py-6 px-2 flex flex-col items-center justify-center">
                    <div className="flex items-center justify-center">
                      <MechanicalDigitDrum
                        digit={digits[2]}
                        color={isSprint ? '#FFE500' : '#B6FF00'}
                        label="Minutes tens"
                        instant={instantRoll}
                        compact={compact}
                      />
                      <MechanicalDigitDrum
                        digit={digits[3]}
                        color={isSprint ? '#FFE500' : '#B6FF00'}
                        label="Minutes ones"
                        instant={instantRoll}
                        compact={compact}
                      />
                    </div>
                    <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white/75 mt-2 sm:mt-3">
                      MINS
                    </span>
                  </div>

                  {/* SECS */}
                  <div className="bg-white/[0.045] border border-white/10 rounded-2xl py-4 sm:py-6 px-2 flex flex-col items-center justify-center">
                    <div className="flex items-center justify-center">
                      <MechanicalDigitDrum
                        digit={digits[4]}
                        color="#FF2E93"
                        label="Seconds tens"
                        instant={instantRoll}
                        compact={compact}
                      />
                      <MechanicalDigitDrum
                        digit={digits[5]}
                        color="#FF2E93"
                        label="Seconds ones"
                        instant={instantRoll}
                        compact={compact}
                      />
                    </div>
                    <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white/75 mt-2 sm:mt-3">
                      SECS
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
