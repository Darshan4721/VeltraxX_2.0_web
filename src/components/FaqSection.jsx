import React, { useState } from 'react';
import { eventConfig } from '../config/eventConfig';
import { ChevronDown, Building, Users, MapPin, HelpCircle } from 'lucide-react';
import ContactActionGroup from './ContactActionGroup';

export default function FaqSection() {
  const { contacts, event } = eventConfig;
  
  const faqs = [
    {
      q: "What is the difference between a track and a challenge, and which one should I choose?",
      a: "VELTRAXX 2.0 features 5 Technical Tracks (domains). Inside Tracks 01-04 are 20 predefined technical challenges (fixed specifications). Inside Track 05 (Open Innovation) are 5 open innovation themes where you propose your own original project. Browse the 5 tracks above or read Document 01 (Official Problem Statements Book), then select exactly one challenge or theme code during registration."
    },
    {
      q: "Which PDF should I read first?",
      a: "Read Document 01 (Official Problem Statements Book) first to compare all 20 predefined challenges and 5 Track 05 open innovation themes and choose one code. Read Document 02 (Official Event Rulebook) second to review eligibility, permitted pre-event preparation, onsite build rules, and registration procedures, then register your 3-member team."
    },
    {
      q: "Is there any preliminary round before December 15?",
      a: "No. VELTRAXX 2.0 is a direct single-round, 24-hour onsite hackathon held on December 15-16, 2026 at SIET Coimbatore. There is no preliminary online screening competition."
    },
    {
      q: "What can we prepare before arriving vs. what must be built onsite?",
      a: "Before December 15, your team may study your selected challenge, research relevant technologies, plan architecture, install and test software/EDA toolchains, download permitted datasets and reference materials, and procure commercial development boards, sensors, and components to bring. Your actual competition solution must be developed onsite during the 24-hour hackathon; completed prior projects or undisclosed pre-built solutions cannot be submitted as competition work."
    },
    {
      q: "Do all teams need to submit a write-up, and when do Track 05 teams receive their final challenge?",
      a: "No, only Track 05 (Open Silicon & Hardware Innovation) teams submit a write-up. Teams selecting Tracks 01-04 do not submit any pre-event write-up. Track 05 teams submit a two-page PDF project write-up by 14 December 2026 (using instructions and format details sent in their official confirmation email after payment verification) and receive their project-specific final challenge on 15 December 2026."
    },
    {
      q: "How will our team's participation be confirmed, and what is the fee and team size?",
      a: "Team size is strictly 3 members (1 Leader + 2 Members, open to all academic disciplines) with a ₹500/member (₹1,500/team) fee and a strict 60-team cap closing December 12, 2026 (11:59 PM IST). Fill the form, upload your ₹1,500 UPI transaction reference and screenshot inside checkout, and your participation is officially confirmed via a manual email from vlsireseachlab@siet.ac.in after bank credit verification."
    },
    {
      q: "What food and equipment policies apply during the 24-hour hackathon?",
      a: "Food (3 meals) and 2 refreshments are included across the 24-hour sprint, along with campus Wi-Fi and power desks. Bring your own laptops, chargers, extension cords, commercial development boards/sensors, and valid original institutional photo ID cards."
    },
    {
      q: "What are the rewards and certificates?",
      a: "First Winner Cash Prize of ₹5,000 is awarded exclusively to the winning team of VELTRAXX 2.0. Standout performers earn consideration for a VLSI internship opportunity, subject to the applicable selection process, and official participation certificates plus 3 meals and 2 refreshments are provided to all confirmed participants."
    },
    {
      q: "What should parents and faculty know about reporting and safety?",
      a: "VELTRAXX 2.0 is a supervised 24-hour onsite competition inside the Sri Shakthi Institute of Engineering and Technology campus, Coimbatore (Dec 15-16). Participants check in with valid college ID cards and receive 3 meals and 2 refreshments onsite. Parents or faculty with institutional queries may contact Faculty Convener Dr. P. Dhilipkumar (+91-9629561731) or Student Coordinator R.A. Darshan (+91-9751340838)."
    }
  ];

  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faqs" className="py-24 bg-[#FBFBFB] relative border-b-3 border-[#111116]">
      {/* Background Graphic Grid */}
      <div className="absolute inset-0 opacity-10 bg-tech-grid pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111116] text-[#FFE500] font-mono text-xs font-bold uppercase tracking-widest mb-4 border border-[#FFE500]/40">
            <span className="w-2 h-2 rounded-full bg-[#0055FF] animate-pulse-live" />
            <span>CHAPTER 06 // CLARITY & COORDINATION HELPDESK</span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#111116] leading-tight">
            Frequently Answered. <br />
            <span className="underline decoration-[#0055FF] decoration-4">Direct Contact Points</span>.
          </h2>
          <p className="text-base sm:text-lg text-[#111116]/80 mt-4 leading-relaxed font-normal">
            Everything you need to know about single-round registration, ₹1,500 team confirmation, 60-team capacity, and onsite logistics. Reach out directly to faculty convenors and student coordinators.
          </p>
        </div>

        {/* 2-Column Split: Left FAQ Accordion, Right Organizing Committee Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column (7 Cols): Interactive FAQ Accordion */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-mono text-xs font-black uppercase tracking-wider text-[#111116] mb-4 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#0055FF]" />
              <span>FREQUENTLY ASKED QUESTIONS</span>
            </h3>

            {faqs.map((faq, i) => {
              const isOpen = openIndex === i;

              return (
                <div 
                  key={i}
                  className={`rounded-2xl border-3 border-[#111116] transition-all overflow-hidden ${
                    isOpen 
                      ? 'bg-white shadow-[4px_4px_0px_0px_#111116]' 
                      : 'bg-white hover:shadow-[2px_2px_0px_0px_#111116]'
                  }`}
                >
                  <button
                    onClick={() => setOpenIndex(isOpen ? -1 : i)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-base sm:text-lg text-[#111116] cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-5 h-5 shrink-0 text-[#111116] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0055FF]' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-sm sm:text-base text-[#111116]/80 leading-relaxed border-t-2 border-[#111116]/10 font-normal">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Column (5 Cols): Direct Helpdesk & Venue Cards */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Student Coordinators Card */}
            <div className="bg-white rounded-2xl p-6 border-3 border-[#111116] shadow-[5px_5px_0px_0px_#FFE500]">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-[#111116]" />
                <h4 className="font-mono text-xs font-black uppercase text-[#111116] tracking-wider">
                  STUDENT COORDINATORS
                </h4>
              </div>

              <div className="space-y-3">
                {contacts.students.map((student, sIdx) => (
                  <ContactActionGroup
                    key={sIdx}
                    name={student.name}
                    role={student.role}
                    phone={student.phone}
                    email={student.email}
                    showWhatsApp={true}
                    callColor="bg-[#FFE500]"
                    callTitle={`Call ${student.name}`}
                  />
                ))}
              </div>
            </div>

            {/* Faculty Convenors Card */}
            <div className="bg-white rounded-2xl p-6 border-3 border-[#111116] shadow-[5px_5px_0px_0px_#00E5FF]">
              <div className="flex items-center gap-2 mb-4">
                <Building className="w-5 h-5 text-[#111116]" />
                <h4 className="font-mono text-xs font-black uppercase text-[#111116] tracking-wider">
                  FACULTY CONVENORS
                </h4>
              </div>

              <div className="space-y-3">
                {contacts.faculty.map((faculty, fIdx) => (
                  <ContactActionGroup
                    key={fIdx}
                    name={faculty.name}
                    role={`${faculty.role} · SIET EE/VLSI`}
                    phone={faculty.phone}
                    email={faculty.email}
                    showWhatsApp={false}
                    callColor="bg-[#00E5FF]"
                    callTitle={`Call ${faculty.name}`}
                  />
                ))}
              </div>
            </div>

            {/* Venue & Location Card */}
            <div className="bg-[#111116] text-white rounded-2xl p-6 border-3 border-[#111116] shadow-[5px_5px_0px_0px_#FF2E93]">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-5 h-5 text-[#FFE500]" />
                <h4 className="font-mono text-xs font-black uppercase text-[#FFE500] tracking-wider">
                  EVENT VENUE
                </h4>
              </div>

              <div className="font-black text-base text-white mb-1">
                {event.institution.name}
              </div>
              <div className="font-mono text-xs text-white/70 leading-relaxed mb-4">
                {event.institution.department} · {event.institution.campus}
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono text-[#00E5FF]">
                <span>COIMBATORE // TAMIL NADU</span>
                <span className="font-bold">PIN: 641062</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
