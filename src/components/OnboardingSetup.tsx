import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, LogOut } from 'lucide-react';
import { ITM_SCHOOLS, UserAccount, UserRole } from '../types/mentoring';
import { BOOTSTRAPPED_COORDINATOR_EMAIL, upsertUserAndMentorProfile } from '../services/mentoringService';

interface OnboardingSetupProps {
  firebaseUser: User;
  existingAccount: UserAccount | null;
  isAdmin: boolean;
  onComplete: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const OnboardingSetup: React.FC<OnboardingSetupProps> = ({
  firebaseUser,
  existingAccount,
  isAdmin,
  onComplete,
  onSignOut,
}) => {
  const canSelectCoordinator =
    isAdmin || firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_COORDINATOR_EMAIL;

  const [role, setRole] = useState<UserRole>(
    existingAccount?.role || (canSelectCoordinator ? 'coordinator' : 'mentor'),
  );
  const [name, setName] = useState(
    existingAccount?.name || firebaseUser.displayName || 'Faculty Member',
  );
  const [school, setSchool] = useState(
    existingAccount?.school || ITM_SCHOOLS[0],
  );
  const [employeeOrRollId, setEmployeeOrRollId] = useState(
    existingAccount?.employeeOrRollId ||
      (canSelectCoordinator ? 'ITMR-IQAC-01' : 'ITMR-FAC-104'),
  );
  const [designation, setDesignation] = useState('Assistant Professor & Academic Mentor');
  const [cabinNo, setCabinNo] = useState('Academic Block A-204');
  const [officeHours, setOfficeHours] = useState('Mon–Fri, 03:30 PM – 04:45 PM');
  const [maxCapacity, setMaxCapacity] = useState(20);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full institutional name (at least 2 characters).');
      return;
    }
    if (employeeOrRollId.trim().length < 2) {
      setErrorMsg('Please enter a valid Employee ID or Enrollment Number.');
      return;
    }

    setSaving(true);
    try {
      await upsertUserAndMentorProfile({
        uid: firebaseUser.uid,
        name: name.trim(),
        email: firebaseUser.email || 'member@itmuniversity.org',
        role,
        school,
        employeeOrRollId: employeeOrRollId.trim(),
        photoUrl: firebaseUser.photoURL || undefined,
        designation,
        cabinNo,
        officeHours,
        maxCapacity,
      });
      await onComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-6">
      <div className="max-w-xl w-full mx-auto bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
          <div>
            <div className="text-xs font-medium text-[#8b1e24] mb-1">
              ITM University Raipur · Profile Verification
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {existingAccount ? 'Update Institutional Profile' : 'Complete Your Portal Profile'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Signed in as {firebaseUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Institutional Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('mentor')}
                className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors ${
                  role === 'mentor'
                    ? 'bg-[#8b1e24] text-white border-[#8b1e24]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">Faculty Mentor</div>
                <div className={role === 'mentor' ? 'text-red-100 mt-0.5' : 'text-slate-500 mt-0.5'}>
                  Manage mentees &amp; logs
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('mentee')}
                className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors ${
                  role === 'mentee'
                    ? 'bg-[#8b1e24] text-white border-[#8b1e24]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">Student Mentee</div>
                <div className={role === 'mentee' ? 'text-red-100 mt-0.5' : 'text-slate-500 mt-0.5'}>
                  View sessions &amp; request
                </div>
              </button>

              {canSelectCoordinator && (
                <button
                  type="button"
                  onClick={() => setRole('coordinator')}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors ${
                    role === 'coordinator'
                      ? 'bg-[#8b1e24] text-white border-[#8b1e24]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold">IQAC Coordinator</div>
                  <div
                    className={
                      role === 'coordinator' ? 'text-red-100 mt-0.5' : 'text-slate-500 mt-0.5'
                    }
                  >
                    University NAAC audit
                  </div>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={120}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {role === 'mentee' ? 'Enrollment Number' : 'Faculty / IQAC Employee ID'}
              </label>
              <input
                type="text"
                value={employeeOrRollId}
                onChange={(e) => setEmployeeOrRollId(e.target.value)}
                required
                maxLength={40}
                placeholder={role === 'mentee' ? 'ITMR2024BTCS042' : 'ITMR-FAC-104'}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Academic School (ITM University Raipur)
            </label>
            <select
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
            >
              {ITM_SCHOOLS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {(role === 'mentor' || role === 'coordinator') && (
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Academic Designation
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Max Mentee Capacity (NAAC 1:15–20)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={maxCapacity}
                    onChange={(e) => setMaxCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Faculty Cabin / Room
                  </label>
                  <input
                    type="text"
                    value={cabinNo}
                    onChange={(e) => setCabinNo(e.target.value)}
                    maxLength={60}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mentoring Office Hours
                  </label>
                  <input
                    type="text"
                    value={officeHours}
                    onChange={(e) => setOfficeHours(e.target.value)}
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b1e24]/20 focus:border-[#8b1e24]"
                  />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving Profile...' : 'Enter Mentoring Workspace'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
