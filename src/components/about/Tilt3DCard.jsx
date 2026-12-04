// src/components/about/Tilt3DCard.jsx
// High-tactile Neo-Brutalist 3D cursor-tracking card wrapper
// Real Z-axis depth and spring physics without layout jitter

import React, { useRef, useCallback, useEffect } from 'react';

export default function Tilt3DCard({
  children,
  className = '',
  maxTilt = 8,
  scale = 1.02,
  translateZ = 24,
  style = {},
  onClick,
  as: Component = 'div',
  ...rest
}) {
  const cardRef = useRef(null);
  const innerRef = useRef(null);
  const rafRef = useRef(null);
  const coordsRef = useRef({ x: 0, y: 0 });
  const isHoveredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = useCallback(
    (e) => {
      coordsRef.current = { x: e.clientX, y: e.clientY };
      if (rafRef.current || !cardRef.current || !innerRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (!cardRef.current || !innerRef.current || !isHoveredRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const xPct = (coordsRef.current.x - rect.left) / rect.width - 0.5; // -0.5 to +0.5
        const yPct = (coordsRef.current.y - rect.top) / rect.height - 0.5;

        const rotX = -yPct * (maxTilt * 2);
        const rotY = xPct * (maxTilt * 2);

        innerRef.current.style.transition = 'transform 0.12s ease-out';
        innerRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(${translateZ}px) scale(${scale})`;
      });
    },
    [maxTilt, scale, translateZ]
  );

  const handleMouseEnter = useCallback(() => {
    isHoveredRef.current = true;
    if (innerRef.current) {
      innerRef.current.style.willChange = 'transform';
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    isHoveredRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (innerRef.current) {
      innerRef.current.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
      innerRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)';
    }
  }, []);

  const handleTransitionEnd = useCallback(() => {
    if (!isHoveredRef.current && innerRef.current) {
      innerRef.current.style.willChange = 'auto';
    }
  }, []);

  return (
    <Component
      ref={cardRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative [perspective:1000px] ${className}`}
      style={{
        ...style,
      }}
      {...rest}
    >
      <div
        ref={innerRef}
        onTransitionEnd={handleTransitionEnd}
        className="w-full h-full [transform-style:preserve-3d]"
        style={{
          transform: 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)',
          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {children}
      </div>
    </Component>
  );
}

