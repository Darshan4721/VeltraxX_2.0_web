import { eventConfig } from '../config/eventConfig.js';

export const OFFICIAL_WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/BIVCkgdYrVeJt09Rj3HxnM?s=cl&p=a&iam=2';

export const OFFICIAL_WEBSITE_URL = 'https://veltrax-x-2-0-web.vercel.app';

export function deriveTeamPaymentStatus(team) {
  if ((team?.round1_status || '').toLowerCase() === 'rejected') return 'REJECTED';
  if (team?.is_paid_verified) return 'VERIFIED';
  return 'PENDING';
}

export function isVerifiedForWelcomeEmail(team) {
  return deriveTeamPaymentStatus(team) === 'VERIFIED';
}

export function isTrack05Team(team) {
  const trackId = String(team?.track_id || '').trim().toLowerCase();
  const code = String(team?.problem_code || '').trim().toUpperCase();
  return trackId === 'track_05' || code.startsWith('VTX-T5');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sortTeamMembersLeaderFirst(members = []) {
  const list = Array.isArray(members) ? [...members] : [];
  return list.sort((a, b) => {
    const aIsLeader = String(a?.role || '').toLowerCase() === 'leader' || Boolean(a?.is_leader);
    const bIsLeader = String(b?.role || '').toLowerCase() === 'leader' || Boolean(b?.is_leader);
    if (aIsLeader && !bIsLeader) return -1;
    if (!aIsLeader && bIsLeader) return 1;
    return 0;
  });
}

function resolveMemberName(member, fallback) {
  return String(member?.full_name || member?.name || fallback).trim() || fallback;
}

function resolveProblemDetails(team) {
  const tracks = eventConfig.tracks || [];
  let trackObj = tracks.find((t) => t.id === team?.track_id);
  let problemObj = trackObj?.problems?.find((p) => p.code === team?.problem_code);
  if (!problemObj && team?.problem_code) {
    for (const candidateTrack of tracks) {
      const match = candidateTrack.problems?.find((p) => p.code === team.problem_code);
      if (match) {
        trackObj = candidateTrack;
        problemObj = match;
        break;
      }
    }
  }
  const code = String(problemObj?.code || team?.problem_code || 'N/A').trim();
  const title = String(problemObj?.title || '').trim();
  const label = title ? `${code} – ${title}` : code;
  return { code, title, label };
}

function buildTrack05PlainLines() {
  return [
    '',
    '📄 IMPORTANT – TRACK 05 PROJECT WRITE-UP SUBMISSION',
    'As your team has selected Track 05 – Open Silicon & Hardware Innovation, you are required to submit a two-page project write-up by 14 December 2026.',
    'This submission will help the organizing committee understand your proposed project and prepare the final challenge that your team will work on during VELTRAXX 2.0.',
    'Your final challenge will be assigned on 15 December 2026.',
    '',
    'Required Write-Up Format',
    'Page 1 – Project Information',
    '• Project contributors and their respective contributions.',
    '• Faculty mentor or supervising professor, if applicable.',
    '• Current project development status: Idea stage / Under development / Prototype developed / Completed.',
    '• Details of any publication associated with the project, if applicable, including publication or submission status.',
    '• Total duration spent developing the project so far. For a new project, mention that development has not yet started.',
    '• Mention Not Applicable wherever appropriate.',
    '• Do not repeat your Team ID, Team Name or other registration information already available in this confirmation email.',
    '',
    'Page 2 – Technical Project Write-Up',
    '• Problem being addressed.',
    '• Proposed solution and technical approach.',
    '• System architecture or working methodology.',
    '• Required hardware, software, tools and technologies.',
    '• Expected outcome and intended performance.',
    '• You may include diagrams, illustrations or block diagrams wherever useful. There is no rigid visual layout for the technical write-up, and you may present your project using your preferred professional format.',
    '',
    'How to Submit',
    '1. Prepare the two-page project write-up.',
    '2. Save it as a PDF.',
    '3. Reply directly to this confirmation email with the PDF attached.',
    '4. Submit the write-up by 14 December 2026.',
    'Do not create a separate email thread or submit through another portal.',
    '',
    'Important Submission Requirement',
    'Submission of the project write-up is mandatory for receiving your project-specific Track 05 challenge.',
    'Teams that fail to submit the required write-up by the deadline may be required to select an alternative predefined challenge, subject to the organizing committee\'s decision.',
    'Please complete your submission on time to ensure a smooth participation experience.'
  ];
}

function buildTrack05HtmlSection() {
  return `
  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128196; IMPORTANT &ndash; TRACK 05 PROJECT WRITE-UP SUBMISSION</b></p>
  <p style="margin: 0 0 8px 0;">As your team has selected <b style="font-weight: 700;">Track 05 &ndash; Open Silicon &amp; Hardware Innovation</b>, you are required to submit a <b style="font-weight: 700;">two-page project write-up by 14 December 2026</b>.</p>
  <p style="margin: 0 0 8px 0;">This submission will help the organizing committee understand your proposed project and prepare the final challenge that your team will work on during VELTRAXX 2.0.</p>
  <p style="margin: 0 0 12px 0;">Your <b style="font-weight: 700;">final challenge will be assigned on 15 December 2026</b>.</p>

  <p style="margin: 12px 0 6px 0; font-weight: 700; color: #000000;"><b style="font-weight: 700;">Required Write-Up Format</b></p>
  <p style="margin: 8px 0 4px 0;"><b style="font-weight: 700;">Page 1 &ndash; Project Information</b></p>
  <ul style="margin: 0 0 10px 0; padding-left: 20px;">
    <li style="margin: 0 0 3px 0;">Project contributors and their respective contributions.</li>
    <li style="margin: 0 0 3px 0;">Faculty mentor or supervising professor, if applicable.</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Current project development status:</b> Idea stage / Under development / Prototype developed / Completed.</li>
    <li style="margin: 0 0 3px 0;">Details of any publication associated with the project, if applicable, including publication or submission status.</li>
    <li style="margin: 0 0 3px 0;">Total duration spent developing the project so far. For a new project, mention that development has not yet started.</li>
    <li style="margin: 0 0 3px 0;">Mention <b style="font-weight: 700;">Not Applicable</b> wherever appropriate.</li>
    <li style="margin: 0;">Do not repeat your Team ID, Team Name or other registration information already available in this confirmation email.</li>
  </ul>

  <p style="margin: 8px 0 4px 0;"><b style="font-weight: 700;">Page 2 &ndash; Technical Project Write-Up</b></p>
  <ul style="margin: 0 0 10px 0; padding-left: 20px;">
    <li style="margin: 0 0 3px 0;">Problem being addressed.</li>
    <li style="margin: 0 0 3px 0;">Proposed solution and technical approach.</li>
    <li style="margin: 0 0 3px 0;">System architecture or working methodology.</li>
    <li style="margin: 0 0 3px 0;">Required hardware, software, tools and technologies.</li>
    <li style="margin: 0 0 3px 0;">Expected outcome and intended performance.</li>
    <li style="margin: 0;">You may include diagrams, illustrations or block diagrams wherever useful. There is no rigid visual layout for the technical write-up, and you may present your project using your preferred professional format.</li>
  </ul>

  <p style="margin: 10px 0 4px 0;"><b style="font-weight: 700;">How to Submit</b></p>
  <ol style="margin: 0 0 10px 0; padding-left: 20px;">
    <li style="margin: 0 0 3px 0;">Prepare the two-page project write-up.</li>
    <li style="margin: 0 0 3px 0;">Save it as a <b style="font-weight: 700;">PDF</b>.</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Reply directly to this confirmation email</b> with the PDF attached.</li>
    <li style="margin: 0;">Submit the write-up by <b style="font-weight: 700;">14 December 2026</b>.</li>
  </ol>
  <p style="margin: 0 0 10px 0;"><b style="font-weight: 700;">Do not create a separate email thread or submit through another portal.</b></p>

  <p style="margin: 10px 0 4px 0;"><b style="font-weight: 700;">Important Submission Requirement</b></p>
  <p style="margin: 0 0 6px 0;">Submission of the project write-up is <b style="font-weight: 700;">mandatory</b> for receiving your project-specific Track 05 challenge.</p>
  <p style="margin: 0 0 6px 0;">Teams that fail to submit the required write-up by the deadline may be required to select an alternative predefined challenge, subject to the organizing committee&#39;s decision.</p>
  <p style="margin: 0 0 18px 0;">Please complete your submission on time to ensure a smooth participation experience.</p>`;
}

/**
 * Builds the official VELTRAXX 2.0 verified welcome email payload (subject, plain text,
 * rich HTML, To, CC). Strictly returns null unless the team's payment is VERIFIED.
 */
export function buildVerifiedWelcomeEmail(team) {
  if (!isVerifiedForWelcomeEmail(team)) {
    return null;
  }

  const senderEmail = eventConfig.contacts?.confirmationSenderEmail || 'vlsireseachlab@siet.ac.in';
  const teamId = String(team?.team_id || '').trim();
  const teamName = String(team?.team_name || '').trim();
  const sortedMembers = sortTeamMembersLeaderFirst(team?.members);

  const leaderEmail = String(sortedMembers[0]?.email || '').trim();
  const ccEmails = sortedMembers
    .slice(1, 3)
    .map((m) => String(m?.email || '').trim())
    .filter(Boolean)
    .join(',');

  const member1Name = resolveMemberName(sortedMembers[0], 'Team Leader');
  const member2Name = resolveMemberName(sortedMembers[1], 'Member 2');
  const member3Name = resolveMemberName(sortedMembers[2], 'Member 3');

  const teamFee = Number(
    team?.total_fee ??
    ((team?.team_size || 3) * (team?.fee_per_member ?? eventConfig.registration?.feePerMemberINR ?? 500))
  );
  const formattedFee = `₹${teamFee.toLocaleString('en-IN')}`;
  const isTrack05 = isTrack05Team(team);
  const { label: problemLabel } = resolveProblemDetails(team);
  const selectionFieldLabel = isTrack05
    ? 'Selected Innovation Theme'
    : 'Selected Problem Statement';
  const subject = `VELTRAXX 2.0 - Registration Confirmation & Official WhatsApp Group | ${teamId}`;

  const plainText = [
    `Dear Team ${teamName},`,
    '',
    'Greetings from the Department of EE – VLSI Design & Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.',
    'We are delighted to welcome your team to VELTRAXX 2.0 – National-Level 24-Hour Hackathon.',
    'Your registration and payment have been successfully verified, and your participation is officially confirmed.',
    '',
    '✅ Team Registration Details',
    `Team ID: ${teamId}`,
    `Team Name: ${teamName}`,
    'Registered Members:',
    `${member1Name} – Team Leader`,
    member2Name,
    member3Name,
    `${selectionFieldLabel}: ${problemLabel}`,
    `Registration Fee: ${formattedFee} – Payment Verified`,
    '',
    '📲 IMPORTANT – JOIN THE OFFICIAL WHATSAPP GROUP',
    'All confirmed participants are required to join the official WhatsApp group.',
    'Important announcements, reporting timings, event schedules, judging guidelines, technical instructions and further updates will be communicated through this group.',
    '👉 Join the Official WhatsApp Group:',
    OFFICIAL_WHATSAPP_GROUP_URL,
    'Please ensure that all three members of your team join the group.',
    ...(isTrack05 ? buildTrack05PlainLines() : []),
    '',
    '🚀 Event Details',
    'Date: 15 & 16 December 2026',
    'Venue: Sri Shakthi Institute of Engineering and Technology, Coimbatore – 641062',
    'Duration: 24 Hours',
    'Team Size: 3 Members',
    'Format: Single-Round Onsite Hackathon',
    'Hospitality: Three meals and two refreshments will be provided during the event.',
    '',
    '💻 Important Instructions',
    '1. Participants must bring their own laptops, chargers, extension cords, development boards, cables, adapters and any additional components required for their selected problem statement.',
    '2. Please install and test all necessary software and development tools before arriving at the venue.',
    '3. All team members must carry their original institutional photo ID cards or applicable approved identification.',
    '4. Team member replacements or substitutions are strictly not permitted after registration.',
    '5. Solutions must be developed during the onsite hackathon in accordance with the official rulebook.',
    '',
    '📚 Event Resources',
    'The official problem statements, rulebook and other event information are available on our website:',
    OFFICIAL_WEBSITE_URL,
    'Further instructions will be communicated through the official WhatsApp group.',
    '',
    'We look forward to welcoming your team and witnessing your creativity, technical expertise and innovative solutions at VELTRAXX 2.0.',
    '',
    'Three Minds. One Table. 24 Hours.',
    'Build. Innovate. Solve.',
    '',
    'Warm regards,',
    'VELTRAXX 2.0 Organizing Team',
    'Department of EE – VLSI Design & Technology',
    'Sri Shakthi Institute of Engineering and Technology',
    'VLSI Research Lab',
    senderEmail
  ].join('\n');

  const track05Html = isTrack05 ? buildTrack05HtmlSection() : '';

  const html = `<!DOCTYPE html><html><body><!--StartFragment--><div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.65; color: #111111;">
  <p style="margin: 0 0 12px 0;">Dear Team <b style="font-weight: 700;">${escapeHtml(teamName)}</b>,</p>
  <p style="margin: 0 0 8px 0;">Greetings from the Department of EE &ndash; VLSI Design &amp; Technology, Sri Shakthi Institute of Engineering and Technology, Coimbatore.</p>
  <p style="margin: 0 0 8px 0;">We are delighted to welcome your team to <b style="font-weight: 700;">VELTRAXX 2.0 &ndash; National-Level 24-Hour Hackathon</b>.</p>
  <p style="margin: 0 0 18px 0;">Your registration and payment have been successfully verified, and your participation is <b style="font-weight: 700;">officially confirmed</b>.</p>

  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#9989; Team Registration Details</b></p>
  <div style="margin: 0 0 18px 0;">
    <p style="margin: 0 0 4px 0;"><b style="font-weight: 700;">Team ID:</b> ${escapeHtml(teamId)}</p>
    <p style="margin: 0 0 4px 0;"><b style="font-weight: 700;">Team Name:</b> ${escapeHtml(teamName)}</p>
    <p style="margin: 8px 0 4px 0;"><b style="font-weight: 700;">Registered Members:</b></p>
    <ul style="margin: 0 0 8px 0; padding-left: 20px;">
      <li style="margin: 0 0 2px 0;"><b style="font-weight: 700;">${escapeHtml(member1Name)}</b> &ndash; Team Leader</li>
      <li style="margin: 0 0 2px 0;">${escapeHtml(member2Name)}</li>
      <li style="margin: 0;">${escapeHtml(member3Name)}</li>
    </ul>
    <p style="margin: 0 0 4px 0;"><b style="font-weight: 700;">${escapeHtml(selectionFieldLabel)}:</b> ${escapeHtml(problemLabel)}</p>
    <p style="margin: 0;"><b style="font-weight: 700;">Registration Fee:</b> ${escapeHtml(formattedFee)} &ndash; Payment Verified</p>
  </div>

  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128242; IMPORTANT &ndash; JOIN THE OFFICIAL WHATSAPP GROUP</b></p>
  <p style="margin: 0 0 8px 0;">All confirmed participants are required to join the official WhatsApp group.</p>
  <p style="margin: 0 0 10px 0;">Important announcements, reporting timings, event schedules, judging guidelines, technical instructions and further updates will be communicated through this group.</p>
  <p style="margin: 0 0 8px 0;"><b style="font-weight: 700;">&#128073; Join the Official WhatsApp Group:</b><br /><a href="${OFFICIAL_WHATSAPP_GROUP_URL}" target="_blank" rel="noopener noreferrer" style="color: #1155cc; font-weight: 700; text-decoration: underline;">${OFFICIAL_WHATSAPP_GROUP_URL}</a></p>
  <p style="margin: 0 0 18px 0;"><b style="font-weight: 700;">Please ensure that all three members of your team join the group.</b></p>
${track05Html}
  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128640; Event Details</b></p>
  <ul style="margin: 0 0 18px 0; padding-left: 20px;">
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Date:</b> 15 &amp; 16 December 2026</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Venue:</b> Sri Shakthi Institute of Engineering and Technology, Coimbatore &ndash; 641062</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Duration:</b> 24 Hours</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Team Size:</b> 3 Members</li>
    <li style="margin: 0 0 3px 0;"><b style="font-weight: 700;">Format:</b> Single-Round Onsite Hackathon</li>
    <li style="margin: 0;"><b style="font-weight: 700;">Hospitality:</b> Three meals and two refreshments will be provided during the event.</li>
  </ul>

  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128187; Important Instructions</b></p>
  <ol style="margin: 0 0 18px 0; padding-left: 20px;">
    <li style="margin: 0 0 5px 0;">Participants must bring their own laptops, chargers, extension cords, development boards, cables, adapters and any additional components required for their selected problem statement.</li>
    <li style="margin: 0 0 5px 0;">Please install and test all necessary software and development tools before arriving at the venue.</li>
    <li style="margin: 0 0 5px 0;">All team members must carry their original institutional photo ID cards or applicable approved identification.</li>
    <li style="margin: 0 0 5px 0;">Team member replacements or substitutions are strictly not permitted after registration.</li>
    <li style="margin: 0;">Solutions must be developed during the onsite hackathon in accordance with the official rulebook.</li>
  </ol>

  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128218; Event Resources</b></p>
  <p style="margin: 0 0 6px 0;">The official problem statements, rulebook and other event information are available on our website:<br /><a href="${OFFICIAL_WEBSITE_URL}" target="_blank" rel="noopener noreferrer" style="color: #1155cc; font-weight: 700; text-decoration: underline;">${OFFICIAL_WEBSITE_URL}</a></p>
  <p style="margin: 0 0 16px 0;">Further instructions will be communicated through the official WhatsApp group.</p>

  <p style="margin: 0 0 14px 0;">We look forward to welcoming your team and witnessing your creativity, technical expertise and innovative solutions at VELTRAXX 2.0.</p>
  <p style="margin: 0 0 16px 0;"><b style="font-weight: 700;">Three Minds. One Table. 24 Hours.</b><br /><b style="font-weight: 700;">Build. Innovate. Solve.</b></p>

  <p style="margin: 0;">Warm regards,<br /><b style="font-weight: 700;">VELTRAXX 2.0 Organizing Team</b><br />Department of EE &ndash; VLSI Design &amp; Technology<br />Sri Shakthi Institute of Engineering and Technology<br />VLSI Research Lab<br /><a href="mailto:${escapeHtml(senderEmail)}" style="color: #1155cc;">${escapeHtml(senderEmail)}</a></p>
</div><!--EndFragment--></body></html>`;

  const baseGmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(senderEmail)}&to=${encodeURIComponent(leaderEmail)}&cc=${encodeURIComponent(ccEmails)}&su=${encodeURIComponent(subject)}`;
  const fullGmailUrl = `${baseGmailUrl}&body=${encodeURIComponent(plainText)}`;
  const gmailUrlTruncated = fullGmailUrl.length > 2000;
  const gmailUrl = gmailUrlTruncated
    ? `${baseGmailUrl}&body=${encodeURIComponent('Formatted confirmation body copied to clipboard. Press Ctrl+A then Ctrl+V in Gmail compose.')}`
    : fullGmailUrl;

  return {
    teamId,
    teamName,
    isTrack05,
    totalFee: teamFee,
    senderEmail,
    leaderEmail,
    ccEmails,
    subject,
    plainText,
    html,
    gmailUrl,
    gmailUrlTruncated
  };
}

/**
 * Builds Gmail compose metadata. Verified teams get the full VELTRAXX 2.0 welcome draft;
 * Pending or Rejected teams receive a non-confirmation status/reconciliation draft only
 * (never participation confirmation or WhatsApp invite).
 */
export function buildTeamGmailDraftUrl(team) {
  const verifiedPayload = buildVerifiedWelcomeEmail(team);
  if (verifiedPayload) {
    return verifiedPayload.gmailUrl;
  }

  const senderEmail = eventConfig.contacts?.confirmationSenderEmail || 'vlsireseachlab@siet.ac.in';
  const sortedMembers = sortTeamMembersLeaderFirst(team?.members);
  const leaderEmail = String(sortedMembers[0]?.email || '').trim();
  const ccEmails = sortedMembers
    .slice(1, 3)
    .map((m) => String(m?.email || '').trim())
    .filter(Boolean)
    .join(',');

  const pStatus = deriveTeamPaymentStatus(team);
  const teamId = String(team?.team_id || '').trim();
  const teamName = String(team?.team_name || '').trim();

  const subject = pStatus === 'REJECTED'
    ? `VELTRAXX 2.0 - Payment Verification Issue | ${teamId}`
    : `VELTRAXX 2.0 - Payment Verification Pending | ${teamId}`;

  const body = pStatus === 'REJECTED'
    ? [
        `Dear Team ${teamName},`,
        '',
        `Your submitted payment evidence for Team ${teamId} could not be verified against bank credit records and is currently marked REJECTED.`,
        'Participation is NOT confirmed yet.',
        '',
        `Please reply to ${senderEmail} with your valid 12-digit transaction reference and payment receipt for manual review.`,
        '',
        'Warm regards,',
        'VELTRAXX 2.0 Organizing Team',
        senderEmail
      ].join('\n')
    : [
        `Dear Team ${teamName},`,
        '',
        `Your registration (${teamId}) is currently awaiting bank credit verification by our finance desk.`,
        'Participation confirmation and onboarding links will be sent once payment verification is completed.',
        '',
        'Warm regards,',
        'VELTRAXX 2.0 Organizing Team',
        senderEmail
      ].join('\n');

  return `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(senderEmail)}&to=${encodeURIComponent(leaderEmail)}&cc=${encodeURIComponent(ccEmails)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Copies rich HTML + plain-text email to clipboard so pasting into Gmail preserves
 * bold headings, lists, paragraph spacing, clickable links, and emojis.
 */
export async function copyFormattedEmailToClipboard(team) {
  const payload = buildVerifiedWelcomeEmail(team);
  if (!payload) {
    throw new Error('Payment must be VERIFIED before copying the official welcome email.');
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([payload.html], { type: 'text/html' }),
        'text/plain': new Blob([payload.plainText], { type: 'text/plain' })
      });
      await navigator.clipboard.write([item]);
      return { ok: true, mode: 'clipboard-api', payload };
    } catch {
      // Fall through cleanly to contentEditable DOM selection copy fallback
    }
  }

  if (typeof document !== 'undefined') {
    const container = document.createElement('div');
    container.contentEditable = 'true';
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.opacity = '0';
    container.innerHTML = payload.html;
    document.body.appendChild(container);

    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(container);
    selection?.removeAllRanges();
    selection?.addRange(range);

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } finally {
      selection?.removeAllRanges();
      document.body.removeChild(container);
    }

    if (copied) {
      return { ok: true, mode: 'exec-command', payload };
    }
  }

  throw new Error('Browser clipboard blocked rich-text copy. Allow clipboard permission and retry.');
}
