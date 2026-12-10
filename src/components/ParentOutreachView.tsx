import React, { useMemo, useState } from 'react';
import { PhoneCall, Plus, X } from 'lucide-react';
import {
  MenteeProfile,
  PARENT_CHANNELS,
  ParentChannel,
  ParentOutreachLog,
  UserAccount,
} from '../types/mentoring';
import { createParentOutreachLog } from '../services/mentoringService';

interface ParentOutreachViewProps {
  account: UserAccount;
  mentees: MenteeProfile[];
  parentLogsByMentee: Record<string, ParentOutreachLog[]>;
  loadingLogs: boolean;
  onRefreshAll: () => Promise<void>;
}

export const ParentOutreachView: React.FC<ParentOutreachViewProps> = ({
  account,
  mentees,
  parentLogsByMentee,
  loadingLogs,
  onRefreshAll,
}) => {
  const [channelFilter, setChannelFilter] = useState<'All' | ParentChannel>('All');
  const [showModal, setShowModal] = useState(false);

  const [selectedMenteeId, setSelectedMenteeId] = useState(mentees[0]?.id || '');
  const [contactChannel, setContactChannel] = useState<ParentChannel>('Phone Call');
  const [contactDate, setContactDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [outcome, setOutcome] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isMentorOrCoord = account.role === 'mentor' || account.role === 'coordinator';

  const allLogs = useMemo(() => {
    const rows: Array<ParentOutreachLog & { mentee?: MenteeProfile }> = [];
    for (const [menteeId, list] of Object.entries(parentLogsByMentee)) {
      const mentee = mentees.find((m) => m.id === menteeId);
      for (const item of list) {
        if (channelFilter === 'All' || item.contactChannel === channelFilter) {
          rows.push({ ...item, mentee });
        }
      }
    }
    return rows.sort((a, b) => b.contactDate.localeCompare(a.contactDate));
  }, [parentLogsByMentee, mentees, channelFilter]);

  const handleOpenModal = () => {
    if (!selectedMenteeId && mentees[0]) {
      setSelectedMenteeId(mentees[0].id);
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = mentees.find((m) => m.id === selectedMenteeId);
    if (!target) return;
    setSubmitting(true);
    try {
      await createParentOutreachLog({
        menteeId: target.id,
        mentorUid: target.mentorUid,
        guardianName: target.guardianName,
        contactChannel,
        reason,
        outcome,
        contactDate,
      });
      setReason('');
      setOutcome('');
      setShowModal(false);
      await onRefreshAll();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['All', ...PARENT_CHANNELS] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                channelFilter === ch
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        {isMentorOrCoord && mentees.length > 0 && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Parent Outreach</span>
          </button>
        )}
      </div>

      {loadingLogs ? (
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : allLogs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <PhoneCall className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-600">
            No parent or guardian communication logs recorded yet.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Mentee</th>
                  <th className="py-3 px-4">Guardian &amp; Channel</th>
                  <th className="py-3 px-4">Reason &amp; Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {allLogs.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {log.contactDate}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {log.mentee?.name || 'Mentee'}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
                        {log.mentee?.enrollmentNo || log.menteeId}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-800">{log.guardianName}</div>
                      <div className="text-xs text-slate-500">{log.contactChannel}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-900">{log.reason}</div>
                      <div className="text-xs text-slate-600 mt-1">{log.outcome}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Record Parent / Guardian Outreach
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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
                      {m.name} ({m.enrollmentNo}) · Guardian: {m.guardianName}
                    </option>
                  ))}
                </select>
              </div>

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
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Channel</label>
                  <select
                    value={contactChannel}
                    onChange={(e) => setContactChannel(e.target.value as ParentChannel)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {PARENT_CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason for Outreach
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  minLength={4}
                  maxLength={400}
                  placeholder="e.g., Attendance below 75% NAAC benchmark"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Discussion Outcome
                </label>
                <textarea
                  rows={3}
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  required
                  minLength={4}
                  maxLength={600}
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
                  {submitting ? 'Saving...' : 'Save Outreach Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
