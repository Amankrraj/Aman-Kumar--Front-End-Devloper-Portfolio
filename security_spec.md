# Security Specification — Street Clash Global Leaderboard & 2P Online Rooms

## 1. Data Invariants
1. **No PII in Public Collection**: `/leaderboard/{entryId}` stores only public arcade score metadata (`playerName`, `score`, `fighter`, `opponent`, `arena`, `mode`, `roundsRecord`, `maxCombo`, `perfectRounds`, `authorId`, `createdAt`). Emails, phone numbers, and private profile fields are strictly forbidden via `hasOnly`.
2. **Verified Authorship on Create**: Creating a leaderboard score or duel room requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`) and author/host UID matching `request.auth.uid`.
3. **Room Code Isolation (Zero Enumeration)**: `/duelRooms/{roomCode}` allows single-document `get` ONLY for verified users who know the exact 6-character `^[A-Z0-9]{6}$` room code (`allow list: if false` prevents scraping active rooms).
4. **Immutable Ownership & Bounded Signaling Payloads**: `hostUid`, `roomCode`, and `createdAt` are immutable on `/duelRooms/{roomCode}`. `offerSdp` and `answerSdp` are strictly bounded to `<= 16384` chars. Updates are partitioned into strict action-based branches (`hostLobby`, `guestJoin`, `guestMatch`, `guestLeave`) using `affectedKeys().hasOnly(...)`.
5. **Master Gate on Subcollections**: `/duelRooms/{roomCode}/guestInput/{docId}`, `/duelRooms/{roomCode}/hostState/{docId}`, and `/duelRooms/{roomCode}/quickChat/{docId}` strictly enforce fixed single doc IDs (`current` / `latest`), `allow list: if false`, and `get()` against the parent `/duelRooms/{roomCode}` verifying `request.auth.uid` matches `hostUid` or `guestUid`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Guest tries to write to `/leaderboard/hack1` or `/duelRooms/ABC123` without signing in.
2. **Unverified Email Create**: User with `email_verified: false` tries to create a score or duel room.
3. **Identity Spoofing**: Signed-in user `uid_A` submits `authorId: "uid_B"` or `hostUid: "uid_B"`.
4. **Shadow / Ghost Field Injection**: Valid payload plus extra field `isAdmin: true` or `email: "leak@example.com"`.
5. **Score Overflow / Negative Score**: Submitting `score: 9999999` or `score: -500` or `score: "9999"`.
6. **Client Timestamp Forgery**: Submitting a forged past/future `createdAt` or `updatedAt` instead of `request.time`.
7. **Name Resource Poisoning**: Submitting a 200-char `playerName`/`hostName` or HTML/script characters `<script>alert(1)</script>`.
8. **Invalid Enum Injection**: Submitting `fighter: "GOKU"` or `arena: "HACKED_MAP"` or `status: "hacked"`.
9. **Path Variable ID Poisoning**: Creating `/duelRooms/../../admin` or `/duelRooms/abc123` (lowercase) or a 500-char document ID.
10. **Host Hijack via Update**: Joined guest attempts to overwrite `hostUid`, `hostFighter`, or `offerSdp` on `/duelRooms/{roomCode}`.
11. **Room Scraping via List**: Signed-in user attempts `getDocs(collection(db, 'duelRooms'))` to list active rooms (`allow list: if false`).
12. **Unauthorized Sync Subcollection Write**: Non-participant user attempts to write `/duelRooms/ABC123/hostState/current` or `/duelRooms/ABC123/guestInput/current`.
