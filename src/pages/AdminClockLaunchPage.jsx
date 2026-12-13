import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Lock } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import CelestialStageCanvas, {
  ArenaNeoBrutalistBackdrop,
  VeltraxxWordmark
} from '../components/live/CelestialStageCanvas';
import { adminClockCommand, getAdminOverview, getFreshCoordinatorToken } from '../lib/api';
import { ARENA_DURATION_MS } from '../lib/arenaClock';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { supabase } from '../lib/supabaseClient';
import '../components/live/celestialArena.css';

const IS_MOCK_ENV = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * VIP Stage Launch Page (/admin/clock/launch & /launch).
 * Clean single-screen Neo-Brutalist ceremonial launch matching VELTRAXX 2.0's identity:
 * One click on LAUNCH 24H ARENA immediately executes server launch and
 * replaces this UI smoothly with VELTRAXX 2.0 IS LIVE + the running 24H countdown.
 */
export default function AdminClockLaunchPage() {
  const prefersReducedMotion = useReducedMotion();
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [eventState, setEventState] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [launcherName, setLauncherName] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchError, setLaunchError] = useState('');

  const launchInFlightRef = useRef(false);
  const unmountedRef = useRef(false);

  const fetchState = useCallback(async () => {
    const snap = await getLiveArenaSnapshot().catch(() => null);
    if (!unmountedRef.current && snap?.eventState) {
      setEventState(snap.eventState);
      if (Number.isFinite(snap.serverOffsetMs)) {
        setServerOffsetMs(snap.serverOffsetMs);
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
        await fetchState();
        if (!unmountedRef.current) {
          setAuthorized(true);
          setAuthReady(true);
        }
      } catch {
        if (!unmountedRef.current) {
          setAuthorized(false);
          setAuthReady(true);
        }
      }
    })();

    return () => {
      unmountedRef.current = true;
    };
  }, [fetchState]);

  useEffect(() => {
    if (!authorized) return;
    let channel = null;
    if (!IS_MOCK_ENV && supabase) {
      try {
        channel = supabase
          .channel('veltraxx_vip_launch_sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'event_state', filter: 'id=eq.1' },
            () => fetchState()
          )
          .subscribe();
      } catch {}
    }
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchState();
    }, 15000);
    return () => {
      clearInterval(id);
      if (channel && supabase) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [authorized, fetchState]);

  const handleImmediateLaunch = async () => {
    const currentStatus = String(eventState?.clock_state || 'STOPPED').toUpperCase();
    if (launchInFlightRef.current || currentStatus !== 'STOPPED') return;

    launchInFlightRef.current = true;
    setIsLaunching(true);
    setLaunchError('');

    try {
      const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
      const token = (raw ? JSON.parse(raw)?.token : null) || (await getFreshCoordinatorToken());

      const res = await adminClockCommand(token, {
        op: 'launch_clock_atomic',
        duration_ms: ARENA_DURATION_MS
      });

      if (!unmountedRef.current) {
        const nextOffset = res?.server_now_utc
          ? Date.parse(res.server_now_utc) - Date.now()
          : serverOffsetMs;
        if (Number.isFinite(nextOffset)) {
          setServerOffsetMs(nextOffset);
        }
        if (res?.event_state) {
          setEventState(res.event_state);
        } else {
          await fetchState();
        }
      }
    } catch (err) {
      if (err?.alreadyRunning || err?.statusCode === 409) {
        await fetchState();
      } else if (!unmountedRef.current) {
        setLaunchError(err?.message || 'Unable to reach stage timer server. Please try again.');
      }
    } finally {
      launchInFlightRef.current = false;
      if (!unmountedRef.current) {
        setIsLaunching(false);
      }
    }
  };

  if (!authReady) {
    return (
      <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-6 bg-[#FBFBFB] overflow-hidden">
        <SeoHead route="/admin/clock/launch" />
        <ArenaNeoBrutalistBackdrop />
        <p className="relative z-10 font-mono text-xs font-black uppercase tracking-widest text-[#111116]">
          Verifying Coordinator Authority...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-6 bg-[#FBFBFB] overflow-hidden">
        <SeoHead route="/admin/clock/launch" />
        <ArenaNeoBrutalistBackdrop />
        <div className="relative z-10 max-w-md w-full bg-white text-[#111116] rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#111116]" />
          </div>
          <h1 className="text-2xl font-black">Coordinator Sign-In Required</h1>
          <p className="text-sm text-[#111116]/75">
            Sign in through the Coordinator Console first, then return here for the VIP Stage Launch page.
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#FFE500] text-[#111116] font-mono text-xs font-black uppercase border-2 border-[#111116] shadow-[3px_3px_0px_#111116]"
          >
            Open Coordinator Login
          </Link>
        </div>
      </div>
    );
  }

  const clockStatus = String(eventState?.clock_state || 'STOPPED').toUpperCase();
  const isStandby = clockStatus === 'STOPPED';

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between bg-[#FBFBFB] text-[#111116] overflow-hidden">
      <SeoHead route="/admin/clock/launch" />

      <AnimatePresence mode="wait">
        {isStandby ? (
          <motion.div
            key="vip-launch-standby"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex-1 flex flex-col justify-between min-h-[100dvh]"
          >
            <ArenaNeoBrutalistBackdrop variant="launch" />

            {/* Clean Fullscreen Ceremony Content (Fits Single Viewport Without Scroll) */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-5 text-center max-w-2xl mx-auto w-full gap-4">
              <VeltraxxWordmark />

              <div className="space-y-1">
                <h1 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-[#111116]">
                  Official 24-Hour Stage Launch
                </h1>
                <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[#111116]/70">
                  Stage status: {clockStatus}
                </p>
              </div>

              <div className="w-full max-w-md text-left space-y-1.5">
                <label
                  htmlFor="vx-vip-launcher-name"
                  className="block font-mono text-[11px] font-black uppercase tracking-wider text-[#111116]/80"
                >
                  Chief Guest / Dignitary / Faculty In-Charge
                </label>
                <input
                  id="vx-vip-launcher-name"
                  type="text"
                  value={launcherName}
                  onChange={(e) => setLauncherName(e.target.value)}
                  placeholder="e.g. Dr. Principal / Head of Department"
                  className="w-full h-11 px-4 rounded-xl bg-white border-3 border-[#111116] shadow-[3px_3px_0px_#111116] text-sm font-bold text-[#111116] placeholder:text-[#111116]/40 focus:outline-none focus:ring-2 focus:ring-[#FFE500]"
                />
              </div>

              {/* Single Prominent Circular Launch Dome */}
              <div className="vx-launch-dome-wrap">
                <div className="vx-launch-sonar" />
                <button
                  type="button"
                  onClick={handleImmediateLaunch}
                  disabled={isLaunching}
                  className="vx-launch-dome-btn"
                  aria-label="LAUNCH 24H ARENA"
                >
                  <span className="vx-launch-dome-gloss" aria-hidden="true" />
                  <svg
                    width="56"
                    height="56"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                    className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 drop-shadow-[0_2px_4px_rgba(17,17,22,0.28)]"
                  >
                    {/* Three Yellow Radial Sparks */}
                    <path d="M44 9L46 17" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
                    <path d="M55 15L49 21" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
                    <path d="M58 26L50 27" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
                    {/* Crisp White Outlined Rocket Angled Up-Right */}
                    <path
                      d="M42 20C33.5 21 26.5 26 22 33L14 34L19 41L23 45L30 50L31 42C38 37.5 43 30.5 44 22C44 20.8 43.2 20 42 20Z"
                      stroke="#FFFFFF"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="33.5" cy="30.5" r="2.6" fill="#FFFFFF" />
                    <path
                      d="M17.5 46.5C15 49 12.5 50.5 11 53C13.5 51.5 15 49 17.5 46.5Z"
                      fill="#FFFFFF"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="relative z-10 text-[1.05rem] sm:text-xl font-black uppercase tracking-wide text-white max-w-[162px] leading-[1.12] drop-shadow-[0_2px_2px_rgba(17,17,22,0.3)]">
                    {isLaunching ? 'LAUNCHING...' : 'LAUNCH 24H ARENA'}
                  </span>
                </button>
              </div>

              {launchError && (
                <p
                  role="alert"
                  className="font-mono text-xs font-bold text-white bg-[#FF2E93] border-2 border-[#111116] px-4 py-2 rounded-xl shadow-[3px_3px_0px_#111116]"
                >
                  {launchError}
                </p>
              )}
            </main>

            <footer className="relative z-10 w-full px-4 py-3 text-center font-mono text-[11px] text-[#111116]/60 bg-[#FBFBFB]/75 border-t border-[#111116]/10">
              Sri Shakthi Institute of Engineering and Technology · Department of Electronics Engineering (VLSI Design and Technology)
            </footer>
          </motion.div>
        ) : (
          <motion.div
            key="vip-launch-live-clock"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex-1 flex flex-col justify-between min-h-[100dvh]"
          >
            <CelestialStageCanvas
              eventState={eventState}
              serverOffsetMs={serverOffsetMs}
              mode="stage"
              isPublicAndReady
              heroTitle={clockStatus === 'FINISHED' ? 'VELTRAXX 2.0 CONCLUDED' : 'VELTRAXX 2.0 IS LIVE'}
              heroSubtitle={
                launcherName.trim()
                  ? `Inaugurated by ${launcherName.trim()}`
                  : '24-Hour Continuous Onsite VLSI & Hardware Hackathon'
              }
            />

            <footer className="relative z-10 w-full px-4 py-3 text-center font-mono text-[11px] text-[#111116]/60 bg-[#FBFBFB]/75 border-t border-[#111116]/10">
              Sri Shakthi Institute of Engineering and Technology · Department of Electronics Engineering (VLSI Design and Technology)
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
