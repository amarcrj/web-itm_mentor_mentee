import { Timestamp } from 'firebase/firestore';

export type UserRole = 'mentor' | 'mentee' | 'coordinator';

export type LearnerCategory = 'Slow Learner' | 'Balanced Learner' | 'Advanced Learner';

export type RiskLevel = 'Nominal' | 'Watchlist' | 'Intervention';

export type SessionMode =
  | 'In-Person Cabin'
  | 'Online Meet'
  | 'Group Counseling'
  | 'Parent Conference';

export type SessionCategory =
  | 'Academic & Attendance'
  | 'Slow / Advanced Learner Support'
  | 'Career & Placement'
  | 'Personal & Wellness'
  | 'Disciplinary & Conduct';

export type SessionStatus = 'Open' | 'Acknowledged' | 'Completed';

export type ParentChannel = 'Phone Call' | 'Email' | 'Parent-Teacher Meet' | 'Official Letter';

export type RequestUrgency = 'Routine' | 'Academic Support' | 'Urgent';

export type RequestStatus = 'Pending' | 'Scheduled' | 'Declined' | 'Completed';

export const ITM_SCHOOLS = [
  'School of Engineering & Research (SoER)',
  'School of Commerce, Management & Research (SoCMR)',
  'School of Law (SoL)',
  'School of Hospitality & Tourism Management (SoHTM)',
  'School of Life & Allied Sciences (SoLAS)',
] as const;

export const ITM_PROGRAMS_BY_SCHOOL: Record<string, string[]> = {
  'School of Engineering & Research (SoER)': [
    'B.Tech Computer Science & Engineering',
    'B.Tech CSE (AI & Machine Learning)',
    'B.Tech Civil Engineering',
    'B.Tech Mechanical Engineering',
    'BCA (Hons.)',
  ],
  'School of Commerce, Management & Research (SoCMR)': [
    'BBA (Hons.)',
    'MBA (Dual Specialization)',
    'B.Com (Hons.)',
  ],
  'School of Law (SoL)': ['BA LL.B (Hons.)', 'BBA LL.B (Hons.)', 'LL.M'],
  'School of Hospitality & Tourism Management (SoHTM)': [
    'B.Sc. Hospitality & Hotel Administration',
    'BBA Tourism & Hospitality',
  ],
  'School of Life & Allied Sciences (SoLAS)': [
    'B.Sc. Biotechnology',
    'B.Sc. Microbiology',
    'M.Sc. Biotechnology',
  ],
};

export const ACADEMIC_YEARS = ['2026-27', '2025-26', '2024-25'] as const;

export const LEARNER_CATEGORIES: LearnerCategory[] = [
  'Slow Learner',
  'Balanced Learner',
  'Advanced Learner',
];

export const RISK_LEVELS: RiskLevel[] = ['Nominal', 'Watchlist', 'Intervention'];

export const SESSION_MODES: SessionMode[] = [
  'In-Person Cabin',
  'Online Meet',
  'Group Counseling',
  'Parent Conference',
];

export const SESSION_CATEGORIES: SessionCategory[] = [
  'Academic & Attendance',
  'Slow / Advanced Learner Support',
  'Career & Placement',
  'Personal & Wellness',
  'Disciplinary & Conduct',
];

export const PARENT_CHANNELS: ParentChannel[] = [
  'Phone Call',
  'Email',
  'Parent-Teacher Meet',
  'Official Letter',
];

// Blueprint-synchronized validation bounds
export const FIELD_LIMITS = {
  idMax: 128,
  codeMax: 40,
  nameMax: 120,
  emailMax: 160,
  schoolMax: 120,
  programMax: 100,
  designationMax: 100,
  cabinMax: 60,
  officeHoursMax: 100,
  summaryMax: 1200,
  actionPlanMax: 800,
  ackNoteMax: 400,
  reasonMax: 400,
  outcomeMax: 600,
  topicMax: 500,
  responseMax: 500,
  guardianContactMax: 80,
} as const;

export const CODE_ID_REGEX = /^[a-zA-Z0-9_\-/]+$/;

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  school: string;
  employeeOrRollId: string;
  photoUrl?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MentorProfile {
  uid: string;
  name: string;
  designation: string;
  school: string;
  employeeId: string;
  cabinNo?: string;
  officeHours?: string;
  maxCapacity: number;
  hasSeededSample: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MenteeProfile {
  id: string;
  ownerUid: string;
  mentorUid: string;
  mentorName: string;
  studentUid: string;
  enrollmentNo: string;
  name: string;
  school: string;
  program: string;
  semester: number;
  academicYear: string;
  attendancePct: number;
  cgpa: number;
  backlogs: number;
  learnerCategory: LearnerCategory;
  riskLevel: RiskLevel;
  guardianName: string;
  guardianRelation: string;
  guardianContactRef: string;
  sessionsCount: number;
  lastSessionDate: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MentoringSession {
  id: string;
  menteeId: string;
  mentorUid: string;
  mentorName: string;
  menteeName: string;
  enrollmentNo: string;
  sessionDate: string;
  academicYear: string;
  mode: SessionMode;
  category: SessionCategory;
  discussionSummary: string;
  actionPlan: string;
  followUpDate: string;
  status: SessionStatus;
  menteeAckNote: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ParentOutreachLog {
  id: string;
  menteeId: string;
  mentorUid: string;
  guardianName: string;
  contactChannel: ParentChannel;
  reason: string;
  outcome: string;
  contactDate: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SessionRequest {
  id: string;
  studentUid: string;
  studentName: string;
  enrollmentNo: string;
  mentorUid: string;
  mentorName: string;
  preferredDate: string;
  topic: string;
  urgency: RequestUrgency;
  status: RequestStatus;
  mentorResponse: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
