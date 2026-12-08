import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SeoHead from '../components/common/SeoHead';
import { eventConfig } from '../config/eventConfig';
import { reserveCheckoutSlot, getWindowStatus, computeAcademicTier } from '../lib/api';
import {
  resolveDepartmentDraftCompatibility,
  resolveMemberAcademicProfile,
  normalizeIndianPhone
} from '../data/academics';
import { CANONICAL_COLLEGES } from '../data/colleges';
import MemberCard from '../components/register/MemberCard';
import PaymentCheckoutPanel, { PENDING_PAYMENT_STORAGE_KEY } from '../components/register/PaymentCheckoutPanel';
import {
  Users,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  ArrowLeft,
  Copy,
  Check,
  Zap,
  Download,
  CreditCard,
  Clock
} from 'lucide-react';

const DRAFT_STORAGE_KEY = 'veltraxx_reg_free_draft_v3';

export function resolveTrackAndProblem(rawTrackId, rawProblemCode) {
  const cleanTrackId = String(rawTrackId || '').trim();
  const cleanProb = String(rawProblemCode || '').trim();
  if (cleanTrackId) {
    const track = eventConfig.tracks.find((t) => t.id === cleanTrackId);
    if (!track) return { trackId: '', problemCode: '' };
    const matchedProb = cleanProb ? track.problems?.find((p) => p.code === cleanProb) : null;
    return { trackId: track.id, problemCode: matchedProb ? matchedProb.code : '' };
  }
  if (cleanProb) {
    const ownerTrack = eventConfig.tracks.find((t) =>
      t.problems?.some((p) => p.code === cleanProb)
    );
    if (ownerTrack) {
      return { trackId: ownerTrack.id, problemCode: cleanProb };
    }
  }
  return { trackId: '', problemCode: '' };
}

function getErrorFocusElementId(errorKey, member) {
  if (errorKey === 'team_name') return 'team-name';
  if (errorKey === 'track_id') return 'track-select';
  if (errorKey === 'problem_code') return 'problem-code';
  const match = /^m(\d+)_(.+)$/.exec(errorKey || '');
  if (!match) return null;
  const idx = Number(match[1]);
  const field = match[2];
  if (field === 'college') {
    return member?.is_other_college ? `college-${idx}-custom-name` : `college-${idx}`;
  }
  if (field === 'college_city') return `college-${idx}-custom-city`;
  if (field === 'college_state') return `college-${idx}-custom-state`;
  const directMap = {
    name: `m${idx}-name`,
    email: `m${idx}-email`,
    phone: `m${idx}-phone`,
    organisation: `m${idx}-organisation`,
    designation: `m${idx}-designation`,
    degree: `m${idx}-degree`,
    custom_degree: `m${idx}-custom-degree`,
    department: `m${idx}-department`,
    custom_department: `m${idx}-custom-department`,
    year: `m${idx}-year`
  };
  return directMap[field] || null;
}

const INITIAL_MEMBER = {
  name: '',
  email: '',
  phone: '',
  college_name: '',
  college_city: '',
  college_state: '',
  custom_college_name: '',
  custom_college_city: '',
  custom_college_state: '',
  is_other_college: false,
  degree: '',
  custom_degree: '',
  level: 'UG',
  department: '',
  custom_department: '',
  year_of_study: '',
  roll_no: '',
  organisation: '',
  designation: '',
  same_college: true,
  same_academics: true
};

