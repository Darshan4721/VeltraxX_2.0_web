import React, { useRef, useCallback, useEffect } from 'react';
import { eventConfig } from '../config/eventConfig';
import { Award, Trophy, Briefcase, FileCheck, CheckCircle2, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrizeSection() {
  const { prizes } = eventConfig;

  // Interactive 3D Trophy Mouse Tilt (rAF ref transforms — zero React re-renders)
  const layer1Ref = useRef(null);
  const layer2Ref = useRef(null);
  const layer3Ref = useRef(null);
  const layer4Ref = useRef(null);
  const rafRef = useRef(null);
  const latestRef = useRef({ el: null, clientX: 0, clientY: 0 });
  const activeRef = useRef(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleTrophyMove = useCallback((e) => {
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

      const normX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((clientY - rect.top) / rect.height) * 2 - 1;

      if (layer1Ref.current) {
        layer1Ref.current.style.willChange = 'transform';
        layer1Ref.current.style.transform = `translate(${-normX * 15}px, ${-normY * 15}px) rotate(${normX * -6}deg)`;
      }
      if (layer2Ref.current) {
        layer2Ref.current.style.willChange = 'transform';
        layer2Ref.current.style.transform = `translate(${normX * 18}px, ${normY * 18}px) rotate(16deg)`;
      }
      if (layer3Ref.current) {
        layer3Ref.current.style.willChange = 'transform';
        layer3Ref.current.style.transform = `translate(${normX * -10}px, ${normY * 12}px) rotate(-8deg)`;
      }
      if (layer4Ref.current) {
        layer4Ref.current.style.willChange = 'transform';
        layer4Ref.current.style.transform = `perspective(800px) rotateX(${-normY * 16}deg) rotateY(${normX * 16}deg) scale(1.08)`;
      }
    });
  }, []);

  const handleTrophyLeave = useCallback(() => {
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
      layer2Ref.current.style.transform = 'rotate(12deg) translate(16px, -12px)';
      layer2Ref.current.style.willChange = 'auto';
    }
    if (layer3Ref.current) {
      layer3Ref.current.style.transform = 'rotate(-6deg) translate(-24px, 32px)';
      layer3Ref.current.style.willChange = 'auto';
    }
    if (layer4Ref.current) {
      layer4Ref.current.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)';
      layer4Ref.current.style.willChange = 'auto';
    }
  }, []);

  return (
    <section id="prizes" className="py-24 bg-white relative border-b-3 border-[#111116] overflow-hidden">
      {/* Background Graphic Grid */}
      <div className="absolute inset-0 opacity-15 bg-dot-grid pointer-events-none" />

      {/* Radiant Color Blur Halos */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#FFE500]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#FF2E93]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111116] text-[#FFE500] font-mono text-xs font-bold uppercase tracking-widest mb-4 shadow-sm border border-[#FFE500]/40">
            <span className="w-2 h-2 rounded-full bg-[#FF2E93] animate-pulse-live" />
            <span>CHAPTER 05 // REWARDS & RECOGNITION</span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#111116] leading-tight">
            Zero Split. <span className="text-[#FF2E93] underline decoration-[#FFE500] decoration-wavy decoration-2">₹5,000 Winner Takes All</span>.
          </h2>
          <p className="text-base sm:text-lg text-[#6B6B78] mt-4 leading-relaxed font-normal">
            No 5,000-team online prelims. Compete directly in a capped 60-team arena (1-in-60 odds) where one winning squad takes the entire ₹5,000 cash purse plus VLSI internship consideration, while every team eats well and earns verified certificates.
          </p>
        </div>

        {/* 3D Spotlight Championship Stage with Dynamic Mouse Perspective */}
        <div 
          onMouseMove={handleTrophyMove}
          onMouseLeave={handleTrophyLeave}
          className="max-w-5xl mx-auto bg-[#FBFBFB] rounded-3xl p-6 sm:p-10 lg:p-12 border-3 border-[#111116] shadow-[8px_8px_0px_0px_#FFE500] relative overflow-hidden mb-12 cursor-pointer group"
        >
          {/* Internal Breathing Ambient Glow */}
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-80 h-80 bg-[#FFE500]/25 rounded-full blur-3xl pointer-events-none animate-pulse-subtle" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
            
            {/* Left 3D Visual Stage with Geometric Color Planes (5 Cols) */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="relative w-full aspect-square max-w-[360px] flex items-center justify-center select-none">
                
                {/* Layer 1: Giant Solar Wafer Yellow Circle with Dynamic Counter-Tilt */}
                <div 
                  ref={layer1Ref}
                  style={{
                    transform: 'none',
                    transition: 'transform 0.3s ease-out'
                  }}
                  className="absolute w-[240px] h-[240px] sm:w-[280px] sm:h-[280px] rounded-full bg-[#FFE500] border-4 border-[#111116] shadow-[6px_6px_0px_0px_#111116]"
                >
                  <div className="absolute inset-0 rounded-full opacity-20 bg-dot-grid" />
                </div>

                {/* Layer 2: Tilted Hot Magenta Slab */}
                <div 
                  ref={layer2Ref}
                  style={{
                    transform: 'rotate(12deg) translate(16px, -12px)',
                    transition: 'transform 0.35s ease-out'
                  }}
                  className="absolute w-[190px] h-[240px] sm:w-[220px] sm:h-[270px] bg-[#FF2E93] rounded-2xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116]"
                />

                {/* Layer 3: Deep Obsidian Shard */}
                <div 
                  ref={layer3Ref}
                  style={{
                    transform: 'rotate(-6deg) translate(-24px, 32px)',
                    transition: 'transform 0.4s ease-out'
                  }}
                  className="absolute w-[150px] h-[150px] bg-[#0D0D11] rounded-2xl border-2 border-[#111116] opacity-90 shadow-[4px_4px_0px_0px_#111116]"
                />

                {/* Layer 4: 3D Championship Golden Wafer Trophy Cutout with 3D Perspective Scale */}
                <div 
                  ref={layer4Ref}
                  style={{
                    transform: 'perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)',
                    transition: 'transform 0.25s ease-out'
                  }}
                  className="relative z-20 w-[95%] h-[95%] flex items-center justify-center filter drop-shadow-[0_25px_40px_rgba(0,0,0,0.35)]"
                >
                  <img 
                    src="/images/trophy-transparent.webp" 
                    alt="VELTRAXX 2.0 3D Golden Silicon Championship Award" 
                    width="600"
                    height="600"
                    className="w-full h-full object-contain filter contrast-115 saturate-115"
                    loading="lazy"
                  />
                </div>

                {/* Tilted Neon Badges Overlapping Trophy */}
                <div className="absolute -top-3 right-0 z-30 bg-[#111116] text-[#FFE500] font-mono text-sm sm:text-base font-black px-4 py-2 rounded-xl border-2 border-[#FFE500] shadow-[4px_4px_0px_0px_#111116] transform rotate-6 group-hover:scale-105 transition-transform">
                  ₹5,000 CASH · 1ST ONLY
                </div>

                <div className="absolute -bottom-3 -left-2 z-30 bg-[#B6FF00] text-[#111116] font-mono text-xs font-black px-3.5 py-1.5 rounded-xl border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] transform -rotate-4 group-hover:scale-105 transition-transform">
                  1-IN-60 ODDS · 3.3x ROI
                </div>
              </div>
            </div>

            {/* Right Prize Breakdown (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className="font-mono text-[11px] font-black bg-[#FFE500] text-[#111116] px-3 py-1 rounded-lg border-2 border-[#111116] shadow-[2px_2px_0px_#111116] uppercase">
                    WINNER TAKES ALL · ₹5,000
                  </span>
                  <span className="font-mono text-[11px] font-black bg-[#00E5FF] text-[#111116] px-3 py-1 rounded-lg border-2 border-[#111116] shadow-[2px_2px_0px_#111116] uppercase">
                    1-IN-60 DIRECT FINALE
                  </span>
                  <span className="font-mono text-[11px] font-black bg-[#B6FF00] text-[#111116] px-3 py-1 rounded-lg border-2 border-[#111116] shadow-[2px_2px_0px_#111116] uppercase">
                    VLSI INTERNSHIP + ALL CERTIFICATES
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black text-[#111116] tracking-tight mb-3">
                  <span className="bg-[#FFE500] px-2 py-0.5 rounded-lg border-2 border-[#111116] mr-2 inline-block">₹5,000 Cash</span>
                  Winning Team Takes All + VLSI Internship Gate
                </h3>

                <p className="text-sm text-[#111116]/80 leading-relaxed mb-5 font-normal">
                  The <strong>₹5,000 First Winner Cash Prize</strong> goes 100% exclusively to the single winning team (over <strong>3.3x your ₹1,500 squad entry</strong>), alongside direct VLSI Internship consideration for standout builders and full meals + certificates for every confirmed participant.
                </p>

                {/* Behavioral Odds & Value Breakdown Strip */}
                <div className="grid grid-cols-3 gap-2.5 mb-5">
                  <div className="bg-white p-3 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_#FFE500]">
                    <div className="font-mono text-[10px] font-black text-[#111116]/60 uppercase">GRAND PRIZE</div>
                    <div className="text-lg sm:text-xl font-black text-[#111116]">₹5,000</div>
                    <div className="font-mono text-[10px] font-bold text-[#0055FF]">100% Unsplit</div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_#FF2E93]">
                    <div className="font-mono text-[10px] font-black text-[#111116]/60 uppercase">WIN ODDS</div>
                    <div className="text-lg sm:text-xl font-black text-[#111116]">1 in 60</div>
                    <div className="font-mono text-[10px] font-bold text-[#FF2E93]">Zero Prelims</div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_#B6FF00]">
                    <div className="font-mono text-[10px] font-black text-[#111116]/60 uppercase">CAREER + FOOD</div>
                    <div className="text-lg sm:text-xl font-black text-[#111116]">Included</div>
                    <div className="font-mono text-[10px] font-bold text-emerald-700">3 Meals + Certs</div>
                  </div>
                </div>

                {/* 3 Interactive Highlight Pillars */}
                <div className="space-y-3 mb-6">
                  <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] hover:translate-x-1 transition-transform">
                    <Trophy className="w-5 h-5 text-[#FFE500] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-black text-xs uppercase text-[#111116]">₹5,000 First Winner Cash Prize (Winning Team Only)</div>
                      <div className="text-xs text-[#111116]/75 mt-0.5">Awarded exclusively to the overall winning team (winner takes all). Runners-up earn official merit recognition in front of visiting jury experts.</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] hover:translate-x-1 transition-transform">
                    <Briefcase className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-black text-xs uppercase text-[#111116]">VLSI Internship from a Reputed Company</div>
                      <div className="text-xs text-[#111116]/75 mt-0.5">Top-performing engineering teams earn consideration for a VLSI internship opportunity from a reputed company (subject to approved arrangements).</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] hover:translate-x-1 transition-transform">
                    <FileCheck className="w-5 h-5 text-[#B6FF00] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-black text-xs uppercase text-[#111116]">Every Confirmed Squad Gets Certificates + Full Hospitality</div>
                      <div className="text-xs text-[#111116]/75 mt-0.5">Official certificates, 3 meals, and 2 refreshments across 24 hours make your ₹500/member entry worthwhile from check-in to valedictory.</div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t-2 border-[#111116]/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs font-bold text-[#111116]/70">
                    CLOSES 12 DEC · ₹500/MEMBER · MAX 60 TEAMS
                  </span>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] border-2 border-[#111116] shadow-[3px_3px_0px_#111116] font-mono text-xs font-black transition-all hover:translate-x-[1px] hover:translate-y-[1px]"
                  >
                    <span>Claim 1 of 60 Seats Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* 3 Detailed Benefit Grid Cards with Tactile Hover Physics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          
          <div className="bg-white rounded-2xl p-6 border-3 border-[#111116] shadow-[4px_4px_0px_0px_#FFE500] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#FFE500] transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#FFE500] text-[#111116] flex items-center justify-center font-black border-2 border-[#111116]">
                🏆
              </div>
              <span className="font-mono text-[10px] font-black uppercase bg-[#111116] text-[#FFE500] px-2 py-0.5 rounded border border-[#111116]">
                1ST TEAM ONLY
              </span>
            </div>
            <h4 className="text-lg font-black text-[#111116] mb-2">
              {prizes?.highlight1?.title || "Exciting Cash Prize Pool & Track Winners"}
            </h4>
            <p className="text-xs sm:text-sm text-[#111116]/75 leading-relaxed font-normal">
              {prizes?.highlight1?.desc || "Top-performing teams across tracks win official Veltraxx 2.0 Championship Trophies, Merit Honors, and Exciting Cash Prize Rewards."}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border-3 border-[#111116] shadow-[4px_4px_0px_0px_#00E5FF] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#00E5FF] transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#00E5FF] text-[#111116] flex items-center justify-center font-black border-2 border-[#111116]">
                💼
              </div>
              <span className="font-mono text-[10px] font-black uppercase bg-[#111116] text-[#00E5FF] px-2 py-0.5 rounded border border-[#111116]">
                INTERNSHIPS
              </span>
            </div>
            <h4 className="text-lg font-black text-[#111116] mb-2">
              {prizes?.highlight2?.title || "Industry Mentorship & Spotlight"}
            </h4>
            <p className="text-xs sm:text-sm text-[#111116]/75 leading-relaxed font-normal">
              {prizes?.highlight2?.desc || "Pitch directly to visiting semiconductor engineers and academic experts. Standout talent is fast-tracked for technical internships."}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border-3 border-[#111116] shadow-[4px_4px_0px_0px_#B6FF00] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#B6FF00] transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#B6FF00] text-[#111116] flex items-center justify-center font-black border-2 border-[#111116]">
                📜
              </div>
              <span className="font-mono text-[10px] font-black uppercase bg-[#111116] text-[#B6FF00] px-2 py-0.5 rounded border border-[#111116]">
                HONOURS
              </span>
            </div>
            <h4 className="text-lg font-black text-[#111116] mb-2">
              {prizes?.highlight3?.title || "Winner Trophies & Merit Honours"}
            </h4>
            <p className="text-xs sm:text-sm text-[#111116]/75 leading-relaxed font-normal">
              {prizes?.highlight3?.desc || "Every participating team receives an Official Participation Certificate; winning teams earn Championship Trophies, Cash Prizes & VLSI Internships."}
            </p>
          </div>

        </div>

      </div>
    </section>
  );
}
