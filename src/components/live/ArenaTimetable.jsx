import React from 'react';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { eventConfig } from '../../config/eventConfig';
import { resolveApprovedTimetable } from '../../lib/arenaClock';

/**
 * Approved Arena Timetable rendering strictly from eventConfig.finaleSchedule
 * (or optional passed schedule prop). Displays completed, current, and upcoming milestones
 * with zero invented timings and an extensible empty state when unconfigured.
 */
export default function ArenaTimetable({
  schedule = eventConfig?.finaleSchedule || [],
  clockStatus = 'STOPPED',
  progressPct = 0
}) {
  const rows = resolveApprovedTimetable(schedule, clockStatus, progressPct);

  return (
    <section
      aria-label="Official Arena Timetable"
      className="bg-white rounded-3xl border-3 border-[#111116] shadow-[6px_6px_0px_0px_#111116] p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-[#111116]/10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#111116] text-[#FFE500] flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#111116]">
              Official 24H Arena Milestones
            </h2>
            <p className="font-mono text-[11px] text-[#6B6B78] font-bold">
              Published program phases from approved VELTRAXX 2.0 schedule.
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-[#F4F4F6] border border-[#111116]/25 text-[#111116]">
          DEC 15-16 · SIET COIMBATORE
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#111116]/25 bg-[#FBFBFB] p-8 text-center font-mono text-xs text-[#6B6B78] font-bold">
          Official milestone schedule updates will appear here once published by the organizing committee.
        </div>
      ) : (
        <ol className="space-y-3">
          {rows.map((item) => {
            const isCompleted = item.phaseState === 'completed';
            const isCurrent = item.phaseState === 'current';

            return (
              <li
                key={`${item.time}-${item.index}`}
                className={`rounded-2xl border-2 p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-[#FFE500]/22 border-[#111116] shadow-[3px_3px_0px_0px_#111116]'
                    : isCompleted
                      ? 'bg-[#F4F4F6]/80 border-[#111116]/20 opacity-80'
                      : 'bg-[#FBFBFB] border-[#111116]/30'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-black">
                    <span className="px-2 py-0.5 rounded bg-[#111116] text-white">
                      {item.time}
                    </span>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded bg-white border border-[#111116] text-[#111116]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-black text-[#111116]">
                    {item.title}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-1.5 font-mono text-[11px] font-black uppercase">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#B6FF00] text-[#111116] border border-[#111116]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </span>
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFE500] text-[#111116] border-2 border-[#111116]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Current</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#6B6B78] border border-[#111116]/25">
                      <span>Upcoming</span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
