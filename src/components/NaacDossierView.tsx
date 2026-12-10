import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ACADEMIC_YEARS,
  MenteeProfile,
  MentoringSession,
  MentorProfile,
} from '../types/mentoring';
import { computeNaacSummary, downloadNaacRegisterCsv } from '../utils/naacExport';

interface NaacDossierViewProps {
  mentees: MenteeProfile[];
  mentors: MentorProfile[];
  sessionsByMentee: Record<string, MentoringSession[]>;
}

export const NaacDossierView: React.FC<NaacDossierViewProps> = ({
  mentees,
  mentors,
  sessionsByMentee,
}) => {
  const [academicYear, setAcademicYear] = useState<string>('All');

  const filteredMentees = useMemo(() => {
    if (academicYear === 'All') return mentees;
    return mentees.filter((m) => m.academicYear === academicYear);
  }, [mentees, academicYear]);

  const summary = useMemo(
    () => computeNaacSummary(filteredMentees, mentors),
    [filteredMentees, mentors],
  );

  return (
    <div className="space-y-6 print-container">
      {/* Action Bar (hidden during print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-600">SSR Academic Year:</span>
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Recorded Years</option>
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => downloadNaacRegisterCsv(filteredMentees, sessionsByMentee, academicYear)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV Register</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print NAAC Dossier</span>
          </button>
        </div>
      </div>

      {/* Printable Official NAAC Criterion 2.3.3 Document */}
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-8 print-container">
        <div className="border-b border-slate-300 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#8b1e24] mb-1">
              INTERNAL QUALITY ASSURANCE CELL (IQAC) · ITM UNIVERSITY RAIPUR
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              NAAC Criterion 2.3.3 — Mentor-Mentee Compliance Dossier
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Uparwara, Atal Nagar, Nava Raipur, Chhattisgarh · Metric 2.3.3 &amp; 2.2.1 Evidence
              Register ({academicYear === 'All' ? 'Cumulative' : `AY ${academicYear}`})
            </p>
          </div>
          <div className="text-right text-xs font-mono text-slate-500">
            <div>Generated: {new Date().toISOString().slice(0, 10)}</div>
            <div>Ratio: {summary.ratioValue}</div>
          </div>
        </div>

        {/* Summary Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Mentor : Mentee Ratio</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.ratioValue}
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Total Mentees / Mentors</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.totalMentees} / {summary.totalMentors}
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Slow / Advanced Support</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.slowCount} / {summary.advancedCount}
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Sessions Documented</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.totalSessions}
            </div>
          </div>
        </div>

        {/* School-wise Ratio Table */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            01. School-Wise Mentor-to-Mentee Ratio &amp; Differential Learning Summary
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Academic School</th>
                  <th className="py-2.5 px-3 text-right">Mentors</th>
                  <th className="py-2.5 px-3 text-right">Mentees</th>
                  <th className="py-2.5 px-3 text-right">Ratio</th>
                  <th className="py-2.5 px-3 text-right">Slow</th>
                  <th className="py-2.5 px-3 text-right">Balanced</th>
                  <th className="py-2.5 px-3 text-right">Advanced</th>
                  <th className="py-2.5 px-3 text-right">Sessions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.schoolBreakdown.map((row) => (
                  <tr key={row.school}>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{row.school}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.mentorCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.menteeCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {row.ratioDisplay}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.slowLearners}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.balancedLearners}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.advancedLearners}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.totalSessions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Official Mentee Register */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            02. Mentee Cohort &amp; Intervention Evidence Register
          </h3>
          {filteredMentees.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No mentee records available for this academic year.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Enrollment No.</th>
                    <th className="py-2.5 px-3">Mentee Name</th>
                    <th className="py-2.5 px-3">Program</th>
                    <th className="py-2.5 px-3">Mentor</th>
                    <th className="py-2.5 px-3 text-right">Att %</th>
                    <th className="py-2.5 px-3 text-right">CGPA</th>
                    <th className="py-2.5 px-3">Learner Tier</th>
                    <th className="py-2.5 px-3 text-right">Sessions</th>
                    <th className="py-2.5 px-3">Latest Action Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredMentees.map((m) => {
                    const latest = (sessionsByMentee[m.id] || [])[0];
                    return (
                      <tr key={m.id} className="align-top">
                        <td className="py-2 px-3 font-mono whitespace-nowrap">{m.enrollmentNo}</td>
                        <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {m.name}
                        </td>
                        <td className="py-2 px-3 text-slate-700">{m.program}</td>
                        <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                          {m.mentorName}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {m.attendancePct.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {m.cgpa.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">{m.learnerCategory}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {m.sessionsCount}
                        </td>
                        <td className="py-2 px-3 text-slate-600 max-w-[260px]">
                          {latest?.actionPlan || 'Pending initial session'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sign-off Block for NAAC Print */}
        <div className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-slate-600">
          <div>
            <div className="h-8 border-b border-slate-300 mb-2" />
            <div className="font-semibold text-slate-800">Faculty Mentor Signature</div>
            <div>ITM University Raipur</div>
          </div>
          <div>
            <div className="h-8 border-b border-slate-300 mb-2" />
            <div className="font-semibold text-slate-800">Head of Department / Dean</div>
            <div>Academic Verification</div>
          </div>
          <div>
            <div className="h-8 border-b border-slate-300 mb-2" />
            <div className="font-semibold text-slate-800">Director, IQAC</div>
            <div>NAAC Criterion 2.3.3 Seal</div>
          </div>
        </div>
      </div>
    </div>
  );
};
