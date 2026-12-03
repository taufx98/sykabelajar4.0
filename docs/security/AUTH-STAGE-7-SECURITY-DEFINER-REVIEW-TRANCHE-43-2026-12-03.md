# Stage 7 SECURITY DEFINER review — Tranche 43

Date: 3 December 2026  
Status: **Accepted after exact-merge protected Auth Production Schema Baseline #47008461147 passed 90/90 on commit `13caeb87e403db9b9093914d0e823d59b3bfdbb5`.**  
Cumulative accepted manual review: **197/202 (97.5%); five remain**. This tranche contributes seven unique signatures.  
Scope: seven remaining public/Admin/legacy-boundary signatures from the immutable Production triage. No Production changes.

## Exact Production catalog evidence

All fingerprints and permissions below were verified using catalog-only SELECTs against Production DB2. Each function is owned by `postgres` and is `SECURITY DEFINER`.

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Language / return | `search_path` | Production EXECUTE |
|---|---|---|---|---|---|
| `bump_rpc_backend_runtime(text)` | `dc48773e7a9d27a98e17b57cc09d4865` | `652156eb19fa7cd91f30ec8a20f109c8` | PL/pgSQL / bigint | public, private | authenticated, service_role, postgres |
| `get_collective_certificate_price()` | `825fd2e359c6f67aa9f0e909a9c8a2a7` | `9965f07087d5fee56fa71cb10d308ce7` | SQL / numeric | public | authenticated, service_role, postgres |
| `list_organizer_payment_field_settings()` | `d3e75a17a11116217f2dfc654be25128` | `e5472d9413feeecb3f5288291bf2d6bb` | SQL / SETOF organizer_payment_field_settings | public, private | authenticated, service_role, postgres |
| `list_organizer_payment_methods()` | `92833e057f06a59d1fa3570c567ca5ff` | `a7705cf561c63c798f950a4a6fb772a9` | SQL / SETOF organizer_payment_methods | public, private | authenticated, service_role, postgres |
| `get_certificate_verification(text)` | `84c0d4d474efa4077b1cdebd7f8503fb` | `c32bda7118c03dba29b9595a0bc05ef8` | SQL / TABLE certificate projection | public, private | PUBLIC, anon, authenticated, service_role, postgres |
| `sync_competition_registration_status(uuid)` | `75cff1a0e5dc243fa6442d58ea153d35` | `425e612136698af95a8d069646e857ef` | PL/pgSQL / text | empty | anon, authenticated, service_role, postgres |
| `verify_collective_participant_access(text,text)` | `1b6a510072eb6e036fc97e2c359ff6e9` | `6c6a66b469775a12c6977c81db634cd4` | PL/pgSQL / jsonb | public, private | anon, authenticated, service_role, postgres |

## Caller and authorization decisions

### Admin-only runtime bump

`bump_rpc_backend_runtime(text)` has no in-repository caller found by code search. Its body already requires `private.current_user_is_admin()` before locking/updating the global runtime version row. Stage 3 replaces `private.current_user_is_admin()` with the Better Auth issuer/identity-backed active Admin helper. It remains an Admin-only operation; the existing three-role direct ACL is retained.

### Read-only collective certificate price

`get_collective_certificate_price()` returns only the platform price scalar, defaulting to zero. The application reads it on the Admin collective-certificate settings page and in the collective certificate order flow. The helper does not read per-user data or mutate state; its authenticated/service_role ACL remains unchanged. The order-creation caller is already Better Auth gated by the Stage 3 user-RPC/SECURITY DEFINER guard.

### Organizer payment display configuration

`list_organizer_payment_field_settings()` returns active field labels/settings, or all fields to Admin. `list_organizer_payment_methods()` returns active methods, or all methods to Admin. Production RLS is enabled on both tables: field-settings SELECT is authenticated-only; payment-method SELECT permits active rows or `private.current_user_is_admin()`. The tables contain display configuration (field labels, payment method names/types/details, enabled flags and ordering), not user-owned account data. The Admin helper is issuer/identity-backed by Stage 3. Direct function ACL remains authenticated/service_role/postgres; no anon grant is added.

