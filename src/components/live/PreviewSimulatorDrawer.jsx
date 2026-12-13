import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FastForward,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Rocket,
  Sliders,
  Snowflake,
  Square,
  Sun
} from 'lucide-react';
import { ARENA_DURATION_MS } from '../../lib/arenaClock';

const PHASE_OPTIONS = [
  { id: null, label: 'Auto IST' },
  { id: 'DAWN', label: 'Dawn' },
  { id: 'DAY', label: 'Day' },
  { id: 'DUSK', label: 'Dusk' },
  { id: 'NIGHT', label: 'Night' }
];

const SPEED_OPTIONS = [1, 60, 600, 3600];

/**
 * Strictly local Preview & Time-Acceleration Simulator.
 * Never mutates Supabase event_state, launch timestamps, or broadcasts.
 */
export default function PreviewSimulatorDrawer({
  onPreviewStateChange,
  onTriggerLaunchReplay,
  nightDimmed = false,
  onNightDimmedChange = null
}) {
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(false);
  const [simClockState, setSimClockState] = useState('RUNNING');
  const [phasePreset, setPhasePreset] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [freezeSky, setFreezeSky] = useState(false);
  const [anchorRemainingMs, setAnchorRemainingMs] = useState(ARENA_DURATION_MS);
  const [anchorRealMs, setAnchorRealMs] = useState(() => Date.now());
  const [anchorSolarUtcMs, setAnchorSolarUtcMs] = useState(() => Date.now());

  const rafTickRef = useRef(null);

  const computeCurrentSim = (realNowMs = Date.now()) => {
    const elapsedReal = Math.max(0, realNowMs - anchorRealMs);
    const simulatedUtcMs = freezeSky
      ? anchorSolarUtcMs
      : anchorSolarUtcMs + elapsedReal * speed;

    let remainingMs = anchorRemainingMs;
    let effectiveState = simClockState;
    if (simClockState === 'RUNNING') {
      remainingMs = Math.max(0, anchorRemainingMs - elapsedReal * speed);
      if (remainingMs <= 0) effectiveState = 'FINISHED';
    } else if (simClockState === 'STOPPED') {
      remainingMs = ARENA_DURATION_MS;
    } else if (simClockState === 'FINISHED') {
      remainingMs = 0;
    }
    return {
      active,
      clockState: effectiveState,
      remainingMs,
      simulatedUtcMs,
      phasePreset,
      speed,
      freezeSky
    };
  };

  useEffect(() => {
    if (!active) {
      onPreviewStateChange?.(null);
      if (rafTickRef.current) clearInterval(rafTickRef.current);
      return;
    }

    onPreviewStateChange?.(computeCurrentSim(Date.now()));
    const intervalMs = speed > 1 ? 120 : 1000;
    rafTickRef.current = setInterval(() => {
      onPreviewStateChange?.(computeCurrentSim(Date.now()));
    }, intervalMs);

    return () => {
      if (rafTickRef.current) clearInterval(rafTickRef.current);
    };
  }, [active, simClockState, phasePreset, speed, freezeSky, anchorRemainingMs, anchorRealMs, anchorSolarUtcMs]);

  const rebaseAnchor = (nextState, nextRemainingMs) => {
    const now = Date.now();
    const cur = computeCurrentSim(now);
    setAnchorRealMs(now);
    setAnchorSolarUtcMs(cur.simulatedUtcMs);
    setAnchorRemainingMs(nextRemainingMs !== undefined ? nextRemainingMs : cur.remainingMs);
    if (nextState) setSimClockState(nextState);
  };

  const applyPreset = (preset) => {
    const now = Date.now();
    const cur = computeCurrentSim(now);
    setActive(true);
    setAnchorRealMs(now);
    setAnchorSolarUtcMs(cur.simulatedUtcMs);

    if (preset === 'STANDBY') {
      setSimClockState('STOPPED');
      setAnchorRemainingMs(ARENA_DURATION_MS);
    } else if (preset === 'FULL_24H') {
      setSimClockState('RUNNING');
      setAnchorRemainingMs(ARENA_DURATION_MS);
    } else if (preset === 'FINAL_MINUTE') {
      setSimClockState('RUNNING');
      setAnchorRemainingMs(65 * 1000);
    } else if (preset === 'PAUSED') {
      setSimClockState('PAUSED');
      setAnchorRemainingMs(cur.remainingMs > 0 ? cur.remainingMs : 12 * 3600 * 1000);
    } else if (preset === 'COMPLETED') {
      setSimClockState('FINISHED');
      setAnchorRemainingMs(0);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 bg-[#F4F4F6] hover:bg-[#FFE500]/25 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 text-left">
          <Sliders className="w-4 h-4 text-[#111116] shrink-0" />
          <div>
            <div className="font-mono text-xs font-black uppercase text-[#111116]">
              Local Preview &amp; Simulation Panel
            </div>
            <div className="text-[11px] font-medium text-[#6B6B78]">
              Safely inspect launch animation, Dawn/Day/Dusk/Night sky, final minute, and x60–x3600 acceleration locally.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {active && (
            <span className="font-mono text-[10px] font-black px-2.5 py-1 rounded bg-[#FFE500] text-[#111116] border border-[#111116]">
              PREVIEW ACTIVE
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="p-5 sm:p-6 space-y-5 border-t-2 border-[#111116]/15">
          {active && (
            <div
              role="status"
              className="p-3 rounded-xl bg-[#FFE500] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black text-center uppercase tracking-wider"
            >
              PREVIEW MODE, NOT THE LIVE CLOCK
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (!active) {
                  setAnchorRealMs(Date.now());
                  setAnchorSolarUtcMs(Date.now());
                }
                setActive((v) => !v);
              }}
              className={`tactile-press px-4 py-2.5 rounded-xl font-mono text-xs font-black border-2 border-[#111116] cursor-pointer ${
                active ? 'bg-[#111116] text-[#FFE500]' : 'bg-[#FFE500] text-[#111116] shadow-[3px_3px_0px_0px_#111116]'
              }`}
            >
              {active ? 'EXIT PREVIEW MODE' : 'ENABLE LOCAL PREVIEW'}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {onNightDimmedChange && (
                <button
                  type="button"
                  onClick={() => onNightDimmedChange(!nightDimmed)}
                  aria-pressed={nightDimmed}
                  className={`tactile-press px-3 py-2 rounded-xl font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-1.5 cursor-pointer ${
                    nightDimmed ? 'bg-[#141827] text-[#00BCD1]' : 'bg-white text-[#111116]'
                  }`}
                >
                  {nightDimmed ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  <span>{nightDimmed ? 'Night Dim: ON' : 'Night Dim: OFF'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setActive(true);
                  setFreezeSky((v) => !v);
                }}
                aria-pressed={freezeSky}
                className={`tactile-press px-3 py-2 rounded-xl font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-1.5 cursor-pointer ${
                  freezeSky ? 'bg-[#00E5FF] text-[#111116]' : 'bg-white text-[#111116]'
                }`}
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>{freezeSky ? 'Sky Motion: FROZEN' : 'Freeze Sky'}</span>
              </button>

              {onTriggerLaunchReplay && (
                <button
                  type="button"
                  onClick={() => {
                    setActive(true);
                    setSimClockState('RUNNING');
                    setAnchorRemainingMs(ARENA_DURATION_MS);
                    setAnchorRealMs(Date.now());
                    onTriggerLaunchReplay();
                  }}
                  className="tactile-press px-3.5 py-2 rounded-xl bg-[#B6FF00] text-[#111116] font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Replay 3-2-1-GO</span>
                </button>
              )}
            </div>
          </div>

          {/* Solar Time-of-Day Phase Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-black uppercase text-[#6B6B78]">
                Sky Atmosphere Phase
              </div>
              <div className="flex flex-wrap gap-2">
                {PHASE_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setActive(true);
                      setPhasePreset(opt.id);
                    }}
                    className={`tactile-press px-3 py-1.5 rounded-lg font-mono text-xs font-black border-2 border-[#111116] cursor-pointer ${
                      phasePreset === opt.id && active
                        ? 'bg-[#111116] text-[#FFE500]'
                        : 'bg-[#FBFBFB] text-[#111116] hover:bg-[#FFE500]/30'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time Acceleration Controls */}
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-black uppercase text-[#6B6B78] flex items-center gap-1.5">
                <FastForward className="w-3.5 h-3.5" />
                <span>24-Hour Time Acceleration</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setActive(true);
                      rebaseAnchor(undefined, undefined);
                      setSpeed(sp);
                    }}
                    className={`tactile-press px-3 py-1.5 rounded-lg font-mono text-xs font-black border-2 border-[#111116] cursor-pointer ${
                      speed === sp && active
                        ? 'bg-[#00E5FF] text-[#111116]'
                        : 'bg-[#FBFBFB] text-[#111116] hover:bg-[#00E5FF]/25'
                    }`}
                  >
                    x{sp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clock State Presets */}
          <div className="space-y-2 pt-2 border-t border-[#111116]/10">
            <div className="font-mono text-[11px] font-black uppercase text-[#6B6B78]">
              Timer State Simulations
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset('STANDBY')}
                className="tactile-press px-3 py-2 rounded-xl bg-white border-2 border-[#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>24:00:00 Standby</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('FULL_24H')}
                className="tactile-press px-3 py-2 rounded-xl bg-[#B6FF00] border-2 border-[#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start 24H Run</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('FINAL_MINUTE')}
                className="tactile-press px-3 py-2 rounded-xl bg-[#FF2E93] text-white border-2 border-[#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Final Minute (00:01:05)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('PAUSED')}
                className="tactile-press px-3 py-2 rounded-xl bg-[#FFE500] border-2 border-[#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Paused State</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('COMPLETED')}
                className="tactile-press px-3 py-2 rounded-xl bg-[#111116] text-white border-2 border-[#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Completed (00:00:00)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
