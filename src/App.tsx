import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  Plus,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  MenteeProfile,
  MentoringSession,
  MentorProfile,
  ParentOutreachLog,
  SessionRequest,
  UserAccount,
} from './types/mentoring';
import {
  checkIsAdminUser,
  getMentorProfile,
  getUserAccount,
  listMenteeSessions,
  listMenteesForUser,
  listMentorsDirectory,
  listParentOutreachLogs,
  listSessionRequests,
  seedItmRaipurCohort,
} from './services/mentoringService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPortal } from './components/LandingPortal';
import { OnboardingSetup } from './components/OnboardingSetup';
import { OverviewDashboard } from './components/OverviewDashboard';
import { MenteeCohortView } from './components/MenteeCohortView';
import { MenteeDossierDrawer } from './components/MenteeDossierDrawer';
import { MentoringLogsView } from './components/MentoringLogsView';
import { ParentOutreachView } from './components/ParentOutreachView';
import { SessionRequestsView } from './components/SessionRequestsView';
import { NaacDossierView } from './components/NaacDossierView';
import { FacultyDirectoryView } from './components/FacultyDirectoryView';

type WorkspaceTab =
  | 'overview'
  | 'mentees'
  | 'logs'
  | 'parent'
  | 'requests'
  | 'naac'
  | 'directory';

const TAB_LABELS: Record<WorkspaceTab, string> = {
  overview: 'Overview',
  mentees: 'Mentee Cohort',
  logs: 'Mentoring Logs',
  parent: 'Parent Outreach',
  requests: 'Consultation Queue',
  naac: 'NAAC 2.3.3 Dossier',
  directory: 'Faculty Directory',
};

