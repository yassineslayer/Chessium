# Chessium Firestore Security Specification

## 1. Data Invariants
1. A user account document `/users/{userId}` can only be read, created, or updated by its verified owner (`request.auth.uid == userId && email_verified == true`) or an administrator.
2. Saved games `/users/{userId}/games/{gameId}` require the parent `/users/{userId}` document to exist (Master Gate), `ownerId == request.auth.uid`, and valid game fields within strict size limits (`pgn <= 12000` chars). Saved games are immutable once recorded (no partial tampering), and only the owner or admin may delete them.
3. Chat reports `/chatReports/{reportId}` can be created by verified signed-in users (`reporterId == request.auth.uid`, initial `status == 'open'`), and can only be read, listed, or resolved (`status` transition) by an administrator (`isAdmin()`). Once a report reaches a terminal status (`reviewed` or `dismissed`), non-admin updates are blocked and terminal fields cannot be rewritten by users.
4. Public leaderboard entries `/leaderboard/{userId}` contain strictly non-PII fields (never emails), are bounded to `limit <= 50` on list queries, require the parent `/users/{userId}` profile to exist on creation, and can only be written or updated by the verified owner (`request.auth.uid == userId && email_verified == true`) or admin.
5. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`. Document IDs must match `^[a-zA-Z0-9_-]+$` and be `<= 128` characters.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on User Create**: `{ uid: "other_uid", displayName: "Bob", botElo: 800, puzElo: 800, wonBots: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }` written to `/users/attacker_uid`.
2. **Shadow Field Injection on User Create**: Valid `UserAccount` fields plus `{ isAdmin: true, role: "admin" }`.
3. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempting to create `/users/{uid}`, `/leaderboard/{uid}`, or `/chatReports/{id}`.
4. **PII Leak (Cross-User Get)**: Authenticated User B calling `getDoc(/users/userA)` to read User A's `email`.
5. **Blanket User List**: Any non-admin authenticated user calling `getDocs(/users)` to scrape emails.
6. **Self-Assigned Admin Escalation Update**: Owner updating `/users/{uid}` with `affectedKeys` containing `uid` or `createdAt` or an extra ghost field.
7. **Orphaned Game / Leaderboard Write (Master Gate Bypass)**: Writing `/users/{uid}/games/game1` or `/leaderboard/{uid}` when parent `/users/{uid}` does not exist.
8. **Resource Poisoning on Game PGN / Leaderboard Avatar**: Writing `/users/{uid}/games/game1` with `pgn` of length `25000` (> `12000` cap) or `/leaderboard/{uid}` with `avatar` > `64` chars or `blitz: 99999`.
9. **Client Timestamp Forgery**: Writing `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Forged Report / Leaderboard Owner**: User A creating `/chatReports/rep1` with `reporterId: "userB"` or writing `/leaderboard/userB`.
11. **Report Pre-Closing**: User A creating `/chatReports/rep1` with `status: "reviewed"` instead of `"open"`.
12. **Non-Admin Reading/Listing Reports & Unbounded Leaderboard List**: Regular signed-in user calling `getDocs(/chatReports)` or `getDocs(collection(db, "leaderboard"))` without `limit <= 50`.
