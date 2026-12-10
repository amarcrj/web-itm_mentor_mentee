import React from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  Database,
  Plus,
  UserCheck,
} from 'lucide-react';
import {
  MenteeProfile,
  MentorProfile,
  SessionRequest,
  UserAccount,
} from '../types/mentoring';
import { computeNaacSummary } from '../utils/naacExport';

interface OverviewDashboardProps {
  account: UserAccount;
  mentees: MenteeProfile[];
  mentors: MentorProfile[];
  requests: SessionRequest[];
  canSeedSample: boolean;
  seeding: boolean;
  onSeedSample: () => Promise<void>;
  onOpenAddMentee: () => void;
  onSelectMentee: (mentee: MenteeProfile) => void;
  onNavigate: (tab: string) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  account,
  mentees,
  mentors,
  requests,
  canSeedSample,
  seeding,
  onSeedSample,
  onOpenAddMentee,
  onSelectMentee,
  onNavigate,
}) => {
  const summary = computeNaacSummary(mentees, mentors);
  const pendingRequests = requests.filter((r) => r.status === 'Pending');
  const attentionMentees = mentees
    .filter((m) => m.riskLevel !== 'Nominal' || m.attendancePct < 75)
    .sort((a, b) => a.attendancePct - b.attendancePct)
    .slice(0, 6);

  const isMentorOrCoord = account.role === 'mentor' || account.role === 'coordinator';

  return (
    <div className="space-y-6">
      {/* Empty Cohort Onboarding Banner (Explicit user-triggered demo seeding) */}
      {isMentorOrCoord && mentees.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Initialize Your ITM University Raipur Mentoring Cohort
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Add individual mentees manually or populate a sample 8-student cohort across ITM
              University Raipur schools (SoER, SoCMR, SoL, SoHTM, SoLAS) with NAAC 2.3.3 sessions
              and parent outreach logs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {canSeedSample && (
              <button
                type="button"
                onClick={onSeedSample}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Database className="w-4 h-4 text-[#8b1e24]" />
                <span>{seeding ? 'Loading Sample Cohort...' : 'Load Sample ITM Cohort'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddMentee}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Mentee</span>
            </button>
          </div>
        </div>
      )}

      {/* 4-Column NAAC KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">NAAC 2.3.3 Mentor : Mentee Ratio</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {summary.ratioValue}
          </div>
          <div className="text-xs text-slate-600 mt-1.5">
            {summary.totalMentors} active mentor(s) · Target &le; 1 : 20
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Enrolled Cohort Mentees</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {summary.totalMentees}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            Avg Attendance {summary.avgAttendance}% · Avg CGPA {summary.avgCgpa}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Documented Sessions</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {summary.totalSessions}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            {pendingRequests.length} pending consultation request(s)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Intervention &amp; Watchlist</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {summary.interventionCount + summary.watchlistCount}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            {summary.interventionCount} critical · {summary.watchlistCount} watchlist
          </div>
        </div>
      </div>

      {/* Middle Analytics Grid: NAAC 2.2.1 Differential Learning + School Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* NAAC 2.2.1 Differential Learning Distribution */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Learner Classification (NAAC 2.2.1)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Differential academic support tiers across cohort
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('naac')}
              className="text-xs font-medium text-[#8b1e24] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>NAAC Dossier</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {[
              {
                label: 'Slow Learners (Remedial Support)',
                count: summary.slowCount,
                barClass: 'bg-amber-600',
                textClass: 'text-amber-800',
              },
              {
                label: 'Balanced Learners (Standard Track)',
                count: summary.balancedCount,
                barClass: 'bg-slate-700',
                textClass: 'text-slate-800',
              },
              {
                label: 'Advanced Learners (Honors / Research)',
                count: summary.advancedCount,
                barClass: 'bg-emerald-700',
                textClass: 'text-emerald-800',
              },
            ].map((tier) => {
              const pct =
                summary.totalMentees > 0
                  ? Math.round((tier.count / summary.totalMentees) * 100)
                  : 0;
              return (
                <div key={tier.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{tier.label}</span>
                    <span className={`font-mono tabular-nums font-semibold ${tier.textClass}`}>
                      {tier.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${tier.barClass} rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-200 mt-6 pt-4 text-xs text-slate-600 flex items-center justify-between">
            <span>ITM University Raipur Academic Standard</span>
            <span className="font-mono tabular-nums">Min 75.0% Attendance</span>
          </div>
        </div>

        {/* School-Wise Distribution */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                School-Wise Mentoring Coverage
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active mentees, attendance averages, and sessions per ITM school
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mentees')}
              className="text-xs font-medium text-[#8b1e24] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>All Mentees</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">School</th>
                  <th className="py-2.5 px-3 text-right">Mentees</th>
                  <th className="py-2.5 px-3 text-right">Avg Att.</th>
                  <th className="py-2.5 px-3 text-right">Avg CGPA</th>
                  <th className="py-2.5 pl-3 text-right">Sessions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {summary.schoolBreakdown.map((row) => (
                  <tr key={row.school} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-medium text-slate-800 text-xs sm:text-sm">
                      {row.school}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.menteeCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.menteeCount > 0 ? `${row.avgAttendance}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.menteeCount > 0 ? row.avgCgpa.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-700">
                      {row.totalSessions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Operational Lists: Priority Watchlist + Pending Consultation Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Attendance &amp; Academic Intervention Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mentees below 75% attendance or flagged for remedial counseling
              </p>
            </div>
          </div>

          {attentionMentees.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
              <UserCheck className="w-5 h-5 mx-auto mb-2 text-emerald-600" />
              No mentees currently flagged for attendance or academic intervention.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {attentionMentees.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{m.name}</span>
                      <span className="text-xs font-mono text-slate-500">{m.enrollmentNo}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{m.program}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sem {m.semester}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium inline-flex items-center gap-1 ${
                          m.riskLevel === 'Intervention' ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        {m.riskLevel}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-mono tabular-nums font-semibold text-red-700">
                        {m.attendancePct}% Att.
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500">
                        {m.backlogs} Backlog(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectMentee(m)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Open Dossier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pending Consultation Requests
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Student-requested mentoring appointments
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-medium text-[#8b1e24] hover:underline whitespace-nowrap shrink-0"
            >
              Manage Queue
            </button>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
              <CalendarClock className="w-5 h-5 mx-auto mb-2 text-slate-400" />
              No pending consultation requests right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRequests.slice(0, 5).map((req) => (
                <div key={req.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">{req.studentName}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {req.preferredDate}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{req.topic}</p>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                    <span className="font-mono">{req.enrollmentNo}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 font-medium">{req.urgency}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
