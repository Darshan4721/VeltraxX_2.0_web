/**
 * Generates public/downloads/VELTRAXX_2.0_Rulebook.pdf and dist/downloads/VELTRAXX_2.0_Rulebook.pdf
 * aligned with the single-round 24-hour onsite hackathon format, clear track vs. challenge terminology,
 * permitted pre-event preparation rules, and Track 05 submission requirements.
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>VELTRAXX 2.0 - Official Event Rulebook</title>
<style>
  @page { size: A4 portrait; margin: 12mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #111116; margin: 0; line-height: 1.42; font-size: 9pt; }
  .page-break { page-break-after: always; }
  .banner { background: #111116; color: #FFE500; border: 2px solid #111116; border-radius: 10px; padding: 14px 18px; margin-bottom: 10px; }
  .banner h1 { margin: 0 0 3px 0; font-size: 18pt; letter-spacing: -0.4px; }
  .banner p { margin: 0; color: #FFFFFF; font-size: 8.5pt; }
  .card { border: 2px solid #111116; border-radius: 9px; padding: 10px 13px; margin-bottom: 9px; background: #FFFFFF; }
  .card-highlight { border: 2px solid #111116; border-left: 6px solid #7B2FFF; border-radius: 9px; padding: 10px 13px; margin-bottom: 9px; background: #FAF8F5; }
  .card h2, .card-highlight h2 { margin: 0 0 5px 0; font-size: 10.2pt; text-transform: uppercase; border-bottom: 2px solid #FFE500; padding-bottom: 3px; }
  ul { margin: 3px 0 0 0; padding-left: 17px; }
  li { margin-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; margin-top: 5px; font-size: 8.5pt; }
  th, td { border: 1.4px solid #111116; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #FFE500; font-weight: 800; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 4px; }
  .sub-box { border: 1.4px solid #111116; border-radius: 7px; padding: 8px 10px; background: #FAF8F5; }
  .sub-box h3 { margin: 0 0 4px 0; font-size: 8.8pt; text-transform: uppercase; color: #111116; }
  .note { margin-top: 6px; padding: 6px 8px; background: #FFFBE6; border: 1.2px solid #111116; border-radius: 6px; font-size: 8.4pt; }
  .footer { margin-top: 8px; font-size: 8pt; color: #44444F; text-align: center; border-top: 1px solid #CCC; padding-top: 6px; }
</style>
</head>
<body>
  <div class="banner">
    <h1>VELTRAXX 2.0 - OFFICIAL EVENT RULEBOOK</h1>
    <p>Sri Shakthi Institute of Engineering and Technology (SIET), Coimbatore · Department of Electronics Engineering (VLSI Design and Technology)</p>
  </div>

  <div class="card">
    <h2>1. Single-Round Competition Format &amp; Confirmed Schedule</h2>
    <table>
      <tr><th style="width: 28%;">Competition Format</th><td>National-level, single-round, 24-hour continuous onsite hackathon (Zero preliminary online competition)</td></tr>
      <tr><th>Hackathon Dates</th><td>15–16 December 2026 (24 Hours Onsite) at SIET Campus, Coimbatore</td></tr>
      <tr><th>Registration Deadline</th><td>12 December 2026 at 11:59 PM IST (or earlier once 60-team arena cap is reached)</td></tr>
      <tr><th>Team Size &amp; Fee</th><td>Strictly 3 Members per team (1 Team Leader + 2 Team Members) · ₹500 per member / ₹1,500 per team</td></tr>
      <tr><th>Arena Capacity</th><td>Maximum 60 Teams (180 Participants maximum)</td></tr>
      <tr><th>Official Email Desk</th><td>vlsireseachlab@siet.ac.in (Participation confirmed manually after bank credit verification)</td></tr>
    </table>
  </div>

  <div class="card">
    <h2>2. Technical Tracks &amp; Challenge Selection (5 Tracks · 20 Challenges · 5 Open Themes)</h2>
    <p style="margin: 0 0 5px 0;">
      A <strong>track</strong> is a technical domain containing five selectable options. During registration, each team selects <strong>exactly one</strong> challenge or open innovation theme code. Full technical specifications are published separately in the <strong>Document 01 - Official Problem Statements Book</strong> (available for download on the website).
    </p>
    <table>
      <thead>
        <tr>
          <th style="width: 18%;">Track</th>
          <th style="width: 34%;">Technical Domain</th>
          <th style="width: 22%;">Codes</th>
          <th style="width: 26%;">Structure</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Track 01 (VLSI-A)</strong></td><td>Core ASIC &amp; Custom Silicon Architecture</td><td>VTX-T1-01 to VTX-T1-05</td><td>5 Predefined Challenges</td></tr>
        <tr><td><strong>Track 02 (VLSI-B)</strong></td><td>FPGA Acceleration &amp; Reconfigurable Hardware</td><td>VTX-T2-01 to VTX-T2-05</td><td>5 Predefined Challenges</td></tr>
        <tr><td><strong>Track 03 (AI/CSE)</strong></td><td>Edge AI, TinyML &amp; Computer Vision</td><td>VTX-T3-01 to VTX-T3-05</td><td>5 Predefined Challenges</td></tr>
        <tr><td><strong>Track 04 (CSE/ECE/EEE)</strong></td><td>Smart Systems, Cyber-Physical IoT &amp; Automation</td><td>VTX-T4-01 to VTX-T4-05</td><td>5 Predefined Challenges</td></tr>
        <tr><td><strong>Track 05 (OPEN INNOVATION)</strong></td><td>Open Silicon &amp; Hardware Innovation</td><td>VTX-T5-01 to VTX-T5-05</td><td>5 Open Innovation Themes</td></tr>
      </tbody>
    </table>
    <div class="note">
      <strong>Recommended Disciplines:</strong> Track discipline recommendations help teams gauge domain alignment and do not restrict eligible students from other academic departments from selecting any track.
    </div>
  </div>

  <div class="card-highlight">
    <h2>3. Track 05 (Open Innovation) Submission Requirement</h2>
    <ul>
      <li>Teams selecting <strong>Track 05 (VTX-T5-01 to VTX-T5-05)</strong> propose their own project within their chosen open innovation theme.</li>
      <li><strong>Mandatory Write-Up Deadline:</strong> Track 05 teams must submit a two-page project write-up by <strong>14 December 2026</strong>.</li>
      <li><strong>Final Challenge Assignment:</strong> Project-specific Track 05 final challenges will be assigned on <strong>15 December 2026</strong>.</li>
      <li>Detailed submission instructions and the write-up format are shared directly inside your <strong>official registration confirmation email</strong> after payment verification (not published on public pages).</li>
      <li>Teams selecting Tracks 01–04 do <strong>not</strong> submit a write-up. Track 05 teams that miss the 14 December write-up deadline may be required to select an alternative predefined challenge, subject to the organizing committee's decision.</li>
    </ul>
  </div>

  <div class="page-break"></div>

  <div class="card">
    <h2>4. Permitted Pre-Event Preparation vs. Onsite Competition Work</h2>
    <div class="two-col">
      <div class="sub-box">
        <h3>Permitted Before Arriving (Pre-Event Prep)</h3>
        <ul>
          <li>Studying the selected challenge or open theme.</li>
          <li>Researching relevant engineering technologies.</li>
          <li>Planning the proposed system architecture.</li>
          <li>Installing and testing required software, IDEs, and EDA tools.</li>
          <li>Downloading permitted datasets and reference materials.</li>
          <li>Procuring standard components, commercial development boards (Arduino, ESP32, FPGA boards, etc.), sensors, and equipment, and bringing required resources to the venue.</li>
        </ul>
      </div>
      <div class="sub-box">
        <h3>Required During the 24H Onsite Hackathon</h3>
        <ul>
          <li>Developing your actual competition solution during the 24-hour onsite hackathon in accordance with integrity rules.</li>
          <li>Previously completed projects and undisclosed pre-built competition solutions must not be presented as onsite work.</li>
          <li>Standard commercial dev boards and components are permitted and are not prohibited pre-built solutions.</li>
          <li>Track 05 development status declarations establish your starting point only — not automatic permission to submit completed prior work.</li>
          <li>Existing policies on third-party libraries, reusable IP, pretrained models, and datasets remain in effect.</li>
        </ul>
      </div>
    </div>
  </div>

  <div class="card">
    <h2>5. Eligibility, Tier Divisions &amp; Registration Policies</h2>
    <ul>
      <li><strong>Disciplines &amp; Divisions:</strong> Open to students across all academic disciplines (UG, PG, Research Scholars), subject to institutional eligibility and minor-safety requirements. Evaluated fairly under <strong>Tier A (Junior UG: 1st &amp; 2nd Year)</strong> and <strong>Tier B (Senior Division: 3rd &amp; 4th Year UG, PG &amp; Scholars)</strong> based on the highest academic year/level in the team.</li>
      <li><strong>Single-Team Rule &amp; Roster Lock:</strong> Each participant may belong to only one registered team. Duplicate emails, mobile numbers, or multiple registrations result in disqualification. Team member substitutions are strictly not permitted after registration.</li>
      <li><strong>Unified Paid Registration:</strong> Fill all 3 member details, accept policies inside checkout, pay ₹1,500 via UPI, and submit your valid 12-digit UTR and screenshot. Voluntary withdrawal, non-attendance, or false/duplicate UTR evidence is non-refundable.</li>
      <li><strong>Confirmation &amp; Onsite ID:</strong> Participation is confirmed ONLY after manual bank verification via <strong>vlsireseachlab@siet.ac.in</strong>. All team members must carry valid original institutional photo ID cards.</li>
    </ul>
  </div>

  <div class="card">
    <h2>6. Hospitality, Equipment, Rewards &amp; Official Contact Desk</h2>
    <ul>
      <li><strong>Onsite Facilities &amp; Hospitality:</strong> Three meals and two refreshments are provided during the 24-hour hackathon, alongside campus Wi-Fi and lab power desks. Teams must bring laptops, chargers, extension cords, commercial development boards, cables, and sensors.</li>
      <li><strong>Rewards &amp; Certificates:</strong> Cash Prize (exact amount to be revealed later, awarded to winning team(s) only), VLSI internship opportunity from a reputed company (subject to approved arrangements), and official certificates for all confirmed participants.</li>
      <li><strong>Official Email Desk:</strong> vlsireseachlab@siet.ac.in (Confirmations) · dhilipkumarece@siet.ac.in (Department Queries)</li>
      <li><strong>Faculty Convener:</strong> Dr. P. Dhilipkumar (+91-9629561731)</li>
      <li><strong>Student Coordinators:</strong> R.A. Darshan (+91-9751340838) · L.Subiksha (+91-9344705387) · S.S. Pratiksha (+91-9025983997) · Melvin Joby (+91-9629720503)</li>
    </ul>
  </div>

  <div class="footer">
    Sri Shakthi Institute of Engineering and Technology, L&amp;T Bypass Road, Chinniyampalayam Post, Coimbatore - 641062, Tamil Nadu, India.
  </div>
</body>
</html>`;

async function main() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  if (!fs.existsSync(edgePath)) {
    throw new Error(`Edge executable not found at: ${edgePath}`);
  }
  const publicOutDir = path.resolve(__dirname, '../public/downloads');
  const distOutDir = path.resolve(__dirname, '../dist/downloads');
  fs.mkdirSync(publicOutDir, { recursive: true });
  fs.mkdirSync(distOutDir, { recursive: true });

  const tempHtml = path.resolve(__dirname, 'temp_rulebook.html');
  const publicPdf = path.join(publicOutDir, 'VELTRAXX_2.0_Rulebook.pdf');
  const distPdf = path.join(distOutDir, 'VELTRAXX_2.0_Rulebook.pdf');

  fs.writeFileSync(tempHtml, html, 'utf8');
  execSync(`"${edgePath}" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="${publicPdf}" "${tempHtml}"`, { stdio: 'inherit' });
  fs.unlinkSync(tempHtml);
  fs.copyFileSync(publicPdf, distPdf);
  console.log(`Rulebook PDF generated cleanly: ${publicPdf}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
