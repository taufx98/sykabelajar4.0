# Stage 7 SECURITY DEFINER review — Tranche 44

Date: 3 December 2026  
Status: **Accepted 4 December 2026 — all five exact signatures passed required CI and the exact-merge protected 90/90 disposable baseline. Cumulative manual review: 202/202 (100%). The RPC-health authorization risk is resolved in the reviewed draft and regression. Production activation remains NO-GO pending owner-approved cutover and remaining identity/email provisioning prerequisites. Google/Gmail and GitHub are the only social sign-in methods; Telegram is not a login provider.**  
Immutable inventory: 21 November 2026, 202 exact Production signatures.  
Cumulative accepted manual review is **202/202 (100%)** following the exact-merge acceptance recorded below.

## Production catalog evidence (read-only)

All five exact signatures were resolved on Production DB2 `mvdczyitbkxkldjughor` using catalog-only SELECTs from `pg_proc`, `pg_language` and `aclexplode`. Every function is owned by `postgres`, is `SECURITY DEFINER`, uses PL/pgSQL and `search_path=public, private`, and has exactly `postgres`, `authenticated`, and `service_role` EXECUTE (no PUBLIC or anon entry).

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return | Production EXECUTE |
|---|---|---|---|---|
| `create_organizer(text,text)` | `c9a87e60225fb902882bbc19db568eda` | `9a66b8c115b6e490a0d3d8486101ba7f` | `TABLE(id uuid, name text, slug text, access_code text)` | authenticated, service_role, postgres |
| `claim_rpc_recovery(text)` | `670519ba54987cf9fa992ab33aed33b2` | `ded5ea2e3ac403543a52a0bac32242e5` | boolean | authenticated, service_role, postgres |
| `mark_rpc_healthy(text)` | `f35b5ffeeb6b0677917a22356baef54a` | `d676ef355b27afb2f47c54b4e1af6d61` | boolean | authenticated, service_role, postgres |
| `report_rpc_failure(text,text,text)` | `5e3ec4c9a56354eb778d9628dfcfa90b` | `bef5fb4658e78870b160958a860df2e1` | jsonb | authenticated, service_role, postgres |
| `report_system_error(text,text,text,text,jsonb,text,text)` | `f9682e12a9a02b393238f5b00243d038` | `5c475fd638fa9de05ac28a9cbae4c9aa` | jsonb | authenticated, service_role, postgres |

The immutable triage classifications are `admin_organizer` for `create_organizer` and `worker_internal` for the four diagnostics. Source inspection corrected that latter label: those four functions are **called from the frontend with the user's Supabase resource token**, not exclusively by a Worker.

## Better Auth issuer and identity review

### `create_organizer(text,text)`

The original Production implementation relied on `auth.users.email_confirmed_at` and `auth.users.phone_confirmed_at`, which does not work for Better Auth identities and must not be retained as a shadow-account dependency.

The Stage 3 replacement now:

- Calls `private.current_user_is_better_auth()` before resolving `auth.uid()`; a legacy Supabase Auth or foreign issuer is rejected first.
- Requires the active `organizer_member` business role through `private.current_user_has_role`.
- Reads only the trusted `private.app_users` projection and requires `identity_origin='better_auth'`, `email_verified_at`, `phone_verified_at`, Telegram provider/subject and a 64-character SHA-256 identity hash.
- Does not accept a client-supplied phone number or read `auth.users`.
- Keeps the global `organizer_free_identity_claims` duplicate-phone protection, creates the six-month FREE plan and owner membership, stores the access code with bcrypt, and returns the one-time code only in the response.
- Pins the original Production source and definition hashes, owner, SECDEF, `search_path`, language, return type and exact three-role ACL before replacement; postflight verifies the same metadata/ACL and issuer-before-UID order.

The existing Worker implements Telegram OIDC with RS256 signature, issuer/audience, state/nonce, PKCE S256 and `phone_number_verified=true`. It sends only the verified phone hash, provider and subject to the service-role-only phone-verification RPC; raw phone data is not written to Supabase. However, Telegram verification remains **disabled** until the BotFather app credentials, callback allowlist and hosted consent/callback acceptance are configured. This tranche does not enable the route or change any Worker secrets.

### Four RPC-health diagnostics

The four RPCs now remain explicitly classified as Better Auth **user-session diagnostics**. Their existing Stage 3 replacements put the Better Auth issuer guard before caller identity and are included in the 68-signature user-bound runtime matrix:

- `claim_rpc_recovery(text)` can move a global circuit from BLOCKED to PROBING after a backend-version change.
- `mark_rpc_healthy(text)` can move a global PROBING circuit back to OPEN.
- `report_rpc_failure(text,text,text)` can set a global `global_settings.__rpc_health:<rpc>` entry to BLOCKED based on a caller-supplied RPC name and accepted error-code prefix.
- `report_system_error(...)` can create or update global diagnostic records grouped by a caller-supplied fingerprint.

