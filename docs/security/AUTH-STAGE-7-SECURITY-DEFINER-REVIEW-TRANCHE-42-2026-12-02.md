# Stage 7 SECURITY DEFINER review — Tranche 42

Date: 2 December 2026  
Status: **Accepted after exact-merge protected Auth Production Schema Baseline #47006166997 passed 90/90 on commit `5d90f0203126ae0fca3d6076f042610d4fbb1734`.**  
Scope: four Admin/organizer SECURITY DEFINER RPCs from the immutable 202-function Production triage.  
Cumulative accepted manual review is **190/202 (93.6%); 12 remain**. This tranche contributes three unique signatures; `save_organizer_competition(...)` was re-reviewed but was already accepted in Tranche 36.

## Production source and metadata snapshot

The four exact signatures below were inspected using read-only catalog queries against Production DB2 `mvdczyitbkxkldjughor`. The current Production fingerprints match the immutable 21 November triage. Every function is owned by `postgres`, is `SECURITY DEFINER`, is PL/pgSQL, denies anon/PUBLIC EXECUTE, and grants EXECUTE only to `authenticated`, `service_role`, and `postgres`.

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return | `search_path` |
|---|---|---|---|---|
| `prepare_collective_certificate(uuid)` | `11f192433b9b4b2564b7c2f45af3cbad` | `4f5cf926f1e2e45a75348b2764dd62ce` | `collective_certificates` | `public, private, pg_catalog` |
| `quote_collective_registration(uuid,uuid[],text)` | `addbcaaaffa11ad330d5ba09645704f7` | `e778723970c2e96c50fafebd1a666f50` | `jsonb` | empty |
| `save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz,text[],text[],text[],text[],text,text,text)` | `f6d0123a8e48e8e48bdcecdcccbd6660` | `83aa3589737ad9df382ad8c313c24806` | `competitions` | `public, private` |
| `set_profile_verification(uuid,text)` | `156b7bb7b991d0977c7e35352b3c6a37` | `4c356d30f34f4259e8a7c872e24a0744` | `profiles` | `public, private` |

The exact original ACL for each function is:

`postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres`

No Production grants, function definitions, role memberships, policies, or rows were modified.

## Owner/Admin boundary review

- `prepare_collective_certificate(uuid)`: creates or refreshes an ELIGIBLE collective certificate only for a participant managed by the caller, owned by the caller, or accessible to an Admin. It requires a finalized attempt and published/archived competition before certificate creation.
- `quote_collective_registration(uuid,uuid[],text)`: quotes only active roster students belonging to the caller's teacher roster, validates competition visibility/status and student eligibility, excludes already registered/provisioned students, and enforces the effective participant quota. It locks the competition row while making the quote.
- `save_organizer_competition(...)`: updates a competition only for its owning organizer or an Admin; canvas twibbon mode still requires the corresponding active plan entitlement.
- `set_profile_verification(uuid,text)`: is an Admin-only profile verification writer and continues to accept only `blue`, `gold`, `orange`, `admin-shield`, or NULL.

## Better Auth changes

The Stage 3 SECURITY DEFINER draft now executes the exact Production source/definition/metadata/ACL preflight before replacing any of these functions. It then adds an issuer-first check using `private.current_user_is_better_auth()`:

- `prepare_collective_certificate` rejects a legacy issuer before resolving caller UID or reading participant data.
- `quote_collective_registration` no longer initializes `v_uid := auth.uid()` in DECLARE. It validates the Better Auth issuer first, then assigns the UID and applies the existing roster/eligibility/quota checks.
- `save_organizer_competition` follows the same issuer-before-UID order while preserving organizer ownership and plan-entitlement behavior.
- `set_profile_verification` validates the Better Auth issuer before checking Admin role or updating a profile.

A postflight verifies that `CREATE OR REPLACE` preserved the original postgres owner, SECURITY DEFINER flag, exact `search_path`, return type, language, and three-role EXECUTE ACL.

## Disposable runtime regression

The rollback-only Stage 3 regression now:
1. Uses the existing synthetic Admin subject under the legacy Supabase issuer and proves all four RPCs fail with `BETTER_AUTH_ISSUER_REQUIRED`.
2. Switches the same synthetic Admin to the exact Production Better Auth issuer and proves the profile verification writer remains authorized.
3. Checks the remaining three calls reach their domain-specific lookup/validation errors after passing issuer validation.
4. Ends in the existing outer `ROLLBACK;`; every synthetic mutation is reverted.

The static contract also pins the four immutable Production source hashes, full-definition hashes, language, return type, owner, exact search_path, ACL and issuer-before-identity ordering. The protected baseline workflow already applies the Stage 3 SECURITY DEFINER draft and runs this regression only against the local schema-only disposable restore.

## Acceptance gates

This tranche remains **pending** until all of the following succeed:

1. Auth Schema PR Contracts.
2. Auth Worker CI.
3. Supabase Local Auth Claims CI.
4. Protected Auth Production Schema Baseline on the exact merge commit, including Stage 3 SECURITY DEFINER preflight/application and trusted-issuer runtime/RLS regression.

