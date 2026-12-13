import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Clock, ArrowRight } from 'lucide-react';
import { getLiveEventState } from '../lib/publicApi';

export default function LiveArenaBanner() {
  const [eventState, setEventState] = useState(null);
  const isClockPublic = Boolean(eventState?.is_clock_public);

  useEffect(() => {
    let mounted = true;

    const refreshState = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      getLiveEventState().then(state => {
        if (mounted && state) setEventState(state);
      });
    };

    refreshState();
    const pollMs = isClockPublic ? 15000 : 60000;
    const interval = setInterval(refreshState, pollMs);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshState();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      mounted = false;
      clearInterval(interval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [isClockPublic]);

  if (!eventState || !eventState.is_clock_public) {
    return null;
  }

  const clockState = String(eventState.clock_state || 'STOPPED').toUpperCase();
  const isRunning = clockState === 'RUNNING';
  const isPaused = clockState === 'PAUSED';
  const isFinished = clockState === 'FINISHED';
  const badgeText = isRunning
    ? 'LIVE ARENA'
    : isPaused
      ? 'CLOCK PAUSED'
      : isFinished
        ? 'BUILD CONCLUDED'
        : 'ARENA NOTICE';
  const subtitleText = isRunning
    ? '24-HOUR FINALE BUILD IN PROGRESS'
    : isPaused
      ? '24-HOUR BUILD CLOCK TEMPORARILY PAUSED'
      : isFinished
        ? '24-HOUR BUILD COMPLETED · JURY EVALUATION'
        : '24-HOUR OFFLINE ARENA · STANDBY MODE';

  return (
    <div className="bg-[#111116] text-white border-b-3 border-[#FFE500] px-4 py-2.5 z-50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs">
        
        {/* Left Live Status */}
        <div className="flex items-center gap-2.5">
          <span className={`flex items-center gap-1.5 font-black px-2.5 py-0.5 rounded uppercase tracking-wider ${isRunning ? 'bg-[#FF2E93] text-white animate-pulse' : isPaused ? 'bg-[#FFE500] text-[#111116]' : 'bg-white/15 text-white'}`}>
            <Radio className="w-3.5 h-3.5" />
            <span>{badgeText}</span>
          </span>
          <span className="font-bold text-[#FFE500] hidden md:inline">
            {subtitleText}
          </span>
        </div>

        {/* Center Live Announcement Ticker */}
        <div className="flex-1 max-w-xl text-center truncate text-white/90 font-medium px-2">
          <span className="text-[#00E5FF] font-black mr-2">ANNOUNCEMENT:</span>
          <span>{eventState.live_announcement_text || (isRunning ? '24-Hour countdown active. Live jury audits in progress.' : 'Official updates from the SIET VLSI Organizing Desk.')}</span>
        </div>

        {/* Right Action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/live"
            className="bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] font-black px-3.5 py-1.5 rounded-lg border-2 border-[#111116] shadow-[2px_2px_0px_0px_#FF2E93] flex items-center gap-1.5 active:translate-x-[1px] active:translate-y-[1px] transition-all whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>OPEN 24H CLOCK</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
}