function PortalShell() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [mentorProfile, setMentorProfile] = useState<MentorProfile | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [mentees, setMentees] = useState<MenteeProfile[]>([]);
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [requests, setRequests] = useState<SessionRequest[]>([]);
  const [sessionsByMentee, setSessionsByMentee] = useState<Record<string, MentoringSession[]>>({});
  const [parentLogsByMentee, setParentLogsByMentee] = useState<Record<string, ParentOutreachLog[]>>(
    {},
  );
  const [loadingData, setLoadingData] = useState(false);
  const [loadingSubLogs, setLoadingSubLogs] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [selectedMentee, setSelectedMentee] = useState<MenteeProfile | null>(null);
  const [openAddMenteeModal, setOpenAddMenteeModal] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadWorkspaceData = useCallback(
    async (acc: UserAccount, adminFlag: boolean) => {
      setLoadingData(true);
      setRuntimeError(null);
      try {
        const [menteeRows, mentorRows, requestRows, ownMentor] = await Promise.all([
          listMenteesForUser(acc.uid, acc.role, adminFlag),
          listMentorsDirectory(),
          listSessionRequests(acc.uid, acc.role, adminFlag),
          acc.role === 'mentor' || acc.role === 'coordinator'
            ? getMentorProfile(acc.uid)
            : Promise.resolve(null),
        ]);
        setMentees(menteeRows);
        setMentors(mentorRows);
        setRequests(requestRows);
        setMentorProfile(ownMentor);

        // Keep selected mentee synced if open
        setSelectedMentee((prev) =>
          prev ? menteeRows.find((m) => m.id === prev.id) || null : null,
        );
      } catch (err) {
        setRuntimeError(err instanceof Error ? err.message : 'Unable to load workspace data.');
      } finally {
        setLoadingData(false);
      }
    },
    [],
  );

  const loadAccountAndBootstrap = useCallback(
    async (user: User) => {
      setLoadingProfile(true);
      setRuntimeError(null);
      try {
        const [acc, adminFlag] = await Promise.all([
          getUserAccount(user.uid),
          checkIsAdminUser(user.uid, user.email),
        ]);
        setAccount(acc);
        setIsAdmin(adminFlag);
        if (acc) {
          await loadWorkspaceData(acc, adminFlag);
        }
      } catch (err) {
        setRuntimeError(err instanceof Error ? err.message : 'Failed to load profile.');
      } finally {
        setLoadingProfile(false);
      }
    },
    [loadWorkspaceData],
  );

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setAccount(null);
      setIsAdmin(false);
      setMentees([]);
      setMentors([]);
      setRequests([]);
      setSessionsByMentee({});
      setParentLogsByMentee({});
      return;
    }
    loadAccountAndBootstrap(firebaseUser);
  }, [authReady, firebaseUser, loadAccountAndBootstrap]);

  const loadAggregatedSubcollections = useCallback(
    async (currentMentees: MenteeProfile[], acc: UserAccount, adminFlag: boolean) => {
      if (currentMentees.length === 0) {
        setSessionsByMentee({});
        setParentLogsByMentee({});
        return;
      }
      setLoadingSubLogs(true);
      try {
        const targetMentees = currentMentees.slice(0, 25);
        const sessEntries = await Promise.all(
          targetMentees.map(async (m) => [m.id, await listMenteeSessions(m.id)] as const),
        );
        setSessionsByMentee(Object.fromEntries(sessEntries));

        if (acc.role === 'mentor' || acc.role === 'coordinator' || adminFlag) {
          const parentEntries = await Promise.all(
            targetMentees.map(async (m) => [m.id, await listParentOutreachLogs(m.id)] as const),
          );
          setParentLogsByMentee(Object.fromEntries(parentEntries));
        }
      } finally {
        setLoadingSubLogs(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!account) return;
    if (activeTab === 'logs' || activeTab === 'parent' || activeTab === 'naac') {
      loadAggregatedSubcollections(mentees, account, isAdmin);
    }
  }, [activeTab, account, mentees, isAdmin, loadAggregatedSubcollections]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In could not be completed.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setEditingProfile(false);
    setSelectedMentee(null);
    setActiveTab('overview');
  };

  const handleSeedSample = async () => {
    if (!account) return;
    setSeeding(true);
    try {
      await seedItmRaipurCohort(account.uid, account.name);
      await loadWorkspaceData(account, isAdmin);
    } finally {
      setSeeding(false);
    }
  };

  const handleRefreshAll = async () => {
    if (!account) return;
    await loadWorkspaceData(account, isAdmin);
    if (activeTab === 'logs' || activeTab === 'parent' || activeTab === 'naac') {
      const freshMentees = await listMenteesForUser(account.uid, account.role, isAdmin);
      await loadAggregatedSubcollections(freshMentees, account, isAdmin);
    }
  };

  const handleCopyUid = () => {
    if (!firebaseUser) return;
    navigator.clipboard.writeText(firebaseUser.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  if (!authReady || (firebaseUser && loadingProfile)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-8 py-6 text-center">
          <div className="text-sm font-semibold text-slate-900">
            ITM University Raipur Mentoring Portal
          </div>
          <div className="text-xs text-slate-500 mt-1">Verifying session &amp; permissions...</div>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <LandingPortal onSignIn={handleSignIn} signingIn={signingIn} authError={authError} />
    );
  }

  if (!account || editingProfile) {
    return (
      <OnboardingSetup
        firebaseUser={firebaseUser}
        existingAccount={account}
        isAdmin={isAdmin}
        onComplete={async () => {
          setEditingProfile(false);
          await loadAccountAndBootstrap(firebaseUser);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const isMentorOrCoord = account.role === 'mentor' || account.role === 'coordinator';
  const canSeedSample =
    isMentorOrCoord &&
    mentees.length === 0 &&
    mentorProfile !== null &&
    !mentorProfile.hasSeededSample;

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, visible: true },
    { id: 'mentees', label: 'Mentee Cohort', icon: Users, visible: true },
    { id: 'logs', label: 'Mentoring Logs', icon: BookOpen, visible: true },
    {
      id: 'parent',
      label: 'Parent Outreach',
      icon: PhoneCall,
      visible: isMentorOrCoord || isAdmin,
    },
    { id: 'requests', label: 'Consultation Queue', icon: CalendarClock, visible: true },
    {
      id: 'naac',
      label: 'NAAC 2.3.3 Dossier',
      icon: FileSpreadsheet,
      visible: isMentorOrCoord || isAdmin,
    },
    { id: 'directory', label: 'Faculty Directory', icon: Users, visible: true },
  ];

  const handlePrimaryAction = () => {
    if (isMentorOrCoord) {
      setActiveTab('mentees');
      setOpenAddMenteeModal(true);
    } else {
      setActiveTab('requests');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-[260px] bg-white border-r border-slate-200 flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div>
          <div className="px-5 py-5 border-b border-slate-200">
            <div className="text-sm font-bold tracking-tight text-slate-900">
              ITM University Raipur
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              NAAC Criterion 2.3.3 Portal
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#8b1e24] text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div>
            <div className="text-xs font-semibold text-slate-900 truncate">{account.name}</div>
            <div className="text-xs text-slate-500 truncate">
              {account.role === 'coordinator'
                ? 'IQAC Coordinator'
                : account.role === 'mentor'
                  ? 'Faculty Mentor'
                  : 'Student Mentee'}{' '}
              · {account.employeeOrRollId}
            </div>
          </div>

          {account.role === 'mentee' && (
            <button
              type="button"
              onClick={handleCopyUid}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <span className="truncate font-mono">{firebaseUser.uid.slice(0, 12)}...</span>
              <span className="inline-flex items-center gap-1 font-medium shrink-0">
                {copiedUid ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                {copiedUid ? 'Copied' : 'Copy ID'}
              </span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg whitespace-nowrap"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-red-700 border border-slate-200 rounded-lg whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 bg-white h-full border-r border-slate-200 flex flex-col justify-between p-4 z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-3">
                <div className="text-sm font-bold text-slate-900">ITM University Raipur</div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems
                  .filter((item) => item.visible)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                          active ? 'bg-[#8b1e24] text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
              </nav>
            </div>
            <div className="pt-4 border-t border-slate-200 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEditingProfile(true);
                }}
                className="flex-1 py-2 text-xs font-medium border border-slate-200 rounded-lg"
              >
                Profile
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 py-2 text-xs font-medium border border-slate-200 rounded-lg text-red-700"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="no-print bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 truncate">
              <span>ITM University Raipur</span>
              <span className="mx-2" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900">{TAB_LABELS[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {canSeedSample && activeTab !== 'overview' && (
              <button
                type="button"
                onClick={handleSeedSample}
                disabled={seeding}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5 text-[#8b1e24]" />
                <span>{seeding ? 'Loading...' : 'Load Sample Cohort'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isMentorOrCoord ? 'Add Mentee' : 'Request Consultation'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1360px] w-full mx-auto">
          {runtimeError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center justify-between gap-4">
              <span>{runtimeError}</span>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="font-medium underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {loadingData && mentees.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewDashboard
                  account={account}
                  mentees={mentees}
                  mentors={mentors}
                  requests={requests}
                  canSeedSample={canSeedSample}
                  seeding={seeding}
                  onSeedSample={handleSeedSample}
                  onOpenAddMentee={() => {
                    setActiveTab('mentees');
                    setOpenAddMenteeModal(true);
                  }}
                  onSelectMentee={(m) => setSelectedMentee(m)}
                  onNavigate={(tab) => setActiveTab(tab as WorkspaceTab)}
                />
              )}

              {activeTab === 'mentees' && (
                <MenteeCohortView
                  account={account}
                  mentees={mentees}
                  onSelectMentee={(m) => setSelectedMentee(m)}
                  onRefreshCohort={handleRefreshAll}
                  openAddModalTrigger={openAddMenteeModal}
                  onCloseAddModal={() => setOpenAddMenteeModal(false)}
                  onOpenAddModal={() => setOpenAddMenteeModal(true)}
                />
              )}

              {activeTab === 'logs' && (
                <MentoringLogsView
                  account={account}
                  mentees={mentees}
                  sessionsByMentee={sessionsByMentee}
                  loadingLogs={loadingSubLogs}
                  onRefreshAll={handleRefreshAll}
                  onSelectMentee={(m) => setSelectedMentee(m)}
                />
              )}

              {activeTab === 'parent' && (
                <ParentOutreachView
                  account={account}
                  mentees={mentees}
                  parentLogsByMentee={parentLogsByMentee}
                  loadingLogs={loadingSubLogs}
                  onRefreshAll={handleRefreshAll}
                />
              )}

              {activeTab === 'requests' && (
                <SessionRequestsView
                  account={account}
                  mentors={mentors}
                  requests={requests}
                  onRefresh={handleRefreshAll}
                />
              )}

              {activeTab === 'naac' && (
                <NaacDossierView
                  mentees={mentees}
                  mentors={mentors}
                  sessionsByMentee={sessionsByMentee}
                />
              )}

              {activeTab === 'directory' && <FacultyDirectoryView mentors={mentors} />}
            </>
          )}
        </main>
      </div>

      {/* Mentee Dossier Slide-Over */}
      {selectedMentee && (
        <MenteeDossierDrawer
          mentee={selectedMentee}
          account={account}
          isAdmin={isAdmin}
          onClose={() => setSelectedMentee(null)}
          onRefreshCohort={handleRefreshAll}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalShell />
    </ErrorBoundary>
  );
}
