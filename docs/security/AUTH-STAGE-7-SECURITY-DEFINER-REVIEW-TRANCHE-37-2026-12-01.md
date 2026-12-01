# Stage 7 Security-Definer Manual Review — Tranche 37

**Review date:** 1 December 2026  
**Status:** Accepted after exact-merge protected baseline gates 51 and 54–56 passed on commit `e8ab67d8`; overall Stage 7 remains blocking due to later independent step-72 portal migration failure.  
**Cumulative accepted count:** **177/202 (87.6%)**; this tranche contributes 5 accepted signatures.  
**Scope:** five exact Production user-bound SECURITY DEFINER signatures split between the Stage 3 issuer draft (four) and Stage 7 post-Stage-3 issuer draft (one).

## Production catalog evidence (read-only)

All five signatures were resolved on Production DB2 `mvdczyitbkxkldjughor` through catalog-only SELECTs. All are owned by `postgres`, PL/pgSQL, and SECURITY DEFINER. Their exact ACL is `{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}`; `anon` and `PUBLIC` have no EXECUTE. The exact production source/definition hashes and search paths are:

| Exact signature | `prosrc` MD5 | Definition MD5 | `search_path` |
|---|---|---|---|
| `check_registration_eligibility(uuid,text)` | `7349b86c555079f55d6dc560e4dde55a` | `908ea59eb3d78f774c9eef79f6d0a729` | `public` |
| `get_organizer_payment_config()` | `2464eaafdd9fcd534886a2336161b608` | `3ad292b0288832e81800a7a76006eb99` | `public, private` |
| `list_claimable_organizer_vouchers()` | `319c92afd67f36e7ba574fbe8f592aa4` | `961380d59195411262b062088a0e6be1` | `public, private` |
| `validate_organizer_voucher(text,text,text)` | `a1f9ce863fa59858022cfa4a2fcebfe8` | `b60bd63227c4f950c2c31ba31aa50532` | `public, private` |
| `validate_organizer_voucher(text)` | `e84c0154c453c3a61932847bf9921a2d` | `3717e0851ce9195ff32fa26a1b4f0fa2` | `public, private` |

The split is intentional: Stage 3 already replaces the four organizer/payment/voucher functions; the Stage 7 post-Stage-3 draft adds only `check_registration_eligibility(uuid,text)`. PR #403/#404 and their contract files pin the exact source and definition fingerprints, metadata and issuer-first guards.

## Manual security review

1. **`check_registration_eligibility(uuid,text)` — caller-bound eligibility.** The draft checks the Better Auth issuer before resolving `auth.uid()`. Existing-registration lookup is bound to that UID; grade allowlist and reserved participant capacity remain server-side. It accepts no arbitrary user ID. It invokes `sync_competition_registration_status(p_competition_id)` only after issuer authentication. The helper's inspected Production definition only transitions the specified competition between Published/Registration Open/Registration Closed when its configured timestamps are reached; it uses a row lock and does not accept caller-supplied status. The runtime regression seeds the identity in the rollback fixture and calls the exact eligibility route.
2. **`get_organizer_payment_config()` — public display configuration.** The function checks issuer and authenticated UID before reading the single global setting. The returned UI contract contains only manual-transfer display fields and Midtrans environment/client key. The inspected `admin_save_organizer_payment_config(jsonb)` function requires Admin and reconstructs a strict JSON object from those public fields; it does not persist a secret key. This is intentionally user-readable payment instruction/configuration, not a server credential endpoint.
3. **`list_claimable_organizer_vouchers()` — organizer membership.** The function checks issuer and UID, resolves an organizer only where the caller is owner or an active member, then returns only active vouchers inside their validity window and a claimed flag for that organizer. It takes no caller-supplied organizer ID and does not expose another member's private claim rows.
4. **`validate_organizer_voucher(text,text,text)` — preview only.** The overload validates active state, start/end time, remaining use quota, target plan and billing period, and free-plan matching. It is non-mutating. The final `create_organizer_plan_order(...)` path independently locks and revalidates the voucher, plan, period, usage limit, and organizer owner/Admin authority before writing the order.
5. **`validate_organizer_voucher(text)` — legacy preview overload.** It checks format, active state and used count, but does not check the start/end window or target plan/period. Repository search found no current frontend call to this one-argument overload; the current commerce service uses the three-argument overload. The order-creation RPC independently enforces all relevant expiry, quota, plan and period checks, so the legacy preview cannot bypass transaction validation. Keep this overload documented as legacy and do not use it for purchase decisions; its simplification/removal belongs to a separate API-canonicalization review, not this issuer migration.

## Regression and acceptance coverage

- Stage 3 regression includes all four Stage 3-owned signatures in the exact legacy-issuer denial / Better Auth path matrix, including both voucher overloads.
- Stage 7 post-Stage-3 regression and contract cover the fifth signature, `check_registration_eligibility(uuid,text)`, with a rollback-only synthetic identity and a real RPC call.
- Static contracts pin the Production source/definition fingerprints, original ACL/search_path/return contracts, issuer-before-UID ordering, and the split between four Stage 3 functions and one post-Stage-3 function.
- The code is already merged via PR #403 and #404, and their PR checks passed. This does **not** substitute for the protected Auth Production Schema Baseline.

