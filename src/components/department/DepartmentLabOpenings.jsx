// src/components/department/DepartmentLabOpenings.jsx
// Laboratory Openings (3-Month Online Digital VLSI Internship) & Semicon 2.0 Collaboration Hub
// Isolated to /our_department; backed cleanly by src/data/departmentOpeningsData.js (Google Form -> Sheet).

import React, { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Laptop,
  Mail,
  Users
} from 'lucide-react';
import { departmentOpeningsData } from '../../data/departmentOpeningsData';
import Tilt3DCard from '../about/Tilt3DCard';

const HIGHLIGHT_ICONS = [Calendar, Laptop, Cpu, Award];

export default function DepartmentLabOpenings() {
  const [activeTab, setActiveTab] = useState('internship');
  const { studentInternship, industryCollaboration } = departmentOpeningsData;

  const hasGoogleForm = Boolean(studentInternship.googleFormUrl);
  const hasEoiForm = Boolean(industryCollaboration.eoiFormUrl);

  return (
    <section
      id="lab-openings"
      aria-labelledby="lab-openings-heading"
      className="relative w-full py-16 sm:py-20 bg-[#FAF8F5] text-[#111116] border-b-3 border-[#111116] overflow-hidden"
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
        {/* Section Header + Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111116] text-[#B6FF00] font-mono text-xs font-bold uppercase tracking-wider mb-3 border-2 border-[#111116] shadow-[3px_3px_0px_#FFE500]">
              <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse" />
              <span>VLSI LABORATORY OPENINGS // GOOGLE SHEET INTAKE</span>
            </div>

            <h2
              id="lab-openings-heading"
              className="font-sans font-black text-3xl sm:text-5xl text-[#111116] uppercase tracking-tight leading-[0.96] mb-3"
            >
              OPEN RESEARCH <span className="text-[#0055FF]">COHORTS</span> &amp;{' '}
              <span className="text-[#FF2E93]">SEMICON 2.0</span>
            </h2>

            <p className="font-sans text-sm sm:text-base text-[#111116]/80 font-medium leading-relaxed">
              Apply directly via Google Form for the online 3-month Digital VLSI laboratory internship or review our Semicon 2.0 industry consortium framework.
            </p>
          </div>

          {/* Dual-Track Accessible Tab Switcher */}
          <div
            role="tablist"
            aria-label="Laboratory Opening Tracks"
            className="inline-flex flex-wrap sm:flex-nowrap gap-2 p-1.5 rounded-2xl bg-[#111116] border-3 border-[#111116] shadow-[4px_4px_0px_#00E5FF] self-start lg:self-auto"
          >
            <button
              id="tab-student-internship"
              role="tab"
              type="button"
              aria-selected={activeTab === 'internship'}
              aria-controls="panel-student-internship"
              onClick={() => setActiveTab('internship')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap ${
                activeTab === 'internship'
                  ? 'bg-[#FFE500] text-[#111116]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Student Internship</span>
            </button>

            <button
              id="tab-industry-semicon"
              role="tab"
              type="button"
              aria-selected={activeTab === 'industry'}
              aria-controls="panel-industry-semicon"
              onClick={() => setActiveTab('industry')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap ${
                activeTab === 'industry'
                  ? 'bg-[#00E5FF] text-[#111116]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span>Semicon 2.0 Industry</span>
            </button>
          </div>
        </div>

        {/* TRACK A: 3-MONTH ONLINE DIGITAL VLSI INTERNSHIP */}
        {activeTab === 'internship' && (
          <div
            id="panel-student-internship"
            role="tabpanel"
            aria-labelledby="tab-student-internship"
            className="space-y-8"
          >
            {/* Asymmetric 4-Tile Key Facts Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {studentInternship.highlights.map((item, idx) => {
                const IconComp = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
                return (
                  <div
                    key={item.label}
                    className="rounded-2xl p-4 sm:p-5 border-3 border-[#111116] shadow-[5px_5px_0px_#111116] flex flex-col justify-between"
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
                );
              })}
            </div>

            {/* Main 12-Column Asymmetric Split (7 cols Details & Roadmap + 5 cols Application Card) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left 7 Columns: Research Group Integration + 3-Month Digital VLSI Arc */}
              <div className="lg:col-span-7 space-y-6">
                {/* Program Architecture Card */}
                <div className="rounded-3xl bg-white p-6 sm:p-7 border-3 border-[#111116] shadow-[6px_6px_0px_#111116]">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#0055FF] text-white font-mono text-[11px] font-black uppercase tracking-wider mb-3 border-2 border-[#111116]">
                    <Users className="w-3.5 h-3.5" />
                    <span>{studentInternship.badge}</span>
                  </div>

                  <h3 className="font-sans font-black text-2xl sm:text-3xl text-[#111116] uppercase tracking-tight mb-2">
                    {studentInternship.title}
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-[#111116]/80 font-medium leading-relaxed mb-6">
                    {studentInternship.subtitle}
                  </p>

                  {/* Structured Operating Specs */}
                  <div className="space-y-3 mb-6">
                    {studentInternship.programSpecs.map((spec) => (
                      <div
                        key={spec.term}
                        className="rounded-2xl bg-[#FAF8F5] p-4 border-2 border-[#111116]"
                      >
                        <div className="font-mono text-xs font-black uppercase text-[#0055FF] mb-1">
                          {spec.term}
                        </div>
                        <p className="font-sans text-sm text-[#111116]/85 font-medium leading-relaxed">
                          {spec.detail}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Active Digital VLSI Research Streams */}
                  <div>
                    <div className="font-mono text-xs font-black uppercase tracking-wider text-[#111116]/70 mb-2.5">
                      Digital VLSI Research Project Domains
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {studentInternship.researchStreams.map((stream) => (
                        <span
                          key={stream}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] border-2 border-[#111116] font-mono text-xs font-bold text-[#111116]"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#FF2E93]" />
                          <span>{stream}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3-Month Digital Progression Timeline */}
                <div className="rounded-3xl bg-white p-6 sm:p-7 border-3 border-[#111116] shadow-[6px_6px_0px_#111116]">
                  <div className="font-mono text-xs font-black uppercase tracking-widest text-[#FF2E93] mb-4">
                    3-MONTH DIGITAL VLSI PROGRESSION (FEB - APR)
                  </div>

                  <div className="space-y-4">
                    {studentInternship.monthlyRoadmap.map((stage) => (
                      <div
                        key={stage.phase}
                        className="rounded-2xl p-4 sm:p-5 bg-[#FAF8F5] border-2 border-[#111116]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs font-black uppercase px-2.5 py-0.5 rounded bg-[#111116] text-[#FFE500]">
                            {stage.phase}
                          </span>
                          <span className="font-sans font-black text-base text-[#111116]">
                            {stage.title}
                          </span>
                        </div>
                        <p className="font-sans text-sm text-[#111116]/80 font-medium leading-relaxed mb-3">
                          {stage.summary}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {stage.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2.5 py-0.5 rounded-md bg-white border border-[#111116] font-mono text-[11px] font-bold text-[#111116]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 5 Columns: Direct Google Form -> Google Sheet Application Chassis */}
              <div className="lg:col-span-5 space-y-6">
                <Tilt3DCard maxTilt={4} scale={1.01} translateZ={16}>
                  <div className="rounded-3xl bg-[#0D0D11] text-white p-6 sm:p-7 border-3 border-[#111116] shadow-[8px_8px_0px_#FFE500]">
                    <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/15">
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wider text-[#B6FF00]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#B6FF00] animate-pulse" />
                        <span>DIRECT APPLICATION PORTAL</span>
                      </span>
                      <span className="px-2.5 py-1 rounded bg-white/10 font-mono text-[10px] font-bold text-white/80 uppercase">
                        GOOGLE FORM → SHEET
                      </span>
                    </div>

                    <h3 className="font-sans font-black text-2xl uppercase tracking-tight mb-2">
                      Submit Student Application
                    </h3>
                    <p className="font-sans text-sm text-white/75 leading-relaxed mb-5">
                      Applications feed directly into the SIET VLSI Laboratory coordinating Google Sheet for staff review and research group placement.
                    </p>

                    {/* 4-Step Application Flow */}
                    <ol className="space-y-2.5 mb-6">
                      {studentInternship.applicationSteps.map((step, index) => (
                        <li
                          key={step}
                          className="flex items-start gap-3 text-xs sm:text-sm text-white/90 font-medium"
                        >
                          <span className="w-6 h-6 rounded-lg bg-[#FFE500] text-[#111116] font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                            0{index + 1}
                          </span>
                          <span className="leading-snug">{step}</span>
                        </li>
                      ))}
                    </ol>

                    {/* Primary CTA: Google Form when configured, honest pending state otherwise */}
                    {hasGoogleForm ? (
                      <a
                        href={studentInternship.googleFormUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#FFE500] hover:bg-[#B6FF00] text-[#111116] font-mono text-sm font-black uppercase tracking-wider border-3 border-[#111116] shadow-[4px_4px_0px_#00E5FF] active:translate-x-1 active:translate-y-1 active:shadow-none transition-[transform,box-shadow,background-color] duration-150 ease-out"
                      >
                        <span>{studentInternship.googleFormLabel}</span>
                        <ExternalLink className="w-4 h-4 shrink-0" />
                      </a>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-2xl bg-[#161622] border-2 border-[#FFE500]/50 p-4">
                          <div className="font-mono text-xs font-black uppercase text-[#FFE500] mb-1">
                            Google Form Link Slot Ready
                          </div>
                          <p className="font-sans text-xs text-white/75 leading-relaxed">
                            The online application Google Form URL will be linked here once published by the department coordinator. Until then, write directly to the HOD Secretariat for cohort updates.
                          </p>
                        </div>

                        <a
                          href={`mailto:${studentInternship.fallbackEmail}?subject=VLSI%20Online%20Summer%20Internship%20(Feb-Apr)%20Inquiry`}
                          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#FFE500] hover:bg-white text-[#111116] font-mono text-xs sm:text-sm font-black uppercase tracking-wider border-2 border-[#111116] shadow-[4px_4px_0px_#00E5FF] active:translate-x-1 active:translate-y-1 active:shadow-none transition-[transform,box-shadow,background-color] duration-150 ease-out"
                        >
                          <Mail className="w-4 h-4 shrink-0" />
                          <span>Request Application Form Link</span>
                        </a>
                      </div>
                    )}

                    {/* Pending Logistics Disclosure Table */}
                    <div className="mt-6 pt-5 border-t border-white/15">
                      <div className="font-mono text-[11px] font-black uppercase tracking-wider text-white/60 mb-3">
                        COHORT LOGISTICS &amp; COORDINATOR DETAILS
                      </div>
                      <dl className="space-y-2.5">
                        {studentInternship.pendingConfirmations.map((row) => (
                          <div
                            key={row.label}
                            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs border-b border-white/10 pb-2 last:border-b-0 last:pb-0"
                          >
                            <dt className="font-mono text-white/65 uppercase">{row.label}</dt>
                            <dd className="font-sans font-bold text-[#00E5FF]">{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </Tilt3DCard>
              </div>
            </div>
          </div>
        )}

        {/* TRACK B: SEMICON 2.0 INDUSTRY & STARTUP COLLABORATION (GROUNDED IN GUIDE PDF) */}
        {activeTab === 'industry' && (
          <div
            id="panel-industry-semicon"
            role="tabpanel"
            aria-labelledby="tab-industry-semicon"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          >
            {/* Left 7 Columns: Consortium Structures & Role Division */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-3xl bg-white p-6 sm:p-7 border-3 border-[#111116] shadow-[6px_6px_0px_#111116]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#111116] text-[#00E5FF] font-mono text-[11px] font-black uppercase tracking-wider mb-3 border-2 border-[#111116]">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{industryCollaboration.badge}</span>
                </div>

                <h3 className="font-sans font-black text-2xl sm:text-3xl text-[#111116] uppercase tracking-tight mb-2">
                  {industryCollaboration.title}
                </h3>
                <p className="font-sans text-sm sm:text-base text-[#111116]/80 font-medium leading-relaxed mb-5">
                  {industryCollaboration.summary}
                </p>

                <ul className="space-y-2.5 mb-6">
                  {industryCollaboration.keyFacts.map((fact) => (
                    <li
                      key={fact}
                      className="flex items-start gap-2.5 text-sm text-[#111116]/85 font-medium"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0055FF] shrink-0 mt-1" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>

                {/* 4 Collaboration Scenarios from Guide Page 1 */}
                <div className="font-mono text-xs font-black uppercase tracking-wider text-[#111116]/70 mb-3">
                  APPROVED APPLICATION STRUCTURES
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {industryCollaboration.structures.map((item) => (
                    <div
                      key={item.scenario}
                      className="rounded-2xl bg-[#FAF8F5] p-4 border-2 border-[#111116]"
                    >
                      <div className="font-sans font-black text-sm text-[#111116] mb-1">
                        {item.scenario}
                      </div>
                      <p className="font-sans text-xs text-[#111116]/80 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Guide PDF Download + Company EOI Checklist */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#0D0D11] text-white p-6 sm:p-7 border-3 border-[#111116] shadow-[8px_8px_0px_#00E5FF]">
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/15">
                  <span className="font-mono text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                    COMPANY EOI &amp; GUIDE
                  </span>
                  <span className="px-2.5 py-1 rounded bg-white/10 font-mono text-[10px] font-bold text-white/80 uppercase">
                    PDF · 8 PAGES
                  </span>
                </div>

                <h3 className="font-sans font-black text-xl uppercase tracking-tight mb-2">
                  Suggested Company EOI Checklist
                </h3>
                <p className="font-sans text-xs text-white/75 leading-relaxed mb-4">
                  {industryCollaboration.guideEdition}. Note: Do not transmit sensitive KYC or ownership identity files over open forms.
                </p>

                <ul className="space-y-2.5 mb-6">
                  {industryCollaboration.eoiChecklist.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-white/90 font-medium"
                    >
                      <FileText className="w-4 h-4 text-[#FFE500] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3">
                  <a
                    href={industryCollaboration.guidePdfUrl}
                    download="Semicon_2.0_SIET_Company_Collaboration_Guide.pdf"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#00E5FF] hover:bg-white text-[#111116] font-mono text-xs sm:text-sm font-black uppercase tracking-wider border-2 border-[#111116] shadow-[4px_4px_0px_#FFE500] active:translate-x-1 active:translate-y-1 active:shadow-none transition-[transform,box-shadow,background-color] duration-150 ease-out"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Download Semicon 2.0 Guide (PDF)</span>
                  </a>

                  {hasEoiForm ? (
                    <a
                      href={industryCollaboration.eoiFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#FFE500] hover:bg-[#B6FF00] text-[#111116] font-mono text-xs sm:text-sm font-black uppercase tracking-wider border-2 border-[#111116] active:translate-x-1 active:translate-y-1 transition-[transform,background-color] duration-150 ease-out"
                    >
                      <span>Submit Company EOI Form</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </a>
                  ) : (
                    <a
                      href="mailto:dhilipkumarece@siet.ac.in?subject=Semicon%202.0%20Industry%20Consortium%20EOI"
                      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#161622] hover:bg-white/15 text-white font-mono text-xs sm:text-sm font-black uppercase tracking-wider border-2 border-white/25 transition-colors duration-150 ease-out"
                    >
                      <Mail className="w-4 h-4 text-[#FFE500] shrink-0" />
                      <span>Send Company EOI Inquiry</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