`save_organizer_competition(...)` is a re-review of the exact signature and Production fingerprint already accepted in Tranche 36; it is not a new unique manual-review increment. This tranche is accepted by protected baseline #47006166997 and adds **three unique signatures**, raising cumulative manual review to **190/202 (93.6%); 12 remain**. The all-202 activation manifest remains blocked until every signature has its final classification and exact post-Stage-3 evidence. Production DB2 remains **NO-GO**.


## Protected baseline diagnostic and restore-only ACL correction — 3 December 2026

The first exact-merge protected baseline attempt [#46915321388](https://github.com/taufx98/sykabelajar4.0/actions/runs/46915321388), commit `6c37f319e0e74d0011f68624819261bff3efef05`, passed all earlier preflight, export/restore and identity-root checks, then failed at Stage 3 SECURITY DEFINER application step 49. The error was:

`STAGE7_TRANCHE42_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT:public.prepare_collective_certificate(uuid)`

Source MD5, full definition MD5, owner, SECURITY DEFINER, function settings, return type and language all matched the read-only Production snapshot. The restored ACL had the three expected Production grants plus a direct non-grantable `anon=EXECUTE/postgres` entry. Production itself still has exactly `postgres`, `authenticated`, and `service_role` EXECUTE; no anon or PUBLIC grant. The failure is therefore a schema-only restore artifact, not a Production ACL change and not an issuer-guard logic failure.

The draft now follows the already accepted Tranche 37 restore normalization: its preflight permits exactly the three required Production grantees plus at most one direct non-grantable `anon` and at most one direct non-grantable `PUBLIC` entry, each granted by postgres. It rejects every unknown grantee, extra privilege, grantable entry, missing/duplicate expected grantee, wrong grantor, or metadata/source fingerprint drift. It then revokes PUBLIC and anon from these four functions **only on the disposable restore**, before the issuer-first replacements run. The existing postflight still requires exactly the three Production grantees and therefore proves normalization succeeded.

This correction does not expand Production access or alter the reviewed Production ACL. The follow-up exact-merge baseline #47006166997 passed the Tranche 42 Stage3 issuer/ACL gate at step49 and the downstream organizer/serial sequencing gate at step50. Cumulative accepted manual review is **190/202 (93.6%); 12 remain**. Production DB2 remains **NO-GO**.


## Step 50 follow-up — post-Stage-3 fingerprint ordering — 3 December 2026

After PR #419, protected baseline [#47004894185](https://github.com/taufx98/sykabelajar4.0/actions/runs/47004894185) passed the Stage 3 SECURITY DEFINER preflight and issuer replacements at step 49, including Tranche42's original Production source/definition verification for `save_organizer_competition(...)`. The next step (50) then reapplied the organizer/serial draft, whose older Tranche36 preflight still expected the original pre-Stage-3 source/definition hashes `f6d0123a8e48e8e48bdcecdcccbd6660` / `83aa3589737ad9df382ad8c313c24806`. The actual disposable function now correctly had the Stage3 issuer-first replacement hashes `cb54294642b431237d14a987b89bc643` / `dc7028b1f99b6b1a2b185822b159d849`, so the downstream preflight failed closed.

The organizer/serial preflight and its contract now pin these exact post-Stage-3 hashes for `save_organizer_competition(...)` only. The immutable original Production hashes remain checked before replacement by the Tranche42 Stage3 preflight at step49 and remain recorded in the accepted Tranche36 report and immutable triage. The other five Tranche36 organizer/serial functions retain their original Production fingerprint checks. No ACL is loosened and no Production SQL is executed by this correction.

Protected baseline #47006166997 passed the exact-merge 90/90 gates on commit `5d90f0203126ae0fca3d6076f042610d4fbb1734`. Because `save_organizer_competition(...)` was already accepted as a unique signature in Tranche36, Tranche42 adds only **three new unique signatures**. Cumulative manual review is therefore **190/202 (93.6%); 12 remain**, not 191/202. Production DB2 remains **NO-GO**.


## Final acceptance — 3 December 2026

<https://github.com/taufx98/sykabelajar4.0/actions/runs/47006166997> Protected Auth Production Schema Baseline passed **90/90** on exact merge commit `5d90f0203126ae0fca3d6076f042610d4fbb1734`. The required Tranche42 checks passed, including Stage3 SECURITY DEFINER issuer application (step49), organizer/serial issuer draft application with post-Stage-3 source fingerprint (step50), all remaining user-bound issuer guards (step51), post-Stage3 issuer/ACL verification (step55), user-RPC issuer runtime acceptance (step56), trusted-issuer RLS (step58), and the end-to-end final disposable restore checks. The legacy certificate verification RPC retirement (steps73–74) also passed.

**Unique acceptance:** three new signatures are added: `prepare_collective_certificate(uuid)`, `quote_collective_registration(uuid,uuid[],text)`, and `set_profile_verification(uuid,text)`. `save_organizer_competition(...)` was source/ACL reviewed again, but is the same exact Production signature/fingerprint already accepted in Tranche36; it is not counted twice.

Cumulative accepted manual review is **190/202 (93.6%); 12 signatures remain**. The final all-202 activation manifest remains blocked pending review and classification of those 12 signatures. Production DB2 remains **NO-GO**; no Production DDL/DML, grants, policies, roles, accounts, or user data were changed.
