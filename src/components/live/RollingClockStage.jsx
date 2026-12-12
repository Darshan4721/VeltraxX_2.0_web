import React, { useEffect, useRef, useState } from 'react';
import { Clock, Maximize2, Minimize2, Radio } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import SiliconHorizonBg from './SiliconHorizonBg';
import {
  computeAuthoritativeRemainingMs,
  formatClockDigits,
  getSiliconHorizonTheme
} from '../../lib/arenaClock';

function DigitPair({ digits, color, unitLabel, maxTens = 9, isNightDimmed, instant, rollDurationMs }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
        <MechanicalDigitDrum
          digit={digits[0]}
          color={color}
          maxDigit={maxTens}
          isNightDimmed={isNightDimmed}
          instant={instant}
          durationMs={rollDurationMs}
        />
        <MechanicalDigitDrum
          digit={digits[1]}
          color={color}
          maxDigit={9}
          isNightDimmed={isNightDimmed}
          instant={instant}
          durationMs={rollDurationMs}
        />
      </div>
      <span className="font-mono text-[9px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.22em] text-white/60 mt-1.5 sm:mt-2">
        {unitLabel}
      </span>
    </div>
  );
}

function ColonDivider({ isRunning }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center gap-2 sm:gap-3 px-0.5 sm:px-1.5 pb-5 sm:pb-6"
    >
      <span
        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-opacity duration-300 ${
          isRunning ? 'bg-white/80' : 'bg-white/40'
        }`}
      />
      <span
        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-opacity duration-300 ${
          isRunning ? 'bg-white/80' : 'bg-white/40'
        }`}
      />
    </div>
  );
}

/**
 * Shared Live Arena stage used identically in both Coordinator Controller (`mode="admin"`)
 * and Public Display (`mode="display"`). Isolates 1s aligned clock ticks internally and snaps
 * without an animation storm on initial load, tab refocus, or large server sync jumps.
 */
