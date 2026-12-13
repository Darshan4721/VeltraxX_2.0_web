import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { Lock, Radio, Rocket } from 'lucide-react';
import {
  computeAuthoritativeRemainingMs,
  computeCelestialStageState,
  formatClockDigits
} from '../../lib/arenaClock';
import './celestialArena.css';

const CANOPY_STARS = (() => {
  const list = [];
  const durations = ['11.3s', '13.1s', '14.9s', '16.7s', '18.1s', '19.9s'];
  for (let i = 0; i < 180; i += 1) {
    const top = (((Math.sin(i * 997) * 10000) % 94) + 94) % 94;
    const left = (((Math.cos(i * 733) * 10000) % 98) + 98) % 98;
    const size = 1 + (((i * 13) % 18) / 10);
    const variant = i % 5 === 0 ? 'cyan' : i % 4 === 0 ? 'warm' : i % 9 === 0 ? 'pink' : 'white';
    list.push({
      id: `canopy-${i}`,
      top: `${top.toFixed(2)}%`,
      left: `${left.toFixed(2)}%`,
      size: `${size.toFixed(1)}px`,
      duration: durations[i % durations.length],
      delay: `${(((i * 17) % 150) / 10).toFixed(1)}s`,
      variant,
      minOp: (0.06 + (i % 3) * 0.05).toFixed(2),
      maxOp: (0.65 + (i % 4) * 0.08).toFixed(2)
    });
  }
  return list;
})();

const GLASS_STARS = (() => {
  const list = [];
  const durations = ['9.7s', '12.3s', '15.1s', '17.9s'];
  for (let i = 0; i < 45; i += 1) {
    const top = ((((Math.sin(i * 389) * 10000) % 85) + 85) % 85) + 6;
    const left = ((((Math.cos(i * 491) * 10000) % 90) + 90) % 90) + 5;
    const size = 1.2 + (((i * 7) % 18) / 10);
    const variant = i % 3 === 0 ? 'cyan' : i % 4 === 0 ? 'warm' : 'white';
    list.push({
      id: `glass-${i}`,
      top: `${top.toFixed(2)}%`,
      left: `${left.toFixed(2)}%`,
      size: `${size.toFixed(1)}px`,
      duration: durations[i % durations.length],
      delay: `${(((i * 11) % 100) / 10).toFixed(1)}s`,
      variant,
      minOp: '0.15',
      maxOp: '0.86'
    });
  }
  return list;
})();

const DAYLIGHT_CLOUDS = [
  { id: 1, top: '9%', left: '4%', width: '360px', height: '86px', driftTime: '52s' },
  { id: 2, top: '20%', left: '38%', width: '460px', height: '104px', driftTime: '64s' },
  { id: 3, top: '7%', left: '70%', width: '340px', height: '78px', driftTime: '46s' }
];

/**
 * Fullscreen 3 -> 2 -> 1 -> VELTRAXX IS OFFICIALLY LIVE ignition burst overlay.
 */
export function IgnitionSequenceOverlay({ step }) {
  if (!step) return null;
  return (
    <div className="vx-ignition-overlay" role="status" aria-live="assertive">
      {typeof step === 'number' && (
        <div key={step} className="vx-ignition-number">
          0{step}
        </div>
      )}
      {step === 'LIVE' && (
        <div className="vx-ignition-live">
          VELTRAXX IS OFFICIALLY LIVE 🚀
        </div>
      )}
    </div>
  );
}

