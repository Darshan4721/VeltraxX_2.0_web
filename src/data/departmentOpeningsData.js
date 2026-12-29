// src/data/departmentOpeningsData.js
// Single editable source of truth for SIET Department of EE - VDT Laboratory Openings
// and Semicon 2.0 Industry Collaboration on /our_department.
// Rule: Zero em-dashes in UI copy. Replace null URLs/pending fields once confirmed by faculty.

export const departmentOpeningsData = {
  studentInternship: {
    badge: '100% FREE · ONLINE RESEARCH COHORT · FEB - APR 2027',
    title: '3-Month Online Digital VLSI Internship',
    subtitle:
      'Join active SIET student VLSI research project groups remotely as an added contributor. Work on assigned project deliverables with weekly faculty coordinator support and earn an official completion certificate. No fees, no stipend.',
    googleFormUrl: 'https://forms.gle/F1asFg3y7ursK9a76', // Live Google Form -> Google Sheet intake
    googleFormLabel: 'Apply via Google Form',
    fallbackEmail: 'dhilipkumarece@siet.ac.in',
    highlights: [
      { label: 'Duration & Mode', value: '3 Months (Feb - Apr) · Online', accent: '#FFE500', textColor: '#111116' },
      { label: 'Fee / Stipend', value: '100% Free (Unpaid)', accent: '#00E5FF', textColor: '#111116' },
      { label: 'Eligibility', value: '2nd & 3rd Year · ECE / EEE / VLSI', accent: '#B6FF00', textColor: '#111116' },
      { label: 'Certification', value: 'Official Completion Certificate', accent: '#FF2E93', textColor: '#FFFFFF' }
    ],
    programSpecs: [
      {
        term: 'Project-Group Integration (No Direct Tool Access)',
        detail: 'External students do not receive remote EDA tool logins. Instead, you are added as an extra member to an active SIET student research project team and contribute your own assigned work package.'
      },
      {
        term: 'Faculty & Staff Coordination',
        detail: 'Each project group operates under SIET VLSI laboratory staff coordination and weekly faculty coordinator guidance and progress checks.'
      },
      {
        term: 'Zero Fee & Official Certificate',
        detail: 'No registration or lab fee is charged by SIET, and no stipend is paid. Participants who complete their assigned project deliverables receive an official completion certificate.'
      }
    ],
    pendingConfirmations: [
      { label: 'Application Deadline', value: 'Mid-January 2027 (Exact date to be confirmed)' },
      { label: 'Fee / Stipend Terms', value: '100% Free (No fee, no stipend)' },
      { label: 'Eligible Students', value: '2nd & 3rd Year (B.E. / B.Tech / B.Sc. - ECE, EEE, VLSI)' },
      { label: 'Team Allocation', value: 'Added to active SIET groups (3-4 member research teams)' },
      { label: 'Faculty Coordinator', value: 'Dr. P. Dhilipkumar (HOD) + Staff Coordinators' }
    ],
    monthlyRoadmap: [
      {
        phase: 'MONTH 01 · FEBRUARY',
        title: 'Group Allocation & Task Scoping',
        summary:
          'Onboarding into an active SIET student research project group, introduction to project goals, literature review, and assignment of individual digital VLSI deliverables.',
        tags: ['Group Placement', 'Task Assignment', 'Faculty Scoping']
      },
      {
        phase: 'MONTH 02 · MARCH',
        title: 'Core Project Execution & Weekly Reviews',
        summary:
          'Independent execution of assigned RTL, design, documentation, or research work packages with weekly faculty coordinator check-ins and team synchronization.',
        tags: ['Digital VLSI Focus', 'Weekly Check-Ins', 'Team Collaboration']
      },
      {
        phase: 'MONTH 03 · APRIL',
        title: 'Integration, Final Review & Certification',
        summary:
          'Consolidation of deliverables into the group research project, final faculty evaluation, project documentation sign-off, and official completion certificate issue.',
        tags: ['Project Integration', 'Faculty Review', 'Completion Certificate']
      }
    ],
    researchStreams: [
      'Hardware Security, BIST & DFT Architectures',
      'RISC-V & Hierarchical SoC Interconnects',
      'Edge AI & Neuromorphic Digital Accelerators',
      'Low-Power Digital Subsystems & ASIC Research'
    ],
    applicationSteps: [
      'Open the official Google Form using the button on this card (zero portal signup).',
      'Fill in all required details: full name, college, department, year, email, and mobile number.',
      'Responses sync directly into the SIET coordinating Google Sheet for review.',
      'Shortlisted students receive group assignment details and weekly review schedule.'
    ]
  },

  industryCollaboration: {
    badge: 'ISM SEMICON 2.0 · PILLAR 1 DESIGN PARTNERING',
    title: 'Semicon 2.0 Industry & Startup Collaboration',
    guideEdition: 'Institutional & Industry Guide (23 December 2026)',
    guidePdfUrl: '/downloads/Semicon_2.0_SIET_Company_Collaboration_Guide.pdf',
    eoiFormUrl: null, // Optional: paste Company EOI Google Form URL when ready
    summary:
      'Framework for Indian semiconductor startups, design companies, and industrial partners collaborating with Sri Shakthi Institute of Engineering and Technology (SIET) under MeitY Semicon 2.0 Pillar 1 (Design).',
    keyFacts: [
      'Guidelines issued 15 Dec 2026; Pillar 1-4 applications live 18 Dec 2026.',
      'Recommended structure: Eligible Indian/OCI-owned design company acts as consortium lead under Category 2; SIET participates as Academic Consortium Partner.',
      'Illustrative scope: Company leads product specs, commercialization, IP ownership and funding; SIET supports RTL, verification, DFT, synthesis and validation milestones.'
    ],
    structures: [
      {
        scenario: 'Existing Company + SIET (Recommended)',
        detail: 'Eligible company registers on ISM as consortium lead; SIET executes agreed technical work packages via consortium MoU.'
      },
      {
        scenario: 'New SIET-Linked Startup',
        detail: 'Incorporate legal entity separately (SPICe+, Indian/OCI ownership & operational setup) before filing under Category 2.'
      },
      {
        scenario: 'Multi-Company + SIET',
        detail: 'Designate one eligible consortium lead per project; collaborating companies define work packages and separate scheme claims.'
      },
      {
        scenario: 'SIET Only (DIS Tool Access)',
        detail: 'Academic institutions apply directly for DIS centralized EDA grid and MPW fabrication access rather than Category 2 fiscal funding.'
      }
    ],
    eoiChecklist: [
      'Legal company name, CIN/registration number & Indian office contact',
      'DPIIT Startup / Udyam MSME status (if claimed) & ownership readiness',
      'Semiconductor focus, product/project title & existing IP/EDA capability',
      'Proposed industry contribution & expected SIET technical work package',
      'Authorized signatory declaration (sensitive KYC collected separately)'
    ]
  }
};
