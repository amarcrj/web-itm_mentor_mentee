import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CODE_ID_REGEX,
  FIELD_LIMITS,
  LearnerCategory,
  MenteeProfile,
  MentoringSession,
  MentorProfile,
  ParentChannel,
  ParentOutreachLog,
  RequestStatus,
  RequestUrgency,
  RiskLevel,
  SessionCategory,
  SessionMode,
  SessionRequest,
  SessionStatus,
  UserAccount,
  UserRole,
} from '../types/mentoring';

export const BOOTSTRAPPED_COORDINATOR_EMAIL = 'amaraec1720@gmail.com';

function sanitizeText(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeCodeId(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_\-/]/g, '-').slice(0, FIELD_LIMITS.codeMax);
  if (cleaned.length >= 2 && CODE_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function generateDocId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`;
}

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAdminUser(uid: string, email?: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === BOOTSTRAPPED_COORDINATOR_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface SaveProfileInput {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  school: string;
  employeeOrRollId: string;
  photoUrl?: string;
  designation?: string;
  cabinNo?: string;
  officeHours?: string;
  maxCapacity?: number;
}

export async function upsertUserAndMentorProfile(input: SaveProfileInput): Promise<void> {
  const userPath = `users/${input.uid}`;
  const cleanName = sanitizeText(input.name, FIELD_LIMITS.nameMax, 'ITM Member');
  const cleanEmail = sanitizeText(input.email, FIELD_LIMITS.emailMax, 'member@itmuniversity.org');
  const cleanSchool = sanitizeText(input.school, FIELD_LIMITS.schoolMax, 'School of Engineering & Research (SoER)');
  const cleanCode = sanitizeCodeId(input.employeeOrRollId, `ITMR-${input.uid.slice(0, 6).toUpperCase()}`);

  try {
    const existingSnap = await getDoc(doc(db, 'users', input.uid));
    const baseUserPayload: Record<string, unknown> = {
      uid: input.uid,
      name: cleanName,
      email: cleanEmail,
      role: input.role,
      school: cleanSchool,
      employeeOrRollId: cleanCode,
      updatedAt: serverTimestamp(),
    };
    if (input.photoUrl && input.photoUrl.trim().length > 0) {
      baseUserPayload.photoUrl = sanitizeText(input.photoUrl, 500);
    }

    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'users', input.uid), baseUserPayload);
    } else {
      await setDoc(doc(db, 'users', input.uid), {
        ...baseUserPayload,
        createdAt: serverTimestamp(),
      });
    }

    if (input.role === 'mentor' || input.role === 'coordinator') {
      const mentorRef = doc(db, 'mentors', input.uid);
      const mentorSnap = await getDoc(mentorRef);
      const mentorPayload = {
        uid: input.uid,
        name: cleanName,
        designation: sanitizeText(
          input.designation || (input.role === 'coordinator' ? 'IQAC Coordinator & Professor' : 'Assistant Professor & Mentor'),
          FIELD_LIMITS.designationMax,
        ),
        school: cleanSchool,
        employeeId: cleanCode,
        cabinNo: sanitizeText(input.cabinNo || 'Academic Block A-204', FIELD_LIMITS.cabinMax),
        officeHours: sanitizeText(input.officeHours || 'Mon–Fri, 03:30 PM – 04:45 PM', FIELD_LIMITS.officeHoursMax),
        maxCapacity: Math.round(clampNumber(input.maxCapacity ?? 20, 1, 60)),
        hasSeededSample: mentorSnap.exists() ? Boolean(mentorSnap.data().hasSeededSample) : false,
        updatedAt: serverTimestamp(),
      };
      if (mentorSnap.exists()) {
        await updateDoc(mentorRef, mentorPayload);
      } else {
        await setDoc(mentorRef, {
          ...mentorPayload,
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function listMentorsDirectory(): Promise<MentorProfile[]> {
  const path = 'mentors';
  try {
    const q = query(collection(db, path), where('maxCapacity', '>=', 1), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MentorProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getMentorProfile(uid: string): Promise<MentorProfile | null> {
  const path = `mentors/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'mentors', uid));
    return snap.exists() ? (snap.data() as MentorProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listMenteesForUser(
  uid: string,
  role: UserRole,
  isAdmin: boolean,
): Promise<MenteeProfile[]> {
  const path = 'mentees';
  try {
    let q;
    if (isAdmin) {
      q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(120));
    } else if (role === 'mentee') {
      q = query(collection(db, path), where('studentUid', '==', uid), limit(20));
    } else {
      q = query(collection(db, path), where('mentorUid', '==', uid), limit(100));
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<MenteeProfile, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateMenteeInput {
  ownerUid: string;
  mentorUid: string;
  mentorName: string;
  studentUid?: string;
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
}

export async function createMenteeRecord(input: CreateMenteeInput): Promise<string> {
  const id = generateDocId('mentee');
  const path = `mentees/${id}`;
  try {
    await setDoc(doc(db, 'mentees', id), {
      ownerUid: input.ownerUid,
      mentorUid: input.mentorUid,
      mentorName: sanitizeText(input.mentorName, FIELD_LIMITS.nameMax, 'Faculty Mentor'),
      studentUid: sanitizeText(input.studentUid || '', FIELD_LIMITS.idMax),
      enrollmentNo: sanitizeCodeId(input.enrollmentNo, `ITMR-${Date.now().toString().slice(-6)}`),
      name: sanitizeText(input.name, FIELD_LIMITS.nameMax, 'Student Mentee'),
      school: sanitizeText(input.school, FIELD_LIMITS.schoolMax),
      program: sanitizeText(input.program, FIELD_LIMITS.programMax),
      semester: Math.round(clampNumber(input.semester, 1, 10)),
      academicYear: sanitizeText(input.academicYear, 20, '2026-27'),
      attendancePct: Number(clampNumber(input.attendancePct, 0, 100).toFixed(1)),
      cgpa: Number(clampNumber(input.cgpa, 0, 10).toFixed(2)),
      backlogs: Math.round(clampNumber(input.backlogs, 0, 30)),
      learnerCategory: input.learnerCategory,
      riskLevel: input.riskLevel,
      guardianName: sanitizeText(input.guardianName, FIELD_LIMITS.nameMax, 'Parent / Guardian'),
      guardianRelation: sanitizeText(input.guardianRelation, 40, 'Parent'),
      guardianContactRef: sanitizeText(input.guardianContactRef, FIELD_LIMITS.guardianContactMax, 'Verified Office Record'),
      sessionsCount: 0,
      lastSessionDate: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMenteeRecord(
  menteeId: string,
  updates: Partial<{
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
    studentUid: string;
  }>,
): Promise<void> {
  const path = `mentees/${menteeId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = sanitizeText(updates.name, FIELD_LIMITS.nameMax);
    if (updates.school !== undefined) payload.school = sanitizeText(updates.school, FIELD_LIMITS.schoolMax);
    if (updates.program !== undefined) payload.program = sanitizeText(updates.program, FIELD_LIMITS.programMax);
    if (updates.semester !== undefined) payload.semester = Math.round(clampNumber(updates.semester, 1, 10));
    if (updates.academicYear !== undefined) payload.academicYear = sanitizeText(updates.academicYear, 20);
    if (updates.attendancePct !== undefined) payload.attendancePct = Number(clampNumber(updates.attendancePct, 0, 100).toFixed(1));
    if (updates.cgpa !== undefined) payload.cgpa = Number(clampNumber(updates.cgpa, 0, 10).toFixed(2));
    if (updates.backlogs !== undefined) payload.backlogs = Math.round(clampNumber(updates.backlogs, 0, 30));
    if (updates.learnerCategory !== undefined) payload.learnerCategory = updates.learnerCategory;
    if (updates.riskLevel !== undefined) payload.riskLevel = updates.riskLevel;
    if (updates.guardianName !== undefined) payload.guardianName = sanitizeText(updates.guardianName, FIELD_LIMITS.nameMax);
    if (updates.guardianRelation !== undefined) payload.guardianRelation = sanitizeText(updates.guardianRelation, 40);
    if (updates.guardianContactRef !== undefined) payload.guardianContactRef = sanitizeText(updates.guardianContactRef, FIELD_LIMITS.guardianContactMax);
    if (updates.studentUid !== undefined) payload.studentUid = sanitizeText(updates.studentUid, FIELD_LIMITS.idMax);

    await updateDoc(doc(db, 'mentees', menteeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenteeRecord(menteeId: string): Promise<void> {
  const path = `mentees/${menteeId}`;
  try {
    await deleteDoc(doc(db, 'mentees', menteeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listMenteeSessions(menteeId: string): Promise<MentoringSession[]> {
  const path = `mentees/${menteeId}/sessions`;
  try {
    const q = query(collection(db, 'mentees', menteeId, 'sessions'), orderBy('sessionDate', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<MentoringSession, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateSessionInput {
  mentee: MenteeProfile;
  mentorUid: string;
  mentorName: string;
  sessionDate: string;
  academicYear: string;
  mode: SessionMode;
  category: SessionCategory;
  discussionSummary: string;
  actionPlan: string;
  followUpDate: string;
  status: SessionStatus;
}

export async function createMentoringSession(input: CreateSessionInput): Promise<string> {
  const sessionId = generateDocId('sess');
  const path = `mentees/${input.mentee.id}/sessions/${sessionId}`;
  try {
    const batch = writeBatch(db);
    const sessionRef = doc(db, 'mentees', input.mentee.id, 'sessions', sessionId);
    const menteeRef = doc(db, 'mentees', input.mentee.id);

    batch.set(sessionRef, {
      menteeId: input.mentee.id,
      mentorUid: input.mentorUid,
      mentorName: sanitizeText(input.mentorName, FIELD_LIMITS.nameMax, 'Faculty Mentor'),
      menteeName: sanitizeText(input.mentee.name, FIELD_LIMITS.nameMax, 'Student Mentee'),
      enrollmentNo: sanitizeCodeId(input.mentee.enrollmentNo, 'ITMR-0000'),
      sessionDate: sanitizeText(input.sessionDate, 30, new Date().toISOString().slice(0, 10)),
      academicYear: sanitizeText(input.academicYear, 20, input.mentee.academicYear),
      mode: input.mode,
      category: input.category,
      discussionSummary: sanitizeText(input.discussionSummary, FIELD_LIMITS.summaryMax, 'Mentoring review conducted.'),
      actionPlan: sanitizeText(input.actionPlan, FIELD_LIMITS.actionPlanMax, 'Follow up next week.'),
      followUpDate: sanitizeText(input.followUpDate, 30, ''),
      status: input.status,
      menteeAckNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(menteeRef, {
      sessionsCount: (input.mentee.sessionsCount || 0) + 1,
      lastSessionDate: sanitizeText(input.sessionDate, 30, new Date().toISOString().slice(0, 10)),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMentoringSessionStatus(
  menteeId: string,
  sessionId: string,
  status: SessionStatus,
  menteeAckNote?: string,
): Promise<void> {
  const path = `mentees/${menteeId}/sessions/${sessionId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (menteeAckNote !== undefined) {
      payload.menteeAckNote = sanitizeText(menteeAckNote, FIELD_LIMITS.ackNoteMax);
    }
    await updateDoc(doc(db, 'mentees', menteeId, 'sessions', sessionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listParentOutreachLogs(menteeId: string): Promise<ParentOutreachLog[]> {
  const path = `mentees/${menteeId}/parentLogs`;
  try {
    const q = query(collection(db, 'mentees', menteeId, 'parentLogs'), orderBy('contactDate', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ParentOutreachLog, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateParentLogInput {
  menteeId: string;
  mentorUid: string;
  guardianName: string;
  contactChannel: ParentChannel;
  reason: string;
  outcome: string;
  contactDate: string;
}

export async function createParentOutreachLog(input: CreateParentLogInput): Promise<string> {
  const logId = generateDocId('plog');
  const path = `mentees/${input.menteeId}/parentLogs/${logId}`;
  try {
    await setDoc(doc(db, 'mentees', input.menteeId, 'parentLogs', logId), {
      menteeId: input.menteeId,
      mentorUid: input.mentorUid,
      guardianName: sanitizeText(input.guardianName, FIELD_LIMITS.nameMax, 'Parent / Guardian'),
      contactChannel: input.contactChannel,
      reason: sanitizeText(input.reason, FIELD_LIMITS.reasonMax, 'Attendance & academic review.'),
      outcome: sanitizeText(input.outcome, FIELD_LIMITS.outcomeMax, 'Guardian acknowledged.'),
      contactDate: sanitizeText(input.contactDate, 30, new Date().toISOString().slice(0, 10)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listSessionRequests(
  uid: string,
  role: UserRole,
  isAdmin: boolean,
): Promise<SessionRequest[]> {
  const path = 'sessionRequests';
  try {
    let q;
    if (isAdmin) {
      q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    } else if (role === 'mentee') {
      q = query(collection(db, path), where('studentUid', '==', uid), limit(40));
    } else {
      q = query(collection(db, path), where('mentorUid', '==', uid), limit(50));
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<SessionRequest, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSessionRequest(input: {
  studentUid: string;
  studentName: string;
  enrollmentNo: string;
  mentorUid: string;
  mentorName: string;
  preferredDate: string;
  topic: string;
  urgency: RequestUrgency;
}): Promise<string> {
  const reqId = generateDocId('req');
  const path = `sessionRequests/${reqId}`;
  try {
    await setDoc(doc(db, 'sessionRequests', reqId), {
      studentUid: input.studentUid,
      studentName: sanitizeText(input.studentName, FIELD_LIMITS.nameMax, 'Student Mentee'),
      enrollmentNo: sanitizeCodeId(input.enrollmentNo, 'ITMR-STU-01'),
      mentorUid: input.mentorUid,
      mentorName: sanitizeText(input.mentorName, FIELD_LIMITS.nameMax, 'Faculty Mentor'),
      preferredDate: sanitizeText(input.preferredDate, 30, new Date().toISOString().slice(0, 10)),
      topic: sanitizeText(input.topic, FIELD_LIMITS.topicMax, 'Academic progress consultation'),
      urgency: input.urgency,
      status: 'Pending',
      mentorResponse: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reqId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSessionRequest(
  requestId: string,
  updates: {
    status: RequestStatus;
    mentorResponse?: string;
    preferredDate?: string;
  },
): Promise<void> {
  const path = `sessionRequests/${requestId}`;
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (updates.mentorResponse !== undefined) {
      payload.mentorResponse = sanitizeText(updates.mentorResponse, FIELD_LIMITS.responseMax);
    }
    if (updates.preferredDate !== undefined) {
      payload.preferredDate = sanitizeText(updates.preferredDate, 30);
    }
    await updateDoc(doc(db, 'sessionRequests', requestId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Guarded one-time sample cohort seeding for ITM University Raipur (<= 10 mentees).
 * Invoked strictly by an explicit user button click and protected by `hasSeededSample`.
 */
export async function seedItmRaipurCohort(
  mentorUid: string,
  mentorName: string,
): Promise<boolean> {
  const mentorRef = doc(db, 'mentors', mentorUid);
  try {
    const mentorSnap = await getDoc(mentorRef);
    if (mentorSnap.exists() && mentorSnap.data().hasSeededSample === true) {
      return false;
    }

    const batch = writeBatch(db);
    const sampleMentees = [
      {
        enrollmentNo: 'ITMR2024BTCS014',
        name: 'Aarav Deshmukh',
        school: 'School of Engineering & Research (SoER)',
        program: 'B.Tech Computer Science & Engineering',
        semester: 5,
        academicYear: '2026-27',
        attendancePct: 89.5,
        cgpa: 8.64,
        backlogs: 0,
        learnerCategory: 'Advanced Learner' as LearnerCategory,
        riskLevel: 'Nominal' as RiskLevel,
        guardianName: 'Rajesh Deshmukh',
        guardianRelation: 'Father',
        guardianContactRef: 'Raipur · Verified Register',
        sessionSummary: 'Reviewed minor project milestones on Smart Campus Energy Analytics and IEEE paper submission.',
        actionPlan: 'Submit IEEE draft abstract before 20th; mentor for SIH 2026 problem statement.',
        mode: 'In-Person Cabin' as SessionMode,
        category: 'Slow / Advanced Learner Support' as SessionCategory,
        status: 'Completed' as SessionStatus,
        sessionDate: '2026-11-18',
      },
      {
        enrollmentNo: 'ITMR2024BTCS029',
        name: 'Ananya Verma',
        school: 'School of Engineering & Research (SoER)',
        program: 'B.Tech CSE (AI & Machine Learning)',
        semester: 5,
        academicYear: '2026-27',
        attendancePct: 68.0,
        cgpa: 6.12,
        backlogs: 2,
        learnerCategory: 'Slow Learner' as LearnerCategory,
        riskLevel: 'Intervention' as RiskLevel,
        guardianName: 'Sunita Verma',
        guardianRelation: 'Mother',
        guardianContactRef: 'Bhilai · Verified Register',
        sessionSummary: 'Discussed reasons for missed morning lab classes and backlog preparation in Discrete Mathematics.',
        actionPlan: 'Attend remedial bridge classes Tue/Thu 4 PM; submit weekly problem sets.',
        mode: 'Parent Conference' as SessionMode,
        category: 'Academic & Attendance' as SessionCategory,
        status: 'Acknowledged' as SessionStatus,
        sessionDate: '2026-11-24',
        parentLog: {
          channel: 'Phone Call' as ParentChannel,
          reason: 'Attendance dropped below 75% NAAC threshold (68%) with 2 active backlogs.',
          outcome: 'Mother confirmed morning commute schedule adjustment and agreed to bi-weekly progress check-ins.',
        },
      },
      {
        enrollmentNo: 'ITMR2025BBA041',
        name: 'Rohan Agrawal',
        school: 'School of Commerce, Management & Research (SoCMR)',
        program: 'BBA (Hons.)',
        semester: 3,
        academicYear: '2026-27',
        attendancePct: 81.2,
        cgpa: 7.45,
        backlogs: 0,
        learnerCategory: 'Balanced Learner' as LearnerCategory,
        riskLevel: 'Nominal' as RiskLevel,
        guardianName: 'Pradeep Agrawal',
        guardianRelation: 'Father',
        guardianContactRef: 'Raipur · Verified Register',
        sessionSummary: 'Mid-semester academic review and winter corporate internship readiness check.',
        actionPlan: 'Update placement cell resume and complete Excel financial modeling module.',
        mode: 'In-Person Cabin' as SessionMode,
        category: 'Career & Placement' as SessionCategory,
        status: 'Completed' as SessionStatus,
        sessionDate: '2026-11-15',
      },
      {
        enrollmentNo: 'ITMR2023BALLB008',
        name: 'Meera Tiwari',
        school: 'School of Law (SoL)',
        program: 'BA LL.B (Hons.)',
        semester: 7,
        academicYear: '2026-27',
        attendancePct: 92.4,
        cgpa: 8.91,
        backlogs: 0,
        learnerCategory: 'Advanced Learner' as LearnerCategory,
        riskLevel: 'Nominal' as RiskLevel,
        guardianName: 'Alok Tiwari',
        guardianRelation: 'Father',
        guardianContactRef: 'Bilaspur · Verified Register',
        sessionSummary: 'Moot court memorial feedback and High Court winter internship recommendation.',
        actionPlan: 'Finalize Constitutional Law brief and mentor 2nd-year moot team.',
        mode: 'In-Person Cabin' as SessionMode,
        category: 'Career & Placement' as SessionCategory,
        status: 'Completed' as SessionStatus,
        sessionDate: '2026-11-20',
      },
      {
        enrollmentNo: 'ITMR2025BTCE019',
        name: 'Karan Sahu',
        school: 'School of Engineering & Research (SoER)',
        program: 'B.Tech Civil Engineering',
        semester: 3,
        academicYear: '2026-27',
        attendancePct: 72.5,
        cgpa: 6.48,
        backlogs: 1,
        learnerCategory: 'Slow Learner' as LearnerCategory,
        riskLevel: 'Watchlist' as RiskLevel,
        guardianName: 'Mahesh Sahu',
        guardianRelation: 'Father',
        guardianContactRef: 'Durg · Verified Register',
        sessionSummary: 'Identified difficulty in Structural Analysis numericals; paired with peer study group.',
        actionPlan: 'Complete 4 lab make-up exercises and attend remedial clinic.',
        mode: 'Online Meet' as SessionMode,
        category: 'Academic & Attendance' as SessionCategory,
        status: 'Open' as SessionStatus,
        sessionDate: '2026-12-01',
        parentLog: {
          channel: 'Email' as ParentChannel,
          reason: 'Mid-term attendance watchlist (72.5%) and 1 backlog clearance plan.',
          outcome: 'Guardian acknowledged remedial timetable via official parent mail.',
        },
      },
      {
        enrollmentNo: 'ITMR2024MBA012',
        name: 'Priya Nair',
        school: 'School of Commerce, Management & Research (SoCMR)',
        program: 'MBA (Dual Specialization)',
        semester: 3,
        academicYear: '2026-27',
        attendancePct: 86.0,
        cgpa: 8.15,
        backlogs: 0,
        learnerCategory: 'Balanced Learner' as LearnerCategory,
        riskLevel: 'Nominal' as RiskLevel,
        guardianName: 'Suresh Nair',
        guardianRelation: 'Father',
        guardianContactRef: 'Nava Raipur · Verified Register',
        sessionSummary: 'Reviewed summer internship evaluation report and campus placement mock interview feedback.',
        actionPlan: 'Practice case-study rounds with Placement & Training cell.',
        mode: 'In-Person Cabin' as SessionMode,
        category: 'Career & Placement' as SessionCategory,
        status: 'Completed' as SessionStatus,
        sessionDate: '2026-11-28',
      },
      {
        enrollmentNo: 'ITMR2024BSHM007',
        name: 'Siddharth Joshi',
        school: 'School of Hospitality & Tourism Management (SoHTM)',
        program: 'B.Sc. Hospitality & Hotel Administration',
        semester: 5,
        academicYear: '2026-27',
        attendancePct: 77.8,
        cgpa: 7.30,
        backlogs: 0,
        learnerCategory: 'Balanced Learner' as LearnerCategory,
        riskLevel: 'Nominal' as RiskLevel,
        guardianName: 'Kavita Joshi',
        guardianRelation: 'Mother',
        guardianContactRef: 'Raipur · Verified Register',
        sessionSummary: 'Discussed industrial training placement preferences and culinary practical assessments.',
        actionPlan: 'Submit hotel chain preference sheet by Friday.',
        mode: 'Group Counseling' as SessionMode,
        category: 'Career & Placement' as SessionCategory,
        status: 'Acknowledged' as SessionStatus,
        sessionDate: '2026-12-02',
      },
      {
        enrollmentNo: 'ITMR2025BSBT011',
        name: 'Neha Patel',
        school: 'School of Life & Allied Sciences (SoLAS)',
        program: 'B.Sc. Biotechnology',
        semester: 3,
        academicYear: '2026-27',
        attendancePct: 62.0,
        cgpa: 5.85,
        backlogs: 2,
        learnerCategory: 'Slow Learner' as LearnerCategory,
        riskLevel: 'Intervention' as RiskLevel,
        guardianName: 'Dinesh Patel',
        guardianRelation: 'Father',
        guardianContactRef: 'Korba · Verified Register',
        sessionSummary: 'Addressed extended medical leave recovery and Biochemistry lab backlog schedule.',
        actionPlan: 'Submit medical certificate to Dean Office; attend daily 1-hour lab catch-up.',
        mode: 'Parent Conference' as SessionMode,
        category: 'Personal & Wellness' as SessionCategory,
        status: 'Open' as SessionStatus,
        sessionDate: '2026-12-04',
        parentLog: {
          channel: 'Parent-Teacher Meet' as ParentChannel,
          reason: 'Post-medical absence academic recovery plan (62% attendance).',
          outcome: 'Father met mentor in cabin; medical condonation & remedial lab plan signed.',
        },
      },
    ];

    for (let i = 0; i < sampleMentees.length; i++) {
      const m = sampleMentees[i];
      const menteeId = generateDocId(`itm${i + 1}`);
      const menteeRef = doc(db, 'mentees', menteeId);
      batch.set(menteeRef, {
        ownerUid: mentorUid,
        mentorUid,
        mentorName: sanitizeText(mentorName, FIELD_LIMITS.nameMax, 'Faculty Mentor'),
        studentUid: '',
        enrollmentNo: m.enrollmentNo,
        name: m.name,
        school: m.school,
        program: m.program,
        semester: m.semester,
        academicYear: m.academicYear,
        attendancePct: m.attendancePct,
        cgpa: m.cgpa,
        backlogs: m.backlogs,
        learnerCategory: m.learnerCategory,
        riskLevel: m.riskLevel,
        guardianName: m.guardianName,
        guardianRelation: m.guardianRelation,
        guardianContactRef: m.guardianContactRef,
        sessionsCount: 1,
        lastSessionDate: m.sessionDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const sessId = generateDocId(`s${i + 1}`);
      batch.set(doc(db, 'mentees', menteeId, 'sessions', sessId), {
        menteeId,
        mentorUid,
        mentorName: sanitizeText(mentorName, FIELD_LIMITS.nameMax, 'Faculty Mentor'),
        menteeName: m.name,
        enrollmentNo: m.enrollmentNo,
        sessionDate: m.sessionDate,
        academicYear: m.academicYear,
        mode: m.mode,
        category: m.category,
        discussionSummary: m.sessionSummary,
        actionPlan: m.actionPlan,
        followUpDate: '2026-12-18',
        status: m.status,
        menteeAckNote: m.status === 'Acknowledged' ? 'Noted action plan and remedial timetable.' : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (m.parentLog) {
        const plogId = generateDocId(`p${i + 1}`);
        batch.set(doc(db, 'mentees', menteeId, 'parentLogs', plogId), {
          menteeId,
          mentorUid,
          guardianName: m.guardianName,
          contactChannel: m.parentLog.channel,
          reason: m.parentLog.reason,
          outcome: m.parentLog.outcome,
          contactDate: m.sessionDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (mentorSnap.exists()) {
      batch.update(mentorRef, {
        hasSeededSample: true,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mentors/${mentorUid}`);
  }
}
