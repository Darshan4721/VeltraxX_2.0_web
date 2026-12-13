import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Clock,
  Crown,
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  Rocket,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Zap
} from 'lucide-react';
import CelestialStageCanvas, { IgnitionSequenceOverlay } from './CelestialStageCanvas';
import PreviewSimulatorDrawer from './PreviewSimulatorDrawer';
import { adminClockCommand, adminStartClockPreset, getFreshCoordinatorToken } from '../../lib/api';
import { ARENA_DURATION_MS, computeAuthoritativeRemainingMs, formatClockDigits } from '../../lib/arenaClock';

const QUICK_PRESETS = [
  { seconds: 600, value: '10', unit: 'MINUTES', tag: 'Testing / Sprint', gold: false },
  { seconds: 900, value: '15', unit: 'MINUTES', tag: 'Pitch / Checkpoint', gold: false },
  { seconds: 1200, value: '20', unit: 'MINUTES', tag: 'Sprint Block', gold: false },
  { seconds: 3600, value: '1', unit: 'HOUR', tag: 'Phase Sprint', gold: false },
  { seconds: 86400, value: '24', unit: 'HOURS', tag: 'Official Hackathon', gold: true }
];

const ADJUST_STEPS = [
  { minutes: -15, label: '-15m', positive: false },
  { minutes: -5, label: '-5m', positive: false },
  { minutes: -1, label: '-1m', positive: false },
  { minutes: 1, label: '+1m', positive: true },
  { minutes: 5, label: '+5m', positive: true },
  { minutes: 15, label: '+15m', positive: true },
  { minutes: 60, label: '+1 Hour', positive: true }
];

/**
 * Unified 2-Tab Admin Clock Workspace (recreating hackathon_web Stage View + Backstage Timer Control
 * inside VELTRAXX 2.0's Swiss Neo-Brutalist + Machined Obsidian design system).
 */
