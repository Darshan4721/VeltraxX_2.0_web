import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { Lock, Trophy, Zap } from 'lucide-react';
import veltraxxLogo from '../../assets/veltraxx-logo.png';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import { computeAuthoritativeRemainingMs, formatClockDigits } from '../../lib/arenaClock';
import './celestialArena.css';

/**
 * Multi-axis asynchronous GSAP air/water hover engine.
 * Each axis (Y float, X sway, rotational tilt) runs at an incommensurate duration
 * with negative phase offsets so elements glide continuously without repeating loops
 * or stalling at prefers-reduced-motion.
 */
function bindFloatingMotion(scopeEl, selector) {
  if (!scopeEl) return { pauseKeepPosition: () => {}, revert: () => {} };
  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ampScale = reduced ? 0.35 : 1;
  const durScale = reduced ? 1.75 : 1;
  const nodes = gsap.utils.toArray(selector, scopeEl);
  const tweens = [];

  const ctx = gsap.context(() => {
    nodes.forEach((el, idx) => {
      const dy = Number(el.dataset.fy ?? (idx % 2 === 0 ? 18 : -18)) * ampScale;
      const dx = Number(el.dataset.fx ?? (idx % 3 === 0 ? 11 : -11)) * ampScale;
      const drot = Number(el.dataset.frot ?? (idx % 2 === 0 ? 5 : -5)) * ampScale;
      const baseDur = Number(el.dataset.fdur ?? 2.8 + (idx % 4) * 0.42) * durScale;
      const phase = Number(el.dataset.fdelay ?? (idx * 0.71) % 3.1);

      tweens.push(
        gsap.fromTo(
          el,
          { y: -dy },
          { y: dy, duration: baseDur, delay: -phase, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
        )
      );
      tweens.push(
        gsap.fromTo(
          el,
          { x: -dx },
          { x: dx, duration: baseDur * 1.37, delay: -(phase * 1.3), repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }
        )
      );
      tweens.push(
        gsap.fromTo(
          el,
          { rotation: -drot },
          {
            rotation: drot,
            duration: baseDur * 1.63,
            delay: -(phase * 0.9),
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            force3D: true
          }
        )
      );
    });
  }, scopeEl);

  return {
    pauseKeepPosition: () => tweens.forEach((tw) => tw.kill()),
    revert: () => ctx.revert()
  };
}

/**
 * Shared Neo-Brutalist VELTRAXX 2.0 Backdrop Layer:
 * - Fine Swiss engineering grid paper background
 * - Bottom-left architectural VELTRAXX watermark
 * - Steady corner yellow framing rings (static architectural anchors)
 * - Smooth water/air floating Neo-Brutalist shapes on all red-circled elements
 */
export function ArenaNeoBrutalistBackdrop({ compact = false, variant = 'arena', suspended = false }) {
  const wrapRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    if (!wrapRef.current || compact) return undefined;

    if (suspended) {
      controllerRef.current?.pauseKeepPosition?.();
      return undefined;
    }

    const ctrl = bindFloatingMotion(wrapRef.current, '.vx-float-node');
    controllerRef.current = ctrl;
    return () => ctrl.revert();
  }, [compact, variant, suspended]);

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

      {/* Giant Muted Bottom Watermark */}
      {!compact && (
        <div className="vx-font-display absolute bottom-4 sm:bottom-5 left-2 sm:left-6 font-extrabold tracking-tighter text-[4.8rem] sm:text-[9.5rem] lg:text-[13.5rem] leading-none text-[#111116]/[0.05]">
          VELTRAXX
        </div>
      )}

      {/* Corner Yellow Rings (Steady architectural framing anchors) */}
      <div className="absolute -top-14 -left-14 w-36 h-36 sm:w-52 sm:h-52 rounded-full border-[12px] sm:border-[18px] border-[#FFE500]" />
      <div className="absolute -bottom-16 -right-14 w-40 h-40 sm:w-56 sm:h-56 rounded-full border-[12px] sm:border-[18px] border-[#FFE500]" />

      {/* Top-Left Tilted Lime Lightning Pill */}
      <div
        data-fy="20"
        data-fx="12"
        data-frot="5.5"
        data-fdur="2.7"
        data-fdelay="0.4"
        className="vx-float-node hidden sm:flex absolute top-[10%] left-[4%] md:left-[6.5%]"
      >
        <div className="w-28 sm:w-32 h-14 sm:h-16 bg-[#B6FF00] border-3 border-[#111116] rounded-2xl shadow-[5px_5px_0px_#111116] -rotate-[15deg] flex items-center justify-center">
          <Zap className="w-7 h-7 sm:w-8 sm:h-8 text-[#111116] fill-[#111116]" />
        </div>
      </div>

      {/* Upper-Right Pink Triangle */}
      <div
        data-fy="-18"
        data-fx="13"
        data-frot="7"
        data-fdur="2.5"
        data-fdelay="1.2"
        className="vx-float-node hidden sm:block absolute top-[5%] right-[20%] md:right-[24%]"
      >
        <svg width="42" height="42" viewBox="0 0 40 40" className="drop-shadow-[3px_3px_0px_#111116]">
          <polygon points="5,33 19,5 36,28" fill="#FF2E93" stroke="#111116" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Launch Variant Flanking Hardware & Striped Cards */}
      {!compact && variant === 'launch' && (
        <>
          <div
            data-fy="19"
            data-fx="11"
            data-frot="4"
            data-fdur="3.1"
            data-fdelay="0.8"
            data-converge-wing="left"
            className="vx-float-node hidden lg:block absolute top-[33%] left-[4%] xl:left-[7%] w-40 xl:w-48 h-48 xl:h-52"
          >
            <div className="absolute left-0 top-10 w-36 h-40 bg-[#7B2FFF] border-3 border-[#111116] rounded-3xl shadow-[5px_5px_0px_#111116] -rotate-[20deg]" />
            <div className="absolute left-3 top-0 w-40 h-44 bg-[#FFE500] border-3 border-[#111116] rounded-3xl shadow-[6px_6px_0px_#111116] -rotate-[11deg] p-5 flex items-start">
              <div className="flex gap-1.5">
                <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
              </div>
            </div>
          </div>

          <div
            data-fy="-20"
            data-fx="-12"
            data-frot="4.5"
            data-fdur="2.9"
            data-fdelay="1.6"
            data-converge-wing="right"
            className="vx-float-node hidden lg:block absolute top-[30%] right-[3.5%] xl:right-[6%] w-40 xl:w-48 h-40 xl:h-48"
          >
            <div className="absolute right-2 top-6 w-36 xl:w-44 h-36 xl:h-44 bg-[#FF2E93] border-3 border-[#111116] rounded-3xl shadow-[6px_6px_0px_#111116] rotate-[14deg]" />
            <img
              src="/images/hero-chip-transparent.webp"
              alt=""
              className="relative z-10 w-36 xl:w-44 h-auto object-contain drop-shadow-[0_14px_24px_rgba(17,17,22,0.34)] rotate-[6deg]"
            />
          </div>
        </>
      )}

      {/* Bottom-Left 3D Pink Triangle */}
      <div
        data-fy="21"
        data-fx="12"
        data-frot="-6"
        data-fdur="2.8"
        data-fdelay="2.1"
        className="vx-float-node absolute bottom-[9%] left-[3%] sm:left-[5%] md:left-[6.5%]"
      >
        <svg viewBox="0 0 116 112" className="w-16 h-16 sm:w-28 sm:h-28 drop-shadow-[5px_5px_0px_#111116]">
          <polygon points="10,12 104,54 36,98" fill="#FF2E93" stroke="#111116" strokeWidth="4.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Bottom-Left Diagonal Slashes & Pink Bar */}
      <div
        data-fy="13"
        data-fx="-13"
        data-frot="2.5"
        data-fdur="3.3"
        data-fdelay="1.4"
        className="vx-float-node hidden md:flex items-center gap-4 absolute bottom-[11.5%] left-[20%] md:left-[22%]"
      >
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="w-2.5 h-7 bg-[#111116] -skew-x-[24deg] rounded-xs" />
          ))}
        </div>
        <span className="w-20 h-1.5 bg-[#FF2E93] rounded-full" />
      </div>

      {/* Right Edge Cyan Code Pill */}
      <div
        data-fy="19"
        data-fx="-13"
        data-frot="-5.5"
        data-fdur="2.6"
        data-fdelay="0.7"
        className="vx-float-node hidden lg:block absolute top-[45%] right-[3%] xl:right-[4.5%]"
      >
        <div className="px-4.5 py-2.5 bg-[#00E5FF] border-3 border-[#111116] rounded-xl shadow-[5px_5px_0px_#111116] -rotate-[12deg] font-mono text-lg font-black text-[#111116]">
          &lt; &gt;
        </div>
      </div>

      {/* Right-Lower Bold Solar Yellow Lightning Bolt */}
      <div
        data-fy="-22"
        data-fx="11"
        data-frot="6"
        data-fdur="2.4"
        data-fdelay="1.9"
        className="vx-float-node hidden sm:block absolute bottom-[21%] right-[4.5%] md:right-[7%]"
      >
        <svg width="84" height="104" viewBox="0 0 80 100" className="drop-shadow-[5px_5px_0px_#111116]">
          <polygon
            points="44,4 10,54 36,54 24,96 70,42 42,42"
            fill="#FFE500"
            stroke="#111116"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Bottom-Right Lime Pill */}
      <div
        data-fy="17"
        data-fx="12"
        data-frot="-4.5"
        data-fdur="3.0"
        data-fdelay="2.5"
        className="vx-float-node hidden md:block absolute bottom-[8.5%] right-[21%] md:right-[23%]"
      >
        <div className="w-36 h-10 bg-[#B6FF00] border-3 border-[#111116] rounded-full shadow-[5px_5px_0px_#111116] -rotate-[17deg]" />
      </div>

      {/* Bottom-Right Three Pink Dots */}
      <div
        data-fy="14"
        data-fx="-10"
        data-frot="3"
        data-fdur="2.5"
        data-fdelay="0.5"
        className="vx-float-node hidden md:flex items-center gap-2.5 absolute bottom-[12.5%] right-[13%]"
      >
        <span className="w-3 h-3 rounded-full bg-[#FF2E93] border border-[#111116]" />
        <span className="w-3 h-3 rounded-full bg-[#FF2E93] border border-[#111116]" />
        <span className="w-3 h-3 rounded-full bg-[#FF2E93] border border-[#111116]" />
      </div>
    </div>
  );
}

