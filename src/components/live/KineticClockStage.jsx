import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Radio } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import SiliconWaferAtlasBg from './SiliconWaferAtlasBg';
import {
  computeAuthoritativeRemainingMs,
  formatClockDigits,
  getSiliconHorizonTheme
} from '../../lib/arenaClock';

function DigitPair({ digits, color, shadowColor, unitLabel, maxTens = 9, isNightDimmed, instant, rollDurationMs }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3">
        <MechanicalDigitDrum
          digit={digits[0]}
          color={color}
          shadowColor={shadowColor}
          maxDigit={maxTens}
          isNightDimmed={isNightDimmed}
          instant={instant}
          durationMs={rollDurationMs}
        />
        <MechanicalDigitDrum
          digit={digits[1]}
          color={color}
          shadowColor={shadowColor}
          maxDigit={9}
          isNightDimmed={isNightDimmed}
          instant={instant}
          durationMs={rollDurationMs}
        />
      </div>
      <span
        className={`mt-2 sm:mt-3 px-2.5 py-0.5 rounded-md font-mono text-[9px] sm:text-xs font-black uppercase tracking-[0.2em] border-2 border-[#111116] ${
          isNightDimmed ? 'bg-[#111116] text-white/85' : 'bg-white text-[#111116]'
        }`}
      >
        {unitLabel}
      </span>
    </div>
  );
}

function ColonDivider({ isRunning, isDark }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center gap-2.5 sm:gap-4 px-0.5 sm:px-2 pb-6 sm:pb-8"
    >
      <span
        className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full border-2 border-[#111116] transition-transform duration-300 ${
          isRunning ? 'bg-[#FFE500] scale-110' : isDark ? 'bg-white/40' : 'bg-[#111116]/40'
        }`}
      />
      <span
        className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full border-2 border-[#111116] transition-transform duration-300 ${
          isRunning ? 'bg-[#FFE500] scale-110' : isDark ? 'bg-white/40' : 'bg-[#111116]/40'
        }`}
      />
    </div>
  );
}

/**
 * Full-bleed Kinetic Silicon Stage:
 * Floating 3D mechanical drum pairs directly over the living IST SiliconWaferAtlasBg,
 * with zero opaque outer box hiding the environment.
 */
