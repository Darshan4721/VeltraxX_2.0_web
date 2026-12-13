import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, Lock, Rocket, ShieldCheck, Sliders } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import CelestialStageCanvas, { IgnitionSequenceOverlay } from '../components/live/CelestialStageCanvas';
import { adminStartClockPreset, getAdminOverview, getFreshCoordinatorToken } from '../lib/api';
import { ARENA_DURATION_MS } from '../lib/arenaClock';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { supabase } from '../lib/supabaseClient';

const IS_MOCK_ENV = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * VIP Stage Launch Pad (/admin/clock/launch & /launch).
 * Coordinator-authenticated ceremonial opening pad with Dignitary input,
 * massive 240px 3D Red Launch Button, safety confirmation modal, and 3-2-1 LIVE burst.
 */
export default function AdminClockLaunchPage() {
  const prefersReducedMotion = useReducedMotion();
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [eventState, setEventState] = useState(null);
  const [launcherName, setLauncherName] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [ignitionStep, setIgnitionStep] = useState(null);
  const [launchError, setLaunchError] = useState('');
  const [launchSucceeded, setLaunchSucceeded] = useState(false);

  const modalRef = useRef(null);
  const timersRef = useRef([]);
  const unmountedRef = useRef(false);

  const fetchState = useCallback(async () => {
    const snap = await getLiveArenaSnapshot().catch(() => null);
    if (!unmountedRef.current && snap?.eventState) {
      setEventState(snap.eventState);
      if (String(snap.eventState.clock_state || '').toUpperCase() === 'RUNNING') {
        setLaunchSucceeded(true);
      }
    }
    return snap;
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    (async () => {
      try {
        let token = null;
        try {
          const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
          token = raw ? JSON.parse(raw)?.token : null;
        } catch {}
        if (!token) token = await getFreshCoordinatorToken();
        if (!token) {
          if (!unmountedRef.current) {
            setAuthorized(false);
            setAuthReady(true);
          }
          return;
        }
        await getAdminOverview(token);
        if (!unmountedRef.current) {
          setAuthorized(true);
          setAuthReady(true);
        }
        await fetchState();
      } catch {
        if (!unmountedRef.current) {
          setAuthorized(false);
          setAuthReady(true);
        }
      }
    })();

    return () => {
      unmountedRef.current = true;
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, [fetchState]);

  useEffect(() => {
    if (!authorized) return;
    let channel = null;
    if (!IS_MOCK_ENV && supabase) {
      try {
        channel = supabase
          .channel('veltraxx_launch_pad_sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'event_state', filter: 'id=eq.1' },
            () => fetchState()
          )
          .subscribe();
      } catch {}
    }
    const id = setInterval(fetchState, 12000);
    return () => {
      clearInterval(id);
      if (channel && supabase) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [authorized, fetchState]);

  // Modal Escape key & focus trap
  useEffect(() => {
    if (!showConfirmModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowConfirmModal(false);
    };
    window.addEventListener('keydown', onKey);
    const firstBtn = modalRef.current?.querySelector('button');
    firstBtn?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [showConfirmModal]);

  const runIgnitionSequence = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    setIgnitionStep(3);
    timersRef.current.push(setTimeout(() => setIgnitionStep(2), 950));
    timersRef.current.push(setTimeout(() => setIgnitionStep(1), 1900));
    timersRef.current.push(setTimeout(() => setIgnitionStep('LIVE'), 2850));
    timersRef.current.push(setTimeout(() => setIgnitionStep(null), 4000));
  }, []);

  const handleConfirmLaunch = async () => {
    if (isLaunching) return;
    setShowConfirmModal(false);
    setIsLaunching(true);
    setLaunchError('');

    try {
      const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
      const token = (raw ? JSON.parse(raw)?.token : null) || (await getFreshCoordinatorToken());
      const currentState = String(eventState?.clock_state || 'STOPPED').toUpperCase();

      runIgnitionSequence();
      const res = await adminStartClockPreset(token, ARENA_DURATION_MS, currentState);
      if (!unmountedRef.current && res?.event_state) {
        setEventState(res.event_state);
      }
      if (!unmountedRef.current) {
        setLaunchSucceeded(true);
      }
      await fetchState();
    } catch (err) {
      if (!unmountedRef.current) {
        setLaunchError(err?.message || 'Unable to trigger stage launch on server.');
      }
    } finally {
      if (!unmountedRef.current) setIsLaunching(false);
    }
  };

  if (!authReady) {
    return (
      <div className="vx-arena-stage items-center justify-center p-6 text-center">
        <SeoHead route="/admin/clock/launch" />
        <p className="font-mono text-xs font-black uppercase tracking-widest text-[#FFE500]">
          Verifying Coordinator Authority...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="vx-arena-stage items-center justify-center p-6">
        <SeoHead route="/admin/clock/launch" />
        <div className="relative z-10 max-w-md w-full vx-clock-bezel">
          <div className="vx-clock-core text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
              <Lock className="w-7 h-7 text-[#111116]" />
            </div>
            <h1 className="text-2xl font-black text-white">Coordinator Sign-In Required</h1>
            <p className="text-sm text-white/70">
              Sign in through the Coordinator Console first, then return here for the VIP Stage Launch Pad.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFE500] text-[#111116] font-mono text-xs font-black uppercase border-2 border-[#111116]"
            >
              <span>Open Coordinator Login</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentStatus = String(eventState?.clock_state || 'STOPPED').toUpperCase();
  const isRunning = currentStatus === 'RUNNING';

  return (
    <div className="vx-arena-stage">
      <SeoHead route="/admin/clock/launch" />
      <IgnitionSequenceOverlay step={ignitionStep} />

      {/* Top Ceremony Header */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Link to="/" className="text-xl font-black tracking-wider text-white">
            VELTRAXX <span className="text-[#FFE500]">2.0</span>
          </Link>
          <span className="px-3 py-1 rounded-full bg-[#FF2E93]/20 border border-[#FF2E93]/50 font-mono text-[11px] font-black uppercase tracking-widest text-[#FF2E93]">
            VIP STAGE LAUNCH PAD
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/live"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-[#00E5FF]/20 border border-white/15 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>Open Public Arena</span>
          </Link>
          <Link
            to="/admin/clock/control"
            className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-[#FFE500]/20 border border-white/15 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sliders className="w-3.5 h-3.5 text-[#FFE500]" />
            <span>Timer Admin</span>
          </Link>
          <Link
            to="/admin"
            className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-[#B6FF00]" />
            <span>Desk Admin</span>
          </Link>
        </nav>
      </header>

      {/* Main Launch Console */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl vx-clock-bezel">
          <div className="vx-clock-core flex flex-col items-center text-center gap-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 font-mono text-xs font-black uppercase tracking-widest text-white/85">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRunning ? 'bg-[#B6FF00] animate-pulse' : 'bg-[#FFE500]'
                }`}
              />
              <span>STAGE STATUS: {currentStatus}</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                Official 24-Hour Stage Launch
              </h1>
              <p className="text-sm text-white/70 max-w-lg mx-auto leading-relaxed">
                Press the ignition dome below to initiate the 24-hour continuous hackathon countdown across the main auditorium projector and participant screens.
              </p>
            </div>

            {/* Dignitary / Chief Guest Input */}
            <div className="w-full max-w-md text-left space-y-2">
              <label
                htmlFor="vx-launcher-name"
                className="block font-mono text-xs font-bold uppercase tracking-wider text-white/75"
              >
                Chief Guest / Dignitary / Faculty In-Charge:
              </label>
              <input
                id="vx-launcher-name"
                type="text"
                value={launcherName}
                onChange={(e) => setLauncherName(e.target.value)}
                placeholder="e.g. Dr. Principal / Head of Department"
                className="w-full h-12 px-4 rounded-xl bg-white/5 border-2 border-white/20 focus:border-[#FFE500] focus:outline-none text-white font-semibold text-sm placeholder:text-white/35"
              />
            </div>

            {/* 240px Tactile 3D Red Ignition Dome */}
            <div className="vx-launch-dome-wrap">
              <div className="vx-launch-sonar" />
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={isLaunching}
                className="vx-launch-dome-btn"
                title="Click to Initiate 24-Hour Hackathon Clock"
              >
                <Rocket className="w-9 h-9 text-white drop-shadow" />
                <span className="text-base sm:text-lg font-black uppercase tracking-wider text-white px-4 leading-tight">
                  {isRunning ? 'RE-IGNITE 24H CLOCK' : 'LAUNCH 24H ARENA'}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
                  CLICK TO START COUNTDOWN
                </span>
              </button>
            </div>

            {launchError && (
              <div role="alert" className="w-full max-w-md p-3.5 rounded-xl bg-[#FF2E93]/15 border border-[#FF2E93] font-mono text-xs font-bold text-white">
                {launchError}
              </div>
            )}

            {launchSucceeded && (
              <div className="w-full max-w-xl p-4 rounded-2xl bg-[#B6FF00]/12 border-2 border-[#B6FF00]/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-7 h-7 text-[#B6FF00] shrink-0" />
                  <div>
                    <div className="font-mono text-xs font-black uppercase text-[#B6FF00]">
                      Arena Clock is Actively Running!
                    </div>
                    <p className="text-xs text-white/80 mt-0.5">
                      {launcherName.trim()
                        ? `Initiated by ${launcherName.trim()}.`
                        : 'Broadcast active across projection & operator monitors.'}
                    </p>
                  </div>
                </div>
                <Link
                  to="/live"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#B6FF00] text-[#111116] font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>View Live Screen</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Post-Launch Live Celestial Stage Monitor Preview */}
      {isRunning && !ignitionStep && (
        <section className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-10">
          <CelestialStageCanvas
            eventState={eventState}
            mode="stage"
            isPublicAndReady
            showOrbitTrack
          />
        </section>
      )}

      {/* Safety Confirmation Modal */}
      <AnimatePresence mode="wait">
        {showConfirmModal && (
          <motion.div
            key="launch-confirm-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="launch-confirm-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowConfirmModal(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              ref={modalRef}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#111116] border-3 border-[#FFE500] rounded-3xl p-6 shadow-[8px_8px_0px_#000000] space-y-4 text-left"
            >
              <div className="flex items-center gap-2.5 text-[#FFE500]">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h2 id="launch-confirm-title" className="text-lg font-black text-white">
                  Confirm Official Stage Launch
                </h2>
              </div>

              <div className="space-y-3 text-sm text-white/80 leading-relaxed">
                <p>
                  Are you ready to officially start the <strong className="text-white">24-Hour Hackathon Countdown Clock</strong> for VELTRAXX 2.0?
                </p>
                {launcherName.trim() && (
                  <div className="p-3 rounded-xl bg-white/5 border border-white/15 font-mono text-xs text-white inline-flex items-center gap-2 w-full">
                    <ShieldCheck className="w-4 h-4 text-[#B6FF00]" />
                    <span>Launching as: <strong>{launcherName.trim()}</strong></span>
                  </div>
                )}
                <p className="text-xs text-white/60">
                  This broadcasts the 3-2-1 ignition sequence and starts the server-authoritative clock immediately.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-mono text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLaunch}
                  className="px-5 py-2.5 rounded-xl bg-[#FF1744] hover:bg-[#d50026] text-white font-mono text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Rocket className="w-4 h-4" />
                  <span>Confirm &amp; Launch Now</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-center font-mono text-[11px] text-white/60">
        <span>Sri Shakthi Institute of Engineering and Technology · ECE / VDT</span>
        <span>VELTRAXX 2.0 Official Stage Launch Controller</span>
      </footer>
    </div>
  );
}