/**
 * Official VELTRAXX Brand Header Lockup integrating larger website emblem + Syne Display wordmark + solar 2.0 badge.
 */
export function VeltraxxWordmark({ compact = false }) {
  return (
    <div className="inline-flex items-center justify-center flex-wrap gap-2 sm:gap-3.5 max-w-full select-none">
      <div
        className={`shrink-0 bg-white border-[#111116] flex items-center justify-center ${
          compact
            ? 'w-9 h-9 p-1 rounded-xl border-2 shadow-[2px_2px_0px_#111116]'
            : 'w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border-2 sm:border-3 shadow-[3px_3px_0px_#111116] sm:shadow-[4px_4px_0px_#111116]'
        }`}
      >
        <img src={veltraxxLogo} alt="VELTRAXX Logo" className="w-full h-full object-contain" />
      </div>
      <span
        className={`vx-font-display font-extrabold text-[#111116] leading-none ${
          compact ? 'text-xl sm:text-2xl' : 'text-[1.45rem] sm:text-4xl md:text-[3.1rem] lg:text-[3.5rem]'
        }`}
      >
        VELTRAXX
      </span>
      <span
        className={`inline-flex items-center gap-1 sm:gap-1.5 bg-[#FFE500] text-[#111116] font-mono font-black border-2 sm:border-3 border-[#111116] shadow-[3px_3px_0px_#111116] leading-none ${
          compact
            ? 'text-xs sm:text-sm px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl'
            : 'text-xs sm:text-xl md:text-2xl px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl'
        }`}
      >
        <span>2.0</span>
        <span className="w-1.5 h-1.5 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF2E93]" />
      </span>
    </div>
  );
}

