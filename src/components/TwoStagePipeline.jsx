import React from 'react';
import { Link } from 'react-router-dom';
import { useStageTiltRefs } from '../hooks/useStageTiltRefs';
import { 
  CheckCircle2, 
  ArrowRight, 
  Calendar, 
  UploadCloud, 
  Cpu, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Clock, 
  Users,
  Award,
  Layers,
  Flame
} from 'lucide-react';

export default function TwoStagePipeline() {
  // Interactive 3D Stage Floating & Magnetic Proximity (rAF ref transforms — zero React re-renders)
  const {
    layer1Ref,
    layer2Ref,
    layer3Ref,
    layer4Ref,
    pill1Ref,
    pill2Ref,
    handleStageMove,
    handleStageLeave,
  } = useStageTiltRefs();

  const steps = [
    {
      step: "01",
      title: "Select Challenge & Register Squad",
      window: "Until 12 Dec 2026 (11:59 PM IST)",
      badge: "DIRECT ENTRY",
      badgeColor: "bg-[#B6FF00] text-[#111116]",
      tagColor: "text-[#00E5FF]",
      tagText: "STRICTLY 3 MEMBERS · ALL DISCIPLINES",
      borderColor: "hover:border-[#B6FF00]",
      numBg: "bg-[#B6FF00] text-[#111116]",
      description: "Choose 1 of 20 predefined challenges (Tracks 01-04) or 5 open innovation themes (Track 05), enter strictly 3 members, and click Proceed to Payment.",
      highlights: [
        "Direct single-round onsite hackathon format",
        "Max capacity capped at 60 teams (180 participants)",
        "Atomic capacity check before payment popup opens"
      ],
      icon: Users,
      accentGlow: "shadow-[4px_4px_0px_0px_#B6FF00]",
      cta: { text: "Open Registration Form →", href: "/register", isRouter: true }
    },
    {
      step: "02",
      title: "Pay ₹1,500 & Complete Track 05 Prep",
      window: "Track 05 Write-Up Due 14 Dec 2026",
      badge: "₹500 / MEMBER",
      badgeColor: "bg-[#FFE500] text-[#111116]",
      tagColor: "text-[#FFE500]",
      tagText: "BANK VERIFICATION + PRE-EVENT SETUP",
      borderColor: "hover:border-[#FFE500]",
      numBg: "bg-[#FFE500] text-[#111116]",
      description: "Pay ₹1,500 via UPI and upload your 12-digit UTR & screenshot. After bank verification, confirmation email is sent from vlsireseachlab@siet.ac.in (with write-up details if you chose Track 05).",
      highlights: [
        "Tracks 01-04: Study challenge & prep boards/tools",
        "Track 05: Submit 2-page PDF write-up by 14 Dec",
        "Verified via vlsireseachlab@siet.ac.in"
      ],
      icon: UploadCloud,
      accentGlow: "shadow-[4px_4px_0px_0px_#FFE500]",
      cta: { text: "Complete Unified Registration →", href: "/register", isRouter: true }
    },
    {
      step: "03",
      title: "24-Hour Onsite Hackathon @ SIET",
      window: "15 - 16 Dec 2026 @ SIET Coimbatore",
      badge: "MAX 60 TEAMS",
      badgeColor: "bg-[#FF2E93] text-white",
      tagColor: "text-[#FF2E93]",
      tagText: "LIVE ARENA: 3 MEALS + 2 REFRESHMENTS",
      borderColor: "hover:border-[#FF2E93]",
      numBg: "bg-[#FF2E93] text-white",
      description: "Bring your verified squad directly to the 24-hour onsite arena at Sri Shakthi Institute of Engineering and Technology, Coimbatore. Compete 1-in-60 for the ₹5,000 Winner-Takes-All cash prize (winning team only), VLSI Internship consideration from a reputed company, and official certificates for all participants.",
      highlights: [
        "₹5,000 First Winner Cash (Winning Team Only)",
        "Food (3 meals) and 2 refreshments included",
        "VLSI Internship Consideration & Certificates to All"
      ],
      icon: Cpu,
      accentGlow: "shadow-[4px_4px_0px_0px_#FF2E93]",
      cta: { text: "Download Rulebook PDF ↓", href: "#downloads", isRouter: false }
    }
  ];

  return (
    <section id="pipeline" className="py-24 bg-[#0D0D11] bg-gradient-to-b from-[#111116] to-[#0D0D11] text-white relative overflow-hidden border-b-3 border-[#111116]">
      
      {/* Background Radiant Neon Ambient Halos (Solar Yellow & Hot Magenta Energy) */}
      <div className="absolute -top-32 -left-32 w-[550px] h-[550px] bg-[#FFE500]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-[550px] h-[550px] bg-[#FF2E93]/20 rounded-full blur-3xl pointer-events-none" />
      
      {/* Technical Grid Overlay */}
      <div className="absolute inset-0 opacity-15 bg-tech-grid pointer-events-none" />

      {/* Subtle Japanese/VLSI Kanji Watermark from Reference 2 */}
      <span className="absolute -bottom-10 right-4 font-black text-8xl sm:text-9xl text-white/[0.04] pointer-events-none select-none tracking-tighter">
        集積回路
      </span>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111116] border border-[#FFE500]/30 text-[#FFE500] font-mono text-xs font-bold uppercase tracking-widest mb-4">
              <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse-live" />
              <span>CHAPTER 01 // DIRECT SINGLE-ROUND FORMAT</span>
            </div>
            
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
              One Round. <span className="text-[#FFE500] underline decoration-[#FF2E93] decoration-wavy decoration-2">24 Hours Live</span>.
            </h2>
            
            <p className="text-base sm:text-lg text-white/80 mt-4 leading-relaxed font-normal">
              A direct single-round, 24-hour onsite hackathon with zero preliminary screening rounds. Form a 3-member team, pick 1 challenge or Track 05 theme, complete ₹1,500 registration, and build live on December 15-16 at SIET Coimbatore.
            </p>
          </div>

          <div className="shrink-0 bg-[#111116] border-2 border-white/20 rounded-2xl p-5 shadow-[6px_6px_0px_0px_#00E5FF] flex flex-col gap-2">
            <span className="font-mono text-xs text-[#00E5FF] font-bold uppercase tracking-wider">
              REGISTRATION DEADLINE
            </span>
            <div className="font-mono text-xl sm:text-2xl font-black text-[#FFE500]">
              CLOSES 12 DEC // 23:59 IST
            </div>
            <span className="font-mono text-xs text-white/50">
              Max 60 Teams (180 Participants) · ₹500/Member
            </span>
          </div>
        </div>

        {/* 2-Column High-Voltage Layout: Left 3-Step Gauntlet, Right Layered Exploded 3D Chip Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-12">
          
          {/* Left Column (7 Cols): 3 Interactive Gauntlet Cards */}
          <div className="lg:col-span-7 space-y-4">
            {steps.map((item, index) => {
              const Icon = item.icon;
              return (
                <div 
                  key={index}
                  className={`bg-[#111116] rounded-2xl p-6 border-2 border-white/15 ${item.borderColor} ${item.accentGlow} hover:-translate-y-1 transition-all duration-200 group relative overflow-hidden`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${item.numBg} flex items-center justify-center font-black text-sm shadow-[2px_2px_0px_0px_#111116] shrink-0`}>
                        {item.step}
                      </div>
                      <h3 className="text-xl font-black text-white group-hover:text-white transition-colors">
                        {item.title}
                      </h3>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-md font-mono text-[11px] font-black uppercase border border-[#111116] ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#00E5FF] font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{item.window}</span>
                    </div>
                    <div className={`font-mono text-[11px] font-bold ${item.tagColor}`}>
                      {item.tagText}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed mb-4 font-normal">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between pt-3 border-t border-white/10 gap-2">
                    <div className="flex items-center gap-3 text-[11px] text-white/60 font-mono">
                      {item.highlights.slice(0, 2).map((h, hIdx) => (
                        <span key={hIdx} className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B6FF00]" />
                          <span>{h}</span>
                        </span>
                      ))}
                    </div>

                    {item.cta.isRouter ? (
                      <Link
                        to={item.cta.href}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-[#FFE500] hover:text-white transition-colors"
                      >
                        <span>{item.cta.text}</span>
                      </Link>
                    ) : (
                      <a
                        href={item.cta.href}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-[#FFE500] hover:text-white transition-colors"
                      >
                        <span>{item.cta.text}</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column (5 Cols): Restored Exploded 5-Tier 3D ASIC Chip Stack with Magnetic Proximity */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            
            <div 
              onMouseMove={handleStageMove}
              onMouseLeave={handleStageLeave}
              className="relative w-full aspect-square max-w-[440px] flex items-center justify-center select-none cursor-pointer group"
            >
              
              {/* Layer 1: Giant Solar Wafer Yellow Circle (#FFE500) - Slides / Tilts Left */}
              <div 
                ref={layer1Ref}
                style={{
                  transform: 'none',
                  transition: 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)'
                }}
                className="absolute w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] max-w-[calc(100vw-3rem)] max-h-[calc(100vw-3rem)] rounded-full bg-[#FFE500] border-4 border-[#111116] shadow-[8px_8px_0px_0px_#111116] pointer-events-none"
              >
                <div className="absolute inset-0 rounded-full opacity-20 bg-dot-grid" />
                <span className="absolute top-6 left-6 font-mono text-xs font-black text-[#111116]/60 uppercase tracking-widest">
                  SILICON DIE // 24H ONSITE
                </span>
              </div>

              {/* Layer 2: Tilted Hot Magenta Slab (#FF2E93) - Slides / Tilts Right */}
              <div 
                ref={layer2Ref}
                style={{
                  transform: 'rotate(-12deg) translate(24px, -16px)',
                  transition: 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)'
                }}
                className="absolute w-[220px] h-[280px] sm:w-[260px] sm:h-[320px] bg-[#FF2E93] rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] pointer-events-none"
              >
                <div className="absolute bottom-4 right-4 font-mono text-xs font-black text-white/70">
                  SIET ARENA
                </div>
              </div>

              {/* Layer 3: Electric Violet Wedge - Lags Slightly */}
              <div 
                ref={layer3Ref}
                style={{
                  transform: 'rotate(12deg) translate(-48px, 48px)',
                  transition: 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)'
                }}
                className="absolute w-[180px] h-[180px] bg-[#7B2FFF] rounded-2xl border-2 border-[#111116] opacity-90 shadow-[4px_4px_0px_0px_#111116] pointer-events-none" 
              />

              {/* Layer 4: Exploded 5-Tier 3D ASIC Chip Stack Cutout */}
              <div 
                ref={layer4Ref}
                style={{
                  transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)',
                  transition: 'transform 0.25s ease-out'
                }}
                className="relative z-20 w-[95%] h-[95%] flex items-center justify-center filter drop-shadow-[0_25px_45px_rgba(0,0,0,0.65)] pointer-events-none"
              >
                <img 
                  src="/images/chip-stack-exploded-transparent.webp" 
                  alt="VELTRAXX 2.0 Exploded 5-Tier 3D Silicon ASIC Architecture" 
                  width="800"
                  height="800"
                  className="w-full h-full object-contain filter contrast-110 saturate-110"
                  loading="lazy"
                />
              </div>

              {/* Layer 5: Floating Badges with Magnetic Pointer Proximity */}
              <div 
                ref={pill1Ref}
                style={{
                  transform: 'rotate(6deg) translate(0px, 0px) rotate(0deg)',
                  transition: 'transform 0.2s ease-out'
                }}
                className="absolute -top-3 right-0 z-30 bg-[#00E5FF] text-[#111116] font-mono text-xs font-black px-4 py-2 rounded-xl border-2 border-[#111116] shadow-[4px_4px_0px_0px_#111116] pointer-events-none"
              >
                ₹500 / MEMBER · ₹1,500 TEAM
              </div>

              <div 
                ref={pill2Ref}
                style={{
                  transform: 'rotate(-6deg) translate(0px, 0px) rotate(0deg)',
                  transition: 'transform 0.2s ease-out'
                }}
                className="absolute -bottom-4 left-2 z-30 bg-[#B6FF00] text-[#111116] font-mono text-xs font-black px-4 py-2 rounded-xl border-2 border-[#111116] shadow-[4px_4px_0px_0px_#111116] pointer-events-none"
              >
                MAX 60 TEAMS (180 SEATS)
              </div>

            </div>

          </div>

        </div>

        {/* Evaluation Fairness & Anti-Slop Banner */}
        <div className="bg-[#111116] rounded-2xl p-6 sm:p-7 border-2 border-[#FFE500]/40 shadow-[4px_4px_0px_0px_#FFE500] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#FFE500] text-[#111116] flex items-center justify-center font-black text-xl shrink-0 border-2 border-[#111116]">
              ⚖️
            </div>
            <div>
              <div className="font-mono text-xs font-black text-[#B6FF00] uppercase tracking-wider mb-1">
                OPEN TO ALL ACADEMIC DISCIPLINES · ONSITE ENGINEERING INTEGRITY
              </div>
              <h4 className="text-lg font-black text-white">
                Direct 24-hour engineering at SIET Coimbatore. Built live, verified fairly.
              </h4>
              <p className="text-sm text-white/70 mt-1 max-w-3xl font-normal">
                Students across all academic disciplines (subject to institutional eligibility &amp; minor-safety requirements) compete directly onsite on Dec 15-16. Pre-built hardware or copy-paste submissions are disqualified during live jury checks.
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <Link
              to="/register"
              className="bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] font-black text-xs px-5 py-3 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] transition-all flex items-center gap-2"
            >
              <span>Register Team (₹1,500)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
}
