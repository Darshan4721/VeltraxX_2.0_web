import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Lock, Rocket } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import CelestialStageCanvas from '../components/live/CelestialStageCanvas';
import SiliconHorizonBg from '../components/live/SiliconHorizonBg';
import veltraxxLogo from '../assets/veltraxx-logo.png';
import veltraxxLogoDark from '../assets/veltraxx-logo-dark.png';
import { adminClockCommand, getAdminOverview, getFreshCoordinatorToken } from '../lib/api';
import { ARENA_DURATION_MS, getSiliconHorizonTheme } from '../lib/arenaClock';
import { getLiveArenaSnapshot } from '../lib/publicApi';
import { supabase } from '../lib/supabaseClient';
import '../components/live/celestialArena.css';

const IS_MOCK_ENV = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * VIP Stage Launch Page (/admin/clock/launch & /launch).
 * Single-screen ceremonial view for the principal / chief guest / dignitary:
 * One click on LAUNCH 24H ARENA immediately executes server launch and
 * smoothly transitions directly into VELTRAXX 2.0 IS LIVE + running 24H clock.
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
      // Server-side atomic duplicate-launch protection (409 already_running):
      // pull authoritative running state immediately instead of showing a restart option.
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

  const horizonTheme = useMemo(
    () => getSiliconHorizonTheme(Date.now() + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0)),
    [serverOffsetMs]
  );

  if (!authReady) {
    return (
      <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-6 overflow-hidden">
        <SeoHead route="/admin/clock/launch" />
        <SiliconHorizonBg theme={horizonTheme} />
        <p
          className={`relative z-10 font-mono text-xs font-black uppercase tracking-widest ${
            horizonTheme.isDark ? 'text-[#FFE500]' : 'text-[#111116]'
          }`}
        >
          Verifying Coordinator Authority...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-6 overflow-hidden">
        <SeoHead route="/admin/clock/launch" />
        <SiliconHorizonBg theme={horizonTheme} />
        <div className="relative z-10 max-w-md w-full bg-[#0D0D11]/95 text-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#111116]" />
          </div>
          <h1 className="text-2xl font-black text-white">Coordinator Sign-In Required</h1>
          <p className="text-sm text-white/75">
            Sign in through the Coordinator Console first, then return here for the VIP Stage Launch page.
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#FFE500] text-[#111116] font-mono text-xs font-black uppercase border-2 border-[#111116]"
          >
            Open Coordinator Login
          </Link>
        </div>
      </div>
    );
  }

  const clockStatus = String(eventState?.clock_state || 'STOPPED').toUpperCase();
  const isStandby = clockStatus === 'STOPPED';
  const activeLogo = horizonTheme.isDark ? veltraxxLogoDark : veltraxxLogo;
  const textInk = horizonTheme.isDark ? 'text-white' : 'text-[#111116]';
  const mutedInk = horizonTheme.isDark ? 'text-white/75' : 'text-[#111116]/75';

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden">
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
            <SiliconHorizonBg theme={horizonTheme} />

            {/* Clean Fullscreen Ceremony Content (Fits Single Viewport Without Scroll) */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 text-center max-w-2xl mx-auto w-full gap-5">
              {/* Official Event Logo */}
              <img
                src={activeLogo}
                alt="VELTRAXX 2.0"
                className="h-11 sm:h-14 w-auto object-contain select-none"
              />

              {/* Title + Plain-Text Status */}
              <div className="space-y-1.5">
                <h1 className={`text-2xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight ${textInk}`}>
                  Official 24-Hour Stage Launch
                </h1>
                <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-widest ${mutedInk}`}>
                  Stage status: {clockStatus}
                </p>
              </div>

              {/* Dignitary Input Field */}
              <div className="w-full max-w-md text-left space-y-1.5">
                <label
                  htmlFor="vx-vip-launcher-name"
                  className={`block font-mono text-[11px] font-bold uppercase tracking-wider ${mutedInk}`}
                >
                  Chief Guest / Dignitary / Faculty In-Charge
                </label>
                <input
                  id="vx-vip-launcher-name"
                  type="text"
                  value={launcherName}
                  onChange={(e) => setLauncherName(e.target.value)}
                  placeholder="e.g. Dr. Principal / Head of Department"
                  className={`w-full h-11 px-4 rounded-xl border-2 focus:outline-none text-sm font-semibold ${
                    horizonTheme.isDark
                      ? 'bg-[#0D0D11]/85 border-white/25 text-white placeholder:text-white/40 focus:border-[#FFE500]'
                      : 'bg-white/90 border-[#111116] text-[#111116] placeholder:text-[#111116]/45 focus:border-[#0055FF]'
                  }`}
                />
              </div>

              {/* Single Prominent Circular Launch Button */}
              <div className="vx-launch-dome-wrap">
                <div className="vx-launch-sonar" />
                <button
                  type="button"
                  onClick={handleImmediateLaunch}
                  disabled={isLaunching}
                  className="vx-launch-dome-btn"
                  aria-label="LAUNCH 24H ARENA"
                >
                  <Rocket className="w-8 h-8 text-white drop-shadow" />
                  <span className="text-base sm:text-lg font-black uppercase tracking-wider text-white px-4 leading-tight">
                    {isLaunching ? 'LAUNCHING...' : 'LAUNCH 24H ARENA'}
                  </span>
                </button>
              </div>

              {launchError && (
                <p
                  role="alert"
                  className="font-mono text-xs font-bold text-[#FF2E93] bg-[#0D0D11]/90 px-4 py-2 rounded-lg"
                >
                  {launchError}
                </p>
              )}
            </main>

            <footer className="absolute bottom-0 left-0 right-0 z-10 w-full px-4 py-3 text-center font-mono text-[11px] text-white/65 pointer-events-none">
              Sri Shakthi Institute of Engineering and Technology · Department of Electronics Engineering (VLSI Design and Technology)
            </footer>
          </motion.div>
        ) : (
          <motion.div
            key="vip-launch-live-clock"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex-1 flex flex-col min-h-[100dvh]"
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

            <footer className="absolute bottom-0 left-0 right-0 z-10 w-full px-4 py-3 text-center font-mono text-[11px] text-white/65 pointer-events-none">
              Sri Shakthi Institute of Engineering and Technology · Department of Electronics Engineering (VLSI Design and Technology)
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
