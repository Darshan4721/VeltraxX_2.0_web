import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, Maximize2, Minimize2, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import CelestialStageCanvas, { IgnitionSequenceOverlay } from '../components/live/CelestialStageCanvas';
import PreviewSimulatorDrawer from '../components/live/PreviewSimulatorDrawer';
import { computeAuthoritativeRemainingMs, formatClockDigits } from '../lib/arenaClock';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { supabase } from '../lib/supabaseClient';

const IS_MOCK_ENV = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * Public 24-Hour Live Arena Stage (/live & /arena).
 * Fullscreen Celestial Silicon clock gated by authoritative event_state.is_clock_public.
 */
export default function LiveArenaPage() {
  const [searchParams] = useSearchParams();
  const [arenaSnap, setArenaSnap] = useState(null);
  const [nightDimmed, setNightDimmed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewOverride, setPreviewOverride] = useState(null);
  const [ignitionStep, setIgnitionStep] = useState(null);

  const stageWrapRef = useRef(null);
  const prevStatusRef = useRef('STOPPED');
  const lastIgnitedStartRef = useRef(null);
  const lastSoundMinuteRef = useRef(null);
  const ignitionTimersRef = useRef([]);
  const isFetchingRef = useRef(false);

  const triggerIgnition = useCallback(() => {
    ignitionTimersRef.current.forEach((id) => clearTimeout(id));
    ignitionTimersRef.current = [];
    setIgnitionStep(3);
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(2), 950));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(1), 1900));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep('LIVE'), 2850));
    ignitionTimersRef.current.push(setTimeout(() => setIgnitionStep(null), 3950));
  }, []);

  useEffect(() => {
    return () => ignitionTimersRef.current.forEach((id) => clearTimeout(id));
  }, []);

  useEffect(() => {
    if (searchParams.get('test') === 'ignition') {
      triggerIgnition();
    }
  }, [searchParams, triggerIgnition]);

  const refreshArena = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const snap = await getLiveArenaSnapshot();
      const ev = snap?.eventState;
      const nextStatus = String(ev?.clock_state || 'STOPPED').toUpperCase();

      if (nextStatus === 'RUNNING' && prevStatusRef.current === 'STOPPED' && ev?.clock_start_timestamp) {
        const serverNow = Date.now() + (snap.serverOffsetMs || 0);
        const startMs = Date.parse(ev.clock_start_timestamp);
        const elapsedSec = Number.isFinite(startMs) ? (serverNow - startMs) / 1000 : 999;
        if (elapsedSec >= -2 && elapsedSec < 8 && lastIgnitedStartRef.current !== ev.clock_start_timestamp) {
          lastIgnitedStartRef.current = ev.clock_start_timestamp;
          triggerIgnition();
        }
      }
      prevStatusRef.current = nextStatus;
      setArenaSnap(snap);
    } catch {
      // Keep last known snapshot smoothly on transient offline drop
    } finally {
      isFetchingRef.current = false;
    }
  }, [triggerIgnition]);

  useEffect(() => {
    refreshArena();

    let channel = null;
    if (!IS_MOCK_ENV && supabase) {
      try {
        channel = supabase
          .channel('veltraxx_arena_live_sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'event_state', filter: 'id=eq.1' },
            () => refreshArena()
          )
          .subscribe();
      } catch {}
    }

    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshArena();
      }
    };
    const onOnline = () => refreshArena();

    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    if (typeof window !== 'undefined') window.addEventListener('online', onOnline);

    return () => {
      if (channel && supabase) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') window.removeEventListener('online', onOnline);
    };
  }, [refreshArena]);

  const isClockPublic = Boolean(arenaSnap?.eventState?.is_clock_public);
  const clockStatus = String(arenaSnap?.eventState?.clock_state || 'STOPPED').toUpperCase();

  useEffect(() => {
    if (previewOverride?.active) return;
    const pollMs = isClockPublic && clockStatus === 'RUNNING' ? 12000 : 30000;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshArena();
    }, pollMs);
    return () => clearInterval(interval);
  }, [clockStatus, isClockPublic, previewOverride?.active, refreshArena]);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const target = stageWrapRef.current || document.documentElement;
        await target.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onKey = (e) => {
      if ((e.key === 'f' || e.key === 'F') && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) {
        toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKey);
    };
  }, [toggleFullscreen]);

  // Optional subtle hourly audio chime (OFF by default)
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
      const currentMinute = Math.floor(totalSeconds / 60);
      if (totalSeconds > 0 && totalSeconds % 3600 === 0 && lastSoundMinuteRef.current !== currentMinute) {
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

  const previewQueryAllowed = searchParams.get('preview') === '1' && IS_MOCK_ENV;
  const isPublicAndReady = Boolean(previewOverride?.active || previewQueryAllowed || isClockPublic);
  const authSnap = computeAuthoritativeRemainingMs(
    arenaSnap?.eventState,
    arenaSnap?.serverOffsetMs || 0,
    Date.now(),
    previewOverride
  );
  const isSprint = authSnap.status === 'RUNNING' && authSnap.remainingMs > 0 && authSnap.remainingMs <= 3600000;

  return (
    <div ref={stageWrapRef} className="vx-arena-stage">
      <SeoHead route="/live" />
      <IgnitionSequenceOverlay step={ignitionStep} />

      {/* Minimal Top HUD Bar */}
      <header
        className={`relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 transition-opacity duration-500 ${
          isFullscreen ? 'opacity-25 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg sm:text-xl font-black tracking-wider text-white">
              VELTRAXX <span className="text-[#FFE500]">2.0</span> ARENA
            </h1>
            <span className="px-2 py-0.5 rounded bg-[#FFE500] text-[#111116] font-mono text-[10px] font-black uppercase">
              DEC 15-16
            </span>
          </div>

          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white/75">
            <span
              className={`w-2 h-2 rounded-full ${
                !isPublicAndReady
                  ? 'bg-[#FFE500]'
                  : isSprint
                    ? 'bg-[#FF2E93] animate-pulse'
                    : authSnap.status === 'RUNNING'
                      ? 'bg-[#B6FF00] animate-pulse'
                      : 'bg-[#00E5FF]'
              }`}
            />
            <span>
              {isPublicAndReady
                ? authSnap.status === 'RUNNING'
                  ? `LIVE · 24-HOUR HACKATHON${isSprint ? ' · FINAL SPRINT' : ''}`
                  : `STAGE · ${authSnap.status}`
                : 'OFFICIAL STAGE DISPLAY · STANDBY LOCKED'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNightDimmed((v) => !v)}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            title="Toggle Comfort Dim Mode"
          >
            {nightDimmed ? <Sun className="w-3.5 h-3.5 text-[#FFE500]" /> : <Moon className="w-3.5 h-3.5 text-[#00E5FF]" />}
            <span className="hidden sm:inline">{nightDimmed ? 'Daylight' : 'Night Dim'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            title="Toggle Hourly Milestone Chime"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#B6FF00]" /> : <VolumeX className="w-3.5 h-3.5 text-white/60" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Chime On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="h-9 px-3.5 rounded-xl bg-[#FFE500] hover:brightness-105 text-[#111116] border-2 border-[#111116] font-mono text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          <Link
            to="/"
            className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <span>Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Celestial Stage */}
      <main className="relative z-10 flex-1 flex flex-col justify-center py-6">
        <CelestialStageCanvas
          eventState={arenaSnap?.eventState}
          serverOffsetMs={arenaSnap?.serverOffsetMs || 0}
          previewOverride={previewOverride}
          mode="public"
          isPublicAndReady={isPublicAndReady}
          ignitionStep={ignitionStep}
          nightDimmed={nightDimmed}
        />

        {IS_MOCK_ENV && searchParams.get('preview') === '1' && (
          <div className="relative z-20 max-w-4xl mx-auto w-full px-4 mt-6">
            <PreviewSimulatorDrawer
              onPreviewStateChange={setPreviewOverride}
              nightDimmed={nightDimmed}
              onNightDimmedChange={setNightDimmed}
            />
          </div>
        )}
      </main>

      {/* Minimal Institutional Footer */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-center font-mono text-[11px] text-white/60">
        <span>Sri Shakthi Institute of Engineering and Technology</span>
        <span>Department of Electronics Engineering (VLSI Design and Technology)</span>
      </footer>
    </div>
  );
}
