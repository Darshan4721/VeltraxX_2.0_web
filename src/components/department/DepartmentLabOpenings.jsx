// src/components/department/DepartmentLabOpenings.jsx
// Clean, GSAP-animated 3-Month Online Digital VLSI Internship section for /our_department.
// Keeps the signature 4 colored highlight tiles, a scrubbed 3-month timeline rail,
// and a single high-contrast Google Form application card.

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Award,
  Calendar,
  Cpu,
  ExternalLink,
  Laptop,
  Mail
} from 'lucide-react';
import { departmentOpeningsData } from '../../data/departmentOpeningsData';
import Tilt3DCard from '../about/Tilt3DCard';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const HIGHLIGHT_ICONS = [Calendar, Laptop, Cpu, Award];

export default function DepartmentLabOpenings() {
  const sectionRef = useRef(null);
  const timelineRef = useRef(null);
  const lineFillRef = useRef(null);
  const { studentInternship } = departmentOpeningsData;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Header entrance
      gsap.from('.vx-open-header', {
        y: 26,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true
        }
      });

      // 2. 4 colored highlight tiles stagger
      gsap.from('.vx-open-tile', {
        y: 34,
        scale: 0.94,
        opacity: 0,
        duration: 0.58,
        stagger: 0.08,
        ease: 'back.out(1.25)',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.vx-open-tiles-grid',
          start: 'top 85%',
          once: true
        }
      });

      // 3. Scrubbed vertical timeline rail fill
      if (timelineRef.current && lineFillRef.current) {
        gsap.fromTo(
          lineFillRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timelineRef.current,
              start: 'top 76%',
              end: 'bottom 58%',
              scrub: 0.55
            }
          }
        );
      }

      // 4. Roadmap milestones cascade
      gsap.from('.vx-open-step', {
        x: -22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.14,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: timelineRef.current,
          start: 'top 82%',
          once: true
        }
      });

      // 5. Right application chassis entrance
      gsap.from('.vx-open-cta-card', {
        y: 30,
        scale: 0.97,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.vx-open-cta-card',
          start: 'top 86%',
          once: true
        }
      });

      // 6. Research stream pills subtle wave
      gsap.from('.vx-open-chip', {
        y: 14,
        opacity: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.vx-open-chips',
          start: 'top 90%',
          once: true
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="lab-openings"
      aria-labelledby="lab-openings-heading"
      className="relative w-full py-16 sm:py-24 bg-[#FAF8F5] text-[#111116] border-b-3 border-[#111116] overflow-hidden"
    >
      {/* Subtle Architectural Dot Matrix */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage: 'radial-gradient(#111116 0.75px, transparent 0.75px)',
          backgroundSize: '28px 28px'
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Header */}
        <div className="vx-open-header max-w-3xl mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111116] text-[#B6FF00] font-mono text-xs font-bold uppercase tracking-wider mb-3 border-2 border-[#111116] shadow-[3px_3px_0px_#FFE500]">
            <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse" />
            <span>{studentInternship.badge}</span>
          </div>

          <h2
            id="lab-openings-heading"
            className="font-sans font-black text-3xl sm:text-5xl text-[#111116] uppercase tracking-tight leading-[0.95] mb-3"
          >
            3-MONTH DIGITAL <span className="text-[#0055FF]">VLSI</span>{' '}
            <span className="text-[#FF2E93]">INTERNSHIP</span>
          </h2>

          <p className="font-sans text-sm sm:text-base text-[#111116]/80 font-medium leading-relaxed max-w-2xl">
            {studentInternship.subtitle}
          </p>
        </div>

        {/* Top 4 Colored Highlight Tiles (Kept Bold + Tilt3DCard + Staggered Reveal) */}
        <div className="vx-open-tiles-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12 sm:mb-16">
          {studentInternship.highlights.map((item, idx) => {
            const IconComp = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
            return (
              <div key={item.label} className="vx-open-tile h-full">
                <Tilt3DCard maxTilt={6} scale={1.03} translateZ={16} className="h-full">
                  <div
                    className="h-full rounded-2xl p-5 border-3 border-[#111116] shadow-[5px_5px_0px_#111116] flex flex-col justify-between"
                    style={{ backgroundColor: item.accent, color: item.textColor }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[11px] font-black uppercase tracking-wider opacity-80">
                        {item.label}
                      </span>
                      <IconComp className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="font-sans font-black text-base sm:text-lg leading-snug">
                      {item.value}
                    </div>
                  </div>
                </Tilt3DCard>
              </div>
            );
          })}
        </div>

        {/* Lower Split: Clean Scrubbed 3-Month Journey (7 cols) + Single Dark Apply Card (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 Cols: Spacious Vertical Journey Rail (Zero Nested Box Clutter) */}
          <div className="lg:col-span-7">
            <div className="font-mono text-xs font-black uppercase tracking-widest text-[#111116]/60 mb-6">
              HOW THE 3 MONTHS WORK
            </div>

            <div ref={timelineRef} className="relative pl-10 sm:pl-12 space-y-9 sm:space-y-10">
              {/* Static Background Rail */}
              <div
                className="absolute left-[13px] sm:left-[15px] top-2 bottom-2 w-[3px] rounded-full bg-[#111116]/15"
                aria-hidden="true"
              />
              {/* GSAP Scroll-Scrubbed Active Rail */}
              <div
                ref={lineFillRef}
                className="absolute left-[13px] sm:left-[15px] top-2 bottom-2 w-[3px] rounded-full bg-[#111116] origin-top"
                aria-hidden="true"
              />

              {studentInternship.monthlyRoadmap.map((stage) => (
                <div key={stage.step} className="vx-open-step relative">
                  {/* Node Marker */}
                  <span
                    className="absolute -left-10 sm:-left-12 top-0.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-3 border-[#111116] font-mono text-[11px] font-black text-[#111116] flex items-center justify-center shadow-[2px_2px_0px_#111116]"
                    style={{ backgroundColor: stage.accent }}
                  >
                    {stage.step}
                  </span>

                  <div className="font-mono text-[11px] font-black uppercase tracking-widest text-[#0055FF] mb-1">
                    {stage.month}
                  </div>
                  <h3 className="font-sans font-black text-xl sm:text-2xl text-[#111116] tracking-tight mb-1.5">
                    {stage.title}
                  </h3>
                  <p className="font-sans text-sm sm:text-[15px] text-[#111116]/75 font-medium leading-relaxed max-w-xl">
                    {stage.summary}
                  </p>
                </div>
              ))}
            </div>

            {/* Minimal Single-Row Research Domains */}
            <div className="mt-10 pt-7 border-t-2 border-[#111116]/15">
              <div className="font-mono text-[11px] font-black uppercase tracking-widest text-[#111116]/60 mb-3">
                RESEARCH GROUP DOMAINS
              </div>
              <div className="vx-open-chips flex flex-wrap gap-2">
                {studentInternship.researchStreams.map((stream) => (
                  <span
                    key={stream}
                    className="vx-open-chip inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border-2 border-[#111116] font-mono text-xs font-bold text-[#111116] shadow-[2px_2px_0px_#111116]"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#FF2E93]" />
                    <span>{stream}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Single Focused Obsidian Application Card */}
          <div className="lg:col-span-5 vx-open-cta-card lg:sticky lg:top-24">
            <Tilt3DCard maxTilt={4} scale={1.015} translateZ={18}>
              <div className="rounded-3xl bg-[#0D0D11] text-white p-7 sm:p-8 border-3 border-[#111116] shadow-[8px_8px_0px_#FFE500]">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-widest text-[#B6FF00] mb-4">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B6FF00] animate-pulse" />
                  <span>APPLICATIONS OPEN</span>
                </div>

                <h3 className="font-sans font-black text-2xl sm:text-3xl uppercase tracking-tight leading-tight mb-2.5">
                  Reserve Your Cohort Spot
                </h3>
                <p className="font-sans text-sm text-white/75 leading-relaxed mb-6">
                  Takes under 2 minutes. No account signup, no fee, and no stipend. Responses go straight to the SIET VLSI coordinator sheet.
                </p>

                {/* Crisp 4-Row Key Details */}
                <dl className="space-y-3 mb-7 border-y border-white/15 py-5">
                  {studentInternship.quickFacts.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 text-xs sm:text-sm"
                    >
                      <dt className="font-mono text-white/60 uppercase shrink-0">{row.label}</dt>
                      <dd className="font-sans font-bold text-white text-right">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                <a
                  href={studentInternship.googleFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#FFE500] hover:bg-[#B6FF00] text-[#111116] font-mono text-sm font-black uppercase tracking-wider border-3 border-[#111116] shadow-[4px_4px_0px_#00E5FF] active:translate-x-1 active:translate-y-1 active:shadow-none transition-[transform,box-shadow,background-color] duration-150 ease-out"
                >
                  <span>{studentInternship.googleFormLabel}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>

                <div className="mt-4 flex items-center justify-center gap-2 font-mono text-[11px] text-white/60">
                  <Mail className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                  <a
                    href={`mailto:${studentInternship.fallbackEmail}?subject=VLSI%20Online%20Internship%20Inquiry`}
                    className="hover:text-[#FFE500] transition-colors"
                  >
                    {studentInternship.fallbackEmail}
                  </a>
                </div>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </div>
    </section>
  );
}
