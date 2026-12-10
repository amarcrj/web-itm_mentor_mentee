/**
 * Phase 0: Security Test Suite Specification for ITM University Raipur NAAC Portal
 * Covers the "Dirty Dozen" adversarial payloads verified against DRAFT_firestore.rules / firestore.rules.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Mentee Create',
    collection: '/mentees/mentee_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Extra key isApproved rejected by data.keys().hasOnly(...).',
  },
  {
    id: 2,
    name: 'Self-Assigned Coordinator Role on User Registration',
    collection: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-admin users cannot set role: coordinator on create.',
  },
  {
    id: 3,
    name: 'Unverified Email Write Attempt',
    collection: '/mentees/mentee_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() requires request.auth.token.email_verified == true.',
  },
  {
    id: 4,
    name: 'Email Spoofing Admin Bypass',
    collection: '/users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() enforces email_verified == true before checking admin email.',
  },
  {
    id: 5,
    name: 'ID Poisoning with Oversized Document ID',
    collection: '/mentees/' + 'a'.repeat(150),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(menteeId) rejects IDs longer than 128 characters.',
  },
  {
    id: 6,
    name: 'Cross-Owner Impersonation on Mentee Create',
    collection: '/mentees/mentee_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().ownerUid must equal request.auth.uid.',
  },
  {
    id: 7,
    name: 'Orphaned Session Write',
    collection: '/mentees/non_existent_id/sessions/s1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Master Gate exists(/mentees/non_existent_id) rejects orphaned subcollection writes.',
  },
  {
    id: 8,
    name: 'Blanket User List Scraping',
    collection: '/users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII isolation limits /users list queries strictly to isAdmin().',
  },
  {
    id: 9,
    name: 'Mentee Tampering with Mentor Session Summary',
    collection: '/mentees/mentee_1/sessions/s1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Tier 2 mentee updates restrict affectedKeys() to status, menteeAckNote, updatedAt.',
  },
  {
    id: 10,
    name: 'Terminal State Re-opening on Completed Session',
    collection: '/mentees/mentee_1/sessions/s1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'existing().status != "Completed" blocks non-admin modifications after completion.',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collection: '/mentees/mentee_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().createdAt == request.time prevents backdated timestamps.',
  },
  {
    id: 12,
    name: 'Value Poisoning on Mentee Attendance Update',
    collection: '/mentees/mentee_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidMenteeProfile enforces attendancePct is number between 0 and 100.',
  },
];
