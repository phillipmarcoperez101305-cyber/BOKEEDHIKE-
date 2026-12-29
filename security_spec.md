# TrailPass Security Specification (Phase 0)

## Data Invariants
1. A trail status, fee, or daily cap update can only be written by a verified Tourism/LGU admin.
2. A guide's public profile contains no email or phone PII; contact data lives under `/guides/{guideId}/private/contact` accessible only by the guide owner or admin.
3. A guide cannot self-verify their accreditation ID (`verificationStatus` updates are admin-only).
4. A permit cannot exist without an existing `trailId` and `guideId`, and `hikerUid` must match `request.auth.uid` on creation.
5. Permits must enter at `status == 'Pending'` and advance strictly along valid state transitions (`Pending -> Confirmed -> Active -> Completed`, or `Pending/Confirmed -> Cancelled`). Terminal states (`Completed`, `Cancelled`) are locked except for admin overrides.
6. Every `createdAt` and `updatedAt` timestamp must equal `request.time`.

## Dirty Dozen Adversarial Payloads
1. Unverified email admin spoof writing to `/trails/mt-apo-kapatagan` (`email_verified: false`). -> `PERMISSION_DENIED`
2. Non-admin hiker updating `dailyCap` on `/trails/mt-apo-kapatagan`. -> `PERMISSION_DENIED`
3. Shadow field injection (`isVerified: true`) during permit creation. -> `PERMISSION_DENIED`
4. Identity spoofing (`hikerUid: "victim_uid"`) on permit creation. -> `PERMISSION_DENIED`
5. Self-verification attack (`verificationStatus: "Verified"`) by guide owner. -> `PERMISSION_DENIED`
6. State shortcutting (`status: "Completed"`) directly on permit creation. -> `PERMISSION_DENIED`
7. Value poisoning (`hikerCount: 999` or negative fee) on permit creation. -> `PERMISSION_DENIED`
8. Terminal state tampering (changing `Completed` permit back to `Pending` by guide). -> `PERMISSION_DENIED`
9. Client timestamp forgery (`createdAt: "2020-01-01T00:00:00Z"`). -> `PERMISSION_DENIED`
10. Document ID poisoning (1,500-char ID or invalid characters `$#`). -> `PERMISSION_DENIED`
11. Unauthorized PII read on `/guides/g-1/private/contact` by another hiker. -> `PERMISSION_DENIED`
12. Unscoped blanket list query on `/permits` by a non-admin hiker without filtering `hikerUid` or `guideUid`. -> `PERMISSION_DENIED`
