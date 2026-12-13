import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Clock,
  ExternalLink,
  Flag,
  Pause,
  Play,
  Radio,
  Rocket,
  RotateCcw,
  ShieldAlert,
  Zap
} from 'lucide-react';
import CelestialStageCanvas from './CelestialStageCanvas';
import PreviewSimulatorDrawer from './PreviewSimulatorDrawer';
import { adminClockCommand, adminStartClockPreset, getFreshCoordinatorToken } from '../../lib/api';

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
 * Dedicated Administrative Timer Control Deck (/admin/clock/control, /timer-control, /tracker Tab 4).
 * Houses all administrative operations strictly isolated from VIP Launch and Public views:
 * Pause, Resume, Add/Subtract time, Presets, Reset (STOPPED), End (FINISHED),
 * Public Visibility toggle, Announcement management, and PreviewSimulatorDrawer.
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
  const [busyAction, setBusyAction] = useState(null);
  const [customMinutes, setCustomMinutes] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null); // null | 'STOPPED' | 'FINISHED'
  const [feedback, setFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [previewOverride, setPreviewOverride] = useState(null);
  const [nightDimmed, setNightDimmed] = useState(false);

  const mutationLockRef = useRef(false);

  const showSuccess = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3800);
  };

  useEffect(() => {
    if (!confirmTarget) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setConfirmTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmTarget]);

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
        ? 'Stage Arena is now PUBLIC & broadcasting on /live.'
        : 'Stage Arena is now PRIVATE (public /live shows Standby).'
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

  const handleConfirmedResetOrEnd = async () => {
    const target = confirmTarget === 'FINISHED' ? 'FINISHED' : 'STOPPED';
    setConfirmTarget(null);
    await runRpcCommand(
      target,
      { op: 'reset_clock_standby', target_state: target },
      target === 'FINISHED'
        ? 'Event Clock marked FINISHED (00:00:00).'
        : 'Timer reset to Pre-Launch (24:00:00 STOPPED).'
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
      'Announcement saved on server (homepage banner updated).'
    );
  };

  const normalizedStatus = String(clockState || 'STOPPED').toUpperCase();
  const isStandby = normalizedStatus === 'STOPPED';
  const isRunning = normalizedStatus === 'RUNNING';
  const isPaused = normalizedStatus === 'PAUSED';
  const isFinished = normalizedStatus === 'FINISHED';

  const activeStartMs = eventState?.clock_start_timestamp ? Date.parse(eventState.clock_start_timestamp) : NaN;
  const activeEndMs = eventState?.clock_end_timestamp ? Date.parse(eventState.clock_end_timestamp) : NaN;
  const currentSpanSec =
    isRunning && Number.isFinite(activeStartMs) && Number.isFinite(activeEndMs)
      ? Math.round((activeEndMs - activeStartMs) / 1000)
      : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Action Header Bar */}
      <div className="bg-white rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#111116]">
            24H Arena Clock Control Deck
          </h2>
          <p className="text-xs text-[#6B6B78]">
            Authoritative server state monitor, playback controls, time adjustments, reset/end, and preview testing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-xl border-2 border-[#111116] font-mono text-xs font-black uppercase ${
              isRunning
                ? 'bg-[#B6FF00] text-[#111116]'
                : isPaused
                  ? 'bg-[#FFE500] text-[#111116]'
                  : isFinished
                    ? 'bg-[#FF2E93] text-white'
                    : 'bg-[#F4F4F6] text-[#111116]'
            }`}
          >
            STATUS: {normalizedStatus}
          </span>
          <Link
            to="/admin/clock/launch"
            className="h-9 px-3.5 rounded-xl bg-[#FFE500] hover:brightness-105 text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>VIP Launch Page</span>
          </Link>
          <Link
            to="/live"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 rounded-xl bg-[#B6FF00] hover:brightness-105 text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Public /live</span>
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

      {/* Compact Stage Monitor Preview using shared Mechanical + Coimbatore Sky Engine */}
      <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] overflow-hidden">
        <div className="min-h-[260px] flex flex-col">
          <CelestialStageCanvas
            eventState={eventState}
            serverOffsetMs={serverOffsetMs}
            previewOverride={previewOverride}
            mode="stage"
            isPublicAndReady
            nightDimmed={nightDimmed}
            compact
            freezeDecorative={Boolean(previewOverride?.freezeSky)}
          />
        </div>

        <div className="p-4 sm:p-5 bg-[#FBFBFB] border-t-3 border-[#111116] flex flex-wrap items-center justify-between gap-3">
          {previewOverride?.active ? (
            <div role="status" className="px-3 py-1 rounded-lg bg-[#FFE500] border-2 border-[#111116] font-mono text-xs font-black uppercase">
              PREVIEW MODE, NOT THE LIVE CLOCK
            </div>
          ) : (
            <div className="font-mono text-xs font-bold text-[#6B6B78]">
              Live authoritative server monitor
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {isRunning ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handlePauseOrResume('PAUSE')}
                className="tactile-press h-10 px-5 rounded-xl bg-[#FFE500] text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!isPaused || busyAction !== null}
                onClick={() => handlePauseOrResume('RESUME')}
                className="tactile-press h-10 px-5 rounded-xl bg-[#B6FF00] disabled:opacity-45 text-[#111116] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              disabled={isStandby || busyAction !== null}
              onClick={() => setConfirmTarget('STOPPED')}
              className="tactile-press h-10 px-4 rounded-xl bg-white disabled:opacity-45 text-[#111116] border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset (24:00:00)</span>
            </button>

            <button
              type="button"
              disabled={isStandby || isFinished || busyAction !== null}
              onClick={() => setConfirmTarget('FINISHED')}
              className="tactile-press h-10 px-4 rounded-xl bg-[#FF2E93] disabled:opacity-45 text-white border-2 border-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>End Event</span>
            </button>
          </div>
        </div>
      </div>

      {/* Public Visibility Master Switch */}
      <div className="bg-white rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-xs font-black uppercase text-[#111116] flex items-center gap-2">
            <Radio className={`w-4 h-4 ${isClockPublic ? 'text-[#0055FF]' : 'text-[#6B6B78]'}`} />
            <span>
              Public /live Visibility:{' '}
              <strong className={isClockPublic ? 'text-[#0055FF]' : 'text-[#FF2E93]'}>
                {isClockPublic ? 'PUBLIC (ON-AIR)' : 'PRIVATE (STANDBY LOCKED)'}
              </strong>
            </span>
          </div>
          <p className="text-xs text-[#6B6B78]">
            Controls whether the public /live clock and navbar 24H CLOCK link are active for participants.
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

      {/* Quick Duration Presets + Custom Minutes */}
      <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-black text-[#111116] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#0055FF]" />
            <span>Quick Duration Presets</span>
          </h3>
          <p className="text-xs text-[#6B6B78] mt-0.5">
            Start or reset-launch the authoritative server timer to a sprint checkpoint or full 24-hour clock.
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

        <form onSubmit={handleCustomSubmit} className="pt-1 max-w-md space-y-2">
          <label htmlFor="vx-ctrl-custom-mins" className="block font-mono text-xs font-black uppercase text-[#111116]">
            Custom Duration (Minutes 1-2880):
          </label>
          <div className="flex gap-2">
            <input
              id="vx-ctrl-custom-mins"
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

      {/* Add/Subtract Time & Announcement Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-mono text-xs font-black uppercase text-[#111116]">
              On-The-Fly Time Adjustments
            </h3>
            <p className="text-xs text-[#6B6B78] mt-1">
              Add or subtract minutes cleanly while the clock is RUNNING or PAUSED.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {ADJUST_STEPS.map((step) => (
              <button
                key={step.minutes}
                type="button"
                disabled={isStandby || isFinished || busyAction !== null}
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
          </div>
        </div>

        <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <label htmlFor="vx-ctrl-announcement" className="block font-mono text-xs font-black uppercase text-[#111116] mb-1">
              Announcement Management (Admin &amp; Homepage Banner)
            </label>
            <p className="text-[11px] text-[#6B6B78] mb-2">
              Managed here and shown on homepage banner only; excluded from VIP launch and public /live stage.
            </p>
            <textarea
              id="vx-ctrl-announcement"
              rows={3}
              value={announcementText}
              onChange={(e) => onAnnouncementChange(e.target.value)}
              placeholder="Type official announcement..."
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
            <span>{busyAction === 'ANNOUNCE' ? 'SAVING...' : 'SAVE ANNOUNCEMENT'}</span>
          </button>
        </div>
      </div>

      {/* Local Isolated Testing & Preview Simulator Drawer */}
      <PreviewSimulatorDrawer
        onPreviewStateChange={setPreviewOverride}
        nightDimmed={nightDimmed}
        onNightDimmedChange={setNightDimmed}
      />

      {/* Reset / End Event Confirmation Modal */}
      <AnimatePresence mode="wait">
        {confirmTarget && (
          <motion.div
            key="ctrl-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vx-ctrl-confirm-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setConfirmTarget(null)}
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
                <h3 id="vx-ctrl-confirm-title" className="text-lg font-black text-[#111116]">
                  {confirmTarget === 'FINISHED' ? 'Confirm End Competition Clock' : 'Confirm Reset to Standby'}
                </h3>
              </div>
              <p className="text-sm text-[#111116]/80 leading-relaxed">
                {confirmTarget === 'FINISHED'
                  ? 'Mark the 24-hour event clock as FINISHED (00:00:00) on the server?'
                  : 'Reset the server timer back to STOPPED (24:00:00 Standby) and re-arm the VIP Launch page?'}
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F4F6] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedResetOrEnd}
                  className="px-5 py-2.5 rounded-xl bg-[#FF2E93] text-white border-2 border-[#111116] font-mono text-xs font-black cursor-pointer"
                >
                  {confirmTarget === 'FINISHED' ? 'Yes, End Clock' : 'Yes, Reset Clock'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
