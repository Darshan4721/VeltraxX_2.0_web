import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Maximize2, Power, Radio, Rocket, ShieldCheck, Zap } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';
import { computeAuthoritativeRemainingMs, formatClockDigits } from '../../lib/arenaClock';

/**
 * Mobile-first PCB "Timer Circuit" Ignition & Status View (Admin Tab 1: LAUNCH).
 * Visualizes live signal flow: [IGNITION] -> [ATOMIC CLOCK] -> [PUBLIC GATE] -> [/live].
 */
export default function TimerCircuitBoard({
  eventState,
  serverOffsetMs = 0,
  isClockPublic = false,
  busyAction = null,
  onLaunchAtomic,
  onTogglePublic,
  onSwitchToControlTab
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const snap = computeAuthoritativeRemainingMs(eventState, serverOffsetMs, nowMs);
  const { digits } = formatClockDigits(snap.remainingMs);

  const isStandby = snap.status === 'STOPPED';
  const isRunning = snap.status === 'RUNNING';
  const isPaused = snap.status === 'PAUSED';
  const isLiveOnAir = (isRunning || isPaused) && isClockPublic;

  return (
    <div className="max-w-xl mx-auto space-y-4">
      {/* Printed Circuit Board Housing (engineered for single-thumb mobile use) */}
      <div className="bg-[#0D0D11] text-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] overflow-hidden">
        {/* Top Bus Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#14141B]">
          <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-wider text-[#FFE500]">
            <Zap className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>TIMER CIRCUIT · REV 015</span>
          </div>
          <span
            className={`font-mono text-[10px] font-black px-2.5 py-0.5 rounded border border-[#111116] uppercase ${
              isRunning
                ? 'bg-[#B6FF00] text-[#111116]'
                : isPaused
                  ? 'bg-[#FFE500] text-[#111116]'
                  : 'bg-white/10 text-white'
            }`}
          >
            {snap.status}
          </span>
        </div>

        {/* SVG Silicon Signal Path Diagram */}
        <div className="px-4 pt-4 pb-2 relative">
          <svg viewBox="0 0 420 124" className="w-full h-auto block" aria-hidden="true">
            {/* Copper / Silicon Grid Lines */}
            <path
              d="M 52 38 H 146 M 176 38 H 244 M 274 38 H 368"
              stroke={isRunning ? '#B6FF00' : isPaused ? '#FFE500' : '#334155'}
              strokeWidth="3"
              strokeDasharray={isStandby ? '5 5' : 'none'}
              fill="none"
            />
            <path
              d="M 260 54 V 78 H 368"
              stroke={isClockPublic ? '#00E5FF' : '#334155'}
              strokeWidth="2.5"
              strokeDasharray={isClockPublic ? 'none' : '4 4'}
              fill="none"
            />

            {/* Node 1: IGNITION */}
            <g transform="translate(52, 38)">
              <circle r="14" fill={!isStandby ? '#B6FF00' : '#FFE500'} stroke="#111116" strokeWidth="2.5" />
              <circle r="4" fill="#111116" />
              <text x="0" y="28" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                01 IGNITION
              </text>
            </g>

            {/* Node 2: ATOMIC TIMER */}
            <g transform="translate(161, 38)">
              <rect x="-15" y="-15" width="30" height="30" rx="6" fill={isRunning ? '#B6FF00' : isPaused ? '#FFE500' : '#1E293B'} stroke="#00E5FF" strokeWidth="2" />
              <circle cx="0" cy="0" r="4" fill={isStandby ? '#00E5FF' : '#111116'} />
              <text x="0" y="28" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                02 ATOMIC
              </text>
            </g>

            {/* Node 3: PUBLIC GATE */}
            <g transform="translate(260, 38)">
              <polygon points="0,-15 15,0 0,15 -15,0" fill={isClockPublic ? '#00E5FF' : '#1E293B'} stroke="#FFE500" strokeWidth="2" />
              <text x="0" y="-21" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                GATE: {isClockPublic ? 'OPEN' : 'LOCKED'}
              </text>
            </g>

            {/* Node 4: PUBLIC /live OUTPUT */}
            <g transform="translate(368, 38)">
              <circle r="14" fill={isLiveOnAir ? '#FF2E93' : '#1E293B'} stroke={isClockPublic ? '#FF2E93' : '#475569'} strokeWidth="2.5" />
              <text x="0" y="28" textAnchor="middle" fill={isLiveOnAir ? '#FF2E93' : '#94A3B8'} fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                04 /LIVE
              </text>
            </g>

            {/* Broadcast Branch Label */}
            <text x="368" y="102" textAnchor="end" fill={isClockPublic ? '#00E5FF' : '#64748B'} fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              {isClockPublic ? 'PUBLIC BROADCAST ON' : 'PUBLIC HIDDEN UNTIL CLICKED'}
            </text>
          </svg>
        </div>

        {/* Center Circuit Core: Launch Action OR Live Going-On Clock */}
        <div className="px-4 pb-5 space-y-4">
          {isStandby ? (
            <div className="bg-[#14141B] rounded-2xl border border-white/10 p-5 text-center space-y-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/65">
                CIRCUIT ARMED · AWAITING IGNITION
              </div>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onLaunchAtomic}
                className="tactile-press w-full py-4 px-5 rounded-2xl bg-[#FFE500] hover:bg-[#FFE500]/95 disabled:opacity-50 text-[#111116] font-mono text-base font-black uppercase tracking-wider border-3 border-[#111116] shadow-[4px_4px_0px_0px_#FF2E93] flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Rocket className="w-5 h-5" />
                <span>{busyAction === 'LAUNCH' ? 'LAUNCHING CLOCK...' : 'LAUNCH 24H TIMER'}</span>
              </button>

              <p className="font-mono text-[11px] text-white/55">
                One tap commits atomic server timestamps (`24:00:00` countdown starts immediately).
              </p>
            </div>
          ) : (
            <div className="bg-[#14141B] rounded-2xl border border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider text-white/60">
                <span className="flex items-center gap-1.5 text-[#B6FF00]">
                  <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse" />
                  <span>{isPaused ? 'CIRCUIT HOLD · PAUSED' : 'SIGNAL ACTIVE · RUNNING'}</span>
                </span>
                <span>{snap.progressPct.toFixed(1)}% ELAPSED</span>
              </div>

              {/* Compact Precision Chronometer Readout */}
              <div
                role="timer"
                aria-live="off"
                className="flex items-center justify-center gap-1 sm:gap-1.5"
              >
                <MechanicalDigitDrum size="compact" digit={digits[0]} color="#00E5FF" shadowColor="#00E5FF" maxDigit={2} />
                <MechanicalDigitDrum size="compact" digit={digits[1]} color="#00E5FF" shadowColor="#00E5FF" maxDigit={9} />
                <span className="font-mono text-xl font-black text-white/40 px-0.5">:</span>
                <MechanicalDigitDrum size="compact" digit={digits[2]} color="#B6FF00" shadowColor="#B6FF00" maxDigit={5} />
                <MechanicalDigitDrum size="compact" digit={digits[3]} color="#B6FF00" shadowColor="#B6FF00" maxDigit={9} />
                <span className="font-mono text-xl font-black text-white/40 px-0.5">:</span>
                <MechanicalDigitDrum size="compact" digit={digits[4]} color="#FF2E93" shadowColor="#FF2E93" maxDigit={5} />
                <MechanicalDigitDrum size="compact" digit={digits[5]} color="#FF2E93" shadowColor="#FF2E93" maxDigit={9} />
              </div>

              <button
                type="button"
                onClick={onSwitchToControlTab}
                className="w-full py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 font-mono text-xs font-black uppercase text-white cursor-pointer transition-colors"
              >
                Open Full Control Deck →
              </button>
            </div>
          )}

          {/* Dedicated "Go Live" Gate Switch (Public clock stays hidden until admin clicks Go Live) */}
          <div className="bg-[#14141B] rounded-2xl border border-white/10 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-xs font-black uppercase flex items-center gap-1.5 text-white">
                <Radio className={`w-4 h-4 ${isClockPublic ? 'text-[#00E5FF]' : 'text-white/40'}`} />
                <span>Public /live Gate</span>
              </div>
              <p className="text-[11px] text-white/60 mt-0.5">
                {isClockPublic
                  ? 'Participants can view the live timer on /live now.'
                  : 'Off-air until you enable Go Live.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isClockPublic}
              aria-label="Go Live Public Clock Toggle"
              disabled={busyAction !== null}
              onClick={onTogglePublic}
              className={`tactile-press shrink-0 px-4 py-2.5 rounded-xl font-mono text-xs font-black uppercase border-2 border-[#111116] inline-flex items-center gap-1.5 cursor-pointer ${
                isClockPublic
                  ? 'bg-[#B6FF00] text-[#111116] shadow-[3px_3px_0px_0px_#00E5FF]'
                  : 'bg-white text-[#111116] shadow-[3px_3px_0px_0px_#FFE500]'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isClockPublic ? 'ON-AIR' : 'GO LIVE'}</span>
            </button>
          </div>

          {/* Mobile-Friendly Quick Actions Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/admin/clock/launch"
              className="tactile-press py-3 px-3 rounded-xl bg-[#FFE500] text-[#111116] font-mono text-[11px] font-black uppercase border-2 border-[#111116] flex items-center justify-center gap-1.5 text-center"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>Projector Launch</span>
            </Link>
            <Link
              to="/live"
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-press py-3 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-mono text-[11px] font-black uppercase border border-white/20 flex items-center justify-center gap-1.5 text-center"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Inspect /live</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Authoritative Integrity Notice */}
      <div className="px-4 py-2.5 rounded-xl bg-white border-2 border-[#111116] flex items-center gap-2 font-mono text-[11px] text-[#111116]/75">
        <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
        <span>Circuit actions write atomically to Supabase `event_state` and sync `/live` automatically.</span>
      </div>
    </div>
  );
}
