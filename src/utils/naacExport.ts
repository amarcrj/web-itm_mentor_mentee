import { ITM_SCHOOLS, MenteeProfile, MentoringSession, MentorProfile } from '../types/mentoring';

export interface NaacSchoolSummary {
  school: string;
  menteeCount: number;
  mentorCount: number;
  ratioDisplay: string;
  avgAttendance: number;
  avgCgpa: number;
  slowLearners: number;
  balancedLearners: number;
  advancedLearners: number;
  totalSessions: number;
  interventionCount: number;
}

export function computeNaacSummary(
  mentees: MenteeProfile[],
  mentors: MentorProfile[],
): {
  totalMentees: number;
  totalMentors: number;
  ratioValue: string;
  totalSessions: number;
  avgAttendance: number;
  avgCgpa: number;
  slowCount: number;
  balancedCount: number;
  advancedCount: number;
  interventionCount: number;
  watchlistCount: number;
  schoolBreakdown: NaacSchoolSummary[];
} {
  const totalMentees = mentees.length;
  const activeMentorUids = new Set(mentees.map((m) => m.mentorUid));
  const totalMentors = Math.max(mentors.length, activeMentorUids.size, totalMentees > 0 ? 1 : 0);

  const ratioNumber = totalMentors > 0 ? totalMentees / totalMentors : 0;
  const ratioValue = totalMentors > 0 ? `1 : ${ratioNumber % 1 === 0 ? ratioNumber.toFixed(0) : ratioNumber.toFixed(1)}` : '0 : 0';

  const totalSessions = mentees.reduce((sum, m) => sum + (m.sessionsCount || 0), 0);
  const avgAttendance =
    totalMentees > 0
      ? Number((mentees.reduce((s, m) => s + m.attendancePct, 0) / totalMentees).toFixed(1))
      : 0;
  const avgCgpa =
    totalMentees > 0
      ? Number((mentees.reduce((s, m) => s + m.cgpa, 0) / totalMentees).toFixed(2))
      : 0;

  const slowCount = mentees.filter((m) => m.learnerCategory === 'Slow Learner').length;
  const balancedCount = mentees.filter((m) => m.learnerCategory === 'Balanced Learner').length;
  const advancedCount = mentees.filter((m) => m.learnerCategory === 'Advanced Learner').length;
  const interventionCount = mentees.filter((m) => m.riskLevel === 'Intervention').length;
  const watchlistCount = mentees.filter((m) => m.riskLevel === 'Watchlist').length;

  const schoolBreakdown: NaacSchoolSummary[] = ITM_SCHOOLS.map((school) => {
    const schoolMentees = mentees.filter((m) => m.school === school);
    const schoolMentors = mentors.filter((mt) => mt.school === school);
    const uniqueMentors = new Set([
      ...schoolMentors.map((mt) => mt.uid),
      ...schoolMentees.map((m) => m.mentorUid),
    ]);
    const mCount = uniqueMentors.size;
    const sCount = schoolMentees.length;
    const r = mCount > 0 ? sCount / mCount : 0;

    return {
      school,
      menteeCount: sCount,
      mentorCount: mCount,
      ratioDisplay: mCount > 0 ? `1 : ${r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)}` : '—',
      avgAttendance:
        sCount > 0
          ? Number((schoolMentees.reduce((a, b) => a + b.attendancePct, 0) / sCount).toFixed(1))
          : 0,
      avgCgpa:
        sCount > 0
          ? Number((schoolMentees.reduce((a, b) => a + b.cgpa, 0) / sCount).toFixed(2))
          : 0,
      slowLearners: schoolMentees.filter((m) => m.learnerCategory === 'Slow Learner').length,
      balancedLearners: schoolMentees.filter((m) => m.learnerCategory === 'Balanced Learner').length,
      advancedLearners: schoolMentees.filter((m) => m.learnerCategory === 'Advanced Learner').length,
      totalSessions: schoolMentees.reduce((a, b) => a + (b.sessionsCount || 0), 0),
      interventionCount: schoolMentees.filter((m) => m.riskLevel === 'Intervention').length,
    };
  });

  return {
    totalMentees,
    totalMentors,
    ratioValue,
    totalSessions,
    avgAttendance,
    avgCgpa,
    slowCount,
    balancedCount,
    advancedCount,
    interventionCount,
    watchlistCount,
    schoolBreakdown,
  };
}

function csvEscape(val: string | number): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadNaacRegisterCsv(
  mentees: MenteeProfile[],
  sessionsByMentee: Record<string, MentoringSession[]>,
  academicYear: string,
): void {
  const headers = [
    'University',
    'NAAC Metric',
    'Academic Year',
    'Enrollment No',
    'Mentee Name',
    'School',
    'Program',
    'Semester',
    'Assigned Mentor',
    'Attendance %',
    'CGPA',
    'Backlogs',
    'Learner Category (NAAC 2.2.1)',
    'Risk Status',
    'Sessions Held',
    'Last Session Date',
    'Latest Action Plan',
  ];

  const rows = mentees.map((m) => {
    const latestSession = (sessionsByMentee[m.id] || [])[0];
    return [
      'ITM University Raipur',
      'Criterion 2.3.3',
      academicYear === 'All' ? m.academicYear : academicYear,
      m.enrollmentNo,
      m.name,
      m.school,
      m.program,
      m.semester,
      m.mentorName,
      m.attendancePct,
      m.cgpa,
      m.backlogs,
      m.learnerCategory,
      m.riskLevel,
      m.sessionsCount,
      m.lastSessionDate || 'None',
      latestSession?.actionPlan || 'Pending initial session',
    ].map(csvEscape);
  });

  const csvContent = [headers.map(csvEscape).join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ITM_Raipur_NAAC_2_3_3_Mentoring_Register_${academicYear}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
