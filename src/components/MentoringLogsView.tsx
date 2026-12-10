import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Plus, X } from 'lucide-react';
import {
  ACADEMIC_YEARS,
  MenteeProfile,
  MentoringSession,
  SESSION_CATEGORIES,
  SESSION_MODES,
  SessionCategory,
  SessionMode,
  SessionStatus,
  UserAccount,
} from '../types/mentoring';
import {
  createMentoringSession,
  updateMentoringSessionStatus,
} from '../services/mentoringService';

interface MentoringLogsViewProps {
  account: UserAccount;
  mentees: MenteeProfile[];
  sessionsByMentee: Record<string, MentoringSession[]>;
  loadingLogs: boolean;
  onRefreshAll: () => Promise<void>;
  onSelectMentee: (mentee: MenteeProfile) => void;
}

export const MentoringLogsView: React.FC<MentoringLogsViewProps> = ({
  account,
  mentees,
  sessionsByMentee,
  loadingLogs,
  onRefreshAll,
  onSelectMentee,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | SessionStatus>('All');
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [showLogModal, setShowLogModal] = useState(false);

  const [selectedMenteeId, setSelectedMenteeId] = useState(mentees[0]?.id || '');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState<SessionMode>('In-Person Cabin');
  const [category, setCategory] = useState<SessionCategory>('Academic & Attendance');
  const [summary, setSummary] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isMentorOrCoord = account.role === 'mentor' || account.role === 'coordinator';

  const allSessions = useMemo(() => {
    const merged: MentoringSession[] = [];
    for (const list of Object.values(sessionsByMentee)) {
      merged.push(...list);
    }
    return merged
      .filter((s) => {
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (yearFilter !== 'All' && s.academicYear !== yearFilter) return false;
        return true;
      })
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
  }, [sessionsByMentee, statusFilter, yearFilter]);

  const handleOpenModal = () => {
    if (!selectedMenteeId && mentees[0]) {
      setSelectedMenteeId(mentees[0].id);
    }
    setShowLogModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMentee = mentees.find((m) => m.id === selectedMenteeId);
    if (!targetMentee) return;
    setSubmitting(true);
    try {
      await createMentoringSession({
        mentee: targetMentee,
        mentorUid: targetMentee.mentorUid,
        mentorName: targetMentee.mentorName,
        sessionDate,
        academicYear: targetMentee.academicYear,
        mode,
        category,
        discussionSummary: summary,
        actionPlan,
        followUpDate,
        status: 'Open',
      });
      setSummary('');
      setActionPlan('');
      setFollowUpDate('');
      setShowLogModal(false);
      await onRefreshAll();
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (sess: MentoringSession) => {
    await updateMentoringSessionStatus(sess.menteeId, sess.id, 'Completed');
    await onRefreshAll();
  };

  const handleAcknowledge = async (sess: MentoringSession) => {
    await updateMentoringSessionStatus(
      sess.menteeId,
      sess.id,
      'Acknowledged',
      'Reviewed action plan in Student Mentee portal.',
    );
    await onRefreshAll();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', 'Open', 'Acknowledged', 'Completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Academic Years</option>
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>
                AY {y}
              </option>
            ))}
          </select>
        </div>

        {isMentorOrCoord && mentees.length > 0 && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Mentoring Session</span>
          </button>
        )}
      </div>

      {/* Session Feed */}
      {loadingLogs ? (
        <div className="space-y-3">
          <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : allSessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <ClipboardList className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-600">
            No mentoring sessions found matching the selected filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {allSessions.map((s) => {
            const parentMentee = mentees.find((m) => m.id === s.menteeId);
            const isLinkedStudent =
              parentMentee && parentMentee.studentUid === account.uid;

            return (
              <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => parentMentee && onSelectMentee(parentMentee)}
                        className="text-sm font-semibold text-slate-900 hover:text-[#8b1e24] hover:underline"
                      >
                        {s.menteeName}
                      </button>
                      <span className="text-xs font-mono text-slate-500">{s.enrollmentNo}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-xs text-slate-600">{s.category}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono">{s.sessionDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.mode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Mentor: {s.mentorName}</span>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                      s.status === 'Completed'
                        ? 'text-emerald-700'
                        : s.status === 'Acknowledged'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {s.status}
                  </span>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed mb-3">{s.discussionSummary}</p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Action Plan: </span>
                    {s.actionPlan}
                    {s.followUpDate && (
                      <span className="ml-2 font-mono text-slate-500">
                        (Follow-up {s.followUpDate})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isLinkedStudent && s.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(s)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#8b1e24] rounded-lg whitespace-nowrap shrink-0"
                      >
                        Acknowledge
                      </button>
                    )}
                    {isMentorOrCoord && s.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => handleComplete(s)}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal to Log Session */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Log NAAC Criterion 2.3.3 Mentoring Session
              </h2>
              <button
                type="button"
                onClick={() => setShowLogModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mentee</label>
                <select
                  value={selectedMenteeId}
                  onChange={(e) => setSelectedMenteeId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {mentees.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.enrollmentNo}) · {m.program}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as SessionMode)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {SESSION_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SessionCategory)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {SESSION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Discussion Summary
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  required
                  minLength={5}
                  maxLength={1200}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Agreed Action Plan
                  </label>
                  <input
                    type="text"
                    value={actionPlan}
                    onChange={(e) => setActionPlan(e.target.value)}
                    required
                    minLength={5}
                    maxLength={800}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Follow-Up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg"
                >
                  {submitting ? 'Saving...' : 'Save Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
