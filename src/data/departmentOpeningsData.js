// src/data/departmentOpeningsData.js
// Single editable source of truth for SIET Department of EE - VDT
// 3-Month Online Digital VLSI Internship displayed on /our_department.
// Rule: Zero em-dashes in visible copy.

export const departmentOpeningsData = {
  studentInternship: {
    badge: '100% FREE · ONLINE · FEB - APR 2027',
    title: '3-Month Digital VLSI Internship',
    subtitle:
      'Join active SIET student research groups remotely as an added contributor. Work on assigned deliverables with weekly faculty coordinator reviews and earn an official completion certificate.',
    googleFormUrl: 'https://forms.gle/F1asFg3y7ursK9a76',
    googleFormLabel: 'Apply via Google Form',
    fallbackEmail: 'dhilipkumarece@siet.ac.in',
    highlights: [
      { label: 'Duration & Mode', value: '3 Months (Feb - Apr) · Online', accent: '#FFE500', textColor: '#111116' },
      { label: 'Fee / Stipend', value: '100% Free (Unpaid)', accent: '#00E5FF', textColor: '#111116' },
      { label: 'Eligibility', value: '2nd & 3rd Year · ECE / EEE / VLSI', accent: '#B6FF00', textColor: '#111116' },
      { label: 'Certification', value: 'Official Completion Certificate', accent: '#FF2E93', textColor: '#FFFFFF' }
    ],
    monthlyRoadmap: [
      {
        step: '01',
        month: 'FEBRUARY',
        accent: '#FFE500',
        title: 'Join a Live Research Group',
        summary: 'Placed as an extra contributor in an active SIET student team (3-4 members) with your assigned digital VLSI task.'
      },
      {
        step: '02',
        month: 'MARCH',
        accent: '#00E5FF',
        title: 'Build & Weekly Faculty Reviews',
        summary: 'Complete your project deliverables remotely with weekly faculty coordinator check-ins. No remote EDA tool logins required.'
      },
      {
        step: '03',
        month: 'APRIL',
        accent: '#B6FF00',
        title: 'Integrate, Review & Certify',
        summary: 'Merge your work into the group project, complete final faculty sign-off, and receive your official completion certificate.'
      }
    ],
    researchStreams: [
      'Hardware Security & DFT',
      'RISC-V & SoC Interconnects',
      'Edge AI & SNN Accelerators',
      'Low-Power ASIC Research'
    ],
    quickFacts: [
      { label: 'Last Date', value: 'Mid-January 2027 (TBC)' },
      { label: 'Tool Access', value: 'Project-based (No remote EDA login)' },
      { label: 'Oversight', value: 'Weekly faculty coordinator reviews' },
      { label: 'Lead Desk', value: 'Dr. P. Dhilipkumar (HOD)' }
    ]
  }
};
