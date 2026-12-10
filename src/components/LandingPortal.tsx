import React, { useState } from 'react';
import { ArrowRight, BookOpen, Building2, CheckCircle2, FileSpreadsheet, ShieldCheck, Users } from 'lucide-react';

interface LandingPortalProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
}

const CAMPUS_IMAGE = '/src/assets/images/itm_campus_banner_1796910920121.jpg';
const DEAN_IMAGE = '/src/assets/images/coordinator_dean_portrait_1796910922644.jpg';
const MENTOR_IMAGE = '/src/assets/images/mentor_faculty_portrait_1796910922091.jpg';
const STUDENT_1_IMAGE = '/src/assets/images/mentee_student_portrait_1_1796910920762.jpg';

function ResilientImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-6 text-center`}
      >
        <Building2 className="w-8 h-8 text-[#8b1e24] mb-2" />
        <span className="text-xs font-medium text-slate-700">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export const LandingPortal: React.FC<LandingPortalProps> = ({
  onSignIn,
  signingIn,
  authError,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ITM University Raipur
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#framework" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              NAAC 2.3.3
            </a>
            <a href="#schools" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Schools
            </a>
            <a href="#roles" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Stakeholders
            </a>
            <a href="#evidence" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              IQAC Dossier
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="px-4 py-2 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {signingIn ? 'Signing In...' : 'Portal Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Split Institutional Hero */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="text-xs font-medium text-slate-500 mb-3 flex items-center gap-2">
                <span>Uparwara, Atal Nagar, Nava Raipur</span>
                <span aria-hidden="true">·</span>
                <span>Internal Quality Assurance Cell (IQAC)</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-slate-900 leading-[1.14] text-balance mb-5">
                Structured Academic Mentoring &amp; NAAC Criterion 2.3.3 Evidence Portal
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-7">
                A unified faculty-student mentoring ledger for ITM University Raipur. Maintain
                verifiable mentor-to-mentee ratios, document slow and advanced learner support
                under Criterion 2.2.1, record parent outreach, and export audit-ready IQAC registers.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{signingIn ? 'Connecting Google Workspace...' : 'Continue with Google Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#framework"
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-300 bg-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Review NAAC Criteria
                </a>
              </div>

              {authError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {authError}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-white">
                <ResilientImage
                  src={CAMPUS_IMAGE}
                  alt="ITM University Raipur Campus Architecture"
                  fallbackTitle="ITM University Raipur Campus"
                  className="w-full h-full lg:h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column NAAC Compliance Strip below Hero Split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">NAAC Metric 2.3.3</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">1 : 15 Target</div>
              <p className="text-xs text-slate-600 mt-1.5">
                Live faculty-to-mentee ratio tracked across every academic school and semester.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">NAAC Metric 2.2.1</div>
              <div className="text-2xl font-bold text-slate-900">Differential Support</div>
              <p className="text-xs text-slate-600 mt-1.5">
                Categorize Slow, Balanced, and Advanced learners with tailored remedial plans.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">Guardian Outreach</div>
              <div className="text-2xl font-bold text-slate-900">Verified Logbook</div>
              <p className="text-xs text-slate-600 mt-1.5">
                Structured parent notification records for attendance under 75% and backlog alerts.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">SSR Documentation</div>
              <div className="text-2xl font-bold text-slate-900">CSV &amp; Print Register</div>
              <p className="text-xs text-slate-600 mt-1.5">
                One-click IQAC export formatted for NAAC peer team and DVV verification.
              </p>
            </div>
          </div>
        </section>

        {/* Framework & Evidence Section */}
        <section id="framework" className="border-t border-slate-200 bg-white py-14">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <div className="text-xs font-medium text-[#8b1e24] mb-2">Criterion 2 · Teaching-Learning &amp; Evaluation</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                End-to-End Mentoring Governance Aligned with NAAC SSR Standards
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/50">
                <Users className="w-5 h-5 text-[#8b1e24] mb-3" />
                <h3 className="text-base font-semibold text-slate-900 mb-2">
                  01. Cohort Assignment &amp; Baseline
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Each full-time faculty mentor manages an assigned cohort with verified enrollment
                  numbers, current semester CGPA, attendance percentage, and guardian details.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/50">
                <BookOpen className="w-5 h-5 text-[#8b1e24] mb-3" />
                <h3 className="text-base font-semibold text-slate-900 mb-2">
                  02. Documented Counseling &amp; Ack
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Mentors log cabin, online, or parent conference sessions with concrete action plans.
                  Mentees review and acknowledge outcomes directly inside the portal.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/50">
                <FileSpreadsheet className="w-5 h-5 text-[#8b1e24] mb-3" />
                <h3 className="text-base font-semibold text-slate-900 mb-2">
                  03. IQAC Audit &amp; DVV Export
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Generate department-wise Mentor:Mentee ratio summaries, remedial intervention logs,
                  and official printable registers for NAAC Criterion 2.3.3 submissions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Stakeholders & Schools */}
        <section id="roles" className="py-14 max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5" id="schools">
              <div className="text-xs font-medium text-[#8b1e24] mb-2">Academic Coverage</div>
              <h2 className="text-2xl font-bold text-slate-900 mb-4 text-balance">
                Five Constituent Schools of ITM University Raipur
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Unified mentoring standards across undergraduate and postgraduate cohorts, ensuring
                every student receives structured academic and career guidance from Semester 1
                through graduation.
              </p>

              <ul className="divide-y divide-slate-200 border-t border-b border-slate-200 text-sm">
                <li className="py-3 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-800">School of Engineering &amp; Research (SoER)</span>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap">B.Tech · BCA</span>
                </li>
                <li className="py-3 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-800">School of Commerce, Management &amp; Research</span>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap">BBA · MBA · B.Com</span>
                </li>
                <li className="py-3 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-800">School of Law (SoL)</span>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap">BA LL.B · BBA LL.B</span>
                </li>
                <li className="py-3 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-800">School of Hospitality &amp; Tourism (SoHTM)</span>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap">B.Sc. · BBA</span>
                </li>
                <li className="py-3 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-800">School of Life &amp; Allied Sciences (SoLAS)</span>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap">B.Sc. · M.Sc.</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <ResilientImage
                    src={MENTOR_IMAGE}
                    alt="Faculty Mentor Portrait"
                    fallbackTitle="Faculty Mentor"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 mb-1">Faculty Mentor</div>
                  <div className="text-sm font-semibold text-slate-900 mb-1.5">Cohort Stewardship</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Track attendance, CGPA trends, remedial plans, and guardian outreach logs.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <ResilientImage
                    src={STUDENT_1_IMAGE}
                    alt="Student Mentee Portrait"
                    fallbackTitle="Student Mentee"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 mb-1">Student Mentee</div>
                  <div className="text-sm font-semibold text-slate-900 mb-1.5">Guided Progression</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    View action plans, acknowledge counseling minutes, and request consultations.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <ResilientImage
                    src={DEAN_IMAGE}
                    alt="IQAC Coordinator Portrait"
                    fallbackTitle="IQAC Coordinator"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 mb-1">IQAC / NAAC Cell</div>
                  <div className="text-sm font-semibold text-slate-900 mb-1.5">DVV Compliance</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Audit school-level mentor ratios and export verified Criterion 2.3.3 registers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Evidence Readiness Footer Callout */}
        <section id="evidence" className="border-t border-slate-200 bg-white py-12">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Role-Verified Cloud Firestore Persistence</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Ready to access the ITM University Raipur Mentoring Workspace
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Sign in with your Google account to configure your Faculty Mentor, Student Mentee,
                or IQAC Coordinator profile.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8b1e24] hover:bg-[#6f161b] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{signingIn ? 'Signing In...' : 'Sign In with Google'}</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>ITM University Raipur · Uparwara, Atal Nagar, Nava Raipur, Chhattisgarh 493661</span>
          <span>NAAC Criterion 2.3.3 &amp; 2.2.1 Academic Mentoring Registry</span>
        </div>
      </footer>
    </div>
  );
};
