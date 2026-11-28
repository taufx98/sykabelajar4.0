# Stage 7 SECURITY DEFINER manual review — Tranche 24

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: six authenticated order, organizer-voucher, collective-registration and Admin-helper RPCs  
Decision: **accepted for partial unique-signature manual review only; Production remains NO-GO**

## Exact signatures and read-only Production evidence

The six live Production definitions were inspected with SELECT-only catalog queries on 29 November. Each `md5(pg_proc.prosrc)` matches the immutable 21 November triage inventory. All six are owned by `postgres`, marked SECURITY DEFINER, and have the exact effective EXECUTE boundary `postgres`, `authenticated`, and `service_role`; none has EXECUTE for PUBLIC or `anon`.

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return type | Original `search_path` |
|---|---|---|---|---|
| `archive_my_order_history(uuid)` | `5476d964c60cecf700a25ade17158cc0` | `449dfadde9385c04f9816c8a17ce24b9` | `boolean` | `public, pg_catalog` |
| `cancel_my_pending_order(uuid)` | `5e46d4e3b50543ec7d53f2e63d343378` | `079316e1beb27f2392b37d74daafea8b` | `orders` | `public, private, pg_catalog` |
| `claim_organizer_voucher(uuid)` | `ca3f107db31da781f696f8fa1be99c06` | `19d4cfa7c2a4e300b1f76d1ce7129422` | `organizer_voucher_claims` | `public, private` |
| `get_collective_registration(uuid)` | `045a0b905485fa3e1de7846a68e99480` | `e0cb25693dd7f194ca2dc80b067ce80f` | `jsonb` | empty |
| `get_collective_registration_options(uuid)` | `a565f37f69d868e1fed8aead4c63658f` | `3317ff9524628fa4d59af1ca3b706311` | `jsonb` | empty |
| `is_active_admin(uuid)` | `7958e69b9911b3cc774cc66cffb85910` | `db24f3770a2c800a1463ef4d60e11755` | `boolean` | `public, private` |

All six have the reviewed ACL shape `postgres=X/postgres`, `authenticated=X/postgres`, `service_role=X/postgres`; no PUBLIC or anonymous grant. Their exact source hashes, owner, search-path config and effective grants match the immutable 21 November inventory. No Production function definition, grant, role, policy, account or row was modified.

## Manual source review

- **`archive_my_order_history`:** the issuer-first Stage 3 replacement calls `private.current_user_is_better_auth()` before the order read or archive write. The order lookup is constrained by both `id = p_order_id` and `user_id = auth.uid()`. Only PAID, COMPLETED, CANCELLED/CANCELED or REFUNDED orders may be archived. The archive row is written with the authenticated user UUID and is idempotent on `(user_id, order_id)`.
- **`cancel_my_pending_order`:** the replacement rejects a non-Better-Auth issuer before the order lock. It selects only `id = p_order_id AND user_id = auth.uid()` under `FOR UPDATE`. Cancellation is limited to PENDING_PAYMENT orders; submitted proof, an active payment intent, missing order items, collective-certificate items and unsupported product types are rejected. A successful cancellation writes an audit row for the same actor.
- **`claim_organizer_voucher`:** the issuer guard precedes organizer and voucher reads. The function derives the organizer from the current user's ownership or active organizer membership; it does not accept a client-supplied organizer ID. It locks the voucher, checks activation dates and claim limits, rejects an existing CLAIMED/USED claim for the derived organizer, and records `claimed_by = auth.uid()`. The current API chooses the first matching organizer by creation order when a user belongs to more than one; this existing behavior is retained and should change only alongside a deliberate API/UI decision to select an organizer.
- **`get_collective_registration`:** the issuer guard precedes the SQL projection. Registration/order details are returned only when both the supplied registration ID and `teacher_user_id = auth.uid()` match. A caller cannot use another teacher's registration ID to read school, student-count or payment metadata.
- **`get_collective_registration_options`:** the Better Auth issuer guard comes before the competition read. Public competition options remain readable to authenticated Better Auth users. A non-public competition returns the same not-found boundary unless the caller is an issuer-gated Admin or the authorized organizer for that competition. The projection then returns collective registration settings, levels, limits and pricing for the authorized competition.
- **`is_active_admin`:** the replacement returns false unless the request has the exact Better Auth issuer and an authenticated UUID. A caller may check their own Admin role; checking another UUID requires the issuer-gated Admin helper. The final Admin role query joins `private.app_users` and requires `identity_origin = 'better_auth'`, so a legacy `user_roles` row alone cannot confer Admin authorization.

The replacements are in `AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql` for the five user RPCs and `AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql` for `is_active_admin`. The shared identity helper pins the exact Production issuer and a matching `private.app_users.identity_origin='better_auth'` row. Existing argument/return contracts, postgres ownership, SECURITY DEFINER flags, search paths and ACLs are preserved by the Stage 3 metadata/ACL preflight and postflight.

## Runtime evidence and limits

The rollback-only Stage 3 issuer regression includes the five user RPC signatures in its 68-function legacy-issuer rejection list and its Better Auth non-issuer-rejection checks. The Admin helper is checked separately: the legacy issuer must not be active Admin, the synthetic Better Auth Admin must be recognized, and a non-Admin Better Auth actor must not receive the Admin result.

The collective-options regression also verifies the competition boundary with synthetic fixtures: a non-Admin user cannot read a private competition's registration options, an authorized Better Auth Admin can, and another Better Auth user can still read a public competition's options. These fixtures are rolled back.

For `archive_my_order_history`, `cancel_my_pending_order`, `claim_organizer_voucher` and `get_collective_registration`, the accepted owner/member boundary is additionally based on the inspected exact row predicates and issuer-first replacement bodies. The existing generic regression verifies the legacy issuer is rejected and a valid Better Auth issuer is not rejected at the issuer gate; this tranche does not claim a separate new two-user happy-path/IDOR fixture for each of those four functions.

## Protected baseline evidence

Protected Auth Production Schema Baseline [#46187505053](https://github.com/taufx98/sykabelajar4.0/actions/runs/46187505053) passed **78/78 steps** on merge commit `b32138dd8b8fbd6f6f4d43d24ca1fa76a4f32ba3`. The baseline applied the Stage 3 SECURITY DEFINER issuer draft (step 42) and the 68 user-bound RPC issuer draft (step 43) to the disposable PostgreSQL 17.6 restore only; the trusted-issuer rollback regression then passed (step 48). The complete restore, FK/metadata checks, remaining Stage 7 acceptance, cleanup and final job steps also succeeded.

Supporting check after Tranche 23 merge:
- Supabase Local Auth Claims CI [#46187505051](https://github.com/taufx98/sykabelajar4.0/actions/runs/46187505051): passed.

## Count and remaining gate

Previous accepted unique manual review: **116/202** (Tranche 23).  
New unique signatures accepted in this tranche: **6**.  
**Cumulative accepted unique manual review: 122/202 exact signatures; 80 remain (60.4%).**

All six signatures were checked against the prior Tranche 01–23 reports; none was previously accepted. Tranche 15 is a recheck of earlier signatures and is not counted again. The immutable triage inventory remains unchanged.

This is a partial manual-review tranche only. The all-202 machine-readable classification and activation manifest remains blocked until the remaining 80 signatures and their class-specific tests are complete. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secret changes occurred.