export default function RegisterPage() {
  // Page state machine: 'ACTIVE' | 'PROCESSING' | 'SUCCESS'
  const [pageState, setPageState] = useState('ACTIVE');
  const [completedPayload, setCompletedPayload] = useState(null);
  const [errors, setErrors] = useState({});
  const errorSummaryRef = useRef(null);

  const [searchParams] = useSearchParams();
  const paramTrackId = searchParams.get('track');
  const paramProblemCode = searchParams.get('problem');
  const initialPair = resolveTrackAndProblem(paramTrackId, paramProblemCode);

  // Step 1 Form State
  const [teamName, setTeamName] = useState('');
  const teamSize = 3; // Strictly fixed at 3 members (1 Leader + 2 Members)
  const [selectedTrackId, setSelectedTrackId] = useState(initialPair.trackId);
  const [problemCode, setProblemCode] = useState(initialPair.problemCode);
  const [members, setMembers] = useState([
    { ...INITIAL_MEMBER, is_leader: true, name: '' },
    { ...INITIAL_MEMBER, is_leader: false, name: '' },
    { ...INITIAL_MEMBER, is_leader: false, name: '' }
  ]);

  const academicTier = useMemo(() => {
    const activeMembers = members.slice(0, teamSize);
    const leader = activeMembers[0] || {};
    const resolvedMembers = activeMembers.map((m, idx) => {
      const profile = resolveMemberAcademicProfile(m, leader, idx === 0);
      return {
        level: profile.level,
        year_of_study: profile.yearOfStudy
      };
    });
    return computeAcademicTier(resolvedMembers);
  }, [members, teamSize]);

  const [copiedToken, setCopiedToken] = useState(null);
  const [windowStatus, setWindowStatus] = useState({
    registration_open: true,
    payment_open: true,
    max_teams_cap: eventConfig.registration?.maxTeams || 60,
    fee_per_member: eventConfig.registration?.feePerMemberINR || 500,
    payment_reservation_minutes: 5
  });

  // Step 2 Payment Popup State & Interrupted Session Restore
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(() => {
    try {
      const saved = sessionStorage.getItem(PENDING_PAYMENT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const refreshAuthoritativeWindow = useCallback(async () => {
    try {
      const ws = await getWindowStatus();
      if (ws) setWindowStatus(ws);
      return ws;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    refreshAuthoritativeWindow();
  }, [refreshAuthoritativeWindow]);

  const feePerMember = Number(
    windowStatus?.fee_per_member ??
    windowStatus?.round2_fee_per_member ??
    eventConfig.registration?.feePerMemberINR ??
    500
  );
  const totalTeamFee = teamSize * feePerMember;
  const maxTeamsCap = Number(windowStatus?.max_teams_cap || eventConfig.registration?.maxTeams || 60);
  const formatINR = (amt) => `₹${Number(amt || 0).toLocaleString('en-IN')}`;

  const currentTrack = eventConfig.tracks.find(t => t.id === selectedTrackId);
  const availableProblems = currentTrack?.problems || [];
  const selectedProblemObj = availableProblems.find(p => p.code === problemCode) || null;
  const isTrack05Selected = selectedTrackId === 'track_05' || String(problemCode).toUpperCase().startsWith('VTX-T5');

  const handleTrackChange = (newTrackId) => {
    const nextPair = resolveTrackAndProblem(newTrackId, '');
    setSelectedTrackId(nextPair.trackId);
    setProblemCode(nextPair.problemCode);
  };

  // Restore temporary form draft on mount (explicit valid URL track/problem links always take precedence)
  useEffect(() => {
    const explicitUrlPair = resolveTrackAndProblem(paramTrackId, paramProblemCode);
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.teamName) setTeamName(draft.teamName);
        if (draft.members && Array.isArray(draft.members)) {
          const normalized = draft.members.slice(0, 3).map((m, idx) => {
            const merged = { ...INITIAL_MEMBER, ...(m || {}), is_leader: idx === 0 };
            if (merged.phone) {
              merged.phone = normalizeIndianPhone(merged.phone);
            }
            if (!merged.is_other_college && merged.college_name && (!merged.college_city || !merged.college_state)) {
              const canon = CANONICAL_COLLEGES.find((c) => c.name === merged.college_name);
              if (canon) {
                merged.college_city = merged.college_city || canon.city;
                merged.college_state = merged.college_state || canon.state;
              }
            }
            const compat = resolveDepartmentDraftCompatibility(merged.degree, merged.department);
            if (compat.department === 'Other' && compat.customDepartment && !merged.custom_department) {
              merged.department = 'Other';
              merged.custom_department = compat.customDepartment;
            }
            return merged;
          });
          while (normalized.length < 3) {
            normalized.push({ ...INITIAL_MEMBER, is_leader: false, name: '' });
          }
          setMembers(normalized);
        }
        if (explicitUrlPair.trackId) {
          setSelectedTrackId(explicitUrlPair.trackId);
          setProblemCode(explicitUrlPair.problemCode);
        } else {
          const restoredPair = resolveTrackAndProblem(draft.selectedTrackId, draft.problemCode);
          if (restoredPair.trackId) {
            setSelectedTrackId(restoredPair.trackId);
            setProblemCode(restoredPair.problemCode);
          }
        }
      } else if (explicitUrlPair.trackId) {
        setSelectedTrackId(explicitUrlPair.trackId);
        setProblemCode(explicitUrlPair.problemCode);
      }
    } catch (e) {
      console.warn('Could not load draft:', e);
    }
  }, [paramTrackId, paramProblemCode]);

  // Autosave temporary form draft while ACTIVE
  useEffect(() => {
    if (pageState === 'SUCCESS') return;
    const timer = setTimeout(() => {
      const draftData = {
        teamName,
        teamSize,
        selectedTrackId,
        problemCode,
        academicTier,
        members
      };
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftData));
      } catch {}
    }, 400);

    return () => clearTimeout(timer);
  }, [teamName, teamSize, selectedTrackId, problemCode, academicTier, members, pageState]);

  const handleMemberChange = useCallback((index, updatedOrFn) => {
    setMembers(prev => {
      const next = [...prev];
      const updated = typeof updatedOrFn === 'function' ? updatedOrFn(prev[index]) : updatedOrFn;
      next[index] = updated;
      if (index === 0 && updated?.level === 'Working professional') {
        for (let i = 1; i < next.length; i += 1) {
          if (next[i]?.same_college || next[i]?.same_academics) {
            next[i] = { ...next[i], same_college: false, same_academics: false };
          }
        }
      }
      return next;
    });
  }, []);

  const copyToClipboard = (text, type) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedToken(type);
      setTimeout(() => setCopiedToken(null), 2000);
    }
  };

  // Validate all Step 1 fields (Does NOT check payment consent - consent lives inside Step 2 payment popup)
  const validateForm = () => {
    const errs = {};

    if (!teamName || teamName.trim().length < 3) {
      errs.team_name = 'Team Name must be at least 3 characters.';
    }
    const validTrack = eventConfig.tracks.find((t) => t.id === selectedTrackId);
    if (!validTrack) {
      errs.track_id = 'Please select a valid domain track.';
    }
    const validProblem = validTrack?.problems?.find((p) => p.code === problemCode);
    if (!problemCode || !validProblem) {
      errs.problem_code = validTrack
        ? 'Please select a valid problem statement matching the selected track.'
        : 'Please select a problem statement code.';
    }

    const emailMap = new Set();
    const phoneMap = new Set();
    const leader = members[0] || {};

    members.slice(0, teamSize).forEach((m, idx) => {
      const prefix = `m${idx}`;
      const isL = idx === 0;
      const memberLabel = isL ? 'Team Leader' : `Member 0${idx + 1}`;
      const profile = resolveMemberAcademicProfile(m, leader, isL);

      if (!m.name || m.name.trim().length < 2) {
        errs[`${prefix}_name`] = 'Full name as on college ID is required.';
      }

      const email = (m.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errs[`${prefix}_email`] = 'Valid email address is required.';
      } else if (emailMap.has(email)) {
        errs[`${prefix}_email`] = 'Duplicate email address within team.';
      } else {
        emailMap.add(email);
      }

      const phone = normalizeIndianPhone(m.phone);
      if (!phone || phone.length !== 10) {
        errs[`${prefix}_phone`] = '10-digit WhatsApp phone number is required.';
      } else if (phoneMap.has(phone)) {
        errs[`${prefix}_phone`] = 'Duplicate phone number within team.';
      } else {
        phoneMap.add(phone);
      }

      if (profile.isWorkingProf) {
        if (!profile.organisation) {
          errs[`${prefix}_organisation`] = 'Company / Organization is required.';
        }
        if (!profile.designation) {
          errs[`${prefix}_designation`] = 'Designation / Role is required.';
        }
      } else {
        if (isL || !profile.effectiveSameCollege) {
          if (!profile.collegeName || profile.collegeName.length < 2) {
            errs[`${prefix}_college`] = `College / Institution is required for ${memberLabel}.`;
          }
          if (profile.isOtherCollege) {
            if (!profile.collegeCity || profile.collegeCity.length < 2) {
              errs[`${prefix}_college_city`] = `City / District is required for ${memberLabel}'s custom college.`;
            }
            if (!profile.collegeState || profile.collegeState.length < 2) {
              errs[`${prefix}_college_state`] = `State is required for ${memberLabel}'s custom college.`;
            }
          }
        }

        if (isL || !profile.effectiveSameAcademics) {
          if (!profile.degreeSelect) {
            errs[`${prefix}_degree`] = `Degree is required for ${memberLabel}.`;
          } else if (profile.degreeSelect === 'Other' && profile.customDegree.length < 2) {
            errs[`${prefix}_custom_degree`] = `Please enter the exact degree name for ${memberLabel}.`;
          }

          if (!profile.departmentSelect) {
            errs[`${prefix}_department`] = `Department is required for ${memberLabel}.`;
          } else if (profile.departmentSelect === 'Other' && profile.customDepartment.length < 2) {
            errs[`${prefix}_custom_department`] = `Please enter the exact department name for ${memberLabel}.`;
          }

          if (!profile.yearOfStudy) {
            errs[`${prefix}_year`] = `Year of study is required for ${memberLabel}.`;
          }
        }
      }
    });

    setErrors(errs);
    return errs;
  };

  const buildNormalizedDraftPayload = () => {
    const leader = members[0];
    return {
      team_name: teamName.trim(),
      track_id: selectedTrackId,
      problem_code: problemCode,
      academic_tier: academicTier,
      team_size: teamSize,
      fee_per_member: feePerMember,
      total_fee: totalTeamFee,
      members: members.slice(0, teamSize).map((m, idx) => {
        const isL = idx === 0;
        const profile = resolveMemberAcademicProfile(m, leader, isL);

        return {
          name: m.name.trim(),
          full_name: m.name.trim(),
          email: m.email.trim().toLowerCase(),
          phone: normalizeIndianPhone(m.phone),
          is_leader: isL,
          role: isL ? 'leader' : `member_${idx + 1}`,
          level: profile.level,
          degree: profile.degree,
          department: profile.department,
          year_of_study: profile.yearOfStudy,
          roll_no: profile.rollNo,
          organisation: profile.organisation,
          designation: profile.designation,
          college_name: profile.collegeName,
          college_city: profile.collegeCity,
          college_state: profile.collegeState,
          gender: m.gender || 'Not specified'
        };
      })
    };
  };

  // Step 1 Action ("Proceed to Payment"): Checks capacity/duplicates & creates ONLY a temporary internal hold.
  // Does NOT create a completed team record, Team ID, or Sheets sync!
  const handleProceedToPayment = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    const validationErrors = validateForm();
    const errorKeys = Object.keys(validationErrors);
    if (errorKeys.length > 0) {
      const firstKey = errorKeys[0];
      const match = /^m(\d+)_/.exec(firstKey);
      const targetId = getErrorFocusElementId(firstKey, match ? members[Number(match[1])] : null);
      setTimeout(() => {
        const el = targetId ? document.getElementById(targetId) : null;
        if (el && typeof el.focus === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus({ preventScroll: true });
        } else {
          errorSummaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          errorSummaryRef.current?.focus();
        }
      }, 40);
      return;
    }

    setPageState('PROCESSING');

    try {
      const latestWs = await refreshAuthoritativeWindow();
      if (latestWs && (latestWs.registration_open === false || latestWs.payment_open === false || latestWs.is_full)) {
        setPageState('ACTIVE');
        const closedMsg = latestWs.is_full
          ? `All ${latestWs.max_teams_cap || maxTeamsCap} team seats are currently claimed. New registrations are closed.`
          : 'Registrations or online payments are currently closed by the organizing committee.';
        setErrors({ form_submit: closedMsg });
        setTimeout(() => {
          errorSummaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          errorSummaryRef.current?.focus();
        }, 30);
        return;
      }

      const activeFee = Number(latestWs?.fee_per_member ?? latestWs?.round2_fee_per_member ?? feePerMember);
      const draftPayload = {
        ...buildNormalizedDraftPayload(),
        fee_per_member: activeFee,
        total_fee: activeFee * teamSize
      };

      const existingHoldExpired =
        pendingCheckout?.reservation?.expires_at &&
        new Date(pendingCheckout.reservation.expires_at).getTime() <= Date.now();
      const reusableHold = existingHoldExpired ? null : pendingCheckout?.reservation;
      const idempotencyKey =
        reusableHold?.idempotency_key ||
        `vtx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

      const holdResult = await reserveCheckoutSlot({
        ...draftPayload,
        reservation_token: reusableHold?.reservation_token || null,
        idempotency_key: idempotencyKey
      });

      const checkoutSession = {
        draft: {
          ...draftPayload,
          fee_per_member: holdResult.fee_per_member || activeFee,
          total_fee: holdResult.total_fee || activeFee * teamSize
        },
        reservation: {
          ...holdResult,
          idempotency_key: idempotencyKey
        }
      };

      try {
        sessionStorage.setItem(PENDING_PAYMENT_STORAGE_KEY, JSON.stringify(checkoutSession));
      } catch {}

      setPendingCheckout(checkoutSession);
      setPageState('ACTIVE');
      setIsPaymentModalOpen(true);
    } catch (err) {
      setPageState('ACTIVE');
      setErrors({ form_submit: err.message || 'Unable to verify seat availability before payment. Please review and retry.' });
      setTimeout(() => {
        errorSummaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        errorSummaryRef.current?.focus();
      }, 30);
    }
  };

  // Step 3 Callback ("Complete Registration" succeeded on backend)
  const handleRegistrationComplete = (finalResult) => {
    const acceptedSnapshot =
      finalResult?.accepted_snapshot ||
      pendingCheckout?.draft ||
      buildNormalizedDraftPayload();
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(PENDING_PAYMENT_STORAGE_KEY);
    } catch {}
    setPendingCheckout(null);
    setIsPaymentModalOpen(false);
    setCompletedPayload({
      ...finalResult,
      accepted_snapshot: acceptedSnapshot
    });
    setPageState('SUCCESS');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // STEP 1 PROCESSING OVERLAY (CHECKING CAPACITY & PREPARING PAYMENT)
  // =========================================================================
  if (pageState === 'PROCESSING') {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-4">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#111116] max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#FFE500] border-3 border-[#111116] shadow-[4px_4px_0px_0px_#B6FF00] flex items-center justify-center animate-spin">
            <Zap className="w-8 h-8 text-[#111116]" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#111116] text-[#B6FF00] font-mono text-xs font-black uppercase mb-3">
            <span>VERIFYING ARENA CAPACITY (MAX 60 TEAMS)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#111116] tracking-tight mb-2">
            Preparing Payment Checkout
          </h2>
          <p className="font-mono text-xs text-[#111116]/80 leading-relaxed mb-4">
            Checking seat availability &amp; securing temporary 5-minute checkout hold...
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 4: SUCCESS SCREEN (RENDERED STRICTLY FROM ACCEPTED CHECKOUT SNAPSHOT)
  // =========================================================================
  if (pageState === 'SUCCESS' && completedPayload) {
    const snap = completedPayload.accepted_snapshot || {};
    const resolvedMembers = snap.members || completedPayload.members || members;
    const acceptedTeamName = completedPayload.team_name || snap.team_name || teamName;
    const acceptedTrackId = completedPayload.track_id || snap.track_id || selectedTrackId;
    const acceptedTrackName = eventConfig.tracks.find(t => t.id === acceptedTrackId)?.name || acceptedTrackId;
    const acceptedProblemCode = completedPayload.problem_code || snap.problem_code || problemCode;
    const acceptedFeePerMember = Number(completedPayload.fee_per_member ?? snap.fee_per_member ?? feePerMember);
    const acceptedTotalFee = Number(completedPayload.total_fee ?? snap.total_fee ?? acceptedFeePerMember * 3);
    return (
      <div className="min-h-screen bg-[#FBFBFB] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-2xl w-full bg-white rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#111116] p-6 sm:p-10">

          <div className="w-16 h-16 rounded-2xl bg-[#B6FF00] text-[#111116] border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] flex items-center justify-center mb-6">
            <CheckCircle className="w-9 h-9" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#FFE500] text-[#111116] border-2 border-[#111116] font-mono text-xs font-black uppercase mb-3">
            <Clock className="w-3.5 h-3.5" />
            <span>PAYMENT STATUS: PENDING VERIFICATION</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#111116] tracking-tight mb-3">
            Registration submitted successfully!
          </h1>

          <p className="text-sm sm:text-base text-[#111116] leading-relaxed mb-6 font-bold bg-[#B6FF00]/20 p-4 rounded-2xl border-2 border-[#111116]">
            Your payment evidence has been received and is awaiting verification by the organizing committee. You will receive an official confirmation email once your payment is verified.
          </p>

          {/* Official Team Summary & Verification Status */}
          <div className="bg-[#FBFBFB] p-5 rounded-2xl border-3 border-[#111116] mb-6 space-y-4 font-mono">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111116]/10">
              <div>
                <span className="text-[11px] text-[#111116]/60 uppercase font-black block">OFFICIAL TEAM ID</span>
                <span className="text-xl sm:text-2xl font-black text-[#0055FF]">
                  {completedPayload.team_id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(completedPayload.team_id || '', 'team_id')}
                className="px-3 py-1.5 bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] text-xs font-black rounded-lg border-2 border-[#111116] shadow-[2px_2px_0px_0px_#111116] flex items-center gap-1.5 cursor-pointer"
              >
                {copiedToken === 'team_id' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken === 'team_id' ? 'COPIED' : 'COPY'}</span>
              </button>
            </div>

            <div className="text-xs text-[#111116]/85 space-y-1.5">
              <div><strong>Team Name:</strong> {acceptedTeamName}</div>
              <div><strong>Track &amp; Problem Statement:</strong> {acceptedTrackName} ({acceptedProblemCode})</div>
              <div><strong>Team Size &amp; Fee Submitted:</strong> 3 Members · {formatINR(acceptedTotalFee)} ({formatINR(acceptedFeePerMember)} × 3)</div>
              <div><strong>Transaction Reference (UTR):</strong> {completedPayload.utr_number || 'Logged'}</div>
              <div>
                <strong>Verification Status:</strong>{' '}
                <span className="inline-block bg-[#FFE500] text-[#111116] px-2 py-0.5 rounded border border-[#111116] font-black">
                  PENDING VERIFICATION
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#111116]/15 space-y-1 text-[11px]">
              <div className="font-black text-[#111116] uppercase">Registered Members (3)</div>
              {resolvedMembers.slice(0, 3).map((m, i) => (
                <div key={i} className="text-[#111116]/80">
                  {i === 0 ? 'Leader' : `Member ${i + 1}`}: <strong>{m.full_name || m.name}</strong> ({m.email})
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <a
              href={eventConfig.registration?.downloads?.rulebookPdf || '/downloads/VELTRAXX_2.0_Rulebook_v2.pdf'}
              download="VELTRAXX_2.0_Rulebook_v2.pdf"
              className="w-full py-3.5 px-4 bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] font-mono text-xs font-black rounded-xl border-3 border-[#111116] shadow-[4px_4px_0px_0px_#111116] flex items-center justify-center gap-2 cursor-pointer h-12"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD OFFICIAL RULEBOOK (.PDF)</span>
            </a>
          </div>

          <div className="p-4 bg-[#00E5FF]/10 rounded-2xl border-2 border-[#00E5FF] mb-6 text-xs text-[#111116]/90 font-medium leading-relaxed">
            <strong>Manual Bank Verification Notice:</strong> Your participation is NOT yet confirmed until our organizing committee verifies actual bank credit for UTR <strong>{completedPayload.utr_number}</strong> and sends your official confirmation email from <strong>{eventConfig.contacts?.confirmationSenderEmail}</strong>.
          </div>

          <div className="flex items-center justify-between pt-4 border-t-2 border-[#111116]/10">
            <Link to="/" className="font-mono text-xs font-bold text-[#111116] hover:underline">
              ← Return to Homepage
            </Link>
            <span className="font-mono text-[11px] text-[#111116]/60">
              Helpdesk: {eventConfig.contacts?.confirmationSenderEmail}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 1 FORM + STEP 2 PAYMENT POPUP MODAL
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#FBFBFB] py-12 px-4 sm:px-6 lg:px-8">
      <SeoHead route="/register" />

      {/* Step 2: Sticky-QR Payment Pop-Up Modal */}
      {isPaymentModalOpen && pendingCheckout?.draft && (
        <div
          className="fixed inset-0 z-50 bg-[#111116]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="VELTRAXX 2.0 Team Fee Payment"
        >
          <div className="max-w-xl w-full rounded-3xl border-3 border-[#111116] shadow-[8px_8px_0px_0px_#FFE500] overflow-hidden bg-white">
            <PaymentCheckoutPanel
              unifiedDraft={pendingCheckout.draft}
              reservation={pendingCheckout.reservation}
              initialWindowStatus={windowStatus}
              isModal={true}
              onClose={() => setIsPaymentModalOpen(false)}
              onRegistrationComplete={handleRegistrationComplete}
            />
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-black text-[#111116] mb-6 hover:text-[#0055FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BACK TO EVENT OVERVIEW</span>
        </Link>

        {/* Restore interrupted Step 2 payment popup banner */}
        {pendingCheckout?.draft && !isPaymentModalOpen && (
          <div className="mb-8 p-4 sm:p-5 bg-[#FFE500] border-3 border-[#111116] rounded-2xl shadow-[5px_5px_0px_0px_#111116] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-xs font-black uppercase text-[#111116]">
                INCOMPLETE REGISTRATION DRAFT · &ldquo;{pendingCheckout.draft.team_name}&rdquo;
              </div>
              <p className="text-xs font-bold text-[#111116]/80">
                Your registration is not finished yet. Reopen the {formatINR(pendingCheckout.draft.total_fee || totalTeamFee)} payment popup to upload your UTR &amp; screenshot.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await refreshAuthoritativeWindow();
                setIsPaymentModalOpen(true);
              }}
              className="px-4 py-2.5 bg-[#111116] text-[#FFE500] font-mono text-xs font-black rounded-xl border-2 border-[#111116] cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" />
              <span>Reopen Payment Popup →</span>
            </button>
          </div>
        )}

        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111116] text-[#FFE500] font-mono text-xs font-bold uppercase tracking-wider mb-4 border border-[#FFE500]/40 shadow-[2px_2px_0px_0px_#FFE500]">
            <span className="w-2 h-2 rounded-full bg-[#B6FF00] animate-pulse-live" />
            <span>SINGLE-ROUND 24H ONSITE // CLOSES 12 DEC 2026 (11:59 PM IST)</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-[#111116] tracking-tight leading-tight">
            Register Your Squad for <span className="underline decoration-[#FFE500] decoration-4">VELTRAXX 2.0</span>.
          </h1>

          <p className="text-base sm:text-lg text-[#111116]/80 mt-2 font-normal leading-relaxed">
            Strictly 3 members per team (1 Leader + 2 Members) · {formatINR(feePerMember)} per member ({formatINR(totalTeamFee)} total) · Maximum {maxTeamsCap} teams. Complete team details below, then submit your UPI payment evidence to finalize registration.
          </p>

          {/* Compact Event Value Summary Bar */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div className="bg-[#FFE500] text-[#111116] p-3.5 rounded-2xl border-2 border-[#111116] shadow-[3px_3px_0px_#111116]">
              <div className="text-[10px] font-black uppercase text-[#111116]/75">WINNING TEAM PRIZE</div>
              <div className="text-sm font-black mt-0.5">₹5,000 Cash Award</div>
            </div>
            <div className="bg-white text-[#111116] p-3.5 rounded-2xl border-2 border-[#111116] shadow-[3px_3px_0px_#00E5FF]">
              <div className="text-[10px] font-black uppercase text-[#0055FF]">CAREER OPPORTUNITY</div>
              <div className="text-sm font-black mt-0.5">VLSI Internship (Selection-Based)</div>
            </div>
            <div className="bg-white text-[#111116] p-3.5 rounded-2xl border-2 border-[#111116] shadow-[3px_3px_0px_#B6FF00]">
              <div className="text-[10px] font-black uppercase text-emerald-700">INCLUDED FOR ALL</div>
              <div className="text-sm font-black mt-0.5">Certificates + 3 Meals &amp; 2 Breaks</div>
            </div>
          </div>
          <p className="font-mono text-[11px] text-[#111116]/70 mt-2.5">
            Draft progress saves automatically on this device so you can review your 3-member roster before payment.
          </p>

          {windowStatus && (windowStatus.registration_open === false || windowStatus.payment_open === false || windowStatus.is_full) && (
            <div className="mt-6 p-4 bg-[#FF2E93]/10 border-3 border-[#FF2E93] rounded-2xl font-mono text-xs font-bold text-[#111116] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#FF2E93] shrink-0" />
              <span>
                {windowStatus.is_full
                  ? `All ${maxTeamsCap} team seats are currently claimed. New registrations are closed.`
                  : 'Registrations or online payments are currently closed by the organizing committee.'}
              </span>
            </div>
          )}
        </div>

        {/* Global Error Summary Banner */}
        {Object.keys(errors).length > 0 && (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            aria-live="assertive"
            className="mb-8 p-5 bg-[#FF2E93]/10 border-3 border-[#FF2E93] rounded-2xl shadow-[4px_4px_0px_0px_#FF2E93] focus:outline-none focus:ring-2 focus:ring-[#FF2E93]"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-black text-[#FF2E93] uppercase mb-2">
              <AlertTriangle className="w-4 h-4" />
              <span>PLEASE CORRECT THE FOLLOWING ERRORS:</span>
            </div>
            <ul className="space-y-1.5 font-mono text-xs text-[#111116]">
              {Object.entries(errors).map(([key, msg]) => (
                <li key={key} className="flex items-start gap-2">
                  <span className="text-[#FF2E93] font-black shrink-0 mt-0.5">•</span>
                  <span className="break-words font-bold">{msg}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleProceedToPayment} className="space-y-10">
          {/* SECTION 01: TEAM SPECIFICATIONS */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] space-y-6">
            <div className="flex items-center justify-between pb-4 border-b-2 border-[#111116]/10">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#111116]" />
                <h2 className="font-mono text-xs font-black uppercase text-[#111116] tracking-wider">
                  SECTION 01 // TEAM SPECIFICATIONS
                </h2>
              </div>
              <span className="bg-[#FFE500] text-[#111116] font-mono text-xs font-black px-2.5 py-0.5 rounded border border-[#111116]">
                {formatINR(totalTeamFee)} / TEAM
              </span>
            </div>

            <div>
              <label htmlFor="team-name" className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                Official Team Name <span className="text-[#FF2E93]">*</span>
              </label>
              <input
                id="team-name"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Silicon Synapse, Neural RTL"
                className={`w-full h-12 bg-white border-2 ${
                  errors.team_name ? 'border-[#FF2E93] bg-[#FF2E93]/5' : 'border-[#111116]'
                } rounded-xl px-4 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
              />
              {errors.team_name && (
                <p className="mt-1 font-mono text-xs text-[#FF2E93] font-bold">{errors.team_name}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-xs font-black uppercase text-[#111116] mb-2">
                Team Size (Number of Members) <span className="text-[#FF2E93]">*</span>
              </label>
              <div className="w-full min-h-[52px] py-2 px-4 rounded-xl font-mono text-xs font-black border-2 border-[#111116] bg-[#FFE500] text-[#111116] shadow-[3px_3px_0px_0px_#111116] flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#111116]" />
                  <span>STRICTLY 3 MEMBERS (1 LEADER + 2 TEAM MEMBERS)</span>
                </span>
                <span className="text-[10px] bg-[#111116] text-[#FFE500] px-2 py-0.5 rounded font-mono font-bold leading-none">
                  FIXED
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#111116]/60 font-mono">
                Every team must consist of exactly 1 Team Leader and 2 Team Members. Cross-department teams welcome.
              </p>
            </div>

            <div>
              <label htmlFor="track-select" className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                Select Technical Track <span className="text-[#FF2E93]">*</span>
              </label>
              <select
                id="track-select"
                value={selectedTrackId}
                onChange={(e) => handleTrackChange(e.target.value)}
                className={`w-full h-12 bg-white border-2 ${
                  errors.track_id ? 'border-[#FF2E93]' : 'border-[#111116]'
                } rounded-xl px-4 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
              >
                <option value="">-- Select Technical Track --</option>
                {eventConfig.tracks.map((t, tIdx) => (
                  <option key={t.id} value={t.id}>
                    Track 0{tIdx + 1} ({t.code}): {t.name}
                  </option>
                ))}
              </select>
              {errors.track_id && (
                <p className="mt-1 font-mono text-xs text-[#FF2E93] font-bold">{errors.track_id}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                <label htmlFor="problem-code" className="font-mono text-xs font-black uppercase text-[#111116]">
                  {isTrack05Selected ? 'Innovation Theme Code' : 'Challenge Code'} <span className="text-[#FF2E93]">*</span>
                </label>
                <a
                  href={eventConfig.registration?.downloads?.problemBookPdf || '/downloads/VELTRAXX_2.0_Problem_Statements_v2.pdf'}
                  download="VELTRAXX_2.0_Problem_Statements_v2.pdf"
                  className="font-mono text-[11px] font-bold text-[#0055FF] hover:underline flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Official Problem Statements Book (.PDF)</span>
                </a>
              </div>
              <select
                id="problem-code"
                value={problemCode}
                onChange={(e) => setProblemCode(e.target.value)}
                disabled={!selectedTrackId}
                className={`w-full h-12 bg-white border-2 ${
                  errors.problem_code ? 'border-[#FF2E93]' : 'border-[#111116]'
                } rounded-xl px-4 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500] disabled:bg-gray-100 disabled:cursor-not-allowed`}
              >
                <option value="">
                  {selectedTrackId
                    ? (isTrack05Selected ? '-- Select Innovation Theme Code --' : '-- Select Challenge Code --')
                    : '-- Select a Technical Track First --'}
                </option>
                {availableProblems.map((prob) => (
                  <option key={prob.code} value={prob.code}>
                    {prob.code}: {prob.title}
                  </option>
                ))}
              </select>
              {errors.problem_code && (
                <p className="mt-1 font-mono text-xs text-[#FF2E93] font-bold">{errors.problem_code}</p>
              )}
            </div>

            {/* Track 05 Conditional Inline Expanding Notice */}
            {isTrack05Selected && (
              <div
                role="region"
                aria-label="Track 05 Additional Requirement"
                className="rounded-2xl border-3 border-[#111116] bg-[#161622] text-white p-5 sm:p-6 shadow-[5px_5px_0px_0px_#7B2FFF] animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#FFE500] text-[#111116] font-mono text-[11px] font-black uppercase tracking-wider border border-[#111116]">
                    TRACK 05 · WRITE-UP DUE 14 DEC 2026
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#00E5FF]">
                    FINAL CHALLENGE ASSIGNED 15 DEC 2026
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Track 05 - Additional Requirement
                </h3>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-normal">
                  Teams selecting this track must submit a two-page project write-up by 14 December 2026. Your final challenge will be assigned on 15 December. Detailed submission instructions and the write-up format will be shared through your official registration confirmation email after payment verification.
                </p>
                {selectedProblemObj && (
                  <div className="pt-3 border-t border-white/15 space-y-1">
                    <div className="font-mono text-[11px] font-black text-[#FFE500]">
                      SELECTED THEME: {selectedProblemObj.code} - {selectedProblemObj.title}
                    </div>
                    <p className="text-xs text-white/80 leading-relaxed">
                      {selectedProblemObj.challenge}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tracks 01-04 Selected Challenge Summary Preview */}
            {!isTrack05Selected && selectedProblemObj && (
              <div
                role="region"
                aria-label="Selected Challenge Preview"
                className="rounded-2xl border-3 border-[#111116] bg-[#FAF8F5] p-5 sm:p-6 shadow-[4px_4px_0px_0px_#00E5FF] animate-in fade-in duration-200 motion-reduce:animate-none space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-[#111116]/10">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black bg-[#111116] text-[#FFE500] px-2.5 py-1 rounded-md">
                      {selectedProblemObj.code}
                    </span>
                    <span className="font-mono text-[11px] font-black uppercase text-[#0055FF]">
                      SELECTED CHALLENGE PREVIEW
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-[#111116]/70">
                    {currentTrack?.code}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-black text-[#111116] leading-snug">
                  {selectedProblemObj.title}
                </h3>

                <p className="text-xs sm:text-sm text-[#111116]/85 leading-relaxed font-normal">
                  {selectedProblemObj.challenge}
                </p>

                {(selectedProblemObj.tierA || selectedProblemObj.tierB) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 font-mono text-[11px]">
                    {selectedProblemObj.tierA && (
                      <div className={`p-3 rounded-xl border-2 border-[#111116] ${academicTier === 'tier_a' ? 'bg-[#00E5FF]/20' : 'bg-white'}`}>
                        <span className="font-black uppercase text-[#0055FF] block mb-0.5">
                          Tier A (Junior UG) {academicTier === 'tier_a' ? '· Your Current Tier' : ''}
                        </span>
                        <span className="text-[#111116]/85 leading-snug">{selectedProblemObj.tierA}</span>
                      </div>
                    )}
                    {selectedProblemObj.tierB && (
                      <div className={`p-3 rounded-xl border-2 border-[#111116] ${academicTier === 'tier_b' ? 'bg-[#FFE500]/25' : 'bg-white'}`}>
                        <span className="font-black uppercase text-[#111116] block mb-0.5">
                          Tier B (Senior UG / PG) {academicTier === 'tier_b' ? '· Your Current Tier' : ''}
                        </span>
                        <span className="text-[#111116]/85 leading-snug">{selectedProblemObj.tierB}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2.5 border-t border-[#111116]/15 text-xs text-[#111116]/80 leading-relaxed">
                  <strong className="font-mono text-[11px] uppercase text-[#111116]">Permitted Pre-Event Preparation:</strong> Study this challenge, plan your architecture, install and test required software tools listed above, and bring standard development boards, sensors, laptops, and chargers to develop your solution onsite.
                </div>
              </div>
            )}
          </div>

          {/* SECTION 02: 3 TEAM MEMBERS */}
          <div>
            <div className="mb-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#111116] text-[#FFE500] font-mono text-xs font-black uppercase mb-2">
                <span>SECTION 02 // TEAM ROSTER (3 MEMBERS)</span>
              </div>
              <h2 className="text-2xl font-black text-[#111116] tracking-tight">
                Team Member Details (1 Team Leader + 2 Team Members)
              </h2>
              <p className="text-xs sm:text-sm text-[#111116]/70 mt-0.5 font-normal">
                Member 01 is the designated Team Leader and primary recipient for official confirmation emails from vlsireseachlab@siet.ac.in.
              </p>
            </div>

            <div className="mb-6 p-4 rounded-2xl border-3 border-[#111116] bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[4px_4px_0px_0px_#111116]">
              <div className="flex items-center gap-3">
                <div className={`w-3.5 h-3.5 rounded-full border-2 border-[#111116] shrink-0 ${
                  academicTier === 'tier_a' ? 'bg-[#00E5FF]' : 'bg-[#FFE500]'
                }`} />
                <div className="font-mono text-xs font-black text-[#111116] flex flex-wrap items-center gap-1.5">
                  <span>Computed Evaluation Tier:</span>
                  <span className={`px-2.5 py-1 rounded-md border-2 border-[#111116] font-mono text-xs font-black shadow-[2px_2px_0px_0px_#111116] ${
                    academicTier === 'tier_a' ? 'bg-[#00E5FF] text-[#111116]' : 'bg-[#FFE500] text-[#111116]'
                  }`}>
                    {academicTier === 'tier_a' ? 'Tier A (Junior UG Division)' : 'Tier B (Senior & Research Division)'}
                  </span>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold text-[#6B6B78]">
                (Determined by highest member seniority)
              </span>
            </div>

            {members.map((member, index) => (
              <MemberCard
                key={index}
                index={index}
                member={member}
                leaderData={index === 0 ? undefined : members[0]}
                onMemberChange={handleMemberChange}
                errors={errors}
              />
            ))}
          </div>

          {/* SECTION 03: PROCEED TO MANDATORY PAYMENT STEP */}
          <div className="bg-[#FFE500]/15 rounded-3xl p-6 sm:p-8 border-3 border-[#111116] shadow-[6px_6px_0px_0px_#FFE500] space-y-5">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#111116]/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FFE500] border border-[#111116]" />
                <h2 className="font-mono text-xs font-black uppercase text-[#111116] tracking-wider">
                  SECTION 03 // FINAL STEP: PAYMENT EVIDENCE
                </h2>
              </div>
              <span className="bg-[#111116] text-[#FFE500] font-mono text-xs font-black px-2.5 py-0.5 rounded">
                {formatINR(feePerMember)} / MEMBER · {formatINR(totalTeamFee)} TOTAL
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#111116]/85 leading-relaxed font-medium">
              Your team registration is submitted ONLY after paying <strong>{formatINR(totalTeamFee)} ({formatINR(feePerMember)} × 3 members)</strong> and uploading your 12-digit UTR &amp; screenshot in the payment popup. Your form draft stays safely preserved until payment submission succeeds.
            </p>

            <button
              type="submit"
              className="w-full h-16 bg-[#FFE500] hover:bg-[#FFE500]/90 text-[#111116] border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] hover:shadow-[3px_3px_0px_0px_#111116] hover:translate-x-[2px] hover:translate-y-[2px] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none cursor-pointer font-black text-base sm:text-lg rounded-2xl transition-all flex items-center justify-center gap-3"
            >
              <span>Proceed to Payment</span>
              <ArrowRight className="w-6 h-6" />
            </button>

            <div className="text-center font-mono text-[11px] text-[#111116]/65">
              Opens sticky UPI QR payment popup · Checks {maxTeamsCap}-team capacity before payment
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
