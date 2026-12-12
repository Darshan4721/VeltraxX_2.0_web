import React from 'react';

/**
 * Single mechanical cylindrical digit housing (Visual Checkpoint 2).
 * Matches HeroSection charcoal card aesthetic & supports fluid viewport scaling
 * so all 6 HH:MM:SS digits stay on one horizontal row from 360px to 2560px.
 */
export default function MechanicalDigitDrum({
  digit = '0',
  color = '#00E5FF',
  label = '',
  isNightDimmed = false
}) {
  return (
    <div
      className="arena-drum-viewport relative rounded-xl sm:rounded-2xl border border-white/12 bg-[#14141B] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] select-none"
      style={{
        width: 'clamp(2.35rem, 8.8vw, 5.4rem)',
        height: 'clamp(3.3rem, 11.8vw, 7.3rem)',
        backgroundColor: isNightDimmed ? '#11131A' : '#14141B'
      }}
      aria-label={label ? `${label}: ${digit}` : undefined}
    >
      {/* Subtle machined mechanical side detents */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-3 rounded-r bg-white/15 z-20"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-3 rounded-l bg-white/15 z-20"
      />

      {/* Curved drum window */}
      <div className="w-full h-full flex items-center justify-center relative z-10">
        <span
          className="font-mono font-black leading-none tracking-tight tabular-nums"
          style={{
            fontSize: 'clamp(1.65rem, 6.2vw, 4.35rem)',
            color
          }}
        >
          {digit}
        </span>
      </div>

      {/* Cylindrical shadow & subtle top bezel glint (no flashing, no seam lines) */}
      <div aria-hidden="true" className="arena-drum-cylinder-shade absolute inset-0 z-20 rounded-xl sm:rounded-2xl" />
    </div>
  );
}
