# Stage 7 SECURITY DEFINER manual review — Tranche 23

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: two authenticated payment/certificate/organizer RPCs  
Decision: **accepted for partial unique-signature review count only; Production remains NO-GO**

## Exact signatures and read-only Production evidence

The two live Production function definitions were inspected with SELECT-only `pg_proc` catalog queries on 28 November. Both hashes match the immutable 21 November 202-function triage snapshot. Both functions are PL/pgSQL, owned by `postgres`, SECURITY DEFINER, return `orders`, and retain `search_path=public, private`. Their effective EXECUTE boundary is exactly `postgres`, `authenticated`, and `service_role`; neither `PUBLIC` nor `anon` can execute them.

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return type | ACL |
|---|---|---|---|---|
| `create_collective_certificate_order_with_proof(uuid,text,text,text,integer,integer,text,text,text)` | `fa5e3bb6726bdf8d8b6768871c71ef97` | `9df9477002d765212ef46fd8b776d32f` | `orders` | postgres + authenticated + service_role |
| `create_organizer_plan_order(uuid,text,text,text,text,text,text,jsonb,uuid,text,text,integer,integer,text,text,text)` | `7fae7e641d7bed2a24bacaf3724139e7` | `7f52a924d6cf345558c6b18899f892d2` | `orders` | postgres + authenticated + service_role |

No Production function definition, owner, ACL, role, policy or row was changed. The source hashes are pinned in the existing Stage 7 owner-scoped payment draft and static contract; only the isolated PostgreSQL restore applies its dynamic replacements and ACL reconstruction.

## Manual source review

- **`create_collective_certificate_order_with_proof`:** the original definition evaluated `get_collective_certificate_price()` in its DECLARE initializer, then looked up payment method/gateway state before loading the requested certificate and checking its participant owner. Its original owner expression also had nullable Boolean operands: when both participant owner columns were NULL for a non-Admin user, SQL three-valued logic could turn the combined expression into NULL and fail to enter the `IF NOT` denial branch. The Stage 7 disposable replacement moves the issuer check to the start, locks and resolves the requested certificate/participant, then applies explicit `coalesce(..., false)` owner checks plus the issuer-gated Better Auth Admin helper. Price, payment method and gateway reads now occur only after that boundary. A missing certificate, missing participant, ineligible certificate, foreign user, or legacy issuer fails before payment configuration is exposed.
- **`create_organizer_plan_order`:** the original body checked `auth.uid()` and then called `current_user_is_organizer_for(p_organizer_id)` / `current_user_is_admin()` without an explicit function-entry Better Auth issuer guard. The Stage 7 disposable replacement inserts `private.current_user_is_better_auth()` before either membership/Admin helper, and verifies the issuer check appears earlier in the final function definition. The existing organizer owner, unrelated member, and Admin authorization paths are preserved.

The Stage 7 draft preserves both exact signatures, return types, owner, SECURITY DEFINER flag and search_path. It restores the exact three-entry Production ACL on the disposable restore only, rejects PUBLIC/anon EXECUTE, and postflights that the final body contains the issuer guard before protected owner/membership checks.

## Rollback-only runtime evidence

The Stage 3 issuer regression, run after applying the Stage 7 owner-scoped draft in the disposable restore, verifies:

- A valid Better Auth collective manager can create their own certificate order; the resulting order's `user_id` matches that manager.
- A different valid Better Auth user receives `FORBIDDEN` for that certificate; the test uses an existing certificate and a distinct actor, not a missing-object shortcut.
- The same actual certificate manager is rejected when presenting the legacy Supabase Auth issuer, with `BETTER_AUTH_ISSUER_REQUIRED`.
- An organizer owner reaches the deliberate `PLAN_NOT_AVAILABLE` business boundary using a nonexistent plan code; no order is inserted or plan activated.
- A foreign organizer member receives `ACCESS_DENIED`; the legacy issuer receives `BETTER_AUTH_ISSUER_REQUIRED`; and a Better Auth Admin reaches the same deliberate `PLAN_NOT_AVAILABLE` boundary.

The regression transaction ends with `ROLLBACK`; synthetic identities, certificates, organizers, payment settings and test orders do not persist.

## Protected baseline and CI

Protected Auth Production Schema Baseline [#46169186922](https://github.com/taufx98/sykabelajar4.0/actions/runs/46169186922) passed **78/78 steps** on merge commit `7c364d37dab400ec47771a29af1d7974dd06da70`. The run:
- passed the Stage 7 owner-scoped payment static contract (step 16);
- applied the owner-scoped issuer/ACL draft to the disposable restore only (step 44);
- ran the Stage 3 trusted-issuer regression after that draft was applied (step 48), including the two functions' issuer and owner-scope cases;
- completed the disposable restore, rollback and cleanup successfully.

The static contract pins both original Production fingerprints, the immutable triage entries, the exact signatures/search paths/ACLs, the owner-scope replacement anchors, the positive/negative runtime assertions, and the rollback boundary.

## Count and remaining gate

Previous accepted unique manual review: **114/202** (Tranche 22).  
New unique signatures accepted in this tranche: **2**.  
**Cumulative accepted unique manual review: 116/202 exact signatures; 86 remain (57.4%).**

A duplicate scan of Tranches 01–22 found neither exact signature previously accepted. The separate overload `create_collective_certificate_order(uuid)` is also covered by the existing owner-scoped draft but was already accepted in Tranches 06–10; it is deliberately not counted again here.

A related `create_product_order_with_proof(...)` overload was observed with `authenticated` and `anon` EXECUTE disabled and `service_role` only. It is outside the 202 authenticated-executable denominator and is not included in this tranche's count.

This tranche adds two accepted manual reviews only. The full machine-readable classification/activation manifest remains blocked pending the remaining 86 signatures and their class-specific tests. Production DB2 remains **NO-GO**. No Production DDL/DML, grant, policy, role, account, application-data, Worker, DNS or secret change was made.