export default function KineticClockStage({
  eventState = null,
  serverOffsetMs = 0,
  previewOverride = null,
  nightDimmed = false,
  isFullscreen = false,
  onToggleFullscreen = null,
  announcementText = '',
  freezeDecorative = false,
  hideDigits = false,
  centerSlot = null,
  fullViewport = false,
  children = null
}) {
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());
  const isFirstPaintRef = useRef(true);
  const forceInstantRef = useRef(true);
  const prevRemainingRef = useRef(null);
  const prevStatusRef = useRef(null);

  const previewSpeed = previewOverride?.active ? Number(previewOverride.speed || 1) : 1;

  useEffect(() => {
    let timerId = null;
    if (previewOverride?.active && previewSpeed > 1) {
      const intervalMs = previewSpeed >= 3600 ? 120 : previewSpeed >= 600 ? 150 : 200;
      timerId = setInterval(() => setTickNowMs(Date.now()), intervalMs);
      return () => clearInterval(timerId);
    }

    const scheduleNextTick = () => {
      const now = Date.now();
      const delay = 1000 - (now % 1000) + 12;
      timerId = setTimeout(() => {
        setTickNowMs(Date.now());
        scheduleNextTick();
      }, delay);
    };
    scheduleNextTick();
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [previewOverride?.active, previewSpeed]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        forceInstantRef.current = true;
        setTickNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const authSnap = computeAuthoritativeRemainingMs(
    eventState,
    serverOffsetMs,
    tickNowMs,
    previewOverride
  );
  const { digits } = formatClockDigits(authSnap.remainingMs);

  const deltaRemaining = prevRemainingRef.current !== null
    ? Math.abs(authSnap.remainingMs - prevRemainingRef.current)
    : 0;
  const statusChanged = prevStatusRef.current !== null && prevStatusRef.current !== authSnap.status;
  const isAccelerated = Boolean(previewOverride?.active && previewSpeed > 1);
  const shouldSnapInstant =
    isFirstPaintRef.current ||
    forceInstantRef.current ||
    statusChanged ||
    (!isAccelerated && deltaRemaining > 2600);

  const rollDurationMs = isAccelerated
    ? (previewSpeed >= 3600 ? 140 : previewSpeed >= 600 ? 180 : 260)
    : 400;

  useEffect(() => {
    isFirstPaintRef.current = false;
    forceInstantRef.current = false;
    prevRemainingRef.current = authSnap.remainingMs;
    prevStatusRef.current = authSnap.status;
  });

  const solarUtcMs = previewOverride?.active && previewOverride?.simulatedUtcMs
    ? previewOverride.simulatedUtcMs
    : tickNowMs + serverOffsetMs;

  const theme = getSiliconHorizonTheme(solarUtcMs, {
    phasePreset: previewOverride?.active ? previewOverride.phasePreset : null,
    nightDimmed
  });

  const isRunning = authSnap.status === 'RUNNING';
  const isPaused = authSnap.status === 'PAUSED';
  const isFinished = authSnap.status === 'FINISHED';

  const statusBadgeClass = isRunning
    ? 'bg-[#B6FF00] text-[#111116]'
    : isPaused
      ? 'bg-[#FFE500] text-[#111116]'
      : isFinished
        ? 'bg-[#00E5FF] text-[#111116]'
        : 'bg-[#FFE500] text-[#111116]';

  const statusLabel = isRunning
    ? '24H BUILD ACTIVE'
    : isPaused
      ? 'PAUSED'
      : isFinished
        ? 'BUILD COMPLETE'
        : 'STANDBY';

  return (
    <section
      aria-label="VELTRAXX 2.0 24-Hour Arena Clock Stage"
      data-clock-status={authSnap.status}
      data-solar-phase={theme.phaseName}
      className={`relative overflow-hidden flex flex-col justify-between transition-colors duration-700 ${
        fullViewport
          ? 'min-h-screen w-full px-3 sm:px-8 py-6 sm:py-8'
          : 'rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] px-3 sm:px-8 py-6 sm:py-10 min-h-[440px] sm:min-h-[520px]'
      }`}
    >
      <SiliconWaferAtlasBg theme={theme} freezeDecorative={freezeDecorative} />

      {/* Minimal Floating Status Pill Bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 bg-[#111116] text-white px-3.5 py-1.5 rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#FFE500] font-mono text-[11px] sm:text-xs font-black">
          <span
            className={`w-2 h-2 rounded-full ${
              isRunning ? 'bg-[#B6FF00] animate-pulse' : isPaused ? 'bg-[#FFE500]' : 'bg-[#00E5FF]'
            }`}
          />
          <span>VELTRAXX 2.0 · {theme.phaseName} · {theme.istLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-[10px] sm:text-xs font-black px-3 py-1.5 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] uppercase tracking-wider ${statusBadgeClass}`}
          >
            {statusLabel}
          </span>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen projector mode' : 'Enter fullscreen projector mode'}
              className="tactile-press w-9 h-9 rounded-xl bg-white hover:bg-[#FFE500] text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] flex items-center justify-center cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Center Hero Composition: Floating 6-Digit Mechanical Drums OR Ceremony Slot */}
      <div className="relative z-10 my-auto py-8 sm:py-12 flex flex-col items-center justify-center gap-6">
        {centerSlot ? (
          centerSlot
        ) : !hideDigits ? (
          <>
            <div
              role="timer"
              aria-live="off"
              aria-label="24-hour competition countdown"
              className="flex items-center justify-center gap-1 sm:gap-3 md:gap-4"
            >
              <DigitPair
                digits={[digits[0], digits[1]]}
                color={theme.hoursColor}
                shadowColor="#00E5FF"
                unitLabel="Hours"
                maxTens={2}
                isNightDimmed={theme.isDark}
                instant={shouldSnapInstant}
                rollDurationMs={rollDurationMs}
              />
              <ColonDivider isRunning={isRunning} isDark={theme.isDark} />
              <DigitPair
                digits={[digits[2], digits[3]]}
                color={theme.minutesColor}
                shadowColor="#B6FF00"
                unitLabel="Mins"
                maxTens={5}
                isNightDimmed={theme.isDark}
                instant={shouldSnapInstant}
                rollDurationMs={rollDurationMs}
              />
              <ColonDivider isRunning={isRunning} isDark={theme.isDark} />
              <DigitPair
                digits={[digits[4], digits[5]]}
                color={theme.secondsColor}
                shadowColor="#FF2E93"
                unitLabel="Secs"
                maxTens={5}
                isNightDimmed={theme.isDark}
                instant={shouldSnapInstant}
                rollDurationMs={rollDurationMs}
              />
            </div>

            {/* Crisp 24H Progress Bar Pill */}
            <div className="w-full max-w-2xl px-2">
              <div className="h-3 w-full rounded-full bg-[#111116] p-0.5 border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116]">
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{
                    width: `${Math.max(0, Math.min(100, authSnap.progressPct))}%`,
                    background: `linear-gradient(90deg, ${theme.hoursColor}, ${theme.minutesColor}, ${theme.secondsColor})`
                  }}
                />
              </div>
            </div>
          </>
        ) : null}

        {children}
      </div>

      {/* Bottom Dispatch Ticker */}
      <div className="relative z-10 w-full max-w-4xl mx-auto">
        {announcementText ? (
          <div className="bg-[#111116] text-white px-4 py-2.5 rounded-xl border-2 border-[#111116] shadow-[4px_4px_0px_0px_#00E5FF] font-mono text-xs flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#00E5FF] shrink-0" />
            <span className="text-[#FFE500] font-black shrink-0">DISPATCH:</span>
            <span className="truncate text-white/95 font-medium">{announcementText}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
