# Security Specification — ITM University Raipur NAAC Mentor-Mentee Portal

## 1. Data Invariants
1. **Identity Integrity & Role Escalation Prevention**: Users can only register `/users/{userId}` with `role` in `['mentor', 'mentee']` and `uid == request.auth.uid`. Self-assigning `'coordinator'` or writing to `/admins/{userId}` is blocked unless performed by an existing verified IQAC Admin or the bootstrapped institutional admin (`amaraec1720@gmail.com` with `email_verified == true`).
2. **PII Isolation**: `/users/{userId}` contains private email and institutional IDs and is strictly restricted (`get`, `list`) to `isOwner(userId)` or `isAdmin()`. Public mentor discovery uses `/mentors/{mentorId}` which excludes private PII.
3. **Master Gate Relational Integrity**: Subcollections `/mentees/{menteeId}/sessions/{sessionId}` and `/mentees/{menteeId}/parentLogs/{logId}` MUST verify the parent `/mentees/{menteeId}` document exists and that the caller is the assigned `mentorUid`, `ownerUid`, linked `studentUid` (for session reads/acknowledgement), or `isAdmin()`.
4. **Temporal Integrity & Immortal Fields**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on both creation and update. `ownerUid` and `menteeId` remain immutable after creation.
5. **Terminal State Locking**: Once a `MentoringSession` or `SessionRequest` reaches `status == 'Completed'`, non-admin users cannot modify it.
6. **Zero-Trust Query Enforcement**: Every `allow list` rule enforces ownership/assignment directly via `resource.data` or `isAdmin()`, never delegating filtering to the client.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Mentee Create**: Adding `"isApproved": true` to `/mentees/{id}` -> Rejected by `data.keys().hasOnly(...)`.
2. **Self-Assigned Admin Role on User Registration**: Creating `/users/{uid}` with `"role": "coordinator"` -> Rejected by `role in ['mentor', 'mentee']` unless `isAdmin()`.
3. **Unverified Email Write**: Signed-in user with `email_verified: false` attempting to create `/mentees/{id}` -> Rejected by `isVerifiedUser()`.
4. **Email Spoofing Admin Bypass**: Token with `email: "amaraec1720@gmail.com"` and `email_verified: false` -> Rejected by `request.auth.token.email_verified == true` inside `isAdmin()`.
5. **ID Poisoning (1.5KB Document ID)**: Creating `/mentees/<1500-char-string>` -> Rejected by `isValidId(menteeId)`.
6. **Cross-Owner Impersonation**: Creating a mentee with `ownerUid: "other_user_uid"` -> Rejected by `incoming().ownerUid == request.auth.uid`.
7. **Orphaned Session Write**: Creating `/mentees/non_existent_id/sessions/s1` -> Rejected by Master Gate `exists(/databases/$(database)/documents/mentees/non_existent_id)`.
8. **Blanket User List Scraping**: Querying `collection(db, 'users')` without admin rights -> Rejected by `allow list: if isAdmin()`.
9. **Mentee Tampering with Mentor Summary**: Linked student (`studentUid`) updating `discussionSummary` or `actionPlan` on `/mentees/{id}/sessions/{sid}` -> Rejected by Tier 2 `affectedKeys().hasOnly(['status', 'menteeAckNote', 'updatedAt'])`.
10. **Terminal State Re-opening**: Non-admin updating a `Completed` mentoring session back to `Open` -> Rejected by `existing().status != 'Completed'`.
11. **Timestamp Forgery**: Submitting `createdAt: Timestamp(2020-01-01)` -> Rejected by `incoming().createdAt == request.time`.
12. **Value Poisoning on Update**: Updating `attendancePct` to a 500-character string or `-10` -> Rejected by `isValidMentee(incoming())` type and range checks (`attendancePct is number && attendancePct >= 0 && attendancePct <= 100`).
