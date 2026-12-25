# Security Specification — Sai Anandam School Photo

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched denies all read and write access.
2. **Host / Admin Identity**: Only a verified Google account matching the bootstrapped host email (`saianandam05@gmail.com` with `email_verified == true`) OR a document in `/admins/{uid}` is granted admin privileges.
3. **Public Read Scope (Zero PII)**: `/meta/settings`, `/stories/{storyId}`, and `/albums/{albumId}` contain no personal contact details and are publicly readable.
4. **PII Isolation**: `/submissions/{submissionId}` holds submitter `contact` (email/phone) and is readable, listable, updatable, and deletable **only** by `isAdmin()`.
5. **Verified Community Submissions**: Creating a `/submissions/{submissionId}` requires a verified signed-in user (`request.auth.token.email_verified == true`), `authorUid == request.auth.uid`, `status == 'pending'`, and server timestamps (`request.time`).
6. **Story & Album Editing**: Creating, editing, replacing/reordering photos, or deleting any `/stories/{storyId}`, `/albums/{albumId}`, or `/meta/settings` requires `isAdmin()`.
7. **Reaction Guard**: Non-admin verified users may update `/stories/{storyId}` **only** on `['reactions', 'updatedAt']`, where each counter is a non-negative integer shifting by at most `1` from the existing count.
8. **Path ID & Size Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars). Every string and array enforces `.size()` bounds. No `data:` blobs or invalid URLs are accepted in Firestore fields.
9. **Immutable Fields & Temporal Integrity**: `id`, `ownerUid`, `authorUid`, and `createdAt` cannot change after creation. `createdAt` and `updatedAt` must equal `request.time`.
10. **Terminal Status Lock**: Once a submission moves from `pending` to `approved` or `rejected`, non-admins cannot alter it (and admins have an explicit `isAdmin()` override).

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Story Create**: Adding `isFeatured: true` or `isAdmin: true` → rejected by `hasOnly(...)`.
2. **Spoofed Admin Email (`email_verified: false`)**: Email equals `saianandam05@gmail.com` with `email_verified: false` → rejected by `isAdmin()`.
3. **Self-Assigned Admin Role**: Non-admin writing `/admins/{ownUid}` → rejected by `isAdmin()`.
4. **Submission PII Scraping (`list` / `get`)**: Non-admin querying `/submissions` → rejected by `isAdmin()`.
5. **Forged Submission Author**: Signed-in user creating submission with `authorUid: "someone-else"` → rejected by `authorUid == request.auth.uid`.
6. **Submission Status Shortcut**: Creating submission with `status: "approved"` → rejected by `status == 'pending'`.
7. **Non-Admin Editing Story Title/Photos**: Signed-in parent calling `update` on `/stories/s1` changing `title` or `photos` → rejected by `affectedKeys().hasOnly(['reactions', 'updatedAt'])`.
8. **Reaction Counter Inflation**: Signed-in user setting `reactions.cherish` from `3` to `9999` → rejected by `delta <= 1` check.
9. **ID Poisoning**: Creating `/albums/<1500-char string>` or `/stories/bad/../../id` → rejected by `isValidId()`.
10. **Base64 / JavaScript URL Injection**: Setting `coverUrl: "javascript:alert(1)"` or huge `data:image/...` string → rejected by safe URL regex + max length.
11. **Client Timestamp Tampering**: Sending `createdAt: 2020-01-01` instead of `serverTimestamp()` → rejected by `== request.time`.
12. **Mutating Immutable `ownerUid` / `createdAt`**: Updating a story or submission to rewrite `createdAt` or `ownerUid` → rejected by immutability guards.
