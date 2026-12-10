import React, { useState } from 'react';
import { CalendarPlus, CheckCircle2, Clock, X } from 'lucide-react';
import {
  MentorProfile,
  RequestUrgency,
  SessionRequest,
  UserAccount,
} from '../types/mentoring';
import { createSessionRequest, updateSessionRequest } from '../services/mentoringService';

interface SessionRequestsViewProps {
  account: UserAccount;
  mentors: MentorProfile[];
  requests: SessionRequest[];
  onRefresh: () => Promise<void>;
}

export const SessionRequestsView: React.FC<SessionRequestsViewProps> = ({
  account,
  mentors,
  requests,
  onRefresh,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [selectedMentorUid, setSelectedMentorUid] = useState(mentors[0]?.uid || '');
  const [preferredDate, setPreferredDate] = useState(new Date().toISOString().slice(0, 10));
  const [urgency, setUrgency] = useState<RequestUrgency>('Routine');
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');

  const isMentee = account.role === 'mentee';

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const mentor = mentors.find((m) => m.uid === selectedMentorUid) || mentors[0];
    if (!mentor) return;
    setSubmitting(true);
    try {
      await createSessionRequest({
        studentUid: account.uid,
        studentName: account.name,
        enrollmentNo: account.employeeOrRollId,
        mentorUid: mentor.uid,
        mentorName: mentor.name,
        preferredDate,
        topic: topic.trim(),
        urgency,
      });
      setTopic('');
      setShowModal(false);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSchedule = async (reqId: string) => {
    await updateSessionRequest(reqId, {
      status: 'Scheduled',
      mentorResponse:
        responseText.trim() || 'Confirmed for scheduled cabin mentoring slot.',
    });
    setRespondingId(null);
    setResponseText('');
    await onRefresh();
  };

  const handleComplete = async (reqId: string) => {
    await updateSessionRequest(reqId, {
      status: 'Completed',
    });
    await onRefresh();
  };

  const handleWithdraw = async (reqId: string) => {
    await updateSessionRequest(reqId, {
      status: 'Declined',
    });
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Consultation Appointment Queue
          </h2>
          <p className="text-xs text-slate-500">
            {isMentee
              ? 'Request one-on-one academic, attendance, or career mentoring with ITM faculty'
              : 'Review and schedule incoming consultation requests from assigned mentees'}
          </p>
        </div>

        {(isMentee || mentors.length > 0) && (
          <button
            type="button"
            onClick={() => {
              if (!selectedMentorUid && mentors[0]) {
                setSelectedMentorUid(mentors[0].uid);
              }
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Request Consultation</span>
          </button>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-600">No consultation requests in queue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {req.studentName}
                    </span>
                    <span className="text-xs font-mono text-slate-500">{req.enrollmentNo}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-xs text-slate-600">
                      Requested Mentor: {req.mentorName}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                    <span className="font-mono">Preferred: {req.preferredDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.urgency}</span>
                  </div>
                </div>

                <span
                  className={`text-xs font-medium inline-flex items-center gap-1 ${
                    req.status === 'Completed'
                      ? 'text-emerald-700'
                      : req.status === 'Scheduled'
                        ? 'text-sky-700'
                        : req.status === 'Declined'
                          ? 'text-slate-500'
                          : 'text-amber-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {req.status}
                </span>
              </div>

              <p className="text-sm text-slate-800 mb-3">{req.topic}</p>

              {req.mentorResponse && (
                <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 mb-3">
                  <span className="font-semibold text-slate-900">Mentor Note: </span>
                  {req.mentorResponse}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                {req.mentorUid === account.uid && req.status === 'Pending' && (
                  <>
                    {respondingId === req.id ? (
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <input
                          type="text"
                          value={responseText}
                          onChange={(e) => setResponseText(e.target.value)}
                          placeholder="Cabin number & slot time..."
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => handleSchedule(req.id)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#8b1e24] rounded-lg whitespace-nowrap"
                        >
                          Confirm Slot
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRespondingId(req.id)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap"
                      >
                        Schedule Slot
                      </button>
                    )}
                  </>
                )}

                {req.mentorUid === account.uid && req.status === 'Scheduled' && (
                  <button
                    type="button"
                    onClick={() => handleComplete(req.id)}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap"
                  >
                    Mark Completed
                  </button>
                )}

                {req.studentUid === account.uid && req.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => handleWithdraw(req.id)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg whitespace-nowrap"
                  >
                    Withdraw Request
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Request Mentoring Consultation
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mentors.length === 0 ? (
              <p className="text-sm text-slate-600 py-4">
                No faculty mentors registered in the directory yet.
              </p>
            ) : (
              <form onSubmit={handleCreateRequest} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Faculty Mentor
                  </label>
                  <select
                    value={selectedMentorUid}
                    onChange={(e) => setSelectedMentorUid(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {mentors.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.name} · {m.school}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Urgency
                    </label>
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Routine">Routine</option>
                      <option value="Academic Support">Academic Support</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Consultation Topic
                  </label>
                  <textarea
                    rows={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    required
                    minLength={5}
                    maxLength={500}
                    placeholder="Describe attendance concerns, subject backlog, internship guidance, or wellness support..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg"
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
