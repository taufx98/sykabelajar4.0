# Stage 7 SECURITY DEFINER review — Tranche 42

Date: 2 December 2026  
Status: **Source/ACL review complete; pending PR CI and exact-merge protected disposable-baseline acceptance.**  
Scope: four Admin/organizer SECURITY DEFINER RPCs from the immutable 202-function Production triage.  
Cumulative accepted manual review remains **187/202 (92.6%); 15 remain** until this tranche passes the protected baseline gates.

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

If accepted, this tranche adds four unique signatures and raises cumulative manual review to **191/202 (94.6%); 11 remain**. The all-202 activation manifest remains blocked until every signature has its final classification and exact post-Stage-3 evidence. Production DB2 remains **NO-GO**.
