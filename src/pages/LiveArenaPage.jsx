import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  Lock,
  Moon,
  Radio,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX
} from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import Footer from '../components/Footer';
import RollingClockStage from '../components/live/RollingClockStage';
import ArenaTimetable from '../components/live/ArenaTimetable';
import PreviewSimulatorDrawer from '../components/live/PreviewSimulatorDrawer';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { computeAuthoritativeRemainingMs, formatClockDigits } from '../lib/arenaClock';

/**
 * Dedicated Public 24-Hour Live Arena Display (`/live`).
 * Inherits VELTRAXX 2.0 typography, Neo-Brutalist cards, shadows, and palette.
 */
export default function LiveArenaPage() {
  const [searchParams] = useSearchParams();
  const [arenaSnap, setArenaSnap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offlineWarn, setOfflineWarn] = useState(false);
  const [nightDimmed, setNightDimmed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewOverride, setPreviewOverride] = useState(null);

  const stageWrapRef = useRef(null);
  const lastSoundMinuteRef = useRef(null);
  const isFetchingRef = useRef(false);

  const refreshArena = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const snap = await getLiveArenaSnapshot();
      setArenaSnap(snap);
      setOfflineWarn(!snap?.ok);
    } catch {
      setOfflineWarn(true);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    refreshArena();
  }, [refreshArena]);

  const isClockPublic = Boolean(arenaSnap?.eventState?.is_clock_public);
  const clockStatus = String(arenaSnap?.eventState?.clock_state || 'STOPPED').toUpperCase();

  // Periodic authoritative sync (15s active, 60s standby; pauses while tab hidden)
  useEffect(() => {
    if (previewOverride?.active) return;
    const pollMs = isClockPublic && clockStatus === 'RUNNING' ? 15000 : 60000;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshArena();
    }, pollMs);

    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshArena();
      }
    };
    const onOnline = () => refreshArena();

    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    if (typeof window !== 'undefined') window.addEventListener('online', onOnline);
    return () => {
      clearInterval(interval);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') window.removeEventListener('online', onOnline);
    };
  }, [clockStatus, isClockPublic, previewOverride?.active, refreshArena]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement && stageWrapRef.current?.requestFullscreen) {
        await stageWrapRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  }, []);

  // Optional gentle milestone audio chime (OFF by default; plays only if user explicitly opts in)
  useEffect(() => {
    if (!soundEnabled || typeof window === 'undefined') return;
    const timer = setInterval(() => {
      const snap = computeAuthoritativeRemainingMs(
        arenaSnap?.eventState,
        arenaSnap?.serverOffsetMs || 0,
        Date.now(),
        previewOverride
      );
      if (snap.status !== 'RUNNING') return;
      const { totalSeconds } = formatClockDigits(snap.remainingMs);
      const isHourMark = totalSeconds > 0 && totalSeconds % 3600 === 0;
      const currentMinute = Math.floor(totalSeconds / 60);
      if (isHourMark && lastSoundMinuteRef.current !== currentMinute) {
        lastSoundMinuteRef.current = currentMinute;
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(528, ctx.currentTime);
          gain.gain.setValueAtTime(0.03, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.36);
        } catch {}
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [arenaSnap, previewOverride, soundEnabled]);

  const previewQueryAllowed = searchParams.get('preview') === '1' && import.meta.env.VITE_USE_MOCK === 'true';
  const showDisplay = Boolean(previewOverride?.active || previewQueryAllowed || isClockPublic);

  const authSnap = computeAuthoritativeRemainingMs(
    arenaSnap?.eventState,
    arenaSnap?.serverOffsetMs || 0,
    Date.now(),
    previewOverride
  );
  const announcement = arenaSnap?.eventState?.live_announcement_text || '';

  return (
    <div className="flex-1 flex flex-col w-full bg-[#FBFBFB] text-[#111116]">
      <SeoHead route="/live" />

      <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16 space-y-8">
        {/* A. Compact Event Identity & Status */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <Link
              to="/"
              className="tactile-press inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wider px-3.5 py-2 bg-white border-2 border-[#111116] rounded-xl shadow-[3px_3px_0px_#111116] hover:bg-[#FFE500]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#111116]">
                VELTRAXX 2.0 · 24H Live Arena
              </h1>
              <span className="font-mono text-xs font-black uppercase px-3 py-1 rounded-lg bg-[#FFE500] border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116]">
                15-16 DEC 2026
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {offlineWarn && (
              <span className="font-mono text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#FF2E93]/12 text-[#111116] border-2 border-[#FF2E93]">
                Reconnecting sync...
              </span>
            )}
            <button
              type="button"
              onClick={refreshArena}
              aria-label="Synchronize live arena status"
              className="tactile-press px-3.5 py-2 rounded-xl bg-white border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] font-mono text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#F4F4F6]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>SYNC</span>
            </button>
          </div>
        </div>

        {/* Respect Visibility Policy: Standby Gate when Public Display is Disabled */}
        {loading ? (
          <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-12 text-center font-mono text-xs font-black uppercase tracking-wider">
            Synchronizing 24H Arena Clock...
          </div>
        ) : !showDisplay ? (
          <div className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#111116] text-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div className="font-mono text-xs font-black uppercase tracking-widest text-[#0055FF]">
              VISIBILITY POLICY · STANDBY
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#111116]">
              Public 24H Arena Clock is Currently Off-Air
            </h2>
            <p className="text-sm sm:text-base text-[#111116]/75 max-w-xl mx-auto leading-relaxed">
              The 24-hour competition countdown at Sri Shakthi Institute of Engineering and Technology becomes visible once coordinators enable the Live Arena display for the onsite sprint on December 15-16, 2026.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/"
                className="tactile-press px-5 py-3 rounded-xl bg-[#FFE500] text-[#111116] font-black text-sm border-2 border-[#111116] shadow-[4px_4px_0px_0px_#111116] inline-flex items-center gap-2"
              >
                <span>Return to Overview</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="tactile-press px-5 py-3 rounded-xl bg-white text-[#111116] font-black text-sm border-2 border-[#111116] shadow-[4px_4px_0px_0px_#111116]"
              >
                Register Squad →
              </Link>
            </div>
          </div>
        ) : (
          <>
            {previewOverride?.active && (
              <div
                role="status"
                className="bg-[#FFE500] text-[#111116] px-4 py-2.5 rounded-2xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] font-mono text-xs font-black uppercase tracking-wider text-center"
              >
                PREVIEW MODE, NOT THE LIVE CLOCK
              </div>
            )}

            {/* B & C. Primary Countdown Stage + Silicon Horizon + Progress */}
            <div
              ref={stageWrapRef}
              className={isFullscreen ? 'bg-[#0D0D11] min-h-screen flex flex-col justify-center p-4 sm:p-10' : ''}
            >
              <RollingClockStage
                mode="display"
                eventState={arenaSnap?.eventState}
                serverOffsetMs={arenaSnap?.serverOffsetMs || 0}
                previewOverride={previewOverride}
                nightDimmed={nightDimmed}
                isFullscreen={isFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
                announcementText={announcement}
                freezeDecorative={Boolean(previewOverride?.freezeSky)}
              />
            </div>

            {/* F. Minimal Fullscreen, Night Dim & Sound Controls (Audio OFF by default) */}
            <div className="bg-white rounded-2xl border-2 border-[#111116] shadow-[4px_4px_0px_0px_#111116] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#111116]/75">
                <Eye className="w-4 h-4 text-[#0055FF]" />
                <span>PROJECTOR &amp; HALL DISPLAY CONTROLS</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setNightDimmed((v) => !v)}
                  aria-pressed={nightDimmed}
                  className={`tactile-press px-3.5 py-2 rounded-xl font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-2 cursor-pointer ${
                    nightDimmed ? 'bg-[#141827] text-[#00BCD1]' : 'bg-[#F4F4F6] text-[#111116]'
                  }`}
                >
                  {nightDimmed ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  <span>{nightDimmed ? 'PROJECTOR DIM: ON' : 'PROJECTOR DIM: AUTO'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  aria-pressed={soundEnabled}
                  className={`tactile-press px-3.5 py-2 rounded-xl font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-2 cursor-pointer ${
                    soundEnabled ? 'bg-[#B6FF00] text-[#111116]' : 'bg-[#F4F4F6] text-[#111116]'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{soundEnabled ? 'HOUR CHIME: ON' : 'SOUND: MUTED'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="tactile-press px-4 py-2 rounded-xl bg-[#111116] text-[#FFE500] font-mono text-xs font-black border-2 border-[#111116] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isFullscreen ? 'EXIT PROJECTOR' : 'FULLSCREEN PROJECTOR'}</span>
                </button>
              </div>
            </div>

            {/* D. Approved Broadcast Card */}
            {announcement && (
              <div className="bg-[#111116] text-white rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#00E5FF] p-4 sm:p-5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#00E5FF] text-[#111116] flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] font-black uppercase tracking-widest text-[#00E5FF]">
                    OFFICIAL ORGANIZING DESK BROADCAST
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white mt-0.5 leading-relaxed">
                    {announcement}
                  </p>
                </div>
              </div>
            )}

            {/* E. Approved Timetable Integration */}
            <ArenaTimetable
              clockStatus={authSnap.status}
              progressPct={authSnap.progressPct}
            />

            {/* Optional Local Preview Controls (Mock/Preview Isolation Only) */}
            {previewQueryAllowed && (
              <PreviewSimulatorDrawer
                onPreviewStateChange={setPreviewOverride}
                nightDimmed={nightDimmed}
                onNightDimmedChange={setNightDimmed}
              />
            )}
          </>
        )}
      </div>

      {!isFullscreen && <Footer />}
    </div>
  );
}
