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
  const trackObj = eventConfig.tracks?.find((t) => t.id === team?.track_id);
  const problemObj = trackObj?.problems?.find((p) => p.code === team?.problem_code);
  const code = String(problemObj?.code || team?.problem_code || 'N/A').trim();
  const title = String(problemObj?.title || '').trim();
  const label = title ? `${code} – ${title}` : code;
  return { code, title, label };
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

  const { label: problemLabel } = resolveProblemDetails(team);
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
    `Selected Problem Statement: ${problemLabel}`,
    'Registration Fee: ₹1,500 – Payment Verified',
    '',
    '📲 IMPORTANT – JOIN THE OFFICIAL WHATSAPP GROUP',
    'All confirmed participants are required to join the official WhatsApp group.',
    'Important announcements, reporting timings, event schedules, judging guidelines, technical instructions and further updates will be communicated through this group.',
    '👉 Join the Official WhatsApp Group:',
    OFFICIAL_WHATSAPP_GROUP_URL,
    'Please ensure that all three members of your team join the group.',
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
    <p style="margin: 0 0 4px 0;"><b style="font-weight: 700;">Selected Problem Statement:</b> ${escapeHtml(problemLabel)}</p>
    <p style="margin: 0;"><b style="font-weight: 700;">Registration Fee:</b> &#8377;1,500 &ndash; Payment Verified</p>
  </div>

  <p style="margin: 18px 0 8px 0; font-size: 15px; font-weight: 700; color: #000000;"><b style="font-weight: 700;">&#128242; IMPORTANT &ndash; JOIN THE OFFICIAL WHATSAPP GROUP</b></p>
  <p style="margin: 0 0 8px 0;">All confirmed participants are required to join the official WhatsApp group.</p>
  <p style="margin: 0 0 10px 0;">Important announcements, reporting timings, event schedules, judging guidelines, technical instructions and further updates will be communicated through this group.</p>
  <p style="margin: 0 0 8px 0;"><b style="font-weight: 700;">&#128073; Join the Official WhatsApp Group:</b><br /><a href="${OFFICIAL_WHATSAPP_GROUP_URL}" target="_blank" rel="noopener noreferrer" style="color: #1155cc; font-weight: 700; text-decoration: underline;">${OFFICIAL_WHATSAPP_GROUP_URL}</a></p>
  <p style="margin: 0 0 18px 0;"><b style="font-weight: 700;">Please ensure that all three members of your team join the group.</b></p>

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

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(senderEmail)}&to=${encodeURIComponent(leaderEmail)}&cc=${encodeURIComponent(ccEmails)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainText)}`;

  return {
    teamId,
    teamName,
    senderEmail,
    leaderEmail,
    ccEmails,
    subject,
    plainText,
    html,
    gmailUrl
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