export default function RollingClockStage({
  mode = 'display',
  eventState = null,
  serverOffsetMs = 0,
  previewOverride = null,
  nightDimmed = false,
  isFullscreen = false,
  onToggleFullscreen = null,
  announcementText = '',
  backgroundSlot = null,
  renderBackground = null,
  launchOverlaySlot = null,
  freezeDecorative = false,
  children = null
}) {
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());
  const isFirstPaintRef = useRef(true);
  const forceInstantRef = useRef(true);
  const prevFormattedRef = useRef(null);
  const prevRemainingRef = useRef(null);
  const prevStatusRef = useRef(null);

  // Aligned second-boundary tick (plus smooth frame updates during accelerated preview)
  const previewSpeed = previewOverride?.active ? Number(previewOverride.speed || 1) : 1;

  useEffect(() => {
    let timerId = null;
    if (previewOverride?.active && previewSpeed > 1) {
      const intervalMs = previewSpeed >= 3600 ? 120 : previewSpeed >= 600 ? 150 : 200;
      timerId = setInterval(() => {
        setTickNowMs(Date.now());
      }, intervalMs);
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

  // Snap immediately without roll storm when tab returns from background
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
  const { digits, formatted } = formatClockDigits(authSnap.remainingMs);

  // Detect large jumps or mode switches -> snap cleanly instead of creating an animation storm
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
    prevFormattedRef.current = formatted;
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
      className="relative rounded-3xl border-3 border-[#111116] overflow-hidden shadow-[6px_6px_0px_0px_#FFE500] transition-colors duration-700"
      style={{
        background: `linear-gradient(180deg, ${theme.skyTop} 0%, ${theme.skyMid} 52%, ${theme.skyLow} 100%)`
      }}
    >
      {renderBackground ? renderBackground(theme) : (backgroundSlot || <SiliconHorizonBg theme={theme} freezeDecorative={freezeDecorative} />)}

      <div className="relative z-10 px-3 sm:px-6 md:px-10 py-6 sm:py-8 md:py-10 flex flex-col items-center gap-5 sm:gap-6">
        {/* Top Stage Bar */}
        <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 bg-[#0D0D11]/92 text-white px-3.5 sm:px-4 py-2.5 rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116]">
          <div className="flex items-center gap-2 font-mono text-[11px] sm:text-xs font-bold">
            <Clock className="w-4 h-4 text-[#FFE500] shrink-0" />
            <span>SIET COIMBATORE · 24H ONSITE ARENA</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline font-mono text-[10px] font-bold text-white/65 uppercase tracking-wider">
              {theme.phaseName} · {theme.istLabel}
            </span>
            <span className={`font-mono text-[10px] sm:text-xs font-black px-2.5 py-0.5 rounded border border-[#111116] uppercase tracking-wider ${statusBadgeClass}`}>
              {statusLabel}
            </span>
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen projector mode' : 'Enter fullscreen projector mode'}
                className="tactile-press w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Obsidian Countdown Frame */}
        <div className="w-full max-w-4xl bg-[#0D0D11] text-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 md:p-8 border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-10 -right-10 w-44 h-44 rounded-full blur-3xl pointer-events-none transition-opacity duration-500"
            style={{
              backgroundColor: '#FF2E93',
              opacity: theme.isDark ? 0.08 : 0.16
            }}
          />

          <div className="flex items-center justify-between gap-2 pb-3 mb-4 sm:mb-6 border-b border-white/10 relative z-10 font-mono text-[10px] sm:text-xs">
            <span className="text-white/80 font-bold uppercase tracking-wider flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isRunning ? 'bg-[#B6FF00]' : isPaused ? 'bg-[#FFE500]' : 'bg-[#00E5FF]'
                }`}
              />
              <span>{mode === 'admin' ? 'CONTROLLER STAGE PREVIEW' : 'OFFICIAL COUNTDOWN TIMER'}</span>
            </span>
            <span className="text-white/55 font-bold tabular-nums">
              {authSnap.progressPct.toFixed(1)}% ELAPSED
            </span>
          </div>

          {/* 6-Digit Single Horizontal Row (aria-live="off" avoids announcing every second) */}
          <div
            role="timer"
            aria-live="off"
            aria-label="24-hour competition countdown"
            className="flex items-center justify-center gap-1 sm:gap-2.5 md:gap-4 relative z-10"
          >
            <DigitPair
              digits={[digits[0], digits[1]]}
              color={theme.hoursColor}
              unitLabel="Hours"
              maxTens={2}
              isNightDimmed={theme.isDark}
              instant={shouldSnapInstant}
              rollDurationMs={rollDurationMs}
            />
            <ColonDivider isRunning={isRunning} />
            <DigitPair
              digits={[digits[2], digits[3]]}
              color={theme.minutesColor}
              unitLabel="Mins"
              maxTens={5}
              isNightDimmed={theme.isDark}
              instant={shouldSnapInstant}
              rollDurationMs={rollDurationMs}
            />
            <ColonDivider isRunning={isRunning} />
            <DigitPair
              digits={[digits[4], digits[5]]}
              color={theme.secondsColor}
              unitLabel="Secs"
              maxTens={5}
              isNightDimmed={theme.isDark}
              instant={shouldSnapInstant}
              rollDurationMs={rollDurationMs}
            />
          </div>

          {/* Thin 24H Progress Bar */}
          <div className="mt-5 sm:mt-7 pt-4 border-t border-white/10 relative z-10">
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${Math.max(0, Math.min(100, authSnap.progressPct))}%`,
                  background: `linear-gradient(90deg, ${theme.hoursColor}, ${theme.minutesColor}, ${theme.secondsColor})`
                }}
              />
            </div>
          </div>

          {launchOverlaySlot}
        </div>

        {children}

        {announcementText ? (
          <div className="w-full max-w-4xl bg-[#0D0D11]/92 text-white px-4 py-2.5 rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#00E5FF] font-mono text-xs flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#00E5FF] shrink-0" />
            <span className="text-[#FFE500] font-black shrink-0">DISPATCH:</span>
            <span className="truncate text-white/90 font-medium">{announcementText}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
