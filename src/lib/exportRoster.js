import { sortTeamMembersLeaderFirst } from './confirmationEmail.js';

/**
 * Lazy-loaded Excel roster export (SheetJS is fetched only when coordinator clicks Export).
 */
export function buildRegistrationsWorkbook(teams, XLSX) {
  if (!Array.isArray(teams) || teams.length === 0) {
    throw new Error("No teams data available to export.");
  }

  const colHeaders = [
    'S.No',
    'Team ID',
    'Team Name',
    'Problem Statement',
    'Role',
    'Student Name',
    'Phone Number',
    'Email ID',
    'College',
    'Dept',
    'Year',
    'Payment Status',
    'Participation Status',
    'City',
    'State'
  ];

  const colWidths = [
    { wch: 6 },
    { wch: 12 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 24 },
    { wch: 15 },
    { wch: 28 },
    { wch: 32 },
    { wch: 18 },
    { wch: 12 },
    { wch: 22 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 }
  ];

  const formatYear = (rawYear) => {
    if (!rawYear) return '';
    const y = String(rawYear).trim();
    if (!y) return '';
    if (y.toLowerCase().includes('1')) return '1st Year';
    if (y.toLowerCase().includes('2')) return '2nd Year';
    if (y.toLowerCase().includes('3')) return '3rd Year';
    if (y.toLowerCase().includes('4')) return '4th Year';
    return y;
  };

  const cleanPhone = (raw) => {
    if (!raw) return '';
    const digits = String(raw).replace(/[^0-9]/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  const sortedTeams = [...teams].sort((a, b) => {
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (timeA && timeB && timeA !== timeB) {
      return timeA - timeB;
    }
    return String(a.team_id || '').localeCompare(String(b.team_id || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  const aoaManagement = [colHeaders];
  const mergesManagement = [];
  let currentRow = 1;

  sortedTeams.forEach((team, teamIdx) => {
    const sNo = teamIdx + 1;
    const teamId = team.team_id || '';
    const teamName = team.team_name || '';
    const problemStatement = team.problem_code
      ? (team.track_id ? `${team.problem_code} (${team.track_id})` : team.problem_code)
      : (team.track_id || 'OPEN');
    const rawStatus = (team.round1_status || '').toLowerCase();

    const pptSubmitted = rawStatus === 'rejected' || rawStatus === 'cancelled'
      ? 'REJECTED'
      : team.is_paid_verified
        ? (team.utr_number ? `VERIFIED / PAID (UTR: ${team.utr_number})` : 'VERIFIED / PAID')
        : team.utr_number
          ? `PENDING VERIFICATION (UTR: ${team.utr_number})`
          : 'PENDING VERIFICATION';

    let r1Status = 'PENDING VERIFICATION';
    if (rawStatus === 'rejected' || rawStatus === 'cancelled') {
      r1Status = 'REJECTED';
    } else if (team.is_paid_verified) {
      r1Status = 'CONFIRMED';
    }

    const members = (Array.isArray(team.members) && team.members.length > 0)
      ? sortTeamMembersLeaderFirst(team.members)
      : [{ full_name: 'Not Provided', email: '', phone: '', college_name: '', department: '', year_of_study: '' }];

    const memberCount = members.length;
    const startRow = currentRow;

    members.forEach((m, idx) => {
      const isLeader = idx === 0;
      const role = isLeader ? 'Leader' : `M${idx}`;
      const studentName = m.full_name || m.name || '';
      const phone = cleanPhone(m.phone);
      const email = (m.email || '').trim().toLowerCase();
      const isProf = String(m.level || '').toLowerCase() === 'working professional';
      const college = isProf ? (m.organisation || m.college_name || m.college || '') : (m.college_name || m.college || '');
      const dept = isProf
        ? (m.designation || m.department || m.dept || '')
        : (m.degree && (m.department || m.dept) ? `${m.degree} - ${m.department || m.dept}` : (m.department || m.dept || m.degree || ''));
      const year = isProf ? '' : formatYear(m.year_of_study || m.year);
      const city = isProf ? '' : (m.college_city || '');
      const state = isProf ? '' : (m.college_state || '');

      if (isLeader) {
        aoaManagement.push([
          sNo, teamId, teamName, problemStatement, role,
          studentName, phone, email, college, dept, year,
          pptSubmitted, r1Status, city, state
        ]);
      } else {
        aoaManagement.push([
          '', '', '', '', role,
          studentName, phone, email, college, dept, year,
          '', '', city, state
        ]);
      }
      currentRow++;
    });

    if (memberCount > 1) {
      const teamColsToMerge = [0, 1, 2, 3, 11, 12];
      teamColsToMerge.forEach(colIndex => {
        mergesManagement.push({
          s: { r: startRow, c: colIndex },
          e: { r: startRow + memberCount - 1, c: colIndex }
        });
      });
    }
  });

  const wsManagement = XLSX.utils.aoa_to_sheet(aoaManagement);
  wsManagement['!merges'] = mergesManagement;
  wsManagement['!cols'] = colWidths;

  const rangeManagement = XLSX.utils.decode_range(wsManagement['!ref'] || 'A1:A1');
  for (let R = rangeManagement.s.r + 1; R <= rangeManagement.e.r; ++R) {
    [1, 6].forEach(c => {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c });
      const cell = wsManagement[cellAddress];
      if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
        cell.t = 's';
        cell.z = '@';
        cell.v = String(cell.v);
      }
    });
  }

  const aoaFilterable = [colHeaders];
  sortedTeams.forEach((team, teamIdx) => {
    const sNo = teamIdx + 1;
    const teamId = team.team_id || '';
    const teamName = team.team_name || '';
    const problemStatement = team.problem_code
      ? (team.track_id ? `${team.problem_code} (${team.track_id})` : team.problem_code)
      : (team.track_id || 'OPEN');
    const rawStatus = (team.round1_status || '').toLowerCase();

    const pptSubmitted = rawStatus === 'rejected' || rawStatus === 'cancelled'
      ? 'REJECTED'
      : team.is_paid_verified
        ? (team.utr_number ? `VERIFIED / PAID (UTR: ${team.utr_number})` : 'VERIFIED / PAID')
        : team.utr_number
          ? `PENDING VERIFICATION (UTR: ${team.utr_number})`
          : 'PENDING VERIFICATION';

    let r1Status = 'PENDING VERIFICATION';
    if (rawStatus === 'rejected' || rawStatus === 'cancelled') {
      r1Status = 'REJECTED';
    } else if (team.is_paid_verified) {
      r1Status = 'CONFIRMED';
    }

    const members = (Array.isArray(team.members) && team.members.length > 0)
      ? sortTeamMembersLeaderFirst(team.members)
      : [{ full_name: 'Not Provided', email: '', phone: '', college_name: '', department: '', year_of_study: '' }];

    members.forEach((m, idx) => {
      const isLeader = idx === 0;
      const role = isLeader ? 'Leader' : `M${idx}`;
      const studentName = m.full_name || m.name || '';
      const phone = cleanPhone(m.phone);
      const email = (m.email || '').trim().toLowerCase();
      const isProf = String(m.level || '').toLowerCase() === 'working professional';
      const college = isProf ? (m.organisation || m.college_name || m.college || '') : (m.college_name || m.college || '');
      const dept = isProf
        ? (m.designation || m.department || m.dept || '')
        : (m.degree && (m.department || m.dept) ? `${m.degree} - ${m.department || m.dept}` : (m.department || m.dept || m.degree || ''));
      const year = isProf ? '' : formatYear(m.year_of_study || m.year);
      const city = isProf ? '' : (m.college_city || '');
      const state = isProf ? '' : (m.college_state || '');

      aoaFilterable.push([
        sNo, teamId, teamName, problemStatement, role,
        studentName, phone, email, college, dept, year,
        pptSubmitted, r1Status, city, state
      ]);
    });
  });

  const wsFilterable = XLSX.utils.aoa_to_sheet(aoaFilterable);
  wsFilterable['!cols'] = colWidths;

  const rangeFilterable = XLSX.utils.decode_range(wsFilterable['!ref'] || 'A1:A1');
  for (let R = rangeFilterable.s.r + 1; R <= rangeFilterable.e.r; ++R) {
    [1, 6].forEach(c => {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c });
      const cell = wsFilterable[cellAddress];
      if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
        cell.t = 's';
        cell.z = '@';
        cell.v = String(cell.v);
      }
    });
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, wsManagement, 'Management_Team_Roster');
  XLSX.utils.book_append_sheet(workbook, wsFilterable, 'Filterable_All_Contacts');
  return workbook;
}

/**
 * Lazy-loaded Excel roster export (SheetJS is fetched only when coordinator clicks Export).
 */
export async function exportRegistrationsToXLSX(teams) {
  if (!Array.isArray(teams) || teams.length === 0) {
    throw new Error("No teams data available to export.");
  }
  const XLSX = await import('xlsx');
  const workbook = buildRegistrationsWorkbook(teams, XLSX);
  XLSX.writeFile(workbook, `VELTRAXX_2.0_Management_Roster_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
