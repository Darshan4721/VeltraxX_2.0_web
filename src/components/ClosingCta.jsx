import React from 'react';
import { Link } from 'react-router-dom';
import { eventConfig } from '../config/eventConfig';
import { ArrowUpRight, ArrowRight, Download, Zap, Users, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import SocialLinks from './common/SocialLinks';

export default function ClosingCta() {
  return (
    <section id="register" className="py-24 bg-[#0D0D11] text-white relative overflow-hidden border-b-2 border-[#111116]">
      {/* Background Graphic Grid */}
      <div className="absolute inset-0 opacity-15 bg-tech-grid pointer-events-none" />

      {/* Radiant Color Blur Halos (Restored from HEAD) */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#FFE500]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#FF2E93]/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#1A1A24] border border-[#FFE500]/40 text-[#FFE500] font-mono text-xs font-bold uppercase tracking-widest mb-6 shadow-[3px_3px_0px_0px_#FFE500]">
          <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse-live" />
          <span>SINGLE-ROUND 24H ONSITE · MAX 60 TEAMS</span>
        </div>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.06] mb-6">
          Compete for the <span className="text-[#FFE500]">₹5,000 Title</span> <br />
          &amp; Build Onsite.
        </h2>

        <p className="text-base sm:text-lg md:text-xl text-white/75 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
          Register your squad of <span className="text-white font-bold underline decoration-[#FFE500]">strictly 3 members</span> (₹500 per member · ₹1,500 per team) across 20 predefined challenges or 5 Track 05 open themes. Direct 24-hour competition capped at 60 teams, with <span className="text-[#FFE500] font-bold">₹5,000 for the winning team</span>, VLSI internship opportunities (subject to selection), 3 meals, 2 refreshments, and official certificates.
        </p>

        {/* 4-Step Flow Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto mb-12 text-left">
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl hover:bg-white/10 transition-colors">
            <div className="font-mono text-xs text-[#B6FF00] font-black">STEP 01</div>
            <div className="font-bold text-xs text-white mt-1">Fill Squad Form</div>
            <div className="text-[11px] font-mono text-white/50 mt-0.5">3 Members · Closes 12 Dec</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl hover:bg-white/10 transition-colors">
            <div className="font-mono text-xs text-[#FFE500] font-black">STEP 02</div>
            <div className="font-bold text-xs text-white mt-1">Pay ₹1,500 &amp; Upload UTR</div>
            <div className="text-[11px] font-mono text-white/50 mt-0.5">Completes Registration</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl hover:bg-white/10 transition-colors">
            <div className="font-mono text-xs text-[#00E5FF] font-black">STEP 03</div>
            <div className="font-bold text-xs text-white mt-1">Bank Verification</div>
            <div className="text-[11px] font-mono text-white/50 mt-0.5">Gmail via Official Desk</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl hover:bg-white/10 transition-colors">
            <div className="font-mono text-xs text-[#FF2E93] font-black">STEP 04</div>
            <div className="font-bold text-xs text-white mt-1">24H Onsite Sprint</div>
            <div className="text-[11px] font-mono text-white/50 mt-0.5">Dec 15-16 · ₹5,000 Prize</div>
          </div>
        </div>

        {/* Primary and Secondary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
          <Link
            to="/register"
            className="tactile-press w-full sm:w-auto bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] font-black text-base px-8 py-4.5 rounded-2xl border-3 border-[#111116] shadow-[5px_5px_0px_0px_#FF2E93] hover:shadow-[2px_2px_0px_0px_#FF2E93] hover:translate-x-[3px] hover:translate-y-[3px] active:shadow-none transition-all flex items-center justify-center gap-3 group whitespace-nowrap"
          >
            <span>Register Team (₹1,500)</span>
            <ArrowUpRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 shrink-0" />
          </Link>

          <a
            href="#downloads"
            className="tactile-press w-full sm:w-auto px-7 py-4.5 rounded-2xl border-2 border-white/25 text-white font-bold hover:bg-white/10 transition-colors text-base flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Problem Book &amp; Rulebook</span>
          </a>
        </div>

        {/* Server Authoritative Footnote */}
        <div className="mt-10 font-mono text-xs text-white/50 flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse-live" />
          <span>CLOSES 12 DEC 2026 (11:59 PM IST) · ₹500/MEMBER · MAX 60 TEAMS · SIET COIMBATORE</span>
        </div>

        {/* Subtle Secondary Department Social Channels */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-white/55">
            Official Department Updates
          </span>
          <SocialLinks theme="dark" variant="subtle" />
        </div>

      </div>
    </section>
  );
}
