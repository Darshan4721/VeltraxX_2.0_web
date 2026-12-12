import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  Rocket,
  ShieldAlert,
  Square
} from 'lucide-react';
import KineticClockStage from './KineticClockStage';
import PreviewSimulatorDrawer from './PreviewSimulatorDrawer';
import { buildClockTransitionPatch, buildTimeAdjustmentPatch } from '../../lib/arenaClock';

/**
 * PAGE B (/admin/clock/control & TrackerPage Tab 4):
 * Operational clock console: compact live monitor, Launch Ceremony link,
 * Pause/Resume, +/- time adjustments, Reset confirmation, Public visibility,
 * Broadcast announcements, and Local Preview simulator.
 */
export default function AdminClockWorkspace({
  eventState,
  serverOffsetMs = 0,
  isClockPublic,
  clockState,
  announcementText,
  onAnnouncementChange,
  onApplyEventPatch
}) {
  const [busyAction, setBusyAction] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [previewOverride, setPreviewOverride] = useState(null);
  const [nightDimmed, setNightDimmed] = useState(false);

  const mutationLockRef = useRef(false);

  const runAuthoritativePatch = useCallback(async (actionId, patch, successMsg) => {
    if (mutationLockRef.current) return false;
    mutationLockRef.current = true;
    setBusyAction(actionId);
    setErrorFeedback('');
    try {
      await onApplyEventPatch(patch);
      if (successMsg) {
        setBroadcastFeedback(successMsg);
        setTimeout(() => setBroadcastFeedback(''), 3500);
      }
      return true;
    } catch (err) {
      setErrorFeedback(err?.message || 'Unable to save clock state to server.');
      return false;
    } finally {
      mutationLockRef.current = false;
      setBusyAction(null);
    }
  }, [onApplyEventPatch]);

  const handleTogglePublicDisplay = async () => {
    const nextPublic = !isClockPublic;
    await runAuthoritativePatch(
      'VISIBILITY',
      {
        is_clock_public: nextPublic,
        clock_state: clockState,
        live_announcement_text: announcementText
      },
      nextPublic
        ? 'Public Live Arena (/live + 24H CLOCK nav + banner) is now LIVE.'
        : 'Public Live Arena hidden from public navigation.'
    );
  };

  const handlePauseOrResume = async (targetState) => {
    const patch = buildClockTransitionPatch({
      nextClockState: targetState,
      currentEventState: eventState,
      isClockPublic,
      announcementText,
      serverOffsetMs
    });
    await runAuthoritativePatch(
      targetState,
      patch,
      targetState === 'PAUSED'
        ? 'Clock paused and remaining build time preserved.'
        : 'Clock resumed from paused timestamp.'
    );
  };

  const handleAdjustTime = async (deltaMinutes) => {
    try {
      const patch = buildTimeAdjustmentPatch({
        deltaMs: deltaMinutes * 60 * 1000,
        currentEventState: eventState,
        isClockPublic,
        announcementText,
        serverOffsetMs
      });
      await runAuthoritativePatch(
        `ADJUST_${deltaMinutes}`,
        patch,
        `Adjusted remaining clock by ${deltaMinutes > 0 ? `+${deltaMinutes}` : deltaMinutes} min.`
      );
    } catch (err) {
      setErrorFeedback(err?.message || 'Unable to adjust time.');
    }
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    const patch = buildClockTransitionPatch({
      nextClockState: 'STOPPED',
      currentEventState: eventState,
      isClockPublic,
      announcementText,
      serverOffsetMs
    });
    await runAuthoritativePatch(
      'STOPPED',
      patch,
      'Clock reset to 24:00:00 STANDBY (server timestamps cleared).'
    );
  };

  const handleBroadcastAnnouncement = async () => {
    await runAuthoritativePatch(
      'ANNOUNCE',
      {
        is_clock_public: isClockPublic,
        clock_state: clockState,
        live_announcement_text: announcementText
      },
      'Live announcement updated on homepage ticker & /live.'
    );
  };

  const normalizedStatus = String(clockState || 'STOPPED').toUpperCase();
  const isStandby = normalizedStatus === 'STOPPED';
  const isRunning = normalizedStatus === 'RUNNING';
  const isPaused = normalizedStatus === 'PAUSED';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* TOP WORKSPACE HEADER & CEREMONY LAUNCHER */}
      <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[#111116]/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-[#111116]" />
            </div>
            <div>
              <h3 className="font-mono text-xs sm:text-sm font-black uppercase text-[#111116]">
                24H ARENA CLOCK CONTROL CONSOLE
              </h3>
              <p className="text-xs text-[#6B6B78] font-medium">
                Authoritative server-synchronized operations for SIET Coimbatore.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`font-mono text-xs font-black px-3 py-1.5 rounded-lg border-2 border-[#111116] ${
                isRunning
                  ? 'bg-[#B6FF00] text-[#111116]'
                  : isPaused
                    ? 'bg-[#FFE500] text-[#111116]'
                    : 'bg-[#F4F4F6] text-[#111116]'
              }`}
            >
              {normalizedStatus}
            </span>

            <Link
              to="/admin/clock/launch"
              className="tactile-press px-4 py-2 rounded-xl bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] font-mono text-xs font-black border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Rocket className="w-4 h-4" />
              <span>OPEN LAUNCH CEREMONY</span>
            </Link>
          </div>
        </div>

        {/* PUBLIC DISPLAY TOGGLE */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3 items-center p-4 bg-[#FBFBFB] rounded-2xl border-2 border-[#111116]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-black text-sm text-[#111116]">
                Public Live Arena &amp; Navigation Visibility
              </div>
              <div className="text-xs text-[#111116]/70 mt-0.5">
                Enables <strong>24H CLOCK</strong> nav link, <code>/live</code> stage, and announcement banner on <code>/</code>.
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isClockPublic}
              aria-label="Toggle Public Live Arena Visibility"
              disabled={busyAction !== null}
              onClick={handleTogglePublicDisplay}
              className={`w-14 h-8 rounded-full border-2 border-[#111116] transition-colors p-1 flex items-center cursor-pointer shrink-0 ${
                isClockPublic ? 'bg-[#B6FF00] justify-end' : 'bg-gray-300 justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white border border-[#111116]" />
            </button>
          </div>

          <div className="flex items-center gap-2 pt-2 lg:pt-0 lg:pl-4 lg:border-l-2 border-[#111116]/10">
            <Link
              to="/live"
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-press px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFE500] text-[#111116] font-mono text-xs font-black border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Open /live</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* COMPACT LIVE MONITOR */}
      <KineticClockStage
        eventState={eventState}
        serverOffsetMs={serverOffsetMs}
        previewOverride={previewOverride}
        nightDimmed={nightDimmed}
        announcementText={announcementText}
        freezeDecorative={Boolean(previewOverride?.freezeSky)}
      >
        {previewOverride?.active && (
          <div
            role="status"
            className="w-full max-w-2xl bg-[#FFE500] text-[#111116] px-4 py-2 rounded-xl border-2 border-[#111116] font-mono text-xs font-black uppercase tracking-wider text-center shadow-[3px_3px_0px_0px_#111116]"
          >
            PREVIEW MODE, NOT THE LIVE CLOCK
          </div>
        )}
      </KineticClockStage>

      {/* OPERATIONS CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 space-y-5">
          <div>
            <h4 className="font-mono text-xs font-black uppercase text-[#111116] mb-3">
              Event Clock Controls
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!isPaused || busyAction !== null}
                onClick={() => handlePauseOrResume('RUNNING')}
                className="tactile-press h-12 bg-[#B6FF00] disabled:opacity-45 hover:bg-[#B6FF00]/90 text-[#111116] font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{busyAction === 'RUNNING' ? 'RESUMING...' : 'RESUME CLOCK'}</span>
              </button>

              <button
                type="button"
                disabled={!isRunning || busyAction !== null}
                onClick={() => handlePauseOrResume('PAUSED')}
                className="tactile-press h-12 bg-[#FFE500] disabled:opacity-45 hover:bg-[#FFE500]/90 text-[#111116] font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>{busyAction === 'PAUSED' ? 'PAUSING...' : 'PAUSE CLOCK'}</span>
              </button>
            </div>
          </div>

          {/* TIME ADJUSTMENTS */}
          <div className="pt-4 border-t-2 border-[#111116]/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-black uppercase text-[#111116]">
                Time Adjustments
              </span>
              <span className="font-mono text-[10px] font-bold text-[#6B6B78]">
                RUNNING / PAUSED ONLY
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[-5, -1, 1, 5].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isStandby || busyAction !== null}
                  onClick={() => handleAdjustTime(mins)}
                  className="tactile-press h-10 bg-[#F4F4F6] hover:bg-[#00E5FF] disabled:opacity-45 text-[#111116] font-mono text-xs font-black rounded-xl border-2 border-[#111116] inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  {mins < 0 ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  <span>{Math.abs(mins)}m</span>
                </button>
              ))}
            </div>
          </div>

          {/* RESTRICTED RESET */}
          <div className="pt-4 border-t-2 border-[#111116]/10">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-xs font-black uppercase text-[#FF2E93] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Restricted · End / Reset Clock</span>
              </span>
            </div>

            {!confirmResetOpen ? (
              <button
                type="button"
                disabled={isStandby || busyAction !== null}
                onClick={() => setConfirmResetOpen(true)}
                className="tactile-press w-full h-11 bg-[#FF2E93] disabled:opacity-45 hover:bg-[#FF2E93]/90 text-white font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>RESET CLOCK TO 24:00:00</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#FF2E93]/10 border-2 border-[#FF2E93] space-y-2.5">
                <p className="font-mono text-xs font-bold text-[#111116]">
                  Clear active server timestamps and return the arena clock to 24:00:00 STANDBY?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    disabled={busyAction !== null}
                    className="tactile-press flex-1 h-10 bg-[#FF2E93] text-white font-mono text-xs font-black rounded-lg border-2 border-[#111116] cursor-pointer"
                  >
                    CONFIRM RESET
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(false)}
                    className="flex-1 h-10 bg-white text-[#111116] font-mono text-xs font-black rounded-lg border-2 border-[#111116] cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ANNOUNCEMENT BROADCAST */}
        <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <label htmlFor="ticker-text" className="block font-mono text-xs font-black uppercase text-[#111116] mb-2">
              Broadcast Live Announcement Ticker
            </label>
            <textarea
              id="ticker-text"
              rows={5}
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
            className="tactile-press w-full h-12 bg-[#111116] text-[#FFE500] font-mono text-xs font-black rounded-xl border-2 border-[#111116] hover:bg-black/90 cursor-pointer flex items-center justify-center gap-2"
          >
            <Radio className="w-4 h-4 text-[#B6FF00]" />
            <span>{busyAction === 'ANNOUNCE' ? 'BROADCASTING...' : 'BROADCAST ANNOUNCEMENT'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Preview & Simulator Drawer */}
      <PreviewSimulatorDrawer
        onPreviewStateChange={setPreviewOverride}
        nightDimmed={nightDimmed}
        onNightDimmedChange={setNightDimmed}
      />

      {(broadcastFeedback || errorFeedback) && (
        <div
          role={errorFeedback ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border-2 font-mono text-xs font-bold text-center ${
            errorFeedback
              ? 'bg-[#FF2E93]/12 border-[#FF2E93] text-[#111116]'
              : 'bg-[#B6FF00]/20 border-[#111116] text-[#111116]'
          }`}
        >
          {errorFeedback || broadcastFeedback}
        </div>
      )}
    </div>
  );
}
