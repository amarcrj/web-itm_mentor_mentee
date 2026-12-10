import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  PhoneCall,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  LEARNER_CATEGORIES,
  LearnerCategory,
  MenteeProfile,
  MentoringSession,
  PARENT_CHANNELS,
  ParentChannel,
  ParentOutreachLog,
  RISK_LEVELS,
  RiskLevel,
  SESSION_CATEGORIES,
  SESSION_MODES,
  SessionCategory,
  SessionMode,
  UserAccount,
} from '../types/mentoring';
import {
  createMentoringSession,
  createParentOutreachLog,
  deleteMenteeRecord,
  listMenteeSessions,
  listParentOutreachLogs,
  updateMenteeRecord,
  updateMentoringSessionStatus,
} from '../services/mentoringService';

interface MenteeDossierDrawerProps {
  mentee: MenteeProfile;
  account: UserAccount;
  isAdmin: boolean;
  onClose: () => void;
  onRefreshCohort: () => Promise<void>;
}

export const MenteeDossierDrawer: React.FC<MenteeDossierDrawerProps> = ({
  mentee,
  account,
  isAdmin,
  onClose,
  onRefreshCohort,
}) => {
  const [activeTab, setActiveTab] = useState<'sessions' | 'parent' | 'academic'>('sessions');
  const [sessions, setSessions] = useState<MentoringSession[]>([]);
  const [parentLogs, setParentLogs] = useState<ParentOutreachLog[]>([]);
  const [loadingSub, setLoadingSub] = useState(true);

  const canManage =
    isAdmin || mentee.mentorUid === account.uid || mentee.ownerUid === account.uid;
  const isLinkedStudent =
    mentee.studentUid !== '' && mentee.studentUid === account.uid;

  // New session form state
  const [showNewSession, setShowNewSession] = useState(false);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [sessionMode, setSessionMode] = useState<SessionMode>('In-Person Cabin');
  const [sessionCategory, setSessionCategory] = useState<SessionCategory>('Academic & Attendance');
  const [discussionSummary, setDiscussionSummary] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submittingSession, setSubmittingSession] = useState(false);

  // Student acknowledgement state
  const [ackTargetId, setAckTargetId] = useState<string | null>(null);
  const [ackNote, setAckNote] = useState('');

  // Parent outreach form state
  const [showNewParentLog, setShowNewParentLog] = useState(false);
  const [contactChannel, setContactChannel] = useState<ParentChannel>('Phone Call');
  const [contactDate, setContactDate] = useState(new Date().toISOString().slice(0, 10));
  const [parentReason, setParentReason] = useState('');
  const [parentOutcome, setParentOutcome] = useState('');
  const [submittingParent, setSubmittingParent] = useState(false);

  // Academic update form state
  const [attendancePct, setAttendancePct] = useState(mentee.attendancePct);
  const [cgpa, setCgpa] = useState(mentee.cgpa);
  const [backlogs, setBacklogs] = useState(mentee.backlogs);
  const [learnerCategory, setLearnerCategory] = useState<LearnerCategory>(mentee.learnerCategory);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(mentee.riskLevel);
  const [academicYear, setAcademicYear] = useState(mentee.academicYear);
  const [studentUid, setStudentUid] = useState(mentee.studentUid);
  const [savingAcademic, setSavingAcademic] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSubcollections = async () => {
    setLoadingSub(true);
    try {
      const sessList = await listMenteeSessions(mentee.id);
      setSessions(sessList);
      if (canManage) {
        const pLogs = await listParentOutreachLogs(mentee.id);
        setParentLogs(pLogs);
      }
    } finally {
      setLoadingSub(false);
    }
  };

  useEffect(() => {
    loadSubcollections();
    setAttendancePct(mentee.attendancePct);
    setCgpa(mentee.cgpa);
    setBacklogs(mentee.backlogs);
    setLearnerCategory(mentee.learnerCategory);
    setRiskLevel(mentee.riskLevel);
    setAcademicYear(mentee.academicYear);
    setStudentUid(mentee.studentUid);
  }, [mentee.id]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (discussionSummary.trim().length < 5 || actionPlan.trim().length < 5) {
      setFeedback('Please enter at least 5 characters for both discussion summary and action plan.');
      return;
    }
    setSubmittingSession(true);
    setFeedback(null);
    try {
      await createMentoringSession({
        mentee,
        mentorUid: mentee.mentorUid,
        mentorName: mentee.mentorName,
        sessionDate,
        academicYear: mentee.academicYear,
        mode: sessionMode,
        category: sessionCategory,
        discussionSummary: discussionSummary.trim(),
        actionPlan: actionPlan.trim(),
        followUpDate,
        status: 'Open',
      });
      setDiscussionSummary('');
      setActionPlan('');
      setFollowUpDate('');
      setShowNewSession(false);
      await loadSubcollections();
      await onRefreshCohort();
      setFeedback('Mentoring session recorded and synced to NAAC register.');
    } finally {
      setSubmittingSession(false);
    }
  };

  const handleMarkCompleted = async (sessionId: string) => {
    await updateMentoringSessionStatus(mentee.id, sessionId, 'Completed');
    await loadSubcollections();
  };

  const handleStudentAck = async (sessionId: string) => {
    await updateMentoringSessionStatus(
      mentee.id,
      sessionId,
      'Acknowledged',
      ackNote.trim() || 'Action plan reviewed and acknowledged by mentee.',
    );
    setAckTargetId(null);
    setAckNote('');
    await loadSubcollections();
  };

  const handleCreateParentLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parentReason.trim().length < 4 || parentOutcome.trim().length < 4) {
      setFeedback('Please enter valid outreach reason and outcome.');
      return;
    }
    setSubmittingParent(true);
    setFeedback(null);
    try {
      await createParentOutreachLog({
        menteeId: mentee.id,
        mentorUid: mentee.mentorUid,
        guardianName: mentee.guardianName,
        contactChannel,
        reason: parentReason.trim(),
        outcome: parentOutcome.trim(),
        contactDate,
      });
      setParentReason('');
      setParentOutcome('');
      setShowNewParentLog(false);
      await loadSubcollections();
      setFeedback('Parent outreach record saved.');
    } finally {
      setSubmittingParent(false);
    }
  };

  const handleSaveAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAcademic(true);
    setFeedback(null);
    try {
      await updateMenteeRecord(mentee.id, {
        attendancePct,
        cgpa,
        backlogs,
        learnerCategory,
        riskLevel,
        academicYear,
        studentUid: studentUid.trim(),
      });
      await onRefreshCohort();
      setFeedback('Academic baseline & learner classification updated.');
    } finally {
      setSavingAcademic(false);
    }
  };

  const handleDeleteMentee = async () => {
    await deleteMenteeRecord(mentee.id);
    await onRefreshCohort();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="w-full max-w-3xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700">{mentee.enrollmentNo}</span>
              <span aria-hidden="true">·</span>
              <span>{mentee.program}</span>
              <span aria-hidden="true">·</span>
              <span>Semester {mentee.semester}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{mentee.name}</h2>
            <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-3">
              <span>Mentor: {mentee.mentorName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Att: {mentee.attendancePct}%</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">CGPA: {mentee.cgpa.toFixed(2)}</span>
              <span aria-hidden="true">·</span>
              <span>{mentee.learnerCategory}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mentee dossier"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="px-6 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'sessions'
                ? 'bg-white text-slate-900 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mentoring Sessions ({sessions.length})
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveTab('parent')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'parent'
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Parent Outreach ({parentLogs.length})
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveTab('academic')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'academic'
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Academic &amp; Learner Tier
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center justify-between gap-2">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-emerald-700 hover:text-emerald-900 font-medium"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    NAAC Criterion 2.3.3 Counseling Record
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chronological mentor-mentee meetings and action plans
                  </p>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowNewSession((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showNewSession ? 'Cancel' : 'Log Session'}</span>
                  </button>
                )}
              </div>

              {showNewSession && canManage && (
                <form
                  onSubmit={handleCreateSession}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Session Date
                      </label>
                      <input
                        type="date"
                        value={sessionDate}
                        onChange={(e) => setSessionDate(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                      <select
                        value={sessionMode}
                        onChange={(e) => setSessionMode(e.target.value as SessionMode)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {SESSION_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        NAAC Focus Area
                      </label>
                      <select
                        value={sessionCategory}
                        onChange={(e) => setSessionCategory(e.target.value as SessionCategory)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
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
                      value={discussionSummary}
                      onChange={(e) => setDiscussionSummary(e.target.value)}
                      required
                      maxLength={1200}
                      placeholder="Document attendance review, academic barriers, or placement guidance..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Agreed Action Plan / Remedial Steps
                      </label>
                      <input
                        type="text"
                        value={actionPlan}
                        onChange={(e) => setActionPlan(e.target.value)}
                        required
                        maxLength={800}
                        placeholder="e.g., Attend Tue/Thu remedial clinic and submit weekly lab logs"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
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
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submittingSession}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
                    >
                      {submittingSession ? 'Saving...' : 'Save Session Record'}
                    </button>
                  </div>
                </form>
              )}

              {loadingSub ? (
                <div className="space-y-3">
                  <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                  <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                  No mentoring sessions logged yet for {mentee.name}.
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((s) => (
                    <div key={s.id} className="border border-slate-200 rounded-xl p-4 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-800">
                            {s.sessionDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{s.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{s.category}</span>
                        </div>
                        <span
                          className={`text-xs font-medium inline-flex items-center gap-1 ${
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

                      <p className="text-sm text-slate-800 leading-relaxed mb-2">
                        {s.discussionSummary}
                      </p>
                      <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <span className="font-semibold text-slate-800">Action Plan: </span>
                        {s.actionPlan}
                        {s.followUpDate && (
                          <span className="ml-2 font-mono text-slate-500">
                            (Follow-up: {s.followUpDate})
                          </span>
                        )}
                      </div>

                      {s.menteeAckNote && (
                        <div className="mt-2 text-xs text-sky-800">
                          <span className="font-medium">Mentee Note:</span> {s.menteeAckNote}
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        {isLinkedStudent && s.status === 'Open' && (
                          <>
                            {ackTargetId === s.id ? (
                              <div className="flex items-center gap-2 w-full">
                                <input
                                  type="text"
                                  value={ackNote}
                                  onChange={(e) => setAckNote(e.target.value)}
                                  placeholder="Optional acknowledgement note..."
                                  className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-md"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleStudentAck(s.id)}
                                  className="px-3 py-1 text-xs font-medium text-white bg-[#8b1e24] rounded-md whitespace-nowrap shrink-0"
                                >
                                  Confirm Ack
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setAckTargetId(s.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                Acknowledge Plan
                              </button>
                            )}
                          </>
                        )}

                        {canManage && s.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleMarkCompleted(s.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'parent' && canManage && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Guardian &amp; Parent Communication Register
                  </h3>
                  <p className="text-xs text-slate-500">
                    Primary Guardian: {mentee.guardianName} ({mentee.guardianRelation}) ·{' '}
                    {mentee.guardianContactRef}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewParentLog((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{showNewParentLog ? 'Cancel' : 'Log Outreach'}</span>
                </button>
              </div>

              {showNewParentLog && (
                <form
                  onSubmit={handleCreateParentLog}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Contact Date
                      </label>
                      <input
                        type="date"
                        value={contactDate}
                        onChange={(e) => setContactDate(e.target.value)}
                        required
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Channel
                      </label>
                      <select
                        value={contactChannel}
                        onChange={(e) => setContactChannel(e.target.value as ParentChannel)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {PARENT_CHANNELS.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Reason for Parent Notification
                    </label>
                    <input
                      type="text"
                      value={parentReason}
                      onChange={(e) => setParentReason(e.target.value)}
                      required
                      maxLength={400}
                      placeholder="e.g., Attendance below 75% threshold or semester backlog notice"
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Guardian Response &amp; Outcome
                    </label>
                    <textarea
                      rows={2}
                      value={parentOutcome}
                      onChange={(e) => setParentOutcome(e.target.value)}
                      required
                      maxLength={600}
                      placeholder="Summary of parent discussion and agreed support measures..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submittingParent}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
                    >
                      {submittingParent ? 'Saving...' : 'Save Parent Outreach'}
                    </button>
                  </div>
                </form>
              )}

              {parentLogs.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                  No parent outreach communications logged for {mentee.name}.
                </div>
              ) : (
                <div className="space-y-3">
                  {parentLogs.map((log) => (
                    <div key={log.id} className="border border-slate-200 rounded-xl p-4 bg-white">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                        <span className="font-mono font-semibold text-slate-800">
                          {log.contactDate}
                        </span>
                        <span>
                          {log.contactChannel} · {log.guardianName}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900 mb-1">{log.reason}</div>
                      <p className="text-xs text-slate-600 leading-relaxed">{log.outcome}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'academic' && canManage && (
            <form onSubmit={handleSaveAcademic} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Attendance (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={attendancePct}
                    onChange={(e) => setAttendancePct(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Current CGPA
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    value={cgpa}
                    onChange={(e) => setCgpa(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Active Backlogs
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={backlogs}
                    onChange={(e) => setBacklogs(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Learner Tier (NAAC 2.2.1)
                  </label>
                  <select
                    value={learnerCategory}
                    onChange={(e) => setLearnerCategory(e.target.value as LearnerCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {LEARNER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Intervention Risk Status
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
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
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
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Linked Student Google UID (Optional — grants student read &amp; acknowledgement access)
                </label>
                <input
                  type="text"
                  value={studentUid}
                  onChange={(e) => setStudentUid(e.target.value)}
                  maxLength={128}
                  placeholder="Paste student's Firebase UID from their Student Portal profile"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Mentee
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Confirm deletion?
                    </span>
                    <button
                      type="button"
                      onClick={handleDeleteMentee}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-lg"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1.5 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingAcademic}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
                >
                  {savingAcademic ? 'Updating...' : 'Save Academic Baseline'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
