# Security Specification — Street Clash Global Leaderboard

## 1. Data Invariants
1. **No PII in Public Collection**: `/leaderboard/{entryId}` stores only public arcade score metadata (`playerName`, `score`, `fighter`, `opponent`, `arena`, `mode`, `roundsRecord`, `maxCombo`, `perfectRounds`, `authorId`, `createdAt`). Emails, phone numbers, and private profile fields are strictly forbidden via `hasOnly`.
2. **Verified Authorship on Create**: Creating a leaderboard score requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`) and `incoming().authorId == request.auth.uid`.
3. **Immutable Historical Scores**: Once submitted, scores cannot be altered (`allow update: if false`). Only the original author (verified) can delete their own entry.
4. **Bounded Values & Path Hardening**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), `score` is strictly bounded `0 <= score <= 100000`, `playerName` is `1..18` safe characters, enums (`fighter`, `opponent`, `arena`, `roundsRecord`) are strictly allowlisted, and `createdAt` must equal `request.time`.
5. **Scoped Public List Queries**: `allow list` validates `resource.data.score is int && resource.data.score >= 0` so all visitors can view the global leaderboard via score-filtered queries while enforcing rule-side schema safety.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Guest tries to write to `/leaderboard/hack1` without signing in.
2. **Unverified Email Create**: User with `email_verified: false` tries to create a score.
3. **Identity Spoofing**: Signed-in user `uid_A` submits `authorId: "uid_B"`.
4. **Shadow / Ghost Field Injection**: Valid payload plus extra field `isAdmin: true` or `email: "leak@example.com"`.
5. **Score Overflow / Negative Score**: Submitting `score: 9999999` or `score: -500` or `score: "9999"`.
6. **Client Timestamp Forgery**: Submitting a forged past/future `createdAt` instead of `request.time`.
7. **Name Resource Poisoning**: Submitting a 200-char `playerName` or HTML/script characters `<script>alert(1)</script>`.
8. **Invalid Enum Injection**: Submitting `fighter: "GOKU"` or `arena: "HACKED_MAP"`.
9. **Path Variable ID Poisoning**: Creating `/leaderboard/../../admin` or a 500-char document ID.
10. **Score Tampering via Update**: Original author attempts to `update` their `score` from `2500` to `99999`.
11. **Unauthorized Delete**: Signed-in user `uid_B` attempts to delete `uid_A`'s leaderboard entry.
12. **Unscoped / Unknown Collection Access**: Reading or writing `/users/uid_A` or `/admins/uid_A` (blocked by default-deny catch-all).
