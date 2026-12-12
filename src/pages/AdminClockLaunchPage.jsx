import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { Rocket, ShieldLock, AlertTriangle, RotateCcw, ArrowLeft } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import KineticClockStage from '../components/live/KineticClockStage';
import MechanicalDigitDrum from '../components/live/MechanicalDigitDrum';
import {
  adminUpdateEventState,
  getAdminOverview,
  getFreshCoordinatorToken
} from '../lib/api';
import { buildClockTransitionPatch } from '../lib/arenaClock';
import { getLiveArenaSnapshot } from '../lib/publicApi';

/**
 * PAGE A: /admin/clock/launch
 * Dedicated fullscreen ceremonial experience for opening ceremony projection.
 * Zero admin chrome, zero reset/preview/announcement clutter, zero press-and-hold.
 */
export default function AdminClockLaunchPage() {
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [eventState, setEventState] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);

  // 'standby' | 'countdown' | 'confirming' | 'go' | 'running' | 'error'
  const [ceremonyPhase, setCeremonyPhase] = useState('standby');
  const [countdownDigit, setCountdownDigit] = useState('3');
  const [errorMsg, setErrorMsg] = useState('');

  const rootRef = useRef(null);
  const launchBtnRef = useRef(null);
  const drumWrapRef = useRef(null);
  const mutationLockRef = useRef(false);
  const unmountedRef = useRef(false);

  const syncAuthoritative = useCallback(async () => {
    const snap = await getLiveArenaSnapshot();
    if (unmountedRef.current) return null;
    if (snap?.eventState) {
      setEventState(snap.eventState);
      setServerOffsetMs(snap.serverOffsetMs || 0);
      const st = String(snap.eventState.clock_state || 'STOPPED').toUpperCase();
      if (st === 'RUNNING' || st === 'PAUSED' || st === 'FINISHED') {
        setCeremonyPhase('running');
      } else {
        setCeremonyPhase('standby');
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
        if (!token) {
          token = await getFreshCoordinatorToken();
        }
        if (!token) {
          setAuthorized(false);
          setAuthReady(true);
          return;
        }
        const ov = await getAdminOverview(token);
        if (unmountedRef.current) return;
        setAuthorized(true);
        if (ov?.event_state) {
          setEventState(ov.event_state);
          if (ov.server_now_utc) {
            const parsed = Date.parse(ov.server_now_utc);
            if (Number.isFinite(parsed)) setServerOffsetMs(Math.round(parsed - Date.now()));
          }
          const st = String(ov.event_state.clock_state || 'STOPPED').toUpperCase();
          if (st === 'RUNNING' || st === 'PAUSED' || st === 'FINISHED') {
            setCeremonyPhase('running');
          }
        }
      } catch {
        setAuthorized(false);
      } finally {
        if (!unmountedRef.current) setAuthReady(true);
      }
    })();

    return () => {
      unmountedRef.current = true;
    };
  }, []);

  const handleOneClickLaunch = async () => {
    if (mutationLockRef.current || ceremonyPhase !== 'standby') return;
    mutationLockRef.current = true;
    setErrorMsg('');

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let gsapCtx = null;

    try {
      let token = null;
      try {
        const raw = sessionStorage.getItem('veltraxx_admin_auth_v2');
        token = raw ? JSON.parse(raw)?.token : null;
      } catch {}
      if (!token) {
        token = await getFreshCoordinatorToken();
      }
      if (!token) {
        throw new Error('Coordinator authentication expired. Sign in via /tracker first.');
      }

      // Smoothly morph LAUNCH monolith into the center 3 -> 2 -> 1 drum
      if (launchBtnRef.current) {
        gsapCtx = gsap.context(() => {
          gsap.to(launchBtnRef.current, {
            scale: 0.72,
            opacity: 0,
            duration: 0.24,
            ease: 'power3.in'
          });
        }, rootRef);
      }

      await sleep(220);
      if (unmountedRef.current) return;

      setCountdownDigit('3');
      setCeremonyPhase('countdown');

      if (drumWrapRef.current) {
        gsap.fromTo(
          drumWrapRef.current,
          { scale: 0.82, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.34, ease: 'power3.out' }
        );
      }

      await sleep(780);
      if (unmountedRef.current) return;
      setCountdownDigit('2');

      await sleep(780);
      if (unmountedRef.current) return;
      setCountdownDigit('1');

      await sleep(720);
      if (unmountedRef.current) return;
      setCeremonyPhase('confirming');

      // Duplicate-launch protection: verify authoritative server state before committing
      const freshSnap = await getLiveArenaSnapshot().catch(() => null);
      const freshState = freshSnap?.eventState || eventState;
      const freshStatus = String(freshState?.clock_state || 'STOPPED').toUpperCase();
      if (freshStatus === 'RUNNING') {
        setEventState(freshState);
        setServerOffsetMs(freshSnap?.serverOffsetMs ?? serverOffsetMs);
        setCeremonyPhase('running');
        return;
      }

      const patch = buildClockTransitionPatch({
        nextClockState: 'RUNNING',
        currentEventState: freshState,
        isClockPublic: Boolean(freshState?.is_clock_public),
        announcementText: freshState?.live_announcement_text || '',
        serverOffsetMs: freshSnap?.serverOffsetMs ?? serverOffsetMs
      });

      const res = await adminUpdateEventState(token, patch);
      if (unmountedRef.current) return;

      if (res?.server_now_utc) {
        const parsed = Date.parse(res.server_now_utc);
        if (Number.isFinite(parsed)) setServerOffsetMs(Math.round(parsed - Date.now()));
      }
      if (res?.event_state) {
        setEventState(res.event_state);
      }

      // Show GO only after server confirmation
      setCeremonyPhase('go');
      await sleep(750);
      if (unmountedRef.current) return;
      setCeremonyPhase('running');
    } catch (err) {
      if (unmountedRef.current) return;
      setErrorMsg(err?.message || 'Unable to confirm server clock launch.');
      setCeremonyPhase('error');
      await syncAuthoritative().catch(() => {});
    } finally {
      if (gsapCtx) gsapCtx.revert();
      mutationLockRef.current = false;
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#FBFBFB] flex items-center justify-center p-6">
        <SeoHead route="/admin/clock/launch" />
        <div className="font-mono text-xs font-black uppercase tracking-widest text-[#111116]">
          Verifying Coordinator Ceremony Access...
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen w-full bg-[#FBFBFB] bg-tech-grid flex items-center justify-center p-6">
        <SeoHead route="/admin/clock/launch" />
        <div className="max-w-md w-full bg-white rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#FFE500] p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFE500] border-2 border-[#111116] flex items-center justify-center">
            <ShieldLock className="w-6 h-6 text-[#111116]" />
          </div>
          <h1 className="text-2xl font-black text-[#111116]">Coordinator Session Required</h1>
          <p className="text-sm text-[#6B6B78]">
            Sign in through the Operations Command Center before projecting the Launch Ceremony.
          </p>
          <Link
            to="/tracker"
            className="tactile-press inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#111116] text-[#FFE500] font-mono text-xs font-black border-2 border-[#111116]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>OPEN ADMIN LOGIN</span>
          </Link>
        </div>
      </div>
    );
  }

  const showCeremonyCenter = ceremonyPhase !== 'running';

  const centerSlotContent = showCeremonyCenter ? (
    <div ref={rootRef} className="flex flex-col items-center justify-center gap-6 px-4 text-center">
      {ceremonyPhase === 'standby' && (
        <div ref={launchBtnRef} className="flex flex-col items-center gap-5">
          <span className="font-mono text-xs sm:text-sm font-black uppercase tracking-[0.28em] px-4 py-1.5 rounded-full bg-[#111116] text-[#FFE500] border-2 border-[#111116] shadow-[3px_3px_0px_0px_#FF2E93]">
            VELTRAXX 2.0 · 24H ONSITE IGNITION
          </span>

          <button
            type="button"
            onClick={handleOneClickLaunch}
            aria-label="Launch 24-Hour Competition Clock"
            className="tactile-press group relative px-12 sm:px-20 py-7 sm:py-10 rounded-3xl bg-[#FFE500] hover:bg-[#FFE500]/95 text-[#111116] border-4 border-[#111116] shadow-[10px_10px_0px_0px_#111116] hover:shadow-[6px_6px_0px_0px_#FF2E93] hover:translate-x-[4px] hover:translate-y-[4px] transition-all cursor-pointer select-none"
          >
            <span className="flex items-center justify-center gap-4 font-mono text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-wider">
              <Rocket className="w-8 h-8 sm:w-12 sm:h-12 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
              <span>LAUNCH</span>
            </span>
          </button>
        </div>
      )}

      {(ceremonyPhase === 'countdown' || ceremonyPhase === 'confirming') && (
        <div ref={drumWrapRef} className="flex flex-col items-center gap-4">
          <span className="font-mono text-xs sm:text-sm font-black uppercase tracking-[0.28em] px-4 py-1.5 rounded-full bg-[#111116] text-[#00E5FF] border-2 border-[#111116]">
            {ceremonyPhase === 'confirming' ? 'AUTHORIZING SERVER...' : 'IGNITION SEQUENCE'}
          </span>
          <MechanicalDigitDrum
            digit={countdownDigit}
            color={countdownDigit === '3' ? '#00E5FF' : countdownDigit === '2' ? '#B6FF00' : '#FFE500'}
            shadowColor={countdownDigit === '3' ? '#00E5FF' : countdownDigit === '2' ? '#B6FF00' : '#FF2E93'}
            size="launch"
            maxDigit={9}
            durationMs={380}
          />
        </div>
      )}

      {ceremonyPhase === 'go' && (
        <div className="px-14 sm:px-24 py-8 sm:py-12 rounded-3xl bg-[#B6FF00] text-[#111116] border-4 border-[#111116] shadow-[10px_10px_0px_0px_#111116] font-mono text-6xl sm:text-8xl font-black tracking-tight">
          GO
        </div>
      )}

      {ceremonyPhase === 'error' && (
        <div
          role="alert"
          className="max-w-lg bg-white rounded-2xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FF2E93] p-6 space-y-4"
        >
          <div className="flex items-center justify-center gap-2 text-[#FF2E93] font-mono text-sm font-black uppercase">
            <AlertTriangle className="w-5 h-5" />
            <span>Launch Not Confirmed</span>
          </div>
          <p className="text-sm font-bold text-[#111116]">{errorMsg}</p>
          <button
            type="button"
            onClick={() => syncAuthoritative()}
            className="tactile-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111116] text-[#FFE500] font-mono text-xs font-black cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>SYNC SERVER STATE</span>
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="min-h-screen w-full overflow-hidden">
      <SeoHead route="/admin/clock/launch" />
      <KineticClockStage
        fullViewport
        eventState={eventState}
        serverOffsetMs={serverOffsetMs}
        hideDigits={showCeremonyCenter}
        centerSlot={centerSlotContent}
      />
    </div>
  );
}