Production DB2 inspection for this tranche was SELECT-only. No Production DDL/DML, grants, policies, roles, accounts, user-linked data, Worker deployments, DNS or secret changes were made.

## Acceptance gate

**Tranche 37 remains pending and does not change the accepted count** until a protected Auth Production Schema Baseline succeeds on a commit containing the exact merged #403/#404 work (and any later baseline-affecting Stage 3 changes). The 90/90 run #46475666288 predates these tranches and is not evidence for them. Production remains **NO-GO**.


## Disposable schema-restore ACL normalization note — 1 December 2026

The first post-merge protected baseline attempt for PR #405 (run [#46550939487](https://github.com/taufx98/sykabelajar4.0/actions/runs/46550939487)) stopped at Stage 3 application step 51. The live Production source/definition hashes, owner, SECURITY DEFINER flag and `search_path` all matched, but the schema-only restore had four ACL entries rather than the exact three Production entries: the restored function carried one default PUBLIC EXECUTE entry. The strict preflight rejected that harmless restore default before any Tranche 37 replacement or runtime test.

The Stage 3 draft now accepts only either (a) the exact three explicit Production grants or (b) those same three explicit grants plus exactly one non-grantable PUBLIC EXECUTE from postgres. It rejects anon, other grantees, other privileges, grantable privileges, wrong grantors, missing expected roles, or additional ACL entries. It then revokes only PUBLIC on the disposable restore, verifies the exact three-role ACL and anon denial, and only afterwards creates the Stage 3 RPC metadata/ACL snapshot. The replacements and postflight therefore preserve the exact Production ACL shape. This normalization is not applied to Production and does not change the live database.


## Follow-up ACL diagnostic — 1 December 2026

After PR #408's restore-only PUBLIC normalization, protected baseline run [#46591453240](https://github.com/taufx98/sykabelajar4.0/actions/runs/46591453240) still failed at Stage 3 Tranche 37 preflight step 51. The matched Production source/definition, owner, SECURITY DEFINER and search_path remained exact; ACL diagnostics reported `acl_count=4`, one bad entry, but `public_default_entries=0`. The three required Production grants (postgres, authenticated, service_role) were each present exactly once. Therefore the extra restore ACL is **not PUBLIC**, and this review does not assume it is anon or any other role.

A diagnostic-only follow-up adds the raw `proacl` and a per-entry rendering (grantee name/OID, grantor name/OID, privilege and grantable flag) to the fail-closed exception. No broader ACL is accepted or revoked by this diagnostic. Once the exact fourth entry is known, only a proven schema-restore artifact can be normalized on the disposable restore; unknown or unexpected ACLs continue to fail closed. Production remains read-only and Stage 7 remains NO-GO.


## Exact Tranche 37 restore ACL identified — 1 December 2026

Protected baseline run [#46592615321](https://github.com/taufx98/sykabelajar4.0/actions/runs/46592615321), on the disposable schema-only restore, emitted the exact ACL for `get_organizer_payment_config()`:

```text
{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}
```

All four entries were EXECUTE, granted by postgres, and non-grantable. The three Production grantees were present exactly once. The sole extra entry was a direct `anon` EXECUTE grant, not PUBLIC; the earlier PR #408 normalization only removed PUBLIC and therefore could not resolve it. Function source/definition MD5, owner, SECURITY DEFINER and `search_path` continued to match Production.

The corrected preflight now permits no extra principals except at most one direct anon EXECUTE and at most one PUBLIC EXECUTE (both non-grantable, postgres-granted), while requiring exactly one each of postgres/authenticated/service_role and an ACL-entry count equal to those explicit components. It revokes both anon and PUBLIC only on the disposable restore. The postflight requires exactly three ACL entries, authenticated/service_role/postgres EXECUTE, anon denial, and no unknown grantee or privilege. No Production ACL is changed.


## Final acceptance — 1 December 2026

This tranche is accepted based on protected Auth Production Schema Baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389) on exact merge commit `e8ab67d8bbf3f481b96aa678e9db89b228ed93c8`. The tranche's required disposable-restore issuer/ACL application and runtime acceptance gates passed: step 51 (Stage 3 Better Auth user-bound issuer guards), step 54 (owner-scoped payment issuer guards), step 55 (post-Stage-3 issuer/ACL verification), and step 56 (post-Stage-3 runtime acceptance). This tranche contributes 5 signatures to cumulative accepted manual review **177/202 (87.6%); 25 remain**.

The run later stopped at step 72 in a separate portal password-lookup migration due to a stale post-Stage-3 fingerprint and an issuer-before-UID regression in two replacement RPCs. That independent blocker is being corrected in PR #416, merged as `d6bcc2232c7b0a50815cc974935aef1702c88dac`; the protected baseline is rerunning as [#46698104232](https://github.com/taufx98/sykabelajar4.0/actions/runs/46698104232). The later step-72 failure does not invalidate this tranche's already-passed acceptance gates.
