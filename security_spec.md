# Security Specification & Payload-First TDD (`Online Work`)

## 1. Data Invariants
1. **Identity Integrity**: Every `jobs/{jobId}`, `skillProfiles/{profileId}`, and `users/{userId}` write must come from an email-verified authenticated user (`request.auth.token.email_verified == true`), and `authorId` / `uid` must strictly equal `request.auth.uid`.
2. **Moderation Integrity**: Non-admin users creating a `job` must set `status == 'pending'` and cannot self-approve (`status == 'approved'`). Only the verified owner admin (`mda413699@gmail.com`) or an admin in `/admins/{uid}` may transition job status to `approved` or `rejected`.
3. **Immutable Provenance**: `authorId`, `uid`, and `createdAt` are immutable on update; `createdAt` and `updatedAt` must equal `request.time`.
4. **PII Isolation**: `/users/{userId}` contains private account records and is readable only by the owning user or verified admin (`list` restricted to admins).
5. **Query Security**: Public list queries on `/jobs` and `/skillProfiles` must evaluate `resource.data.status == 'approved'` (or owner/admin access), preventing unapproved/pending/rejected documents from leaking in list queries.
6. **Size & Schema Bounds**: Every string field enforces strict `.size()` bounds and allowed-key `hasOnly()` checks to prevent shadow fields and payload exhaustion.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Approved Job Creation**: Non-admin user creates `/jobs/job1` with `status: 'approved'`. Expected: `PERMISSION_DENIED`.
2. **Author Spoofing**: User A creates `/jobs/job2` with `authorId: 'user-b-uid'`. Expected: `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection**: User creates `/skillProfiles/prof1` with extra field `isVerified: true`. Expected: `PERMISSION_DENIED`.
4. **Admin Email Spoof (Unverified Email)**: User signs in with `email: 'mda413699@gmail.com'` and `email_verified: false`, attempts to approve a job. Expected: `PERMISSION_DENIED`.
5. **Privilege Escalation on User Profile**: Member updates `/users/{uid}` setting `role: 'admin'`. Expected: `PERMISSION_DENIED`.
6. **Cross-User Profile Read (PII)**: User A tries `get(/users/userB)`. Expected: `PERMISSION_DENIED`.
7. **Unauthenticated List of Pending Jobs**: Guest queries `/jobs` without `where('status', '==', 'approved')`. Expected: `PERMISSION_DENIED`.
8. **Invalid Document ID Poisoning**: User tries to create `/jobs/invalid$id*with!chars`. Expected: `PERMISSION_DENIED`.
9. **Oversized Description DoS**: User creates `/jobs/job3` with 5,000-character `description` (> 2000 limit). Expected: `PERMISSION_DENIED`.
10. **Client-Forged Timestamp**: User creates `/jobs/job4` with `createdAt` set to a past client timestamp instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
11. **Non-Owner Job Deletion**: User B tries to delete `/jobs/jobOwnedByUserA`. Expected: `PERMISSION_DENIED`.
12. **Immutable Author Mutation**: Owner tries to update `/jobs/job1` and change `authorId` or `createdAt`. Expected: `PERMISSION_DENIED`.