export default function AdminClockWorkspace({
  eventState,
  serverOffsetMs = 0,
  isClockPublic,
  clockState,
  announcementText,
  onAnnouncementChange,
  onApplyEventPatch,
  onRefreshOverview
}) {
  const prefersReducedMotion = useReducedMotion();
  const [subTab, setSubTab] = useState('CONTROLS'); // 'STAGE' | 'CONTROLS'
  const [busyAction, setBusyAction] = useState(null);
  const [customMinutes, setCustomMinutes] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [previewOverride, setPreviewOverride] = useState(null);
  const [nightDimmed, setNightDimmed] = useState(false);
  const [ignitionStep, setIgnitionStep] = useState(null);
  const [stageFullscreen, setStageFullscreen] = useState(false);
  const [tickNow, setTickNow] = useState(() => Date.now());

  const mutationLockRef = useRef(false);
  const stageBoxRef = useRef(null);
  const ignitionTimersRef = useRef([]);

  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 250);
    return () => {
      clearInterval(id);
      ignitionTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFs = () => setStageFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const showSuccess = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3800);
  };

  const triggerIgnitionOverlay = useCallback(() => {
    ignitionTimersRef.current.forEach((t) => clearTimeout(t));
    ignitionTimersRef.current = [];
    setIgnitionStep(3);
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(2), 950));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(1), 1900));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep('LIVE'), 2850));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(null), 3950));
  }, []);

  const getTokenOrSession = async () => {
    try {
      const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.token) return parsed.token;
    } catch {}
    return getFreshCoordinatorToken();
  };

  const runEventPatch = useCallback(
    async (actionId, patch, successMsg) => {
      if (mutationLockRef.current) return false;
      mutationLockRef.current = true;
      setBusyAction(actionId);
      setErrorFeedback('');
      try {
        await onApplyEventPatch(patch);
        await onRefreshOverview?.();
        if (successMsg) showSuccess(successMsg);
        return true;
      } catch (err) {
        setErrorFeedback(err?.message || 'Unable to update clock state.');
        return false;
      } finally {
        mutationLockRef.current = false;
        setBusyAction(null);
      }
    },
    [onApplyEventPatch, onRefreshOverview]
  );

  const runRpcCommand = useCallback(
    async (actionId, command, successMsg) => {
      if (mutationLockRef.current) return false;
      mutationLockRef.current = true;
      setBusyAction(actionId);
      setErrorFeedback('');
      try {
        const token = await getTokenOrSession();
        await adminClockCommand(token, command);
        await onRefreshOverview?.();
        if (successMsg) showSuccess(successMsg);
        return true;
      } catch (err) {
        setErrorFeedback(err?.message || 'Clock command failed.');
        await onRefreshOverview?.().catch(() => {});
        return false;
      } finally {
        mutationLockRef.current = false;
        setBusyAction(null);
      }
    },
    [onRefreshOverview]
  );

  const handleChiefGuestStageLaunch = async () => {
    if (mutationLockRef.current) return;
    mutationLockRef.current = true;
    setBusyAction('STAGE_LAUNCH');
    setErrorFeedback('');
    try {
      triggerIgnitionOverlay();
      const token = await getTokenOrSession();
      await adminClockCommand(token, { op: 'launch_clock_atomic', duration_ms: ARENA_DURATION_MS });
      await onRefreshOverview?.();
      showSuccess('24-Hour Stage Arena Officially Launched!');
    } catch (err) {
      setErrorFeedback(err?.message || 'Stage launch failed.');
      await onRefreshOverview?.().catch(() => {});
    } finally {
      mutationLockRef.current = false;
      setBusyAction(null);
    }
  };

  const handleStartPreset = async (durationSeconds) => {
    if (mutationLockRef.current) return;
    mutationLockRef.current = true;
    setBusyAction(`PRESET_${durationSeconds}`);
    setErrorFeedback('');
    try {
      const token = await getTokenOrSession();
      await adminStartClockPreset(token, durationSeconds * 1000, clockState);
      await onRefreshOverview?.();
      const mins = Math.round(durationSeconds / 60);
      showSuccess(
        mins >= 60
          ? `Stage Clock set to ${(mins / 60).toFixed(mins % 60 === 0 ? 0 : 1)}h and is RUNNING.`
          : `Stage Clock set to ${mins} minutes and is RUNNING.`
      );
    } catch (err) {
      setErrorFeedback(err?.message || 'Unable to start timer preset.');
      await onRefreshOverview?.().catch(() => {});
    } finally {
      mutationLockRef.current = false;
      setBusyAction(null);
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    const mins = parseInt(customMinutes, 10);
    if (!Number.isFinite(mins) || mins < 1 || mins > 2880) {
      setErrorFeedback('Enter a valid custom duration between 1 and 2880 minutes.');
      return;
    }
    setCustomMinutes('');
    await handleStartPreset(mins * 60);
  };

  const handleTogglePublicDisplay = async () => {
    const nextPublic = !isClockPublic;
    await runEventPatch(
      'VISIBILITY',
      {
        is_clock_public: nextPublic,
        clock_state: clockState,
        live_announcement_text: announcementText
      },
      nextPublic
        ? 'Stage Arena is now PUBLIC & broadcasting on /live!'
        : 'Stage Arena is now PRIVATE (participants see Standby Lock screen).'
    );
  };

  const handlePauseOrResume = async (targetAction) => {
    await runRpcCommand(
      targetAction,
      { op: 'pause_resume_clock', action: targetAction },
      targetAction === 'PAUSE' ? 'Stage Clock PAUSED on server.' : 'Stage Clock RESUMED cleanly.'
    );
  };

  const handleAdjustTime = async (deltaMinutes) => {
    await runRpcCommand(
      `ADJUST_${deltaMinutes}`,
      { op: 'adjust_clock_time', delta_ms: deltaMinutes * 60 * 1000 },
      `Time adjusted by ${deltaMinutes > 0 ? `+${deltaMinutes}` : deltaMinutes} minutes.`
    );
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    await runRpcCommand(
      'STOPPED',
      { op: 'reset_clock_standby', target_state: 'STOPPED' },
      'Timer reset to Pre-Launch (24:00:00 STANDBY).'
    );
  };

  const handleBroadcastAnnouncement = async () => {
    await runEventPatch(
      'ANNOUNCE',
      {
        is_clock_public: isClockPublic,
        clock_state: clockState,
        live_announcement_text: announcementText
      },
      'Live dispatch updated on homepage banner & /live.'
    );
  };

  const toggleStageFullscreen = async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement && stageBoxRef.current?.requestFullscreen) {
        await stageBoxRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const normalizedStatus = String(clockState || 'STOPPED').toUpperCase();
  const isStandby = normalizedStatus === 'STOPPED';
  const isRunning = normalizedStatus === 'RUNNING';
  const isPaused = normalizedStatus === 'PAUSED';

  const authSnap = computeAuthoritativeRemainingMs(
    eventState,
    serverOffsetMs,
    tickNow,
    previewOverride
  );
  const { hh, mm, ss } = formatClockDigits(authSnap.remainingMs);

  const activeStartMs = eventState?.clock_start_timestamp ? Date.parse(eventState.clock_start_timestamp) : NaN;
  const activeEndMs = eventState?.clock_end_timestamp ? Date.parse(eventState.clock_end_timestamp) : NaN;
  const currentSpanSec =
    isRunning && Number.isFinite(activeStartMs) && Number.isFinite(activeEndMs)
      ? Math.round((activeEndMs - activeStartMs) / 1000)
      : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <IgnitionSequenceOverlay step={ignitionStep} />

      {/* Top 2-Mode Switcher + Quick Links */}
      <div className="bg-white rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-2 gap-2 flex-1">
          <button
            type="button"
            onClick={() => setSubTab('CONTROLS')}
            className={`py-3 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
              subTab === 'CONTROLS'
                ? 'bg-[#111116] text-[#00E5FF] shadow-[2px_2px_0px_0px_#B6FF00]'
                : 'bg-[#F4F4F6] text-[#111116] hover:bg-[#00E5FF]/20'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>Timer Controls</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('STAGE')}
            className={`py-3 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
              subTab === 'STAGE'
                ? 'bg-[#111116] text-[#FFE500] shadow-[2px_2px_0px_0px_#FF2E93]'
                : 'bg-[#F4F4F6] text-[#111116] hover:bg-[#FFE500]/30'
            }`}
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>Stage View</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/clock/launch"
            className="flex-1 sm:flex-none h-11 px-4 rounded-xl bg-[#FFE500] hover:brightness-105 text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Rocket className="w-4 h-4" />
            <span>VIP Launch Pad</span>
          </Link>
          <Link
            to="/live"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-none h-11 px-4 rounded-xl bg-[#B6FF00] hover:brightness-105 text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Public Arena</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {(feedback || errorFeedback) && (
        <div
          role={errorFeedback ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border-2 font-mono text-xs font-black text-center ${
            errorFeedback
              ? 'bg-[#FF2E93]/15 border-[#FF2E93] text-[#111116]'
              : 'bg-[#B6FF00]/30 border-[#111116] text-[#111116]'
          }`}
        >
          {errorFeedback || feedback}
        </div>
      )}

      {subTab === 'STAGE' ? (
        <div
          ref={stageBoxRef}
          className="vx-arena-stage rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#111116] overflow-hidden min-h-[75vh]"
        >
          <div className="relative z-20 px-5 pt-5 flex items-center justify-between gap-3">
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 font-mono text-[11px] font-black uppercase tracking-widest text-[#FFE500]">
              PROJECTOR STAGE · {normalizedStatus}
            </span>
            <button
              type="button"
              onClick={toggleStageFullscreen}
              className="h-9 px-3.5 rounded-xl bg-[#FFE500] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              {stageFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{stageFullscreen ? 'Exit Fullscreen' : 'Fullscreen Stage'}</span>
            </button>
          </div>

          <CelestialStageCanvas
            eventState={eventState}
            serverOffsetMs={serverOffsetMs}
            previewOverride={previewOverride}
            mode="stage"
            isPublicAndReady
            ignitionStep={ignitionStep}
            showStandbyLaunchButton={isStandby && !previewOverride?.active}
            standbyButtonLabel="TOUCH TO LAUNCH VELTRAXX 2.0"
            standbyButtonSub="START 24-HOUR HACKATHON"
            onStandbyLaunchClick={handleChiefGuestStageLaunch}
            busyLaunch={busyAction === 'STAGE_LAUNCH'}
            nightDimmed={nightDimmed}
            showOrbitTrack
            announcementText={announcementText}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Card 1: Public Broadcast Gate + Machined Obsidian Preview Monitor */}
          <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[#111116]/10">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#111116]">
                  Backstage Timer Operator Dashboard
                </h2>
                <p className="text-xs sm:text-sm text-[#6B6B78] mt-0.5">
                  Manage duration presets, public visibility gates, and live adjustments for the stage arena.
                </p>
              </div>
              <span
                className={`px-3.5 py-1.5 rounded-full border-2 border-[#111116] font-mono text-xs font-black uppercase tracking-wider ${
                  isRunning
                    ? 'bg-[#B6FF00] text-[#111116]'
                    : isPaused
                      ? 'bg-[#FFE500] text-[#111116]'
                      : 'bg-[#F4F4F6] text-[#111116]'
                }`}
              >
                STATUS: {normalizedStatus}
              </span>
            </div>

            {/* Public Visibility Master Switch */}
            <div className="p-4 rounded-2xl bg-[#FBFBFB] border-2 border-[#111116] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono text-xs font-black uppercase text-[#111116] flex items-center gap-2">
                  <Radio className={`w-4 h-4 ${isClockPublic ? 'text-[#FF2E93]' : 'text-[#6B6B78]'}`} />
                  <span>
                    Public Stage Visibility:{' '}
                    <strong className={isClockPublic ? 'text-[#0055FF]' : 'text-[#FF2E93]'}>
                      {isClockPublic ? 'PUBLIC (Broadcasting Live)' : 'PRIVATE (Locked Standby Screen)'}
                    </strong>
                  </span>
                </div>
                <p className="text-xs text-[#6B6B78]">
                  {isClockPublic
                    ? 'The live countdown and 24H CLOCK navbar link are visible to all participants on /live.'
                    : 'Countdown is locked backstage. Public visitors to /live see only the Standby Lock Screen.'}
                </p>
              </div>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleTogglePublicDisplay}
                className={`tactile-press h-11 px-5 rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] font-mono text-xs font-black uppercase cursor-pointer whitespace-nowrap ${
                  isClockPublic ? 'bg-[#FFE500] text-[#111116]' : 'bg-[#B6FF00] text-[#111116]'
                }`}
              >
                {isClockPublic ? 'Make Stage Private (Lock)' : 'Publish Stage to Public'}
              </button>
            </div>

            {/* Live Stage Countdown Preview Monitor (Matches Homepage Obsidian + Solar Card) */}
            <div className="bg-[#0D0D11] text-white rounded-2xl border-3 border-[#111116] shadow-[5px_5px_0px_0px_#FFE500] p-6 sm:p-8 flex flex-col items-center gap-6">
              {previewOverride?.active && (
                <div
                  role="status"
                  className="px-4 py-1.5 rounded-lg bg-[#FFE500] text-[#111116] font-mono text-xs font-black uppercase"
                >
                  PREVIEW MODE, NOT THE LIVE CLOCK
                </div>
              )}

              <div className="flex items-center justify-center gap-3 sm:gap-6">
                <div className="bg-white/10 border border-white/15 rounded-2xl px-4 sm:px-7 py-3 sm:py-4 text-center min-w-[82px] sm:min-w-[120px]">
                  <div className="font-mono text-3xl sm:text-5xl font-black text-[#00E5FF] tabular-nums">{hh}</div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 mt-1">HOURS</div>
                </div>
                <span className="font-mono text-3xl sm:text-5xl font-black text-white/40">:</span>
                <div className="bg-white/10 border border-white/15 rounded-2xl px-4 sm:px-7 py-3 sm:py-4 text-center min-w-[82px] sm:min-w-[120px]">
                  <div className="font-mono text-3xl sm:text-5xl font-black text-[#B6FF00] tabular-nums">{mm}</div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 mt-1">MINUTES</div>
                </div>
                <span className="font-mono text-3xl sm:text-5xl font-black text-white/40">:</span>
                <div className="bg-white/10 border border-white/15 rounded-2xl px-4 sm:px-7 py-3 sm:py-4 text-center min-w-[82px] sm:min-w-[120px]">
                  <div className="font-mono text-3xl sm:text-5xl font-black text-[#FF2E93] tabular-nums">{ss}</div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 mt-1">SECONDS</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                {isRunning ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handlePauseOrResume('PAUSE')}
                    className="tactile-press h-12 px-6 rounded-xl bg-[#FFE500] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause Stage Clock</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isPaused || busyAction !== null}
                    onClick={() => handlePauseOrResume('RESUME')}
                    className="tactile-press h-12 px-6 rounded-xl bg-[#B6FF00] disabled:opacity-45 text-[#111116] border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume Stage Clock</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isStandby || busyAction !== null}
                  onClick={() => setConfirmResetOpen(true)}
                  className="tactile-press h-12 px-6 rounded-xl bg-[#FF2E93] disabled:opacity-45 text-white border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset to Idle (Pre-Launch)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Quick Duration Presets + Custom Minutes */}
          <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-7 space-y-5">
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#111116] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#0055FF]" />
                <span>Quick Duration Presets (Instant Stage Broadcast)</span>
              </h3>
              <p className="text-xs text-[#6B6B78] mt-0.5">
                Start or switch the countdown cleanly to a sprint checkpoint or official 24-hour hackathon clock.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {QUICK_PRESETS.map((preset) => {
                const isActive = isRunning && Math.abs(currentSpanSec - preset.seconds) <= 5;
                return (
                  <button
                    key={preset.seconds}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleStartPreset(preset.seconds)}
                    className={`tactile-press p-4 rounded-2xl border-2 border-[#111116] flex flex-col items-center text-center transition-all cursor-pointer ${
                      preset.gold
                        ? isActive
                          ? 'bg-[#FFE500] shadow-[4px_4px_0px_0px_#111116]'
                          : 'bg-[#FFE500]/25 hover:bg-[#FFE500]/50 shadow-[3px_3px_0px_0px_#111116]'
                        : isActive
                          ? 'bg-[#00E5FF] shadow-[4px_4px_0px_0px_#111116]'
                          : 'bg-[#FBFBFB] hover:bg-[#00E5FF]/20 shadow-[3px_3px_0px_0px_#111116]'
                    }`}
                  >
                    <span className="font-mono text-2xl sm:text-3xl font-black text-[#111116] leading-none">
                      {preset.value}
                    </span>
                    <span className="font-mono text-[10px] font-black uppercase tracking-widest text-[#0055FF] mt-1.5">
                      {preset.unit}
                    </span>
                    <span className="text-[11px] font-semibold text-[#111116]/75 mt-1">{preset.tag}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCustomSubmit} className="pt-2 max-w-md space-y-2">
              <label htmlFor="vx-custom-minutes" className="block font-mono text-xs font-black uppercase text-[#111116]">
                Custom Duration (Minutes 1-2880):
              </label>
              <div className="flex gap-2">
                <input
                  id="vx-custom-minutes"
                  type="number"
                  min={1}
                  max={2880}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  placeholder="e.g. 45"
                  className="flex-1 h-11 px-4 rounded-xl bg-[#FBFBFB] border-2 border-[#111116] font-mono text-sm font-black text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null || !customMinutes}
                  className="tactile-press h-11 px-5 rounded-xl bg-[#111116] hover:bg-[#111116]/90 disabled:opacity-45 text-[#FFE500] border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Zap className="w-4 h-4" />
                  <span>Set &amp; Start</span>
                </button>
              </div>
            </form>
          </div>

          {/* Card 3: On-The-Fly Adjustments + Official Dispatch Broadcaster */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="font-mono text-xs font-black uppercase text-[#111116]">
                  On-The-Fly Clock Adjustments
                </h3>
                <p className="text-xs text-[#6B6B78] mt-1">
                  Add or subtract minutes while RUNNING or PAUSED without stopping the clock.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {ADJUST_STEPS.map((step) => (
                  <button
                    key={step.minutes}
                    type="button"
                    disabled={isStandby || busyAction !== null}
                    onClick={() => handleAdjustTime(step.minutes)}
                    className={`tactile-press px-3.5 py-2.5 rounded-xl border-2 border-[#111116] font-mono text-xs font-black cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      step.positive
                        ? 'bg-[#B6FF00]/40 hover:bg-[#B6FF00] text-[#111116]'
                        : 'bg-[#FF2E93]/15 hover:bg-[#FF2E93] hover:text-white text-[#111116]'
                    }`}
                  >
                    {step.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={triggerIgnitionOverlay}
                  className="tactile-press px-4 py-2.5 rounded-xl bg-[#FFE500] hover:brightness-105 border-2 border-[#111116] font-mono text-xs font-black text-[#111116] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Trigger 3-2-1</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 flex flex-col justify-between space-y-4">
              <div>
                <label htmlFor="vx-dispatch-text" className="block font-mono text-xs font-black uppercase text-[#111116] mb-2">
                  Official Dispatch Announcement
                </label>
                <textarea
                  id="vx-dispatch-text"
                  rows={3}
                  value={announcementText}
                  onChange={(e) => onAnnouncementChange(e.target.value)}
                  placeholder="Type official announcement for participants..."
                  className="w-full bg-[#FBFBFB] border-2 border-[#111116] rounded-xl p-3 text-xs font-bold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]"
                />
              </div>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleBroadcastAnnouncement}
                className="tactile-press w-full h-11 bg-[#111116] text-[#FFE500] font-mono text-xs font-black rounded-xl border-2 border-[#111116] cursor-pointer flex items-center justify-center gap-2"
              >
                <Radio className="w-4 h-4 text-[#B6FF00]" />
                <span>{busyAction === 'ANNOUNCE' ? 'BROADCASTING...' : 'BROADCAST ANNOUNCEMENT'}</span>
              </button>
            </div>
          </div>

          <PreviewSimulatorDrawer
            onPreviewStateChange={setPreviewOverride}
            nightDimmed={nightDimmed}
            onNightDimmedChange={setNightDimmed}
          />
        </div>
      )}

      {/* Accessible Reset Confirmation Modal */}
      <AnimatePresence mode="wait">
        {confirmResetOpen && (
          <motion.div
            key="reset-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vx-reset-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setConfirmResetOpen(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#111116] p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-[#FF2E93]">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <h3 id="vx-reset-title" className="text-lg font-black text-[#111116]">
                  Confirm Timer Reset
                </h3>
              </div>
              <p className="text-sm text-[#111116]/80 leading-relaxed">
                Are you sure you want to reset the Stage Timer back to <strong>Pre-Launch (STOPPED 24:00:00)</strong>? This clears active timestamps and restores the Big Red Launch button on Stage View.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F4F6] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="px-5 py-2.5 rounded-xl bg-[#FF2E93] text-white border-2 border-[#111116] font-mono text-xs font-black cursor-pointer"
                >
                  Yes, Reset to Pre-Launch
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
