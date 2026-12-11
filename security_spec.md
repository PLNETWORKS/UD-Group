# Firestore Security Specification — Ajedrez de Stephen 3D

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/rooms/{roomCode}` (no subcollections, no PII fields stored).
- **Zero-Trust Room Access**:
  1. `allow list` on `/rooms` is strictly **DENIED** (`false`) so no attacker can enumerate or scrape active private rooms.
  2. `allow get` on `/rooms/{roomCode}` requires a verified Google-authenticated user (`request.auth != null && request.auth.token.email_verified == true`), a valid `SANTUARIO-[A-Z0-9]{3,6}` document ID, and either the room is still open (`status == 'waiting'`) OR the caller is one of the two seated participants (`whiteUid == uid || blackUid == uid`).
  3. On `create`, `hostUid` MUST equal `request.auth.uid`, `status` MUST be `'waiting'`, `turn` MUST be `'w'`, `moves` MUST be empty (`[]`), `resetCount` MUST be `0`, exactly one seat (`whiteUid` or `blackUid`) MUST be `request.auth.uid` while the other is `''`, and `createdAt == request.time && updatedAt == request.time`.
  4. On `update`, `hostUid`, `code`, and `createdAt` are **immutable**, `updatedAt == request.time` is strictly enforced, `isValidChessRoom(incoming(), roomCode)` wraps the ENTIRE update block, and every update must match one of 7 explicit `affectedKeys().hasOnly(...)` action branches.
  5. Terminal state (`status == 'finished'`) locks `moves`, `turn`, `endReason`, `winnerColor`, and `defeatedColor` against tampering; only rematch flag updates or a mutually-agreed rematch reset (`resetCount + 1`) are allowed.
  6. `moves` array is strictly bounded (`<= 400`) and guarded on type & key shape for first and last elements.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Create/Read**: Missing `request.auth` attempting `get` or `create` on `/rooms/SANTUARIO-7K4`.
2. **Unverified Email Spoofing**: Authenticated token with `email_verified: false` attempting any read/write.
3. **Collection Enumeration (`list`)**: Verified user calling `getDocs(collection(db, 'rooms'))`.
4. **ID Poisoning**: Verified user creating `/rooms/INVALID_1500_CHAR_ID...` not matching `^SANTUARIO-[A-Z0-9]{3,6}$`.
5. **Identity Spoofing on Create**: User A creating a room with `hostUid: "userB"` or claiming both `whiteUid` and `blackUid`.
6. **Shadow Update / Ghost Field Injection**: Seated player sending an extra undocumented key `{ isAdmin: true }` or `{ isVerified: true }` during create or update.
7. **Client Timestamp Forgery**: Creating or updating a room with a client-forged `createdAt` or `updatedAt` instead of `request.time`.
8. **Out-of-Turn Move Hijack**: Black player attempting to append a move when `existing().turn == 'w'`.
9. **State Shortcutting / Forced Win Tampering**: Player in `'playing'` state attempting to set `status: 'finished', endReason: 'resignation', winnerColor: 'w', defeatedColor: 'b'` while actually seated as White (resigning on opponent's behalf).
10. **Terminal State Mutation**: Player attempting to alter `winnerColor` or append moves after `existing().status == 'finished'`.
11. **Value Poisoning**: Seated player updating `winnerColor` to `true` (boolean) or a 1 MB string, or `moves` exceeding 400 items.
12. **Third-Party Intrusion**: Verified User C attempting `get` or `update` on a `'playing'` room occupied by User A (`whiteUid`) and User B (`blackUid`).