export default function CelestialStageCanvas({
  eventState,
  serverOffsetMs = 0,
  previewOverride = null,
  mode = 'public',
  isPublicAndReady = true,
  ignitionStep = null,
  showStandbyLaunchButton = false,
  standbyButtonLabel = "TOUCH TO LAUNCH VELTRAXX 2.0",
  standbyButtonSub = 'START 24-HOUR HACKATHON',
  onStandbyLaunchClick,
  busyLaunch = false,
  nightDimmed = false,
  showOrbitTrack = false,
  announcementText = ''
}) {
  const prefersReducedMotion = useReducedMotion();
  const stageRootRef = useRef(null);
  const celestialLayerRef = useRef(null);
  const gradientId = useMemo(() => `vxGodRay_${mode}`, [mode]);

  // 1-second local countdown tick anchored to server offset
  const [tickNow, setTickNow] = useState(() => Date.now());
  // 30-second atmospheric circadian tick
  const [celestialTick, setCelestialTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setCelestialTick((v) => v + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const authSnap = computeAuthoritativeRemainingMs(
    eventState,
    serverOffsetMs,
    tickNow,
    previewOverride
  );
  const { hh, mm, ss } = formatClockDigits(authSnap.remainingMs);
  const isRunning = authSnap.status === 'RUNNING' && !ignitionStep;
  const celestialAwake =
    authSnap.status === 'RUNNING' && !ignitionStep && (mode === 'stage' || isPublicAndReady);

  const utcNow = useMemo(() => {
    const previewIst = previewOverride?.active ? previewOverride?.phasePreset : null;
    if (previewIst === 'DAWN') return Date.UTC(2026, 11, 15, 0, 55, 0);
    if (previewIst === 'DAY') return Date.UTC(2026, 11, 15, 7, 0, 0);
    if (previewIst === 'DUSK') return Date.UTC(2026, 11, 15, 12, 30, 0);
    if (previewIst === 'NIGHT') return Date.UTC(2026, 11, 15, 17, 30, 0);
    return Date.now() + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0);
  }, [celestialTick, previewOverride?.active, previewOverride?.phasePreset, serverOffsetMs]);

  const celestial = useMemo(
    () =>
      computeCelestialStageState(utcNow, {
        remainingMs: authSnap.remainingMs,
        isRunning,
        forceNight: nightDimmed
      }),
    [utcNow, authSnap.remainingMs, isRunning, nightDimmed]
  );

  // Scoped GSAP awakening choreography for celestial sky layer
  useEffect(() => {
    if (!stageRootRef.current || !celestialLayerRef.current) return;
    const mmGsap = gsap.matchMedia();
    mmGsap.add(
      { reduceMotion: '(prefers-reduced-motion: reduce)' },
      (ctx) => {
        const { reduceMotion } = ctx.conditions;
        if (celestialAwake) {
          gsap.to(celestialLayerRef.current, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: reduceMotion ? 0 : 2.6,
            ease: 'power3.out',
            overwrite: 'auto'
          });
        } else {
          gsap.to(celestialLayerRef.current, {
            autoAlpha: mode === 'public' && isPublicAndReady ? 0.55 : 0,
            y: reduceMotion ? 0 : 18,
            scale: 0.97,
            duration: reduceMotion ? 0 : 0.45,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        }
      },
      stageRootRef
    );
    return () => mmGsap.revert();
  }, [celestialAwake, mode, isPublicAndReady]);

  const resolvedAnnouncement = String(
    announcementText || eventState?.live_announcement_text || ''
  ).trim();

  return (
    <div ref={stageRootRef} className="relative w-full flex-1 flex flex-col items-center justify-center">
      {/* Dynamic Atmospheric Sky + Subtle Swiss Grid */}
      <div
        className="vx-arena-overlay"
        style={{ '--vx-sky-gradient': celestial.skyAmbientGradient }}
      />
      <div className="vx-arena-grid-veil" />

      {/* Daylight Drifting Clouds */}
      <div className="vx-clouds-layer" style={{ opacity: celestial.cloudOpacity }}>
        {DAYLIGHT_CLOUDS.map((c) => (
          <div
            key={c.id}
            className="vx-cloud"
            style={{
              top: c.top,
              left: c.left,
              width: c.width,
              height: c.height,
              '--drift-time': c.driftTime
            }}
          />
        ))}
      </div>

      {/* Morning Vapor Layer */}
      <div
        className="vx-mist-layer"
        style={{ opacity: celestial.isSolarDominant && !celestial.isGoldenHour ? 0.35 : 0 }}
      >
        <div className="vx-mist-wave" />
      </div>

      {/* Fiber-Optic Starlight Canopy */}
      <div className="vx-stars-layer" style={{ opacity: celestial.starlightOpacity }}>
        {CANOPY_STARS.map((star) => (
          <div
            key={star.id}
            className={`vx-star ${star.variant}`}
            style={{
              top: star.top,
              left: star.left,
              width: star.size,
              height: star.size,
              '--duration': star.duration,
              '--delay': star.delay,
              '--min-opacity': star.minOp,
              '--max-opacity': star.maxOp
            }}
          />
        ))}
      </div>

      {/* Center Stage Viewport */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 flex flex-col items-center justify-center gap-6">
        {/* Celestial System Layer: Sun, Moon, Orbital Ellipse, God-Ray Field */}
        <div ref={celestialLayerRef} className="vx-celestial-layer opacity-0">
          {showOrbitTrack && (
            <svg className="vx-god-rays" viewBox="0 0 1280 520" fill="none" style={{ filter: 'none' }}>
              <ellipse
                cx="640"
                cy="310"
                rx="580"
                ry="260"
                stroke={celestial.isSolarDominant ? 'rgba(255, 229, 0, 0.14)' : 'rgba(0, 229, 255, 0.14)'}
                strokeWidth="1.5"
                strokeDasharray="4 8"
              />
            </svg>
          )}

          <svg
            className="vx-god-rays"
            viewBox="0 0 1280 520"
            fill="none"
            style={{ opacity: celestial.godRayOpacity }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={celestial.godRayColor} stopOpacity="0.82" />
                <stop offset="60%" stopColor={celestial.godRayColor} stopOpacity="0.24" />
                <stop offset="100%" stopColor={celestial.godRayColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={celestial.godRayPath} fill={`url(#${gradientId})`} />
          </svg>

          <div
            className="vx-celestial-body"
            style={{ left: celestial.sunX, top: celestial.sunY, opacity: celestial.sunOpacity }}
          >
            <div className="vx-sun-sphere" title="Solar Position" />
          </div>

          <div
            className="vx-celestial-body"
            style={{ left: celestial.moonX, top: celestial.moonY, opacity: celestial.moonOpacity }}
          >
            <div className="vx-moon-sphere" title="Lunar Position" />
          </div>
        </div>

        {/* Interactive Stage State Switch with AnimatePresence mode="wait" */}
        <AnimatePresence mode="wait">
          {showStandbyLaunchButton ? (
            <motion.div
              key="stage-standby-launch"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 16 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-6 py-8"
            >
              <div className="vx-launch-dome-wrap">
                <div className="vx-launch-sonar" />
                <button
                  type="button"
                  onClick={onStandbyLaunchClick}
                  disabled={busyLaunch}
                  className="vx-launch-dome-btn"
                  title="Touch to Launch VELTRAXX 2.0 Arena Clock"
                >
                  <Rocket className="w-9 h-9 text-white drop-shadow" />
                  <span className="text-base sm:text-lg font-black uppercase tracking-wider text-white px-4 leading-tight">
                    {standbyButtonLabel}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
                    {standbyButtonSub}
                  </span>
                </button>
              </div>
            </motion.div>
          ) : mode === 'public' && !isPublicAndReady ? (
            <motion.div
              key="public-standby-lock"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-3xl"
            >
              <div className="vx-clock-bezel">
                <div className="vx-clock-core text-center flex flex-col items-center gap-5">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE500]/15 border border-[#FFE500]/45 font-mono text-xs font-black uppercase tracking-widest text-[#FFE500]">
                    <span className="w-2 h-2 rounded-full bg-[#FFE500] animate-pulse" />
                    <span>BROADCAST STANDBY · STAGE LOCKED</span>
                  </div>

                  <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                    VELTRAXX 2.0 ARENA
                  </h2>

                  <p className="text-sm sm:text-base text-white/70 max-w-xl leading-relaxed">
                    The 24-Hour Live Hackathon Arena countdown is currently locked backstage. The live stage clock will broadcast here upon official inauguration.
                  </p>

                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#00E5FF]/40 flex items-center justify-center bg-white/5">
                    <Lock className="w-7 h-7 text-[#00E5FF]" />
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="live-obsidian-clock"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex flex-col items-center gap-5"
            >
              <div
                className={`vx-clock-bezel ${celestial.isSprint ? 'is-sprint' : ''}`}
                style={{ boxShadow: celestial.shadowStyle }}
              >
                <div className="vx-clock-core">
                  {/* Embedded Starlight Nodes Inside the Clock Chamber */}
                  <div className="vx-stars-layer" style={{ opacity: celestial.starlightOpacity }}>
                    {GLASS_STARS.map((star) => (
                      <div
                        key={star.id}
                        className={`vx-star ${star.variant}`}
                        style={{
                          top: star.top,
                          left: star.left,
                          width: star.size,
                          height: star.size,
                          '--duration': star.duration,
                          '--delay': star.delay,
                          '--min-opacity': star.minOp,
                          '--max-opacity': star.maxOp
                        }}
                      />
                    ))}
                  </div>

                  {/* Ray-Traced VELTRAXX Tabular Numerals */}
                  <div
                    className="vx-clock-digits-row"
                    aria-label={`Remaining Hackathon Time ${hh} hours ${mm} minutes ${ss} seconds`}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className="vx-digit-number"
                        style={{
                          backgroundImage: celestial.units.hours.backgroundImage,
                          filter: celestial.units.hours.filter
                        }}
                      >
                        {hh}
                      </div>
                      <div className="vx-digit-label">HOURS</div>
                    </div>

                    <div
                      className="vx-digit-sep"
                      aria-hidden="true"
                      style={{
                        backgroundImage: celestial.units.sep1.backgroundImage,
                        filter: celestial.units.sep1.filter
                      }}
                    >
                      :
                    </div>

                    <div className="flex flex-col items-center">
                      <div
                        className="vx-digit-number"
                        style={{
                          backgroundImage: celestial.units.minutes.backgroundImage,
                          filter: celestial.units.minutes.filter
                        }}
                      >
                        {mm}
                      </div>
                      <div className="vx-digit-label">MINUTES</div>
                    </div>

                    <div
                      className="vx-digit-sep"
                      aria-hidden="true"
                      style={{
                        backgroundImage: celestial.units.sep2.backgroundImage,
                        filter: celestial.units.sep2.filter
                      }}
                    >
                      :
                    </div>

                    <div className="flex flex-col items-center">
                      <div
                        className="vx-digit-number"
                        style={{
                          backgroundImage: celestial.units.seconds.backgroundImage,
                          filter: celestial.units.seconds.filter
                        }}
                      >
                        {ss}
                      </div>
                      <div className="vx-digit-label">SECONDS</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Approved Live Dispatch Strip */}
              {resolvedAnnouncement && (
                <div className="w-full max-w-4xl bg-[#111116]/95 border-2 border-[#B6FF00] rounded-2xl px-5 py-3 shadow-[4px_4px_0px_#111116] flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-[#B6FF00] text-[#111116] font-mono text-[10px] font-black uppercase tracking-wider shrink-0 inline-flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>DISPATCH</span>
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-white/90 leading-snug">
                    {resolvedAnnouncement}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
