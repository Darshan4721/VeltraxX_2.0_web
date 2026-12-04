import { useRef, useCallback, useEffect } from 'react';

const MAGNETIC_RADIUS = 140;

function computeMagneticOffset(cursorX, cursorY, px, py) {
  const dist = Math.hypot(cursorX - px, cursorY - py);
  if (dist >= MAGNETIC_RADIUS) {
    return { x: 0, y: 0, r: 0 };
  }
  const force = 1 - dist / MAGNETIC_RADIUS;
  return {
    x: ((px - cursorX) / (dist || 1)) * force * 22,
    y: ((py - cursorY) / (dist || 1)) * force * 22,
    r: (cursorX > px ? -5 : 5) * force,
  };
}

/**
 * Animates the 4-layer 3D stage + 2 magnetic pills via requestAnimationFrame
 * and direct DOM style transforms without triggering React re-renders on hover.
 */
export function useStageTiltRefs() {
  const layer1Ref = useRef(null);
  const layer2Ref = useRef(null);
  const layer3Ref = useRef(null);
  const layer4Ref = useRef(null);
  const pill1Ref = useRef(null);
  const pill2Ref = useRef(null);
  const rafRef = useRef(null);
  const latestRef = useRef({ el: null, clientX: 0, clientY: 0 });
  const activeRef = useRef(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleStageMove = useCallback((e) => {
    activeRef.current = true;
    latestRef.current = {
      el: e.currentTarget,
      clientX: e.clientX,
      clientY: e.clientY,
    };
    if (rafRef.current) return;

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const { el, clientX, clientY } = latestRef.current;
      if (!activeRef.current || !el) return;

      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const cursorX = clientX - rect.left;
      const cursorY = clientY - rect.top;
      const normX = (cursorX / rect.width) * 2 - 1;
      const normY = (cursorY / rect.height) * 2 - 1;

      const pill1 = computeMagneticOffset(cursorX, cursorY, rect.width - 50, 30);
      const pill2 = computeMagneticOffset(cursorX, cursorY, 70, rect.height - 30);

      if (layer1Ref.current) {
        layer1Ref.current.style.willChange = 'transform';
        layer1Ref.current.style.transform = `translate(-24px, ${normY * 10}px) rotate(-8deg)`;
      }
      if (layer2Ref.current) {
        layer2Ref.current.style.willChange = 'transform';
        layer2Ref.current.style.transform = `translate(28px, ${-normY * 12}px) rotate(16deg)`;
      }
      if (layer3Ref.current) {
        layer3Ref.current.style.willChange = 'transform';
        layer3Ref.current.style.transform = 'translate(16px, 24px) rotate(-14deg)';
      }
      if (layer4Ref.current) {
        layer4Ref.current.style.willChange = 'transform';
        layer4Ref.current.style.transform = `perspective(1000px) rotateX(${-normY * 14}deg) rotateY(${normX * 14}deg) scale(1.08)`;
      }
      if (pill1Ref.current) {
        pill1Ref.current.style.willChange = 'transform';
        pill1Ref.current.style.transform = `rotate(6deg) translate(${pill1.x}px, ${pill1.y}px) rotate(${pill1.r}deg)`;
      }
      if (pill2Ref.current) {
        pill2Ref.current.style.willChange = 'transform';
        pill2Ref.current.style.transform = `rotate(-6deg) translate(${pill2.x}px, ${pill2.y}px) rotate(${pill2.r}deg)`;
      }
    });
  }, []);

  const handleStageLeave = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (layer1Ref.current) {
      layer1Ref.current.style.transform = 'none';
      layer1Ref.current.style.willChange = 'auto';
    }
    if (layer2Ref.current) {
      layer2Ref.current.style.transform = 'rotate(-12deg) translate(24px, -16px)';
      layer2Ref.current.style.willChange = 'auto';
    }
    if (layer3Ref.current) {
      layer3Ref.current.style.transform = 'rotate(12deg) translate(-48px, 48px)';
      layer3Ref.current.style.willChange = 'auto';
    }
    if (layer4Ref.current) {
      layer4Ref.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
      layer4Ref.current.style.willChange = 'auto';
    }
    if (pill1Ref.current) {
      pill1Ref.current.style.transform = 'rotate(6deg) translate(0px, 0px) rotate(0deg)';
      pill1Ref.current.style.willChange = 'auto';
    }
    if (pill2Ref.current) {
      pill2Ref.current.style.transform = 'rotate(-6deg) translate(0px, 0px) rotate(0deg)';
      pill2Ref.current.style.willChange = 'auto';
    }
  }, []);

  return {
    layer1Ref,
    layer2Ref,
    layer3Ref,
    layer4Ref,
    pill1Ref,
    pill2Ref,
    handleStageMove,
    handleStageLeave,
  };
}