### Retired public certificate RPC

`get_certificate_verification(text)` is a legacy SECURITY DEFINER endpoint with historical PUBLIC/anon/authenticated EXECUTE. It has no frontend or Edge Function callers. The approved replacement is `certificate_verifications_public`, a `security_invoker` view with an eight-column allowlist and RLS restricting rows to PUBLISHED/REVOKED. The existing retirement migration pins the exact Production fingerprint and metadata, revokes PUBLIC/anon/authenticated EXECUTE while retaining service_role, and its disposable regression proves anon/authenticated cannot call the old RPC but can query the public projection. This signature is classified as **retired/deprecated**, not as a new issuer-guarded client RPC; the retirement gate passed in protected baseline #47006166997 steps 73–74.

### Public/private competition registration state sync

`sync_competition_registration_status(uuid)` is intentionally callable anonymously for public competition pages to materialize timestamp-driven PUBLISHED → REGISTRATION_OPEN and REGISTRATION_OPEN → REGISTRATION_CLOSED transitions. It does not disclose private competition status: private IDs require the Better Auth issuer and then an active Admin or the owning organizer; unauthorized requests return COMPETITION_NOT_FOUND. Existing rollback-only Stage 3 regression verifies anon public sync succeeds, anon private sync is rejected, another Better Auth user cannot discover a private competition, and a public sync succeeds.

A new pre-replacement preflight now pins this function's exact Production source hash, definition hash, owner, SECURITY DEFINER mode, empty search_path, PL/pgSQL language, return type, and exact four-role ACL. It executes only on the protected schema-only disposable restore before the issuer-guard replacement. No grant is changed: anonymous execution is intentionally retained for public scheduled state transitions, while private status access remains issuer/owner/Admin gated.

### Disabled collective access legacy endpoint

`verify_collective_participant_access(text,text)` is a no-op tombstone returning `{ok:false, reason:'LEGACY_FLOW_DISABLED'}`; code search found no in-repository callers. It performs no table reads or writes and cannot validate or grant access. Preserve it as an inert compatibility sentinel rather than reviving the legacy password path. Its current ACL remains documented; no additional grant is introduced.

## Acceptance gates

- Auth Schema PR Contracts, Auth Worker CI and Supabase Local Auth Claims CI must pass.
- The exact-merge protected Auth Production Schema Baseline must pass the Stage 3 preflight/replacement, public/private state-sync regression, certificate RPC retirement regression, and full 90-step disposable acceptance.
- The immutable Production triage fingerprints remain unchanged. All SQL is executed only against the schema-only disposable restore.

This tranche is accepted by protected baseline #47008461147 and adds seven unique signatures, raising cumulative manual review to **197/202 (97.5%); five remain**. The all-202 activation manifest remains blocked until every exact signature has final classification and post-Stage-3 evidence. Production DB2 remains **NO-GO**.


## Final acceptance — 3 December 2026

Protected Auth Production Schema Baseline [#47008461147](https://github.com/taufx98/sykabelajar4.0/actions/runs/47008461147) passed **90/90** on exact merge commit `13caeb87e403db9b9093914d0e823d59b3bfdbb5`. Tranche43's exact Production preflight for `sync_competition_registration_status(uuid)` and the public/private owner/Admin runtime regression passed; certificate RPC retirement/projection steps73–74 passed; all identity, RLS, portal, 69-FK rollback and disposable cleanup steps also passed.

**Unique acceptance:** the seven Tranche43 signatures are accepted with their respective boundaries: Admin-only backend runtime bump via Better Auth role helper; read-only certificate price; active organizer payment display configuration with Better Auth Admin access to inactive settings; legacy certificate RPC retired in favor of the security-invoker public view; public competition time-based sync with Better Auth owner/Admin guard for private competitions; and an inert legacy collective-access no-op with no in-repository callers.

Cumulative accepted manual review is now **197/202 (97.5%); five signatures remain**. The all-202 activation manifest remains blocked until the final five signatures are classified, reviewed and covered by exact post-Stage-3 evidence. Production DB2 remains **NO-GO**; no Production DDL/DML, grants, policies, roles, accounts or user data were changed.
