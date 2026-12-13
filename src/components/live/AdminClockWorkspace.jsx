import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Cpu,
  ExternalLink,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  Rocket,
  ShieldAlert,
  Sliders,
  Square
} from 'lucide-react';
import KineticClockStage from './KineticClockStage';
import PreviewSimulatorDrawer from './PreviewSimulatorDrawer';
import TimerCircuitBoard from './TimerCircuitBoard';
import { adminClockCommand, getFreshCoordinatorToken } from '../../lib/api';
import { ARENA_DURATION_MS } from '../../lib/arenaClock';

/**
 * Unified 2-Tab Admin Clock Workspace (Phone-first Timer Circuit + Display Control Deck):
 * - Sub-tab 1: CIRCUIT // LAUNCH  (mobile circuit schematic + 1-tap atomic Launch + Go Live gate)
 * - Sub-tab 2: CONSOLE // DISPLAY (live stage monitor, Pause/Resume, +/- time, Reset, Broadcast, Preview)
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
  const [subTab, setSubTab] = useState('CIRCUIT'); // 'CIRCUIT' | 'DISPLAY'
  const [busyAction, setBusyAction] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [previewOverride, setPreviewOverride] = useState(null);
  const [nightDimmed, setNightDimmed] = useState(false);

  const mutationLockRef = useRef(false);

  const showSuccess = (msg) => {
    setBroadcastFeedback(msg);
    setTimeout(() => setBroadcastFeedback(''), 3500);
  };

  const getTokenOrSession = async () => {
    try {
      const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.token) return parsed.token;
    } catch {}
    return getFreshCoordinatorToken();
  };

  const runEventPatch = useCallback(async (actionId, patch, successMsg) => {
    if (mutationLockRef.current) return false;
    mutationLockRef.current = true;
    setBusyAction(actionId);
    setErrorFeedback('');
    try {
      await onApplyEventPatch(patch);
      if (successMsg) showSuccess(successMsg);
      return true;
    } catch (err) {
      setErrorFeedback(err?.message || 'Unable to update clock state.');
      return false;
    } finally {
      mutationLockRef.current = false;
      setBusyAction(null);
    }
  }, [onApplyEventPatch]);

  const runRpcCommand = useCallback(async (actionId, command, successMsg) => {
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
  }, [onRefreshOverview]);

  const handleLaunchAtomic = async () => {
    await runRpcCommand(
      'LAUNCH',
      { op: 'launch_clock_atomic', duration_ms: ARENA_DURATION_MS },
      '24H Arena Clock launched atomically.'
    );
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
        ? 'Public Live Arena (/live + 24H CLOCK nav + banner) is now LIVE.'
        : 'Public Live Arena set to OFF-AIR.'
    );
  };

  const handlePauseOrResume = async (targetAction) => {
    await runRpcCommand(
      targetAction,
      { op: 'pause_resume_clock', action: targetAction },
      targetAction === 'PAUSE' ? 'Clock paused on server.' : 'Clock resumed cleanly.'
    );
  };

  const handleAdjustTime = async (deltaMinutes) => {
    await runRpcCommand(
      `ADJUST_${deltaMinutes}`,
      { op: 'adjust_clock_time', delta_ms: deltaMinutes * 60 * 1000 },
      `Adjusted remaining clock by ${deltaMinutes > 0 ? `+${deltaMinutes}` : deltaMinutes}m.`
    );
  };

  const handleConfirmReset = async () => {
    setConfirmResetOpen(false);
    await runRpcCommand(
      'STOPPED',
      { op: 'reset_clock_standby', target_state: 'STOPPED' },
      'Clock reset to 24:00:00 STANDBY.'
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
      'Live announcement updated on homepage banner & /live.'
    );
  };

  const normalizedStatus = String(clockState || 'STOPPED').toUpperCase();
  const isStandby = normalizedStatus === 'STOPPED';
  const isRunning = normalizedStatus === 'RUNNING';
  const isPaused = normalizedStatus === 'PAUSED';

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* MOBILE & DESKTOP 2-TAB SWITCHER */}
      <div className="bg-white rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] p-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSubTab('CIRCUIT')}
          className={`py-3 px-3 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
            subTab === 'CIRCUIT'
              ? 'bg-[#111116] text-[#FFE500] shadow-[2px_2px_0px_0px_#FF2E93]'
              : 'bg-[#F4F4F6] text-[#111116] hover:bg-[#FFE500]/30'
          }`}
        >
          <Cpu className="w-4 h-4 shrink-0" />
          <span>1. Launch Circuit</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('DISPLAY')}
          className={`py-3 px-3 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
            subTab === 'DISPLAY'
              ? 'bg-[#111116] text-[#00E5FF] shadow-[2px_2px_0px_0px_#B6FF00]'
              : 'bg-[#F4F4F6] text-[#111116] hover:bg-[#00E5FF]/20'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span>2. Timer Control</span>
        </button>
      </div>

      {(broadcastFeedback || errorFeedback) && (
        <div
          role={errorFeedback ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border-2 font-mono text-xs font-bold text-center ${
            errorFeedback
              ? 'bg-[#FF2E93]/12 border-[#FF2E93] text-[#111116]'
              : 'bg-[#B6FF00]/25 border-[#111116] text-[#111116]'
          }`}
        >
          {errorFeedback || broadcastFeedback}
        </div>
      )}

      {subTab === 'CIRCUIT' ? (
        <TimerCircuitBoard
          eventState={eventState}
          serverOffsetMs={serverOffsetMs}
          isClockPublic={isClockPublic}
          busyAction={busyAction}
          onLaunchAtomic={handleLaunchAtomic}
          onTogglePublic={handleTogglePublicDisplay}
          onSwitchToControlTab={() => setSubTab('DISPLAY')}
        />
      ) : (
        <div className="space-y-6">
          {/* LIVE DISPLAY STAGE MONITOR */}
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

          {/* CONTROL CARDS (PHONE-RESPONSIVE STACK -> DESKTOP 2-COL) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Playback, Adjustments & Go Live */}
            <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#111116]/10">
                <div className="flex items-center gap-2 font-mono text-xs font-black uppercase">
                  <Clock className="w-4 h-4 text-[#111116]" />
                  <span>Clock Deck ({normalizedStatus})</span>
                </div>
                <Link
                  to="/admin/clock/launch"
                  className="px-3 py-1.5 rounded-lg bg-[#FFE500] text-[#111116] font-mono text-[11px] font-black border-2 border-[#111116] inline-flex items-center gap-1"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Full Launch</span>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!isPaused || busyAction !== null}
                  onClick={() => handlePauseOrResume('RESUME')}
                  className="tactile-press h-12 bg-[#B6FF00] disabled:opacity-45 text-[#111116] font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>RESUME</span>
                </button>

                <button
                  type="button"
                  disabled={!isRunning || busyAction !== null}
                  onClick={() => handlePauseOrResume('PAUSE')}
                  className="tactile-press h-12 bg-[#FFE500] disabled:opacity-45 text-[#111116] font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Pause className="w-4 h-4 fill-current" />
                  <span>PAUSE</span>
                </button>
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

              {/* Public Visibility & /live */}
              <div className="p-3.5 rounded-2xl bg-[#FBFBFB] border-2 border-[#111116] flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-black uppercase text-[#111116]">Public `/live` Visibility</div>
                  <div className="text-[11px] text-[#6B6B78]">Only visible to teams when ON-AIR.</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isClockPublic}
                    aria-label="Toggle Public Live Arena Visibility"
                    disabled={busyAction !== null}
                    onClick={handleTogglePublicDisplay}
                    className={`w-14 h-8 rounded-full border-2 border-[#111116] p-1 flex items-center cursor-pointer ${
                      isClockPublic ? 'bg-[#B6FF00] justify-end' : 'bg-gray-300 justify-start'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-white border border-[#111116]" />
                  </button>
                  <Link
                    to="/live"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open Public Live Page"
                    className="w-8 h-8 rounded-lg bg-white border-2 border-[#111116] flex items-center justify-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Destructive Reset */}
              <div className="pt-2 border-t-2 border-[#111116]/10">
                {!confirmResetOpen ? (
                  <button
                    type="button"
                    disabled={isStandby || busyAction !== null}
                    onClick={() => setConfirmResetOpen(true)}
                    className="tactile-press w-full h-11 bg-[#FF2E93] disabled:opacity-45 text-white font-mono text-xs font-black rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>RESET CLOCK TO 24:00:00</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-[#FF2E93]/10 border-2 border-[#FF2E93] space-y-2.5">
                    <p className="font-mono text-xs font-bold text-[#111116] flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-[#FF2E93] shrink-0" />
                      <span>Confirm clearing server timestamps back to STANDBY?</span>
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="flex-1 h-10 bg-[#FF2E93] text-white font-mono text-xs font-black rounded-lg border-2 border-[#111116] cursor-pointer"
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

            {/* Official Dispatch Broadcaster */}
            <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 flex flex-col justify-between space-y-4">
              <div>
                <label htmlFor="ticker-text" className="block font-mono text-xs font-black uppercase text-[#111116] mb-2">
                  Official Dispatch Announcement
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
                className="tactile-press w-full h-12 bg-[#111116] text-[#FFE500] font-mono text-xs font-black rounded-xl border-2 border-[#111116] cursor-pointer flex items-center justify-center gap-2"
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
    </div>
  );
}