/**
 * Shared 24H COUNTDOWN Visual Presentation Stage.
 * Renders the Neo-Brutalist Swiss-grid backdrop (or attaches cleanly to an external shared stage)
 * + Official Syne Wordmark & Larger Logo + Exposed Floating Plates + Chakra Petch 3D Mechanical Digits.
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
  badgeLabel = '24H COUNTDOWN',
  hideBackdrop = false,
  hideHeader = false,
  entranceMode = 'default'
}) {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef(null);
  const floatCtrlRef = useRef(null);
  const [tickNow, setTickNow] = useState(() => Date.now());
  const [instantRoll, setInstantRoll] = useState(true);
  const prevFormattedRef = useRef('');

  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (!stageRef.current || compact) return undefined;
    const scope = stageRef.current;

    if (entranceMode === 'converge-expand') {
      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const ctx = gsap.context(() => {
        const chassis = scope.querySelector('[data-stage-chassis]');
        const badge = scope.querySelector('[data-stage-badge]');
        const leftWings = gsap.utils.toArray('[data-chassis-wing="left"]', scope);
        const rightWings = gsap.utils.toArray('[data-chassis-wing="right"]', scope);

        if (reduced) {
          gsap.fromTo(chassis, { opacity: 0.4, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' });
          floatCtrlRef.current = bindFloatingMotion(scope, '.vx-chassis-float');
          return;
        }

        const tl = gsap.timeline({
          onComplete: () => {
            floatCtrlRef.current = bindFloatingMotion(scope, '.vx-chassis-float');
          }
        });

        tl.fromTo(
          chassis,
          { scaleX: 0.24, scaleY: 0.3, opacity: 0.55 },
          { scaleX: 1, scaleY: 1, opacity: 1, duration: 0.48, ease: 'back.out(1.28)', force3D: true }
        )
          .fromTo(
            leftWings,
            { x: 140, scale: 0.72, rotation: 10, opacity: 0.8 },
            { x: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.52, stagger: 0.06, ease: 'back.out(1.45)', force3D: true },
            0.05
          )
          .fromTo(
            rightWings,
            { x: -140, scale: 0.72, rotation: -10, opacity: 0.8 },
            { x: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.52, stagger: 0.06, ease: 'back.out(1.45)', force3D: true },
            0.05
          )
          .fromTo(
            badge,
            { y: -26, scale: 0.65, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.7)', force3D: true },
            0.18
          );
      }, scope);

      return () => {
        ctx.revert();
        floatCtrlRef.current?.revert?.();
      };
    }

    const ctrl = bindFloatingMotion(scope, '.vx-chassis-float');
    floatCtrlRef.current = ctrl;
    return () => ctrl.revert();
  }, [compact, entranceMode]);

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
    <div
      ref={stageRef}
      className={`relative w-full flex flex-col items-center justify-center ${
        hideBackdrop ? 'py-2 sm:py-4' : 'flex-1 bg-[#FBFBFB] text-[#111116] overflow-hidden py-8 sm:py-12'
      }`}
    >
      {!hideBackdrop && <ArenaNeoBrutalistBackdrop compact={compact} variant="arena" />}

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 flex flex-col items-center justify-center gap-6 sm:gap-9">
        {/* Top Wordmark + Optional Live Subtitle */}
        {!hideHeader && (
          <div className="flex flex-col items-center text-center gap-2">
            <VeltraxxWordmark compact={compact} />
            {heroTitle && (
              <h1 className="vx-font-display text-lg sm:text-2xl font-extrabold uppercase tracking-wider text-[#111116] mt-1">
                {heroTitle}
              </h1>
            )}
            {heroSubtitle && (
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#111116]/70">
                {heroSubtitle}
              </p>
            )}
          </div>
        )}

        {/* Main Layered Neo-Brutalist Clock Chassis */}
        <div className="relative w-full max-w-4xl mx-auto pt-6 sm:pt-10">
          {/* Left Tilted Violet + Yellow Striped Plates (Floating hover + converge wings) */}
          {!compact && (
            <>
              <div
                aria-hidden="true"
                data-chassis-wing="left"
                data-fy="15"
                data-fx="-9"
                data-frot="-3.5"
                data-fdur="3.2"
                data-fdelay="0.6"
                className="vx-chassis-float hidden sm:block absolute -left-8 md:-left-16 lg:-left-20 bottom-2 w-36 md:w-44 h-40 md:h-48 z-0"
              >
                <div className="w-full h-full bg-[#7B2FFF] border-3 border-[#111116] rounded-3xl shadow-[6px_6px_0px_#111116] -rotate-[19deg]" />
              </div>
              <div
                aria-hidden="true"
                data-chassis-wing="left"
                data-fy="-18"
                data-fx="10"
                data-frot="4"
                data-fdur="2.9"
                data-fdelay="1.8"
                className="vx-chassis-float hidden sm:block absolute -left-10 md:-left-20 lg:-left-24 top-8 w-40 md:w-48 h-44 md:h-52 z-0"
              >
                <div className="w-full h-full bg-[#FFE500] border-3 border-[#111116] rounded-3xl shadow-[6px_6px_0px_#111116] -rotate-[11deg] flex items-start p-5">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                    <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                    <span className="w-2 h-6 bg-[#111116] -skew-x-[20deg] rounded-xs" />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Right Tilted Hot-Pink Plate + Authentic 3D VELTRAXX Silicon Chip */}
          {!compact && (
            <>
              <div
                aria-hidden="true"
                data-chassis-wing="right"
                data-fy="16"
                data-fx="9"
                data-frot="-4"
                data-fdur="3.1"
                data-fdelay="1.1"
                className="vx-chassis-float hidden sm:block absolute -right-7 md:-right-[4.5rem] -top-1 md:-top-3 w-40 md:w-48 h-40 md:h-48 z-0"
              >
                <div className="w-full h-full bg-[#FF2E93] border-3 border-[#111116] rounded-3xl shadow-[6px_6px_0px_#111116] rotate-[15deg]" />
              </div>
              <div
                aria-hidden="true"
                data-chassis-wing="right"
                data-fy="-20"
                data-fx="-11"
                data-frot="4.5"
                data-fdur="2.8"
                data-fdelay="2.2"
                className="vx-chassis-float hidden sm:block absolute -right-8 -top-10 md:-right-[5.25rem] md:-top-[3.75rem] w-32 md:w-44 z-30 pointer-events-none select-none"
              >
                <img
                  src="/images/hero-chip-transparent.webp"
                  alt=""
                  className="w-full h-auto object-contain drop-shadow-[0_14px_24px_rgba(17,17,22,0.36)] rotate-[6deg]"
                />
              </div>
            </>
          )}

          {/* Center Capsule Badge Overlapping Top Border of Obsidian Slab */}
          <div data-stage-badge className="relative z-30 flex justify-center -mb-5">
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
              <div
                key="neo-brutalist-obsidian-clock"
                data-stage-chassis
                className="relative z-20 bg-[#0D0D11] text-white rounded-[1.85rem] sm:rounded-[2.2rem] border-4 border-[#FFE500] shadow-[0_10px_0_#111116,0_22px_48px_rgba(17,17,22,0.25)] ring-2 ring-[#111116] px-3 sm:px-8 pt-10 sm:pt-12 pb-6 sm:pb-9 overflow-hidden"
                aria-label={`Remaining Time ${formatted}`}
              >
                {/* Subtle Warm Pink Rim Accent Matching Poster Palette */}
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
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
