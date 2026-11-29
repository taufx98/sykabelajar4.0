# Stage 7 SECURITY DEFINER manual review — Tranche 33

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: two new authenticated profile/identity RPCs plus one previously accepted Admin-helper recheck  
Decision: **accepted with a draft-only issuer guard fix for display-name eligibility; Production remains NO-GO**

## Exact signatures and read-only Production evidence

SELECT-only Production catalog inspection confirmed all exact source and function-definition fingerprints against the immutable 21 November inventory:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Language | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|---|
| `can_change_display_name(uuid)` | `0722fcd97ab1c9ead048fa5fe15b37b9` | `4f278f6736515c7df8fad80c5426d7f9` | boolean | SQL | postgres | yes | public, private |
| `is_active_admin(uuid)` | `7958e69b9911b3cc774cc66cffb85910` | `db24f3770a2c800a1463ef4d60e11755` | boolean | SQL | postgres | yes | public, private |
| `get_my_learning_insights()` | `24779c6a5ee657296bde88530468e30a` | `c4c68545cf81a9057547f30f8b21f039` | jsonb | PL/pgSQL | postgres | yes | public, private, pg_catalog |

All three have exact effective EXECUTE for `authenticated`, `service_role`, and `postgres`; `anon` and `PUBLIC` do not have EXECUTE. No signature, owner, search path, return type or grant is changed in the draft.

`is_active_admin(uuid)` was previously accepted in Tranche 24 and is not counted again here. `can_change_display_name(uuid)` and `get_my_learning_insights()` were checked against Tranches 01–32 and were not previously accepted.

## Findings and guard decisions

### `can_change_display_name(uuid)` — missing issuer check in current Production body

The live Production body checks `auth.uid()`, permits the caller's own profile (or Admin override), then reads `profiles.last_name_change`. It does not call the Better Auth issuer helper. A legacy/foreign issuer with the same subject UUID could therefore pass the self path and receive `true` when the cooldown field is NULL/old.

A draft-only replacement is now added to `AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql`. Its first CASE branch requires `private.current_user_is_better_auth()` and returns `false` for untrusted issuers, before evaluating `auth.uid()`, the Admin helper, or the profile cooldown. The original self/Admin and seven-day cooldown semantics are preserved. A source/owner/SECURITY DEFINER/search_path/return/language/direct-ACL fingerprint preflight refuses catalog drift before the disposable replacement. It compares the exact `pg_proc.proacl` grantee entries, rather than `has_function_privilege()`, whose effective result includes inherited role memberships that can differ between Production and the local disposable Supabase role graph.

### `is_active_admin(uuid)` — already guarded in Stage 3 draft

The current Production definition checks subject/admin roles but does not itself perform an issuer check. The existing Stage 3 SECURITY DEFINER draft replaces it with an issuer-first CASE, verifies that the target exists in `private.app_users` with `identity_origin = 'better_auth'`, and only then evaluates the active Admin role. The existing rollback regression already checks that a legacy issuer cannot receive Admin status and a valid Better Auth Admin can.

### `get_my_learning_insights()` — already guarded in Stage 3 user-RPC draft

The existing Stage 3 user-RPC draft adds `private.current_user_is_better_auth()` before the first protected attempts/participants query. The generic 68 user-bound RPC acceptance includes this exact signature in the legacy-issuer denial loop and the valid Better Auth acceptance loop. The function returns only the caller's own finalized-attempt statistics and public competition recommendations.

## Disposable runtime evidence

The protected Auth Production Schema Baseline applies both Stage 3 drafts to the schema-only PostgreSQL 17.6 disposable restore and runs `scripts/auth-migration/stage3-issuer-guard-regression.sql` in a rollback-only transaction.

Tranche 33 extends that existing regression with:
- `STAGE3_LEGACY_CAN_CHANGE_DISPLAY_NAME_ALLOWED`: the legacy Supabase issuer must receive `false` for the synthetic subject's display-name eligibility;
- `STAGE3_BETTER_AUTH_CAN_CHANGE_DISPLAY_NAME_DENIED`: the valid Better Auth owner must retain the existing positive cooldown result.

The same fixture already tests legacy-issuer rejection and Better Auth Admin acceptance for `is_active_admin(uuid)`. The generic 68-function fixture covers `get_my_learning_insights()` for legacy-denial and valid Better Auth behavior. Every row remains synthetic and the script ends with ROLLBACK.

No test uses Production account or application rows; no Production DDL/DML is run.

## Count and remaining gate

Previous accepted unique manual review: **145/202** (Tranche 32).  
New unique signatures accepted in this tranche: **2**.  
Previously accepted Tranche 24 signature rechecked, not recounted: `is_active_admin(uuid)`.  
**Cumulative accepted unique manual review: 147/202 exact signatures (72.8%); 55 remain.**

The immutable 202-function inventory is unchanged. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
