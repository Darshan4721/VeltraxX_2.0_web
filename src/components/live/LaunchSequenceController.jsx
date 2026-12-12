import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Rocket, AlertTriangle, RotateCcw } from 'lucide-react';
import MechanicalDigitDrum from './MechanicalDigitDrum';

const HOLD_DURATION_MS = 1500;

/**
 * Continuous Hold-to-Launch interaction:
 * Hold yellow LAUNCH for 1.5s -> compresses smoothly to central bezel -> 3 -> 2 -> 1 drum roll ->
 * executes authoritative server start -> GO (only on confirmed success) -> expands into 6-digit timer.
 * On failure or uncertain outcome, queries authoritative state and never fakes a running event.
 */
export default function LaunchSequenceController({
  canLaunch = false,
  isPreviewReplay = false,
  previewReplaySignal = 0,
  onCommitLaunch,
  onRefreshAuthoritativeState,
  onSequencePhaseChange = null
}) {
  // 'idle' | 'holding' | 'countdown' | 'confirming' | 'go' | 'expanding' | 'error'
  const [phase, setPhase] = useState('idle');
  const [countdownNum, setCountdownNum] = useState('3');
  const [holdProgress, setHoldProgress] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const rootRef = useRef(null);
  const buttonSurfaceRef = useRef(null);
  const centralApertureRef = useRef(null);
  const holdRafRef = useRef(null);
  const holdStartRef = useRef(0);
  const seqActiveRef = useRef(false);
  const sequenceCancelledRef = useRef(false);
  const holdActiveRef = useRef(false);

  const notifyPhase = useCallback((nextPhase) => {
    setPhase(nextPhase);
    onSequencePhaseChange?.(nextPhase);
  }, [onSequencePhaseChange]);

  const stopHoldLoop = useCallback(() => {
    holdActiveRef.current = false;
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
  }, []);

  const runChoreography = useCallback(async (previewOnly = false) => {
    if (seqActiveRef.current) return;
    seqActiveRef.current = true;
    sequenceCancelledRef.current = false;
    setFeedbackMsg('');
    setCountdownNum('3');

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const isCancelled = () => sequenceCancelledRef.current;

    // GSAP compressed morph from button surface into central countdown aperture
    notifyPhase('countdown');
    let gsapCtx = null;
    if (rootRef.current) {
      gsapCtx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        if (buttonSurfaceRef.current) {
          tl.to(buttonSurfaceRef.current, {
            scaleX: 0.34,
            scaleY: 0.88,
            opacity: 0,
            duration: 0.26
          }, 0);
        }
        if (centralApertureRef.current) {
          tl.fromTo(
            centralApertureRef.current,
            { scale: 0.78, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.34, ease: 'power3.out' },
            0.06
          );
        }
      }, rootRef);
    }

    try {
      await sleep(740);
      if (isCancelled()) return;
      setCountdownNum('2');

      await sleep(740);
      if (isCancelled()) return;
      setCountdownNum('1');

      await sleep(700);
      if (isCancelled()) return;

      notifyPhase('confirming');
      if (previewOnly) {
        await sleep(220);
      } else if (typeof onCommitLaunch === 'function') {
        await onCommitLaunch();
      }

      if (isCancelled()) return;
      notifyPhase('go');

      if (centralApertureRef.current) {
        gsap.fromTo(
          centralApertureRef.current,
          { scale: 0.94 },
          { scale: 1.04, duration: 0.35, ease: 'power2.out' }
        );
      }

      await sleep(650);
      if (isCancelled()) return;

      notifyPhase('expanding');
      if (centralApertureRef.current) {
        await new Promise((resolve) => {
          gsap.to(centralApertureRef.current, {
            scale: 1.12,
            opacity: 0,
            duration: 0.34,
            ease: 'power2.inOut',
            onComplete: resolve
          });
        });
      }
      if (!isCancelled()) {
        notifyPhase('idle');
        setHoldProgress(0);
      }
    } catch (err) {
      if (isCancelled()) return;
      try {
        await onRefreshAuthoritativeState?.();
      } catch {}
      setFeedbackMsg(err?.message || 'Unable to confirm server clock launch. Check network & retry.');
      notifyPhase('error');
    } finally {
      if (gsapCtx) gsapCtx.revert();
      seqActiveRef.current = false;
    }
  }, [notifyPhase, onCommitLaunch, onRefreshAuthoritativeState]);

  // Allow Preview Simulator to replay the exact visual launch without touching server
  const lastReplaySigRef = useRef(0);
  useEffect(() => {
    if (previewReplaySignal > 0 && previewReplaySignal !== lastReplaySigRef.current) {
      lastReplaySigRef.current = previewReplaySignal;
      runChoreography(true);
    }
  }, [previewReplaySignal, runChoreography]);

  useEffect(() => {
    return () => {
      sequenceCancelledRef.current = true;
      stopHoldLoop();
    };
  }, [stopHoldLoop]);

  const startHold = useCallback((e) => {
    if (e?.type === 'keydown') {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.repeat) return;
      e.preventDefault();
    }
    if (!canLaunch || seqActiveRef.current || holdActiveRef.current) return;

    setFeedbackMsg('');
    holdActiveRef.current = true;
    holdStartRef.current = performance.now();
    notifyPhase('holding');

    const step = (now) => {
      if (!holdActiveRef.current) return;
      const elapsed = now - holdStartRef.current;
      const ratio = Math.max(0, Math.min(1, elapsed / HOLD_DURATION_MS));
      setHoldProgress(ratio);

      if (ratio >= 1) {
        stopHoldLoop();
        runChoreography(isPreviewReplay);
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  }, [canLaunch, isPreviewReplay, notifyPhase, runChoreography, stopHoldLoop]);

  const cancelHold = useCallback((e) => {
    if (e?.type === 'keyup' && e.key !== 'Enter' && e.key !== ' ') return;
    if (!holdActiveRef.current) return;

    const heldMs = performance.now() - holdStartRef.current;
    stopHoldLoop();
    setHoldProgress(0);
    if (!seqActiveRef.current) {
      notifyPhase('idle');
      if (heldMs > 160) {
        setFeedbackMsg('Hold cancelled early. Press & hold LAUNCH for 1.5s to start.');
      }
    }
  }, [notifyPhase, stopHoldLoop]);

  const isOverlaySequence =
    phase === 'countdown' ||
    phase === 'confirming' ||
    phase === 'go' ||
    phase === 'expanding';

  const showLaunchSurface =
    canLaunch && (phase === 'idle' || phase === 'holding' || phase === 'error' || phase === 'countdown');

  return (
    <div ref={rootRef} className="w-full max-w-4xl flex flex-col items-center gap-3 z-20">
      {/* Standby Launch Action Surface (kept mounted into countdown start so GSAP morphs cleanly) */}
      {showLaunchSurface && (
        <div className="w-full flex flex-col items-center gap-2.5">
          <div className="relative w-full max-w-xs sm:max-w-sm">
            <button
              ref={buttonSurfaceRef}
              type="button"
              disabled={phase === 'countdown'}
              onPointerDown={startHold}
              onPointerUp={cancelHold}
              onPointerLeave={cancelHold}
              onPointerCancel={cancelHold}
              onKeyDown={startHold}
              onKeyUp={cancelHold}
              onBlur={cancelHold}
              aria-label="Hold LAUNCH for 1.5 seconds to start 24-hour competition clock"
              data-hold-phase={phase}
              className={`relative w-full h-14 rounded-2xl border-3 border-[#111116] bg-[#FFE500] text-[#111116] font-mono text-sm sm:text-base font-black uppercase tracking-wider shadow-[5px_5px_0px_0px_#111116] overflow-hidden cursor-pointer select-none whitespace-nowrap transition-transform duration-150 ${
                phase === 'holding' ? 'scale-[0.98]' : 'hover:-translate-y-0.5'
              } ${phase === 'countdown' ? 'pointer-events-none' : ''}`}
            >
              {/* Linear deliberate hold fill (GPU transform scaleX only) */}
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-[#B6FF00] origin-left pointer-events-none"
                style={{
                  transform: `scaleX(${holdProgress})`,
                  transition: phase === 'holding' ? 'none' : 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)'
                }}
              />

              <span className="relative z-10 flex items-center justify-center gap-2.5 px-5">
                <Rocket className="w-4 h-4 shrink-0" />
                <span>
                  {phase === 'holding'
                    ? `LAUNCH (${Math.max(0.1, (1 - holdProgress) * 1.5).toFixed(1)}s)`
                    : 'LAUNCH'}
                </span>
              </span>
            </button>
          </div>

          <p className="font-mono text-[11px] text-white/85 font-bold text-center">
            {isPreviewReplay
              ? 'Preview simulation: hold LAUNCH for 1.5s to replay 3-2-1-GO locally.'
              : 'Press and hold LAUNCH for 1.5s to ignite. Early release cancels safely.'}
          </p>
        </div>
      )}

      {/* Continuous Center Morph Overlay anchored to Obsidian Countdown Frame during 3 -> 2 -> 1 -> Confirm -> GO */}
      {isOverlaySequence && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#0D0D11]/94 backdrop-blur-sm rounded-2xl sm:rounded-3xl p-3 sm:p-5"
          role="status"
          aria-live="polite"
        >
          <div
            ref={centralApertureRef}
            className="flex flex-col items-center gap-2.5 sm:gap-3 bg-[#111116] border-3 border-[#FFE500] rounded-2xl sm:rounded-3xl px-6 sm:px-8 py-4 sm:py-5 shadow-[6px_6px_0px_0px_#FFE500] max-w-full"
          >
            <div className="font-mono text-[11px] font-black uppercase tracking-[0.25em] text-[#FFE500]">
              {phase === 'confirming'
                ? 'SYNCHRONIZING SERVER...'
                : phase === 'go' || phase === 'expanding'
                  ? 'CLOCK AUTHORIZED'
                  : 'LAUNCH SEQUENCE'}
            </div>

            {phase === 'countdown' || phase === 'confirming' ? (
              <MechanicalDigitDrum
                digit={countdownNum}
                color={
                  countdownNum === '3'
                    ? '#00E5FF'
                    : countdownNum === '2'
                      ? '#B6FF00'
                      : '#FFE500'
                }
                size="launch"
                maxDigit={9}
                durationMs={380}
              />
            ) : (
              <div
                className="flex items-center justify-center rounded-2xl bg-[#B6FF00] text-[#111116] border-3 border-[#111116] shadow-[4px_4px_0px_0px_#FFE500] px-10 py-6 font-mono font-black tracking-tight"
                style={{ fontSize: 'clamp(3rem, 9vw, 5.2rem)' }}
              >
                GO
              </div>
            )}

            <div className="font-mono text-xs text-white/70 font-bold">
              {phase === 'confirming'
                ? 'Awaiting authoritative database timestamp...'
                : phase === 'go' || phase === 'expanding'
                  ? '24-hour build timer active.'
                  : 'Preparing 24:00:00 arena build...'}
            </div>
          </div>
        </div>
      )}

      {/* Explicit Error Recovery Banner (never fakes running event) */}
      {feedbackMsg && (
        <div
          role="alert"
          className={`w-full max-w-xl px-4 py-2.5 rounded-xl border-2 font-mono text-xs font-bold flex items-center justify-between gap-3 ${
            phase === 'error'
              ? 'bg-[#FF2E93]/18 border-[#FF2E93] text-white'
              : 'bg-[#0D0D11]/90 border-[#FFE500] text-[#FFE500]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF2E93]" />
            <span className="truncate">{feedbackMsg}</span>
          </div>
          {phase === 'error' && (
            <button
              type="button"
              onClick={() => {
                setFeedbackMsg('');
                notifyPhase('idle');
              }}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-[#111116] font-black cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>DISMISS</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