**Residual authorization risk:** issuer validation proves the caller is a Better Auth identity, but it does not prove that an ordinary user is authorized to change global backend-health state. In particular, `report_rpc_failure` permits a normal authenticated user to fabricate a global failure report for an arbitrary syntactically valid RPC name; `mark_rpc_healthy` can clear a PROBING state without a server-owned probe lease. `report_system_error` also lets users influence active deduplicated error groups. This is a cross-user/global integrity and availability risk, not a legacy-issuer bypass.

This tranche does **not** silently solve that broader global-state authorization problem or change these RPCs to service-role-only, because their current callers are frontend session code. Keep the global Stage 7 release/activation gate **BLOCKED** until a separately tested design binds those mutations to trusted server-side evidence (or another explicitly reviewed authorization model) without breaking frontend error recovery. Do not count issuer-guard presence alone as sufficient authorization evidence.

### Separate RPC-health authorization remediation — 4 December 2026

A separate Stage 7 remediation draft now addresses the global-state risk while retaining browser recovery for ordinary users:

- `claim_rpc_recovery(text)`, `mark_rpc_healthy(text)`, and `report_rpc_failure(text,text,text)` require the Better Auth issuer and active Admin role before reading or changing global circuit-breaker state.
- A non-Admin Better Auth browser that receives `ADMIN_REQUIRED` performs a local-only recovery probe. It can use the RPC after a successful probe and clear its local circuit state, but cannot claim or clear the shared global circuit. Admin global state remains authoritative. A global failure that the browser cannot persist is stored locally as `RECOVERY_PENDING`, so the next call attempts that local probe instead of remaining blocked for the full backend version. `rpc_runtime_version()` is evaluated only after the Admin authorization check.
- `report_system_error(...)` remains available for user telemetry. Non-Admin fingerprints are namespaced by `auth.uid()`, updates are restricted to that caller's own event rows, `critical` is capped to `error`, and creation of new groups is limited to 20 per user per 10 minutes.
- The disposable regression adds Admin-positive checks, non-Admin global-state denial, per-user fingerprint isolation, severity capping, and rate-limit assertions. Temporary privileged readers verify protected rows without broadening application table access.

This is a **draft under CI and protected-baseline validation**, not an accepted signature or a production change. Accepted manual review remains **197/202 (97.5%); five remain**. The global Stage 7 activation gate remains blocked until the exact-merge 90-step disposable baseline and all PR checks pass. Production DB2 remains **NO-GO**.

## Disposable regression and acceptance

The rollback-only Stage 3 regression adds synthetic identities for:
- A verified Better Auth organizer with a service-role Telegram phone-verification projection.
- A second Better Auth identity with the same verified phone hash.
- An organizer identity with verified email but no verified phone.
- An organizer identity with a verified phone but unverified email.

It checks legacy-issuer denial, the successful Better Auth workspace creation path, duplicate global phone-claim denial, independent email/phone verification gates, owner membership, six-month FREE plan, bcrypt access-code storage and absence of denied-user side effects. Fixtures and writes are enclosed in `BEGIN ... ROLLBACK` and are intended only for the protected schema-only disposable restore.

Required before the five signatures can be marked accepted:
1. Auth Schema PR Contracts, Auth Worker CI and Supabase Local Auth Claims CI all pass on the exact PR head.
2. The exact-merge protected Auth Production Schema Baseline passes all 90 steps, including Stage 3 function preflight/application, trusted-issuer runtime regression and final cleanup.
3. The RPC-health global-state authorization risk remains recorded as a Stage 7 release blocker until its mitigation/design is independently verified.

Production DB2 remains **NO-GO**. No Production function, grant, policy, role, account or application data was changed. No Worker deployment, Telegram secret configuration, DNS or staging routing change was performed.


## Protected baseline finding — preflight sequencing — 3 December 2026

