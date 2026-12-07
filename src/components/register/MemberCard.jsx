import React, { useState, useEffect } from 'react';
import CollegeSearchSelect from './CollegeSearchSelect';
import {
  LEVEL_OPTIONS,
  getDegreesForLevel,
  getDepartmentsForDegree,
  resolveDepartmentDraftCompatibility,
  normalizeIndianPhone,
  resolveMemberAcademicProfile
} from '../../data/academics';
import { CANONICAL_COLLEGES } from '../../data/colleges';
import { 
  Crown, 
  User, 
  ChevronDown, 
  CheckCircle, 
  Building, 
  Briefcase, 
  GraduationCap, 
  AlertCircle,
  Copy
} from 'lucide-react';

const YEAR_OPTIONS = ["1st", "2nd", "3rd", "4th", "5th", "Final-year passed out", "Not applicable"];

const MemberCard = React.memo(function MemberCard({
  index, // 0 for Leader, 1-3 for Members
  member,
  leaderData,
  onChange,
  onMemberChange,
  errors = {}
}) {
  const isLeader = index === 0;
  const memberNum = index + 1;
  const [isCollapsed, setIsCollapsed] = useState(false);

  const hasMemberErrors = Object.keys(errors || {}).some(
    (k) => k.startsWith(`m${index}_`) && Boolean(errors[k])
  );
  useEffect(() => {
    if (hasMemberErrors && isCollapsed) {
      setIsCollapsed(false);
    }
  }, [hasMemberErrors, isCollapsed]);

  // Card border & shadow color mapping
  const shadowClasses = [
    'shadow-[6px_6px_0px_0px_#FFE500]', // 0: Leader Yellow
    'shadow-[6px_6px_0px_0px_#FF2E93]', // 1: Member 2 Magenta
    'shadow-[6px_6px_0px_0px_#0055FF]', // 2: Member 3 Cobalt
    'shadow-[6px_6px_0px_0px_#B6FF00]', // 3: Member 4 Lime
  ];

  const headerColors = [
    'bg-[#FFE500] text-[#111116]',
    'bg-[#FF2E93] text-[#111116]',
    'bg-[#0055FF] text-white',
    'bg-[#B6FF00] text-[#111116]',
  ];

  // Helper updaters: always route through onMemberChange(index, updaterOrNext) or fallback onChange(next)
  const commitMember = (updaterOrNext) => {
    if (onMemberChange) {
      onMemberChange(index, updaterOrNext);
    } else if (onChange) {
      onChange(typeof updaterOrNext === 'function' ? updaterOrNext(member) : updaterOrNext);
    }
  };

  const updateField = (field, val) => {
    commitMember((cur) => ({ ...cur, [field]: val }));
  };

  const resolvedProfile = resolveMemberAcademicProfile(member, leaderData, isLeader);
  const {
    effectiveSameCollege,
    effectiveSameAcademics,
    leaderIsWorkingProf,
    isWorkingProf
  } = resolvedProfile;

  const activeLevel = resolvedProfile.level || 'UG';
  const degreeOptions = getDegreesForLevel(member.level || 'UG');
  const deptOptions = getDepartmentsForDegree(member.degree);

  const handleLevelChange = (newLevel) => {
    commitMember((cur) => {
      if (newLevel === 'Working professional') {
        return {
          ...cur,
          level: newLevel,
          same_college: false,
          same_academics: false
        };
      }
      const validDegrees = getDegreesForLevel(newLevel);
      const keepDegree = validDegrees.includes(cur.degree) ? cur.degree : '';
      const validDepts = getDepartmentsForDegree(keepDegree);
      const keepDept = validDepts.includes(cur.department) ? cur.department : '';
      return {
        ...cur,
        level: newLevel,
        same_academics: isLeader ? cur.same_academics : false,
        degree: keepDegree,
        department: keepDept,
        custom_degree: keepDegree === 'Other' ? (cur.custom_degree || '') : '',
        custom_department: keepDept === 'Other' ? (cur.custom_department || '') : ''
      };
    });
  };

  const handleDegreeChange = (newDegree) => {
    commitMember((cur) => {
      const validDepts = getDepartmentsForDegree(newDegree);
      const compat = resolveDepartmentDraftCompatibility(newDegree, cur.department);
      const keepDept = validDepts.includes(cur.department)
        ? cur.department
        : (compat.department && validDepts.includes(compat.department) ? compat.department : '');
      const nextCustomDept = keepDept === 'Other'
        ? (cur.custom_department || compat.customDepartment || '')
        : '';
      return {
        ...cur,
        degree: newDegree,
        department: keepDept,
        custom_degree: newDegree === 'Other' ? (cur.custom_degree || '') : '',
        custom_department: nextCustomDept
      };
    });
  };

  const resolvedDraftDept = resolveDepartmentDraftCompatibility(member.degree, member.department);
  const selectDepartmentValue = member.department && deptOptions.includes(member.department)
    ? member.department
    : resolvedDraftDept.department;
  const customDepartmentInputValue =
    member.custom_department ||
    (selectDepartmentValue === 'Other' ? resolvedDraftDept.customDepartment : '') ||
    '';

  const isComplete =
    member.name?.trim()?.length > 1 &&
    member.email?.trim()?.includes('@') &&
    normalizeIndianPhone(member.phone).length === 10;

  return (
    <div className={`bg-white rounded-3xl border-3 border-[#111116] ${shadowClasses[index]} transition-all mb-6 overflow-hidden`}>
      
      {/* Card Header Strip */}
      <div 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="p-4 sm:p-5 flex items-center justify-between border-b-2 border-[#111116]/10 bg-[#F4F4F6] cursor-pointer hover:bg-[#FBFBFB] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-black text-xs border border-[#111116] ${headerColors[index]}`}>
            {isLeader ? <Crown className="w-4 h-4" /> : `0${memberNum}`}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-black uppercase text-[#111116]">
                {isLeader ? "TEAM LEADER (PRIMARY SUBMITTER)" : `TEAM MEMBER 0${memberNum}`}
              </span>
              {isComplete && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                  <CheckCircle className="w-3 h-3 text-emerald-600" />
                  <span>FILLED</span>
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-[#111116]">
              {member.name || (isLeader ? "Designated Team Leader" : `Member ${memberNum} Details`)}
              {isComplete && (resolvedProfile.department || resolvedProfile.organisation) && (
                <span className="text-[#6B6B78] font-normal text-xs ml-2">
                  {resolvedProfile.isWorkingProf
                    ? `(${resolvedProfile.organisation})`
                    : `(${resolvedProfile.department} · ${resolvedProfile.collegeName || ''})`}
                </span>
              )}
            </div>
          </div>
        </div>

        <button 
          type="button"
          aria-label={isCollapsed ? `Expand Member ${memberNum} card` : `Collapse Member ${memberNum} card`}
          className="w-12 h-12 rounded-xl bg-white border border-[#111116]/20 flex items-center justify-center font-bold text-[#111116] shrink-0 hover:bg-[#F4F4F6] transition-colors cursor-pointer"
        >
          <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isCollapsed ? '' : 'rotate-180'}`} />
        </button>
      </div>

      {/* Card Body */}
      {!isCollapsed && (
        <div className="p-5 sm:p-7 space-y-5">
          
          {/* Dual "Same as leader" switches for Members 2 and 3 */}
          {!isLeader && (
            <div className="bg-[#F4F4F6] p-4 rounded-2xl border-2 border-[#111116]/20 space-y-3">
              <div className="font-mono text-[11px] font-black uppercase text-[#111116] flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 text-[#0055FF]" />
                <span>QUICK-FILL TOGGLES (Same details as Leader)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Switch 1: Same College */}
                <label className={`flex items-start gap-3 p-3 bg-white rounded-xl border border-[#111116]/15 transition-colors ${
                  leaderIsWorkingProf || isWorkingProf ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-[#111116]'
                }`}>
                  <input
                    type="checkbox"
                    checked={effectiveSameCollege}
                    disabled={leaderIsWorkingProf || isWorkingProf}
                    onChange={(e) => updateField('same_college', e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#111116] cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-[#111116] block">Same college as Leader</span>
                    <span className="text-[#6B6B78] text-[11px]">
                      {leaderIsWorkingProf
                        ? "Unavailable: Leader is Working Professional"
                        : (leaderData?.is_other_college ? leaderData?.custom_college_name : leaderData?.college_name) || "Locks to Leader's institution"}
                    </span>
                  </div>
                </label>

                {/* Switch 2: Same Department, Degree & Year */}
                <label className={`flex items-start gap-3 p-3 bg-white rounded-xl border border-[#111116]/15 transition-colors ${
                  leaderIsWorkingProf || isWorkingProf ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-[#111116]'
                }`}>
                  <input
                    type="checkbox"
                    checked={effectiveSameAcademics}
                    disabled={leaderIsWorkingProf || isWorkingProf}
                    onChange={(e) => updateField('same_academics', e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#111116] cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-[#111116] block">Same dept & year as Leader</span>
                    <span className="text-[#6B6B78] text-[11px]">
                      {leaderIsWorkingProf
                        ? "Unavailable: Leader is Working Professional"
                        : leaderData?.department
                          ? `${leaderData.department} · ${leaderData.year_of_study || '3rd'}`
                          : "Locks to Leader's academic batch"}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Compact 3-Column Always-Typed Row: Name, Email, Phone (+91) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Full Name */}
            <div>
              <label className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                Full Name (As on College ID) *
              </label>
              <input
                id={`m${index}-name`}
                type="text"
                autoComplete="name"
                value={member.name || ''}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={isLeader ? "e.g. Arunachalam S" : `e.g. Teammate ${memberNum} Name`}
                className={`w-full h-12 bg-white border-2 ${
                  errors[`m${index}_name`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                } rounded-xl px-3.5 text-base font-semibold text-[#111116] placeholder:text-[#111116]/30 focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
              />
              {errors[`m${index}_name`] && (
                <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                  {errors[`m${index}_name`]}
                </span>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                Email Address *
              </label>
              <input
                id={`m${index}-email`}
                type="email"
                autoComplete="email"
                value={member.email || ''}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@college.edu.in"
                className={`w-full h-12 bg-white border-2 ${
                  errors[`m${index}_email`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                } rounded-xl px-3.5 text-base font-semibold text-[#111116] placeholder:text-[#111116]/30 focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
              />
              {errors[`m${index}_email`] && (
                <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                  {errors[`m${index}_email`]}
                </span>
              )}
            </div>

            {/* Phone Number (+91 WhatsApp) */}
            <div>
              <label className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                WhatsApp Phone (+91) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-black text-[#111116]/60">
                  +91
                </span>
                <input
                  id={`m${index}-phone`}
                  type="tel"
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={20}
                  value={normalizeIndianPhone(member.phone || '')}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const digits = raw.replace(/\D/g, '');
                    const looksPrefixedOrPasted =
                      raw.includes('+') ||
                      e.nativeEvent?.inputType === 'insertFromPaste' ||
                      (digits.length === 12 && digits.startsWith('91')) ||
                      (digits.length === 11 && digits.startsWith('0')) ||
                      (digits.length >= 13 && digits.startsWith('091')) ||
                      (digits.length >= 14 && digits.startsWith('0091'));
                    const clean = looksPrefixedOrPasted
                      ? normalizeIndianPhone(raw)
                      : (digits.length > 10 ? digits.slice(0, 10) : digits);
                    updateField('phone', clean);
                  }}
                  placeholder="9876543210"
                  className={`w-full h-12 bg-white border-2 ${
                    errors[`m${index}_phone`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                  } rounded-xl pl-12 pr-3.5 text-base font-mono font-semibold text-[#111116] placeholder:text-[#111116]/30 focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                />
              </div>
              {errors[`m${index}_phone`] && (
                <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                  {errors[`m${index}_phone`]}
                </span>
              )}
            </div>

          </div>

          {/* Academic / Organization Profile Section */}
          <div className="pt-2 border-t border-[#111116]/10">
            
            {/* Level selection chips */}
            <div className="mb-4">
              <label className="block font-mono text-xs font-black uppercase text-[#111116] mb-2">
                Participant Category / Level *
              </label>
              <div className="flex flex-wrap gap-2">
                {LEVEL_OPTIONS.map((lvl) => {
                  const isSelected = activeLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleLevelChange(lvl)}
                      className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold border-2 transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-[#111116] text-[#FFE500] border-[#111116] shadow-[2px_2px_0px_0px_#FFE500]' 
                          : 'bg-white text-[#111116] border-[#111116]/20 hover:border-[#111116]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Working Professional Branch: Company & Designation */}
            {isWorkingProf ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F4F4F6] p-4 rounded-2xl border-2 border-[#111116]">
                <div>
                  <label htmlFor={`m${index}-organisation`} className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                    Company / Organization *
                  </label>
                  <input
                    id={`m${index}-organisation`}
                    type="text"
                    value={member.organisation || ''}
                    onChange={(e) => updateField('organisation', e.target.value)}
                    placeholder="e.g. Texas Instruments / Qualcomm"
                    className={`w-full h-12 bg-white border-2 ${
                      errors[`m${index}_organisation`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                    } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                  />
                  {errors[`m${index}_organisation`] && (
                    <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                      {errors[`m${index}_organisation`]}
                    </span>
                  )}
                </div>
                <div>
                  <label htmlFor={`m${index}-designation`} className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                    Designation / Role *
                  </label>
                  <input
                    id={`m${index}-designation`}
                    type="text"
                    value={member.designation || ''}
                    onChange={(e) => updateField('designation', e.target.value)}
                    placeholder="e.g. Physical Design Engineer"
                    className={`w-full h-12 bg-white border-2 ${
                      errors[`m${index}_designation`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                    } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                  />
                  {errors[`m${index}_designation`] && (
                    <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                      {errors[`m${index}_designation`]}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Student Academic Profile */
              <div className="space-y-4">
                
                {/* College Selector (Unlocked only if Leader OR !effectiveSameCollege) */}
                {(isLeader || !effectiveSameCollege) ? (
                  <CollegeSearchSelect
                    value={member.college_name || ''}
                    onChange={(name, city, state) => {
                      commitMember((cur) => ({
                        ...cur,
                        same_college: isLeader ? cur.same_college : false,
                        college_name: name,
                        college_city: city,
                        college_state: state,
                        is_other_college: false
                      }));
                    }}
                    customCollege={{
                      name: member.custom_college_name || '',
                      city: member.custom_college_city || '',
                      state: member.custom_college_state || ''
                    }}
                    onCustomCollegeChange={(custom) => {
                      commitMember((cur) => {
                        const nextName = custom.name !== undefined ? custom.name : (cur.custom_college_name || '');
                        const nextCity = custom.city !== undefined ? custom.city : (cur.custom_college_city || '');
                        const nextState = custom.state !== undefined ? custom.state : (cur.custom_college_state || '');
                        return {
                          ...cur,
                          same_college: isLeader ? cur.same_college : false,
                          custom_college_name: nextName,
                          custom_college_city: nextCity,
                          custom_college_state: nextState,
                          college_name: nextName,
                          college_city: nextCity,
                          college_state: nextState,
                          is_other_college: true
                        };
                      });
                    }}
                    isOtherSelected={member.is_other_college || false}
                    onToggleOther={(isOther, prefillName) => {
                      commitMember((cur) => {
                        if (isOther) {
                          const cleanPrefill = (prefillName || '').trim();
                          const nextCustomName = cleanPrefill || cur.custom_college_name || '';
                          return {
                            ...cur,
                            same_college: isLeader ? cur.same_college : false,
                            is_other_college: true,
                            custom_college_name: nextCustomName,
                            college_name: nextCustomName,
                            college_city: cur.custom_college_city || '',
                            college_state: cur.custom_college_state || ''
                          };
                        }
                        const matchedCanonical = CANONICAL_COLLEGES.find((c) => c.name === cur.college_name);
                        return {
                          ...cur,
                          same_college: isLeader ? cur.same_college : false,
                          is_other_college: false,
                          college_name: matchedCanonical ? matchedCanonical.name : '',
                          college_city: matchedCanonical ? matchedCanonical.city : '',
                          college_state: matchedCanonical ? matchedCanonical.state : ''
                        };
                      });
                    }}
                    id={`college-${index}`}
                    hasError={Boolean(
                      errors[`m${index}_college`] ||
                      errors[`m${index}_college_city`] ||
                      errors[`m${index}_college_state`]
                    )}
                    errors={{
                      name: errors[`m${index}_college`],
                      city: errors[`m${index}_college_city`],
                      state: errors[`m${index}_college_state`]
                    }}
                  />
                ) : (
                  <div className="p-3 bg-[#F4F4F6] border-2 border-[#111116]/15 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-[#0055FF]" />
                      <span className="font-bold text-[#111116]">
                        Inherited College: {resolvedProfile.collegeName ? `${resolvedProfile.collegeName}${resolvedProfile.collegeCity ? ` (${resolvedProfile.collegeCity})` : ''}` : '(Leader college not selected yet)'}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#6B6B78] uppercase font-bold">LOCKED TO LEADER</span>
                  </div>
                )}

                {/* Academic Trio: Degree, Department, Year (Unlocked if Leader OR !effectiveSameAcademics) */}
                {(isLeader || !effectiveSameAcademics) ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Degree */}
                    <div>
                      <label htmlFor={`m${index}-degree`} className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                        Degree *
                      </label>
                      <select
                        id={`m${index}-degree`}
                        value={member.degree || ''}
                        onChange={(e) => handleDegreeChange(e.target.value)}
                        className={`w-full h-12 bg-white border-2 ${
                          errors[`m${index}_degree`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                        } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                      >
                        <option value="">Select Degree...</option>
                        {degreeOptions.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                      {member.degree === 'Other' && (
                        <input
                          id={`m${index}-custom-degree`}
                          type="text"
                          value={member.custom_degree || ''}
                          onChange={(e) => updateField('custom_degree', e.target.value)}
                          placeholder="Enter exact degree name *"
                          className={`mt-2 w-full h-12 bg-white border-2 ${
                            errors[`m${index}_custom_degree`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                          } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                        />
                      )}
                      {errors[`m${index}_degree`] && (
                        <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                          {errors[`m${index}_degree`]}
                        </span>
                      )}
                      {errors[`m${index}_custom_degree`] && (
                        <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                          {errors[`m${index}_custom_degree`]}
                        </span>
                      )}
                    </div>

                    {/* Department (Locked until Degree is selected) */}
                    <div>
                      <label htmlFor={`m${index}-department`} className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                        Department / Branch *
                      </label>
                      <select
                        id={`m${index}-department`}
                        value={selectDepartmentValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          commitMember((cur) => ({
                            ...cur,
                            department: val,
                            custom_department: val === 'Other' ? (cur.custom_department || '') : ''
                          }));
                        }}
                        disabled={!member.degree}
                        className={`w-full h-12 bg-white border-2 ${
                          errors[`m${index}_department`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                        } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500] disabled:bg-gray-100 disabled:text-[#6B6B78] disabled:cursor-not-allowed`}
                      >
                        <option value="">
                          {member.degree ? "Select Department..." : "Select Degree First..."}
                        </option>
                        {deptOptions.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                      </select>
                      {selectDepartmentValue === 'Other' && (
                        <input
                          id={`m${index}-custom-department`}
                          type="text"
                          value={customDepartmentInputValue}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            commitMember((cur) => ({
                              ...cur,
                              department: 'Other',
                              custom_department: nextVal
                            }));
                          }}
                          placeholder="Enter exact department name *"
                          className={`mt-2 w-full h-12 bg-white border-2 ${
                            errors[`m${index}_custom_department`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                          } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                        />
                      )}
                      {errors[`m${index}_department`] && (
                        <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                          {errors[`m${index}_department`]}
                        </span>
                      )}
                      {errors[`m${index}_custom_department`] && (
                        <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                          {errors[`m${index}_custom_department`]}
                        </span>
                      )}
                    </div>

                    {/* Year of Study */}
                    <div>
                      <label htmlFor={`m${index}-year`} className="block font-mono text-xs font-black uppercase text-[#111116] mb-1.5">
                        Year of Study *
                      </label>
                      <select
                        id={`m${index}-year`}
                        value={member.year_of_study || ''}
                        onChange={(e) => updateField('year_of_study', e.target.value)}
                        className={`w-full h-12 bg-white border-2 ${
                          errors[`m${index}_year`] ? 'border-[#FF2E93]' : 'border-[#111116]'
                        } rounded-xl px-3.5 text-base font-semibold text-[#111116] focus:outline-none focus:ring-2 focus:ring-[#FFE500]`}
                      >
                        <option value="">Select Year...</option>
                        {YEAR_OPTIONS.map(y => (
                          <option key={y} value={y}>
                            {y === 'Final-year passed out' || y === 'Not applicable' ? y : `${y} Year`}
                          </option>
                        ))}
                      </select>
                      {errors[`m${index}_year`] && (
                        <span className="text-[11px] font-bold text-[#FF2E93] mt-1 block">
                          {errors[`m${index}_year`]}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#F4F4F6] border-2 border-[#111116]/15 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[#FF2E93]" />
                      <span className="font-bold text-[#111116]">
                        Inherited Academics: {resolvedProfile.department ? `${resolvedProfile.level} · ${resolvedProfile.department} · ${resolvedProfile.degree || ''} (${resolvedProfile.yearOfStudy || ''} Year)` : '(Leader degree & department not selected yet)'}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#6B6B78] uppercase font-bold">LOCKED TO LEADER</span>
                  </div>
                )}

                {/* Roll No / Register No (Optional) */}
                <div>
                  <label className="block font-mono text-[11px] font-bold text-[#6B6B78] uppercase mb-1">
                    College Register / Roll Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={member.roll_no || ''}
                    onChange={(e) => updateField('roll_no', e.target.value)}
                    placeholder="e.g. 714021106042"
                    className="w-full h-12 bg-white border-2 border-[#111116]/40 rounded-xl px-3 text-base font-mono text-[#111116] focus:outline-none focus:border-[#111116]"
                  />
                </div>

              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
});

export default MemberCard;
