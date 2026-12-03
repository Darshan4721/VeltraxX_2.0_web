import React from 'react';
import { BookOpen, FileCheck2, Download, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { eventConfig } from '../config/eventConfig';

export default function DownloadVault() {
  return (
    <section id="downloads" className="py-24 bg-[#FAF8F5] text-[#111116] relative overflow-hidden border-b-3 border-[#111116]">
      <div className="absolute inset-0 opacity-15 bg-tech-grid pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111116] text-[#FFE500] font-mono text-xs font-bold uppercase tracking-widest mb-4 border border-[#FFE500]/40 shadow-[2px_2px_0px_0px_#FFE500]">
            <span className="w-2 h-2 rounded-full bg-[#FFE500] animate-pulse" />
            <span>OFFICIAL DOCUMENTS // CLEAR 3-STEP FLOW</span>
          </div>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#111116] leading-tight">
            Official <span className="underline decoration-[#00E5FF] decoration-4">Event Documents</span>.
          </h2>

          <p className="text-base sm:text-lg text-[#111116]/80 mt-4 leading-relaxed font-normal max-w-3xl">
            Follow the three steps below in order before completing your team registration:
          </p>
        </div>

        {/* Clear 1-2-3 Reading Order Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="bg-white rounded-2xl border-2 border-[#111116] p-4 shadow-[4px_4px_0px_0px_#FFE500] flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#FFE500] text-[#111116] font-mono font-black text-sm flex items-center justify-center border-2 border-[#111116] shrink-0">
              01
            </span>
            <div className="text-xs sm:text-sm font-bold text-[#111116]">
              Explore and choose your challenge or innovation theme.
            </div>
          </div>

          <div className="bg-white rounded-2xl border-2 border-[#111116] p-4 shadow-[4px_4px_0px_0px_#FF2E93] flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#FF2E93] text-white font-mono font-black text-sm flex items-center justify-center border-2 border-[#111116] shrink-0">
              02
            </span>
            <div className="text-xs sm:text-sm font-bold text-[#111116]">
              Read the event rules and permitted pre-event preparation.
            </div>
          </div>

          <Link
            to="/register"
            className="bg-[#111116] hover:bg-black text-white rounded-2xl border-2 border-[#111116] p-4 shadow-[4px_4px_0px_0px_#B6FF00] flex items-center justify-between gap-3 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 motion-reduce:transition-none"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#B6FF00] text-[#111116] font-mono font-black text-sm flex items-center justify-center border-2 border-[#111116] shrink-0">
                03
              </span>
              <div className="text-xs sm:text-sm font-black text-[#FFE500]">
                Register your 3-member team.
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#FFE500] shrink-0" />
          </Link>
        </div>

        {/* Strictly 2 Official Downloadable PDFs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Document 01 — Official Problem Statements Book */}
          <a
            href={eventConfig.registration?.downloads?.problemBookPdf || '/downloads/VELTRAXX_2.0_Problem_Statements_v2.pdf'}
            download="VELTRAXX_2.0_Problem_Statements_v2.pdf"
            className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] p-7 hover:-translate-y-1.5 hover:shadow-[8px_8px_0px_0px_#FFE500] transition-[transform,box-shadow] duration-200 motion-reduce:transition-none motion-reduce:hover:transform-none group block select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055FF] focus-visible:ring-offset-2"
          >
            <div className="flex items-center justify-between mb-5 gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[#FFE500] text-[#111116] flex items-center justify-center font-black border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] shrink-0">
                <BookOpen className="w-6 h-6" aria-hidden="true" />
              </div>
              <span className="font-mono text-xs font-black bg-[#111116] text-[#FFE500] px-2.5 py-1 rounded-lg border border-[#111116]">
                DOCUMENT 01 · READ FIRST
              </span>
            </div>
            <h3 className="text-xl font-black text-[#111116] mb-2 group-hover:text-[#0055FF] transition-colors">
              Document 01 - Official Problem Statements Book
            </h3>
            <p className="text-xs sm:text-sm text-[#111116]/85 leading-relaxed mb-6 font-normal">
              Explore the 20 predefined technical challenges and five open innovation themes. Choose the challenge or theme your team wishes to work on.
            </p>
            <div className="pt-4 border-t-2 border-[#111116]/10 flex items-center justify-between gap-2 font-mono text-xs font-black text-[#111116]">
              <span className="inline-flex items-center gap-1.5 bg-[#FFE500] text-[#111116] px-3 py-1.5 rounded-lg border-2 border-[#111116]">
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Problem Statements Book (.PDF)</span>
              </span>
              <span className="text-[#111116]/60 hidden sm:inline">5 TRACKS · 20 + 5 THEMES</span>
            </div>
          </a>

          {/* Document 02 — Official Event Rulebook */}
          <a
            href={eventConfig.registration?.downloads?.rulebookPdf || '/downloads/VELTRAXX_2.0_Rulebook_v2.pdf'}
            download="VELTRAXX_2.0_Rulebook_v2.pdf"
            className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FF2E93] p-7 hover:-translate-y-1.5 hover:shadow-[8px_8px_0px_0px_#FF2E93] transition-[transform,box-shadow] duration-200 motion-reduce:transition-none motion-reduce:hover:transform-none group block select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055FF] focus-visible:ring-offset-2"
          >
            <div className="flex items-center justify-between mb-5 gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[#FF2E93] text-white flex items-center justify-center font-black border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] shrink-0">
                <FileCheck2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <span className="font-mono text-xs font-black bg-[#111116] text-[#FF2E93] px-2.5 py-1 rounded-lg border border-[#111116]">
                DOCUMENT 02 · READ SECOND
              </span>
            </div>
            <h3 className="text-xl font-black text-[#111116] mb-2 group-hover:text-[#0055FF] transition-colors">
              Document 02 - Official Event Rulebook
            </h3>
            <p className="text-xs sm:text-sm text-[#111116]/85 leading-relaxed mb-6 font-normal">
              Understand eligibility, registration, permitted preparation, competition rules, event procedures and participation requirements.
            </p>
            <div className="pt-4 border-t-2 border-[#111116]/10 flex items-center justify-between gap-2 font-mono text-xs font-black text-[#111116]">
              <span className="inline-flex items-center gap-1.5 bg-[#FF2E93] text-white px-3 py-1.5 rounded-lg border-2 border-[#111116]">
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Official Event Rulebook (.PDF)</span>
              </span>
              <span className="text-[#111116]/60 hidden sm:inline">RULES &amp; PREP GUIDE</span>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