Protected Auth Production Schema Baseline [#47144615497](https://github.com/taufx98/sykabelajar4.0/actions/runs/47144615497) failed at Stage 3 SECURITY DEFINER application step 49 on the disposable restore. The earlier identity-root step 48 had already replaced `create_organizer(text,text)` with its intermediate Better Auth identity-root definition (`prosrc=0899d3b1e82956f67c2cdfb0f5a6e5e9`, definition `bdcda01eebf56e2e3251f6691a02c1f1`, `search_path=""`). Step 49 incorrectly compared that intermediate state against the original Production fingerprint (`c9a87e...` / `9a66b8...`).

The fail-closed correction separates the two stages: the identity-root draft now checks the exact original Production source/definition/metadata/ACL **before** replacing the function; the later Stage 3 SECURITY DEFINER draft checks the exact post-identity-root source/definition/metadata/ACL before installing the issuer-first final definition. Original Production fingerprints remain unchanged and pinned. This is a sequencing correction only; no Production DDL/DML or ACL was applied. Tranche 44 remains pending and accepted manual review remains **197/202 (97.5%); five remain** until the corrected exact-merge 90/90 baseline passes. The separate RPC-health authorization risk remains a Production release blocker. Production DB2 remains **NO-GO**.


### Tranche 44 protected-baseline preflight sequencing correction — 3 December 2026

Protected baseline [#47144615497](https://github.com/taufx98/sykabelajar4.0/actions/runs/47144615497) completed with a failure at step 49 while applying the Stage 3 SECURITY DEFINER draft to the disposable restore. The identity-root draft had already replaced `create_organizer(text,text)` at step 48; step 49 incorrectly compared that intermediate function to the original Production hash. The observed intermediate metadata was `prosrc=0899d3b1e82956f67c2cdfb0f5a6e5e9`, `pg_get_functiondef=bdcda01eebf56e2e3251f6691a02c1f1`, `search_path=""`, owner postgres, SECURITY DEFINER, exact three-role ACL.

The correction moves the immutable Production source/definition/metadata/ACL preflight (`c9a87e60225fb902882bbc19db568eda` / `9a66b8c115b6e490a0d3d8486101ba7f`) into the identity-root draft **before** that draft replaces the function. The later issuer-guard draft now has a separate post-identity-root preflight pinned to the exact intermediate hashes and metadata observed in the disposable restore. The final Better Auth issuer-first replacement/postflight remains unchanged. PR #423 covers this sequencing correction and its static contract assertions; a new exact-merge protected baseline is required. Tranche 44 stays pending; accepted review remains **197/202 (97.5%); five remain**. Production DB2 remains **NO-GO**; no Production DDL/DML or grants were applied.


## Final protected acceptance — 4 December 2026

The five signatures in this tranche are **accepted**. Protected Auth Production Schema Baseline [#47341150315](https://github.com/taufx98/sykabelajar4.0/actions/runs/47341150315) passed **90/90 steps** on exact merge commit `db8eced219601ffcbd8f5137a64cd8cd65f9fd37`. The run passed the schema-only Production export and isolated PostgreSQL 17.6 restore; confirmed zero imported Auth/profile rows and exact 69-FK catalog parity; applied the identity-root, issuer-guard and SECURITY DEFINER drafts to the disposable restore; passed `create_organizer(text,text)` preflight/postflight and the Stage 3 trusted-issuer runtime regression; then passed downstream RLS, portal, rollback, local Edge integration and cleanup steps.

Supporting checks on the same release state:
- Supabase Local Auth Claims CI [#47341150493](https://github.com/taufx98/sykabelajar4.0/actions/runs/47341150493): **23/23 passed** on the exact merge commit.
- Auth Worker CI [#47340856672](https://github.com/taufx98/sykabelajar4.0/actions/runs/47340856672): all Worker tests, D1 migrations, OIDC/JWKS smoke test, Worker dry-run, dependency audit, frontend lint/typecheck/build passed. This check ran after the Worker dependency fix; the subsequent Tranche 44 test-only RLS counter correction did not change Worker source.
- Cloudflare staging preflight [#47340856807](https://github.com/taufx98/sykabelajar4.0/actions/runs/47340856807): read-only checks passed; no deploy or secret values were accessed.

The RPC-health mitigation is accepted at the reviewed code and disposable-runtime level. Three global circuit-breaker mutations require the Better Auth issuer and active Admin before reading or modifying shared health state. Non-Admin browser recovery uses local-only state. User error telemetry remains available with per-user fingerprints, caller-owned updates, severity capped at `error`, and a limit of 20 new groups per user per 10 minutes. The disposable regression proves Admin-positive paths, non-Admin denial without global mutation, per-user isolation, severity capping and rate limiting. The temporary SECURITY DEFINER test counter is scoped to the tested user's ten-minute window and does not broaden application table grants or policies.

Therefore the cumulative unique manual security-definer review is **202/202 (100%)**. Earlier entries in this report describe the pending state before the 4 December run and are retained as historical records.

Production activation is still **NO-GO** pending explicit cutover approval and the remaining identity/email provisioning prerequisites. The only social sign-in providers are Google/Gmail and GitHub; Telegram is not a login option. Telegram OIDC is a separate phone-verification flow and is not required for users to sign in. The existing `create_organizer(text,text)` contract still requires a verified phone in `private.app_users`, so creating organizer accounts remains dependent on a separate approved phone-proof method. The final activation manifest remains `status: blocked`; its `reviewedAuthenticatedFunctionCount: 0` is deliberately not changed by this manual review. No Production DDL/DML, grant, policy, role, account or application-row change was made. No Worker deployment, DNS change or secret update was performed.
