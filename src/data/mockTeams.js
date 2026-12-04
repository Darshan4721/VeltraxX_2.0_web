// Development / Mock Mode seed dataset (loaded dynamically ONLY when VITE_USE_MOCK === 'true')
export const SEED_TRACKER_TEAMS = [
  {
    team_id: "VTX2-001",
    team_name: "Silicon Synapse",
    track_id: "track_01",
    problem_code: "VTX-T1-01",
    academic_tier: "tier_b",
    team_size: 3,
    round1_status: "shortlisted",
    is_shortlisted: true,
    secret_passcode: "SILK94",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    shortlisted_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    payment_deadline: new Date(Date.now() - 86400000 * 0.5).toISOString(),
    utr_number: "983271829102",
    payment_screenshot_url: "/images/trophy-transparent.webp",
    is_paid_verified: true,
    members: [
      { role: "leader", full_name: "Arunachalam S", email: "arun.vlsi@psgtech.ac.in", phone: "9842154321", gender: "Male", department: "ECE", year_of_study: "4th Year", level: "UG", college_name: "PSG College of Technology" },
      { role: "member_2", full_name: "Karthikeyan M", email: "karthik.m@psgtech.ac.in", phone: "9842154322", gender: "Male", department: "ECE", year_of_study: "4th Year", level: "UG", college_name: "PSG College of Technology" },
      { role: "member_3", full_name: "Deepika R", email: "deepika.r@psgtech.ac.in", phone: "9842154323", gender: "Female", department: "ECE", year_of_study: "4th Year", level: "UG", college_name: "PSG College of Technology" }
    ]
  },
  {
    team_id: "VTX2-002",
    team_name: "Verilog Vanguards",
    track_id: "track_02",
    problem_code: "VTX-T2-01",
    academic_tier: "tier_a",
    team_size: 3,
    round1_status: "pending",
    is_shortlisted: false,
    secret_passcode: "VANG02",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 1.5).toISOString(),
    shortlisted_at: null,
    payment_deadline: null,
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Naveen Prakash T", email: "naveen.p@siet.ac.in", phone: "9789012345", gender: "Male", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Sri Shakthi Institute of Engineering and Technology" },
      { role: "member_2", full_name: "Harish Kumar B", email: "harish.b@siet.ac.in", phone: "9789012346", gender: "Male", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Sri Shakthi Institute of Engineering and Technology" },
      { role: "member_3", full_name: "Sneha Varshini S", email: "sneha.v@siet.ac.in", phone: "9789012347", gender: "Female", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Sri Shakthi Institute of Engineering and Technology" }
    ]
  },
  {
    team_id: "VTX2-003",
    team_name: "Quantum Core",
    track_id: "track_03",
    problem_code: "VTX-T3-01",
    academic_tier: "tier_b",
    team_size: 3,
    round1_status: "shortlisted",
    is_shortlisted: true,
    secret_passcode: "QNTM03",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 1.2).toISOString(),
    shortlisted_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    payment_deadline: new Date(Date.now() + 28 * 3600 * 1000).toISOString(),
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Aditya Mohan", email: "aditya.m@iitm.ac.in", phone: "9876543210", gender: "Male", department: "EE", year_of_study: "3rd Year", level: "UG", college_name: "IIT Madras" },
      { role: "member_2", full_name: "Pooja Sundaram", email: "pooja.s@iitm.ac.in", phone: "9876543211", gender: "Female", department: "EE", year_of_study: "3rd Year", level: "UG", college_name: "IIT Madras" },
      { role: "member_3", full_name: "Rohan Varma", email: "rohan.v@iitm.ac.in", phone: "9876543212", gender: "Male", department: "CSE", year_of_study: "3rd Year", level: "UG", college_name: "IIT Madras" }
    ]
  },
  {
    team_id: "VTX2-004",
    team_name: "Neural Nexus",
    track_id: "track_04",
    problem_code: "VTX-T4-02",
    academic_tier: "tier_a",
    team_size: 3,
    round1_status: "shortlisted",
    is_shortlisted: true,
    secret_passcode: "NEX404",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 2.5).toISOString(),
    shortlisted_at: new Date(Date.now() - 40 * 3600 * 1000).toISOString(),
    payment_deadline: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Vikram Seth", email: "vikram.seth@cit.edu.in", phone: "9443123456", gender: "Male", department: "ECE", year_of_study: "1st Year", level: "UG", college_name: "Coimbatore Institute of Technology" },
      { role: "member_2", full_name: "Meera Krishnan", email: "meera.k@cit.edu.in", phone: "9443123457", gender: "Female", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Coimbatore Institute of Technology" },
      { role: "member_3", full_name: "Rahul S", email: "rahul.s@cit.edu.in", phone: "9443123458", gender: "Male", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Coimbatore Institute of Technology" }
    ]
  },
  {
    team_id: "VTX2-005",
    team_name: "RoboRangers",
    track_id: "track_05",
    problem_code: "VTX-T5-01",
    academic_tier: "tier_a",
    team_size: 3,
    round1_status: "waitlisted",
    is_shortlisted: false,
    secret_passcode: "ROBO05",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 2.2).toISOString(),
    shortlisted_at: null,
    payment_deadline: null,
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Gokul Nath C", email: "gokul.c@kct.ac.in", phone: "9894123450", gender: "Male", department: "MCT", year_of_study: "2nd Year", level: "UG", college_name: "Kumaraguru College of Technology" },
      { role: "member_2", full_name: "Siddharth B", email: "siddharth.b@kct.ac.in", phone: "9894123451", gender: "Male", department: "MCT", year_of_study: "2nd Year", level: "UG", college_name: "Kumaraguru College of Technology" },
      { role: "member_3", full_name: "Kavya S", email: "kavya.s@kct.ac.in", phone: "9894123452", gender: "Female", department: "ECE", year_of_study: "2nd Year", level: "UG", college_name: "Kumaraguru College of Technology" }
    ]
  },
  {
    team_id: "VTX2-006",
    team_name: "CyberSentinels",
    track_id: "track_01",
    problem_code: "VTX-T1-02",
    academic_tier: "tier_b",
    team_size: 3,
    round1_status: "waitlisted",
    is_shortlisted: false,
    secret_passcode: "CYBR06",
    ppt_pdf_drive_url: "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OIvE2up00/preview",
    created_at: new Date(Date.now() - 86400000 * 1.8).toISOString(),
    shortlisted_at: null,
    payment_deadline: null,
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Tarun Raj P", email: "tarun.raj@gct.ac.in", phone: "9790123401", gender: "Male", department: "EEE", year_of_study: "3rd Year", level: "UG", college_name: "Government College of Technology" },
      { role: "member_2", full_name: "Dharani M", email: "dharani.m@gct.ac.in", phone: "9790123402", gender: "Female", department: "EEE", year_of_study: "3rd Year", level: "UG", college_name: "Government College of Technology" },
      { role: "member_3", full_name: "Bala Murugan K", email: "bala.k@gct.ac.in", phone: "9790123403", gender: "Male", department: "ECE", year_of_study: "4th Year", level: "UG", college_name: "Government College of Technology" }
    ]
  },
  {
    team_id: "VTX2-007",
    team_name: "BioSignal Synapse",
    track_id: "track_02",
    problem_code: "VTX-T2-02",
    academic_tier: "tier_a",
    team_size: 3,
    round1_status: "rejected",
    is_shortlisted: false,
    secret_passcode: "BIOS07",
    ppt_pdf_drive_url: null,
    created_at: new Date(Date.now() - 86400000 * 3.5).toISOString(),
    shortlisted_at: null,
    payment_deadline: null,
    utr_number: null,
    payment_screenshot_url: null,
    is_paid_verified: false,
    members: [
      { role: "leader", full_name: "Praveen V", email: "praveen.v@srec.ac.in", phone: "9655123456", gender: "Male", department: "BME", year_of_study: "2nd Year", level: "UG", college_name: "Sri Ramakrishna Engineering College" },
      { role: "member_2", full_name: "Divya N", email: "divya.n@srec.ac.in", phone: "9655123457", gender: "Female", department: "BME", year_of_study: "2nd Year", level: "UG", college_name: "Sri Ramakrishna Engineering College" },
      { role: "member_3", full_name: "Anand K", email: "anand.k@srec.ac.in", phone: "9655123458", gender: "Male", department: "BME", year_of_study: "2nd Year", level: "UG", college_name: "Sri Ramakrishna Engineering College" }
    ]
  }
];
