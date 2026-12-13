import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Maximize2, Minimize2 } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import CelestialStageCanvas from '../components/live/CelestialStageCanvas';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { supabase } from '../lib/supabaseClient';

const IS_MOCK_ENV = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * Public 24-Hour Live Countdown Page (/live & /arena).
 * Purely focused presentation:
 * - Dominant Mechanical 3D Rolling Clock (cyan hours, lime minutes, hot pink seconds)
 * - Continuous Coimbatore IST Sunrise -> Daytime -> Sunset -> Nighttime environment
 * - Auto-hiding top bar in fullscreen (click/tap upper edge reveals controls temporarily)
 * - Discreet unobtrusive institutional footer
 */
export default function LiveArenaPage() {
  const [searchParams] = useSearchParams();
  const [arenaSnap, setArenaSnap] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenChromeVisible, setFullscreenChromeVisible] = useState(false);

  const stageWrapRef = useRef(null);
  const hideTimerRef = useRef(null);
  const isFetchingRef = useRef(false);

  const revealFullscreenControlsTemporarily = useCallback(() => {
    setFullscreenChromeVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setFullscreenChromeVisible(false);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const refreshArena = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const snap = await getLiveArenaSnapshot();
      setArenaSnap(snap);
    } catch {
      // Preserve last valid snapshot safely during transient disconnects
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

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
    const pollMs = isClockPublic && clockStatus === 'RUNNING' ? 12000 : 30000;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshArena();
    }, pollMs);
    return () => clearInterval(interval);
  }, [clockStatus, isClockPublic, refreshArena]);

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
    const onFs = () => {
      const nextFs = Boolean(document.fullscreenElement);
      setIsFullscreen(nextFs);
      if (!nextFs) {
        setFullscreenChromeVisible(false);
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      } else {
        setFullscreenChromeVisible(false);
      }
    };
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

  // Isolated mock preview support (?preview=1&phase=DAWN|DAY|DUSK|NIGHT) active ONLY when VITE_USE_MOCK === 'true'
  const mockPreviewActive = IS_MOCK_ENV && searchParams.get('preview') === '1';
  const mockPhaseParam = mockPreviewActive ? searchParams.get('phase')?.toUpperCase() : null;
  const mockOverride = mockPreviewActive
    ? {
        active: true,
        clockState: searchParams.get('state')?.toUpperCase() || 'RUNNING',
        remainingMs: Number(searchParams.get('remMs') || 23 * 3600 * 1000 + 59 * 60 * 1000 + 42 * 1000),
        phasePreset: ['DAWN', 'DAY', 'DUSK', 'NIGHT'].includes(mockPhaseParam) ? mockPhaseParam : null
      }
    : null;

  const isPublicAndReady = Boolean(mockPreviewActive || isClockPublic);

  return (
    <div
      ref={stageWrapRef}
      className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden"
    >
      <SeoHead route="/live" />

      {/* Minimal Fullscreen Button when Not Fullscreen */}
      {!isFullscreen && (
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Enter Fullscreen"
          className="fixed top-4 right-4 z-30 h-9 px-3.5 rounded-xl bg-[#111116]/75 hover:bg-[#111116] text-white border border-white/20 backdrop-blur-md font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#FFE500]" />
          <span>Fullscreen</span>
        </button>
      )}

      {/* Fullscreen Mode: Hidden top bar revealed temporarily on click/tap near upper edge */}
      {isFullscreen && (
        <div
          onClick={revealFullscreenControlsTemporarily}
          onTouchStart={revealFullscreenControlsTemporarily}
          onMouseMove={revealFullscreenControlsTemporarily}
          className="fixed top-0 left-0 right-0 h-20 z-30"
          aria-label="Reveal fullscreen controls"
        >
          <div
            className={`w-full max-w-7xl mx-auto px-4 sm:px-8 pt-4 flex items-center justify-between transition-opacity duration-300 ${
              fullscreenChromeVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <span className="px-3 py-1.5 rounded-xl bg-[#111116]/80 border border-white/15 backdrop-blur-md font-mono text-xs font-black uppercase tracking-wider text-white">
              VELTRAXX 2.0
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFullscreen();
              }}
              aria-label="Exit Fullscreen"
              className="h-9 px-3.5 rounded-xl bg-[#FFE500] text-[#111116] border-2 border-[#111116] font-mono text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit Fullscreen</span>
            </button>
          </div>
        </div>
      )}

      {/* Dominant Countdown & Continuous Coimbatore Environment */}
      <div className="relative flex-1 flex flex-col min-h-[100dvh]">
        <CelestialStageCanvas
          eventState={arenaSnap?.eventState}
          serverOffsetMs={arenaSnap?.serverOffsetMs || 0}
          previewOverride={mockOverride}
          mode="public"
          isPublicAndReady={isPublicAndReady}
        />

        {/* Discreet Institutional Footer overlaid cleanly inside the deep silicon foreground ridge */}
        {!isFullscreen && (
          <footer className="absolute bottom-0 left-0 right-0 z-10 px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-1 text-center font-mono text-[11px] text-white/65 pointer-events-none">
            <span>Sri Shakthi Institute of Engineering and Technology</span>
            <span>Department of Electronics Engineering (VLSI Design and Technology)</span>
          </footer>
        )}
      </div>
    </div>
  );
}
