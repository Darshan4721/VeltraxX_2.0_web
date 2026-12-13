import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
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
 * Single-stage cinematic launch flow:
 * - Before launch: enlarged logo/wordmark, Official 24-Hour Stage Launch heading, and oversized LAUNCH 24H ARENA dome.
 * - On click: fires authoritative launch immediately while converging all surrounding shapes and hardware wings into center,
 *   flashing a yellow shockwave, expanding the obsidian countdown chassis, and orbiting perimeter shapes back to live float.
 */
export default function AdminClockLaunchPage() {
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [eventState, setEventState] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isConverging, setIsConverging] = useState(false);
  const [justLaunched, setJustLaunched] = useState(false);
  const [launchError, setLaunchError] = useState('');

  const launchInFlightRef = useRef(false);
  const unmountedRef = useRef(false);
  const stageRootRef = useRef(null);
  const domeRef = useRef(null);
  const rocketRef = useRef(null);
  const labelRef = useRef(null);
  const flashRingRef = useRef(null);
  const titleWrapRef = useRef(null);
  const orbitReleaseRef = useRef(null);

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
      orbitReleaseRef.current?.kill?.();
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

  const runAct1Converge = () =>
    new Promise((resolve) => {
      const root = stageRootRef.current;
      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!root || reduced) {
        setTimeout(resolve, 120);
        return;
      }

      const nodes = Array.from(root.querySelectorAll('.vx-float-node'));
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      const tl = gsap.timeline({ onComplete: resolve });

      // Pull every floating shape and wing plate toward the central launch dome
      nodes.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const isWing = el.hasAttribute('data-converge-wing');
        const pullX = isWing ? 0.96 : 0.78;
        const pullY = isWing ? 0.92 : 0.74;
        const dx = (cx - (rect.left + rect.width / 2)) * pullX;
        const dy = (cy - (rect.top + rect.height / 2)) * pullY;

        tl.to(
          el,
          {
            x: dx,
            y: dy,
            scale: isWing ? 0.82 : 0.58,
            rotation: idx % 2 === 0 ? 18 : -18,
            opacity: isWing ? 0.95 : 0.78,
            duration: 0.42,
            ease: 'power3.in',
            force3D: true
          },
          0
        );
      });

      if (rocketRef.current) {
        tl.to(
          rocketRef.current,
          { y: -64, x: 24, scale: 1.25, opacity: 0, duration: 0.24, ease: 'power2.in', force3D: true },
          0
        );
      }

      if (labelRef.current) {
        tl.to(labelRef.current, { opacity: 0, scale: 0.72, duration: 0.16, ease: 'power2.in', force3D: true }, 0);
      }

      if (domeRef.current) {
        tl.to(
          domeRef.current,
          { scale: 0.28, rotation: -14, opacity: 0.2, duration: 0.42, ease: 'power3.in', force3D: true },
          0.02
        );
      }

      if (flashRingRef.current) {
        tl.fromTo(
          flashRingRef.current,
          { scale: 0.35, opacity: 0 },
          { scale: 1.9, opacity: 0.95, duration: 0.26, ease: 'power2.out', force3D: true },
          0.2
        ).to(flashRingRef.current, { opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.4);
      }
    });

  const runAct3OrbitRelease = () => {
    const root = stageRootRef.current;
    if (!root) {
      setIsConverging(false);
      return;
    }

    const nodes = Array.from(root.querySelectorAll('.vx-float-node'));
    orbitReleaseRef.current?.kill?.();

    const tl = gsap.timeline({
      onComplete: () => {
        setIsConverging(false);
      }
    });

    if (titleWrapRef.current) {
      tl.fromTo(
        titleWrapRef.current,
        { y: 14, opacity: 0.15 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out', force3D: true },
        0
      );
    }

    tl.to(
      nodes,
      {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        opacity: 1,
        duration: 0.62,
        stagger: { amount: 0.12, from: 'center' },
        ease: 'power3.out',
        force3D: true
      },
      0.04
    );

    orbitReleaseRef.current = tl;
  };

  const handleImmediateLaunch = async () => {
    const currentStatus = String(eventState?.clock_state || 'STOPPED').toUpperCase();
    if (launchInFlightRef.current || currentStatus !== 'STOPPED') return;

    launchInFlightRef.current = true;
    setIsLaunching(true);
    setIsConverging(true);
    setLaunchError('');

    try {
      const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
      const token = (raw ? JSON.parse(raw)?.token : null) || (await getFreshCoordinatorToken());

      const serverPromise = adminClockCommand(token, {
        op: 'launch_clock_atomic',
        duration_ms: ARENA_DURATION_MS
      });

      const convergePromise = runAct1Converge();
      const [res] = await Promise.all([serverPromise, convergePromise]);

      if (!unmountedRef.current) {
        const nextOffset = res?.server_now_utc
          ? Date.parse(res.server_now_utc) - Date.now()
          : serverOffsetMs;
        if (Number.isFinite(nextOffset)) {
          setServerOffsetMs(nextOffset);
        }
        setJustLaunched(true);
        if (res?.event_state) {
          setEventState(res.event_state);
        } else {
          await fetchState();
        }
        requestAnimationFrame(() => runAct3OrbitRelease());
      }
    } catch (err) {
      if (err?.alreadyRunning || err?.statusCode === 409) {
        await fetchState();
        requestAnimationFrame(() => runAct3OrbitRelease());
      } else if (!unmountedRef.current) {
        // Recover elements cleanly if launch command failed
        const root = stageRootRef.current;
        if (root) {
          const nodes = Array.from(root.querySelectorAll('.vx-float-node'));
          gsap.to(nodes, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.35 });
          if (domeRef.current) gsap.to(domeRef.current, { scale: 1, rotation: 0, opacity: 1, duration: 0.35 });
          if (rocketRef.current) gsap.to(rocketRef.current, { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.35 });
          if (labelRef.current) gsap.to(labelRef.current, { scale: 1, opacity: 1, duration: 0.35 });
        }
        setIsConverging(false);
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
    <div
      ref={stageRootRef}
      className="relative min-h-[100dvh] w-full flex flex-col justify-between bg-[#FBFBFB] text-[#111116] overflow-hidden"
    >
      <SeoHead route="/admin/clock/launch" />

      {/* Persistent Unified Backdrop (Never unmounts across launch convergence!) */}
      <ArenaNeoBrutalistBackdrop
        variant={isStandby ? 'launch' : 'arena'}
        suspended={isConverging}
      />

      {/* Unified Center Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 text-center max-w-6xl mx-auto w-full gap-5 sm:gap-7">
        <div ref={titleWrapRef} className="flex flex-col items-center text-center gap-2">
          <VeltraxxWordmark />
          {isStandby ? (
            <h1 className="vx-font-display text-xl sm:text-3xl lg:text-[2.25rem] font-extrabold tracking-tight text-[#111116] mt-1 max-w-2xl">
              Official 24-Hour Stage Launch
            </h1>
          ) : (
            <>
              <h1 className="vx-font-display text-xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#111116] mt-1">
                {clockStatus === 'FINISHED' ? 'VELTRAXX 2.0 CONCLUDED' : 'VELTRAXX 2.0 IS LIVE'}
              </h1>
              <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[#111116]/70">
                24-Hour Continuous Onsite VLSI & Hardware Hackathon
              </p>
            </>
          )}
        </div>

        {isStandby ? (
          <div className="relative flex flex-col items-center justify-center gap-4">
            {/* Convergence Impact Energy Flash Ring */}
            <div
              ref={flashRingRef}
              aria-hidden="true"
              className="pointer-events-none absolute w-72 h-72 rounded-full border-[14px] border-[#FFE500] opacity-0"
            />

            <div className="vx-launch-dome-wrap">
              <div className="vx-launch-sonar" />
              <button
                ref={domeRef}
                type="button"
                onClick={handleImmediateLaunch}
                disabled={isLaunching}
                className="vx-launch-dome-btn"
                aria-label="LAUNCH 24H ARENA"
              >
                <span className="vx-launch-dome-gloss" aria-hidden="true" />
                <svg
                  ref={rocketRef}
                  width="64"
                  height="64"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  className="relative z-10 w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_2px_4px_rgba(17,17,22,0.28)]"
                >
                  <path d="M44 9L46 17" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
                  <path d="M55 15L49 21" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
                  <path d="M58 26L50 27" stroke="#FFE500" strokeWidth="4" strokeLinecap="round" />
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
                <span
                  ref={labelRef}
                  className="vx-font-display relative z-10 text-xl sm:text-[1.42rem] font-extrabold uppercase tracking-tight text-white max-w-[196px] leading-[1.1] drop-shadow-[0_2px_2px_rgba(17,17,22,0.3)]"
                >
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
          </div>
        ) : (
          <CelestialStageCanvas
            eventState={eventState}
            serverOffsetMs={serverOffsetMs}
            mode="stage"
            isPublicAndReady
            hideBackdrop
            hideHeader
            entranceMode={justLaunched ? 'converge-expand' : 'default'}
          />
        )}
      </main>

      <footer className="relative z-10 w-full px-4 py-3 text-center font-mono text-[11px] text-[#111116]/60 bg-[#FBFBFB]/75 border-t border-[#111116]/10">
        Sri Shakthi Institute of Engineering and Technology · Department of Electronics Engineering (VLSI Design and Technology)
      </footer>
    </div>
  );
}
