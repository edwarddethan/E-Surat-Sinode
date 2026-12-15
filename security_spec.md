# Security Specification — E-Surat Sinode GMIT

## 1. Data Invariants
1. Every persistent record (`surat_masuk`, `surat_keluar`, `staff_accounts`, `menu_permissions`, `staff_memos`, `user_reminders`) must belong to an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`) and record an immutable `ownerUid == request.auth.uid` on creation.
2. Document IDs must match `^[a-zA-Z0-9_\\-]+$` and have length `<= 128` to block path poisoning.
3. All strings and bounded arrays (`disposisi <= 25`, `allowedRecipients <= 10`, `roles <= 10`, `isReadBy <= 50`) enforce strict `.size()` limits and first-element type checks when non-empty.
4. No blanket `isSignedIn()` reads or unscoped `allow list` rules are permitted: `allow list` and `allow get` enforce `isAdmin() || resource.data.ownerUid == request.auth.uid` so non-owners cannot query or scrape another user's records or PII (`staff_accounts`).
5. Temporal integrity: every document write enforces `incoming().updatedAt == request.time`.
6. Once an outgoing letter reaches terminal status `DIARSIPKAN`, non-admin users cannot modify its fields.
7. Non-admin users cannot self-assign `role == 'ADMIN'` on `/staff_accounts` creation or escalate `role` on update, nor write to `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Read or create `/surat_masuk/sm-1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Write `/surat_masuk/sm-1` with `email == 'edwarddethan09@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A (`uidA`) creates `/surat_masuk/sm-spoof` with `ownerUid: 'uidB'` -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: User A creates `/surat_keluar/sk-ghost` with valid fields plus `isVerified: true` -> `PERMISSION_DENIED`.
5. **Cross-Tenant List Scraping**: User B runs collection list query on `/surat_masuk` without ownership filter -> `PERMISSION_DENIED`.
6. **PII Leak on `staff_accounts`**: User B attempts `get` on `/staff_accounts/u1` owned by User A (`uidA`) -> `PERMISSION_DENIED`.
7. **Privilege Escalation via `staff_accounts`**: Non-admin User B creates `/staff_accounts/priv1` with `role: 'ADMIN'` -> `PERMISSION_DENIED`.
8. **Role Mutation on Update**: Non-admin User B updates their `/staff_accounts/staffB` changing `role` from `'STAF'` to `'ADMIN'` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Write `/surat_masuk/bad$id..1234` with invalid ID characters -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp**: Write `/surat_masuk/sm-time` with a hardcoded client `Timestamp` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Oversized Array / String Resource Poisoning**: Write `/surat_masuk/sm-huge` with `perihal` > 500 chars or `disposisi` > 25 items -> `PERMISSION_DENIED`.
12. **Terminal State Bypass**: Non-admin User A attempts to mutate `status` or `noSurat` on `/surat_keluar/sk-archived` whose existing `status == 'DIARSIPKAN'` -> `PERMISSION_DENIED`.
