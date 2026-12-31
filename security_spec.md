# Security Specification — AUTOMATION HUB

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **No PII in Firestore**: Learner emails, photos, and credentials live strictly in Firebase Authentication. `/users/{userId}` stores only `uid`, `displayName`, optional `learnerTitle`, `completedLessonIds`, `completedChallengeIds`, `quizBestScores`, `createdAt`, and `updatedAt`.
3. **Strict Owner Isolation**: `/users/{userId}` may only be read (`get`), created, or updated by a verified authenticated user whose `request.auth.uid == userId`. Listing and deletion are denied.
4. **Master Gate for Saved Programs**: `/users/{userId}/programs/{programId}` requires the parent `/users/{userId}` document to exist on create, enforces `ownerId == request.auth.uid` on every read/write/delete, and requires `resource.data.ownerId == request.auth.uid` on `list`.
5. **Path ID Hardening**: All `userId`, `programId`, `uid`, and `ownerId` fields must match `^[a-zA-Z0-9_\-]+$` (1–128 chars).
6. **Immutable Identity & Timestamps**: `uid`, `id`, `ownerId`, `language`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on update.
7. **Strict Schema & Bounds**: No shadow or privilege-escalation keys (`role`, `isAdmin`, `email`). `completedLessonIds` has at most 80 valid slug IDs, `completedChallengeIds` has at most 20 valid slug IDs, `quizBestScores` only accepts the 8 module quiz IDs with numeric values in `[0, 100]`, ST `code` is at most 32,768 chars, and Ladder `rungs` is a native list of at most 40 rung maps.
8. **Verified Writes**: Only verified accounts (`request.auth.token.email_verified == true`) access Firestore. Guest sessions save strictly to browser `localStorage`.

## 2. The "Dirty Dozen" Adversarial Payloads
Each payload below must be rejected (`PERMISSION_DENIED` / validation failure):

1. **Cross-User UID Spoof**: Authenticated as `user_a`, writes to `/users/user_b`.
2. **Body UID Mismatch**: Authenticated as `user_a`, writes to `/users/user_a` with `uid: "user_b"`.
3. **Privilege Escalation Field**: Includes shadow key `"isAdmin": true`.
4. **Role Injection Field**: Includes shadow key `"role": "admin"`.
5. **PII Leak Shadow Field**: Includes unexpected `"email": "victim@example.com"`.
6. **Unverified / Unauthenticated Write**: `auth` is `null` or `email_verified` is `false`.
7. **Oversized `displayName` (DoW)**: `displayName` exceeds 80 characters.
8. **Empty `displayName`**: `displayName` is `""`.
9. **Unbounded `completedLessonIds` (DoW)**: Array with 81+ entries, or `completedChallengeIds` with 21+ entries.
10. **Malformed Slug ID / Wrong Type**: `completedLessonIds` contains `[123]` or `["../etc/passwd"]`.
11. **Illegal Quiz Key**: `quizBestScores` contains `{ "legacy-track": 100 }` or `{ "adminTrack": 999 }`.
12. **Out-of-Range Score / Backdated Timestamp / Immutable Field Tamper / Program Owner Spoof**: `quizBestScores` value `150` or `-5`, backdated `updatedAt`, mutating `createdAt` or `language` on update, oversized ST `code` (> 32,768 chars), or saving a program with `ownerId !== request.auth.uid`.
