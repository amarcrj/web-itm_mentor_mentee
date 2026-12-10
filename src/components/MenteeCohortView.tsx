import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Search, X } from 'lucide-react';
import {
  ACADEMIC_YEARS,
  ITM_PROGRAMS_BY_SCHOOL,
  ITM_SCHOOLS,
  LEARNER_CATEGORIES,
  LearnerCategory,
  MenteeProfile,
  RISK_LEVELS,
  RiskLevel,
  UserAccount,
} from '../types/mentoring';
import { createMenteeRecord } from '../services/mentoringService';

interface MenteeCohortViewProps {
  account: UserAccount;
  mentees: MenteeProfile[];
  onSelectMentee: (mentee: MenteeProfile) => void;
  onRefreshCohort: () => Promise<void>;
  openAddModalTrigger: boolean;
  onCloseAddModal: () => void;
  onOpenAddModal: () => void;
}

export const MenteeCohortView: React.FC<MenteeCohortViewProps> = ({
  account,
  mentees,
  onSelectMentee,
  onRefreshCohort,
  openAddModalTrigger,
  onCloseAddModal,
  onOpenAddModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [schoolFilter, setSchoolFilter] = useState<string>('All');
  const [learnerFilter, setLearnerFilter] = useState<'All' | LearnerCategory>('All');

  // Add Mentee Form State
  const [name, setName] = useState('');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [school, setSchool] = useState<string>(account.school || ITM_SCHOOLS[0]);
  const [program, setProgram] = useState<string>(
    ITM_PROGRAMS_BY_SCHOOL[account.school || ITM_SCHOOLS[0]]?.[0] ||
      'B.Tech Computer Science & Engineering',
  );
  const [semester, setSemester] = useState(3);
  const [academicYear, setAcademicYear] = useState('2026-27');
  const [attendancePct, setAttendancePct] = useState(82);
  const [cgpa, setCgpa] = useState(7.5);
  const [backlogs, setBacklogs] = useState(0);
  const [learnerCategory, setLearnerCategory] = useState<LearnerCategory>('Balanced Learner');
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('Nominal');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Father');
  const [guardianContactRef, setGuardianContactRef] = useState('Raipur · Verified Register');
  const [saving, setSaving] = useState(false);

  const isMentorOrCoord = account.role === 'mentor' || account.role === 'coordinator';

  const filteredMentees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mentees.filter((m) => {
      if (riskFilter !== 'All' && m.riskLevel !== riskFilter) return false;
      if (schoolFilter !== 'All' && m.school !== schoolFilter) return false;
      if (learnerFilter !== 'All' && m.learnerCategory !== learnerFilter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.enrollmentNo.toLowerCase().includes(q) &&
        !m.program.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [mentees, searchQuery, riskFilter, schoolFilter, learnerFilter]);

  const handleSchoolChange = (nextSchool: string) => {
    setSchool(nextSchool);
    const progs = ITM_PROGRAMS_BY_SCHOOL[nextSchool];
    if (progs && progs.length > 0) {
      setProgram(progs[0]);
    }
  };

  const handleCreateMentee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createMenteeRecord({
        ownerUid: account.uid,
        mentorUid: account.uid,
        mentorName: account.name,
        enrollmentNo,
        name,
        school,
        program,
        semester,
        academicYear,
        attendancePct,
        cgpa,
        backlogs,
        learnerCategory,
        riskLevel,
        guardianName,
        guardianRelation,
        guardianContactRef,
      });
      setName('');
      setEnrollmentNo('');
      setGuardianName('');
      onCloseAddModal();
      await onRefreshCohort();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search enrollment no., name, program..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
            />
          </div>

          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white max-w-[230px]"
          >
            <option value="All">All ITM Schools</option>
            {ITM_SCHOOLS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={learnerFilter}
            onChange={(e) => setLearnerFilter(e.target.value as 'All' | LearnerCategory)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Learner Tiers</option>
            {LEARNER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', ...RISK_LEVELS] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setRiskFilter(status)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  riskFilter === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {isMentorOrCoord && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Mentee</span>
            </button>
          )}
        </div>
      </div>

      {/* High-Density Mentee Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredMentees.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 mb-3">
              {mentees.length === 0
                ? 'No mentees assigned in this cohort yet.'
                : 'No mentees match the active filters.'}
            </p>
            {isMentorOrCoord && mentees.length === 0 && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Mentee Record
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Enrollment No.</th>
                  <th className="py-3 px-4">Mentee &amp; Program</th>
                  <th className="py-3 px-3 text-right">Sem</th>
                  <th className="py-3 px-3 text-right">Attendance</th>
                  <th className="py-3 px-3 text-right">CGPA</th>
                  <th className="py-3 px-4">Learner Tier</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-3 text-right">Sessions</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMentees.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => onSelectMentee(m)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {m.enrollmentNo}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[260px]">
                        {m.program} · {m.mentorName}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                      {m.semester}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums text-xs font-medium ${
                        m.attendancePct < 75 ? 'text-red-700' : 'text-slate-800'
                      }`}
                    >
                      {m.attendancePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-800">
                      {m.cgpa.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {m.learnerCategory}
                    </td>
                    <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          m.riskLevel === 'Intervention'
                            ? 'text-red-700'
                            : m.riskLevel === 'Watchlist'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {m.riskLevel === 'Nominal' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        {m.riskLevel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                      {m.sessionsCount}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMentee(m);
                        }}
                        className="text-xs font-medium text-[#8b1e24] hover:underline whitespace-nowrap"
                      >
                        Open Dossier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Mentee Modal */}
      {openAddModalTrigger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Register Mentee to ITM Raipur Cohort
                </h2>
                <p className="text-xs text-slate-500">
                  NAAC Criterion 2.3.3 Student Baseline Record
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseAddModal}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMentee} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Student Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="e.g., Aarav Deshmukh"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Enrollment Number
                  </label>
                  <input
                    type="text"
                    value={enrollmentNo}
                    onChange={(e) => setEnrollmentNo(e.target.value)}
                    required
                    maxLength={40}
                    placeholder="e.g., ITMR2025BTCS042"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">School</label>
                  <select
                    value={school}
                    onChange={(e) => handleSchoolChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ITM_SCHOOLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Program</label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {(ITM_PROGRAMS_BY_SCHOOL[school] || []).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  >
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Attendance %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={attendancePct}
                    onChange={(e) => setAttendancePct(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    value={cgpa}
                    onChange={(e) => setCgpa(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Active Backlogs
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={backlogs}
                    onChange={(e) => setBacklogs(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Learner Tier (NAAC 2.2.1)
                  </label>
                  <select
                    value={learnerCategory}
                    onChange={(e) => setLearnerCategory(e.target.value as LearnerCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {LEARNER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Risk Status
                  </label>
                  <select
                    value={riskLevel}
                    onChange={(e) => setRiskLevel(e.target.value as RiskLevel)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {RISK_LEVELS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-200 pt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="Guardian Full Name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Relation</label>
                  <input
                    type="text"
                    value={guardianRelation}
                    onChange={(e) => setGuardianRelation(e.target.value)}
                    required
                    maxLength={40}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Guardian Contact Reference
                  </label>
                  <input
                    type="text"
                    value={guardianContactRef}
                    onChange={(e) => setGuardianContactRef(e.target.value)}
                    required
                    maxLength={80}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={onCloseAddModal}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
                >
                  {saving ? 'Saving...' : 'Save Mentee Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
