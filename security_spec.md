# Security Specification — Amy's Droomwolkje (Firestore)

## 1. Data Invariants
1. **Default-deny isolation**: Unauthenticated users and authenticated users who are NOT the verified admin (`kevin@sleeckx.be`) or explicitly listed in `/workspaces/amy/members/{email}` with `email_verified == true` can read or write zero documents.
2. **Email verification**: No email-based role check succeeds unless `request.auth.token.email_verified == true`.
3. **Least-privilege roles**:
   - `admin` (`kevin@sleeckx.be`, verified): full access including managing authorized emails.
   - `parent`: read/write access to daily state, logs, worries, settings, and parent PIN; cannot list or edit `/members`.
   - `therapist`: read-only access to `/logs` and `/config/settings` (ritual step labels for PDF exports); cannot read `parentLock` (tablet PIN), `worries`, `members`, or write any document.
4. **No shadow fields / strict schemas**: Every write passes a dedicated `isValid*` helper checking required keys, allowed keys (`hasOnly`), types, and max string/list sizes.
5. **Immutable identity & temporal integrity**: Server timestamps (`request.time`) and `updatedByUid`/`ownerUid == request.auth.uid` are strictly enforced; `id`, `date`, `email`, `ownerUid`, and `createdAt` cannot be altered on update.
6. **PII isolation**: Only `admin` can `list` `/workspaces/amy/members`. Other invited users may only `get` their own membership document.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Unauthenticated read of `/workspaces/amy/logs/2026-12-26`** -> DENIED
2. **Authenticated stranger reading `/workspaces/amy/logs`** -> DENIED
3. **Spoofed admin email (`kevin@sleeckx.be` with `email_verified: false`)** -> DENIED
4. **Therapist attempting to update `/workspaces/amy/logs/2026-12-26`** -> DENIED
5. **Therapist attempting to read `/workspaces/amy/config/parentLock` (tablet PIN)** -> DENIED
6. **Therapist attempting to read `/workspaces/amy/worries`** -> DENIED
7. **Parent attempting to add themselves or someone else to `/workspaces/amy/members`** -> DENIED
8. **Parent attempting to `list` `/workspaces/amy/members` (email enumeration)** -> DENIED
9. **Admin attempting to delete their own bootstrap lock account** -> DENIED
10. **Shadow field injection (`isAdmin: true`) inside an `EveningLog` write** -> DENIED
11. **Value poisoning (`parentNote` > 3000 chars or `pinCode: "abcd"`)** -> DENIED
12. **Path/ID poisoning (`logDate: "not-a-date"` or `date` mismatch with document ID)** -> DENIED
