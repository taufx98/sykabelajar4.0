# Stage 7 SECURITY DEFINER manual review — Tranche 35

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: four social/referral mutation RPCs and one verified-referral read RPC  
Decision: **source review and disposable protected-baseline acceptance passed; Production remains NO-GO**

## Exact signatures and read-only Production evidence

A SELECT-only Production DB2 catalog inspection compared each exact signature to the immutable 21 November 202-functions inventory. The function source and `pg_get_functiondef` hashes, owner, SECURITY DEFINER flag, language, result type, `search_path`, and direct ACL were inspected.

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Result | Language | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|---|
| `create_follow_request(uuid)` | `783cea2b5a2842683166212efdec4e37` | `133bce9ecb5ff5b033b8614676eddb2c` | `follows` | PL/pgSQL | postgres | yes | `public` |
| `remove_follow(uuid)` | `4de5acbad08b9aeabc75d5169fde67a7` | `b06e962c966e5df26e7b7f0200d740e8` | `void` | PL/pgSQL | postgres | yes | `public` |
| `respond_follow_request(uuid,boolean)` | `722724a439d85cac1181d31017383eca` | `3d61bdbe92b73a779c7ee0dfcf440202` | `follows` | PL/pgSQL | postgres | yes | `public` |
| `ensure_referral_code()` | `adaadc2b222586a6ba7f4c586cddb9ea` | `d1ca082ee41f1b37e91a9bffa643da82` | `text` | PL/pgSQL | postgres | yes | `public` |
| `get_my_verified_referrals()` | `62edae46657affa808e469311f25d85f` | `a52af2a1ea5548d58cda5c2dbdb951c4` | TABLE (5 columns) | SQL | postgres | yes | `public, private` |

The first four exact ACLs permit direct `EXECUTE` to `authenticated`, `service_role`, and `postgres`; neither `anon` nor `PUBLIC` has direct EXECUTE. The original `get_my_verified_referrals()` ACL is broader: it includes `PUBLIC`, `anon`, `authenticated`, `service_role`, and its owner `postgres`. This legacy anonymous grant was explicitly identified in the existing identity-migration design and is not silently preserved in the replacement.

All five signatures were compared against the accepted Tranche 01–34 review records; none has previously been counted as an accepted manual-review signature. The immutable 202-function inventory and triage snapshot are unchanged.

## Source review and security boundaries

### `create_follow_request(uuid)`

Creates an outgoing edge only where `follower_id = auth.uid()`. It rejects a null/self target, requires the target profile to exist, returns an existing edge on repeat calls, and creates a pending request plus notification for a private profile or an approved edge for a public profile. The new Stage 3 replacement moves the UID evaluation after the exact Better Auth issuer/identity check.

### `remove_follow(uuid)`

Deletes only the caller's outgoing edge (`follower_id = auth.uid()` and `following_id = p_target_user_id`). It cannot delete another user's incoming edge. The Stage 3 replacement now checks the trusted issuer before evaluating `auth.uid()`.

### `respond_follow_request(uuid,boolean)`

Locks and looks up only the pending incoming request where `follower_id = p_follower_id` and `following_id = auth.uid()`. Only the recipient can accept or reject it. Acceptance changes the request to approved and creates a notification for the follower; rejection deletes that request. The Stage 3 replacement now checks the trusted issuer before evaluating `auth.uid()`.

### `ensure_referral_code()`

Returns the caller's existing referral code or creates a stable uppercase code derived from the caller UUID, retrying uniqueness collisions. It is added to the exact personal-RPC issuer preflight and its Stage 3 replacement now checks the trusted issuer before evaluating `auth.uid()`.

### `get_my_verified_referrals()`

The legacy function filters by the caller's `referrer_user_id`, but its original anonymous EXECUTE grant is broader than its data purpose and its old result included a legacy `auth.users` last-login field. There is no current frontend consumer surfaced by repository search. The existing Stage 3 identity-root draft pins the live source MD5, postgres ownership, SECURITY DEFINER status, `search_path`, and original PUBLIC/anon/authenticated/service_role execute flags before changing the disposable restore. It then revokes EXECUTE from `PUBLIC`, `anon`, `authenticated`, and `service_role`, and grants it only to `authenticated` (the owner retains owner rights). The replacement returns only verified referrals for the current Better Auth referrer, requires the exact Better Auth issuer and `private.app_users.identity_origin = 'better_auth'`, and returns `NULL` for the legacy last-login column.

The four backing tables inspected (`follows`, `notifications`, `referral_codes`, `referral_events`) have RLS enabled. These RPCs are SECURITY DEFINER entry points, so the per-caller row predicates above—not assumptions about table RLS alone—are the principal ownership boundaries reviewed here.

## Disposable regression added; acceptance pending

The Stage 3 disposable regression now includes synthetic, transaction-scoped controls for:

- private-target follow request, public-target follow, and repeat-call idempotency;
- recipient-only accept/reject behavior, including missing/foreign request denial;
- proof that rejecting removes the pending row and `remove_follow` removes only the caller's outgoing edge, not an incoming edge;
- referral-code idempotency for the current Better Auth subject;
- verified-referral projection limited to each referrer's own rows, with the legacy last-login result remaining NULL.

The new synthetic referral/follow writes are performed after switching to the disposable restore's privileged role, tested under `authenticated` with Better Auth claims, and end in `RESET ROLE; ROLLBACK;`. The existing 68-signature generic Stage 3 loops also include the four user RPCs and verified-referral RPC in both legacy-issuer denial and valid Better Auth progression.

The static contracts additionally pin all four exact Production fingerprints and ACL metadata, verify that issuer checks precede `auth.uid()` evaluation in both duplicate draft definitions, and assert the verified-referral PUBLIC/anon ACL narrowing.

**Protected Auth Production Schema Baseline #420** on commit `fa36862504f77694854c05e20fb597bbcd87a058` passed **88/88 steps** on retry; its first attempt had a transient Docker cleanup exit 125 after the SQL steps completed.

Baseline #421 then exposed the Tranche 35 preflight gap. Baseline #422 added per-field diagnostics and proved that all `ensure_referral_code()` fields matched Production except the restored direct ACL: the disposable restore had `anon=EXECUTE/postgres`, while the Production ACL has only `authenticated`, `postgres` and `service_role`. Source and definition MD5, owner, SECURITY DEFINER, language, result type and `search_path` all matched exactly.

Root cause: `ensure_referral_code()` was included in the Stage 3 SECURITY DEFINER postflight but omitted from the Stage 3 Production metadata snapshot and the exact function ACL restore allowlist. The corrective branch adds the function to the metadata set and increments the exact disposable ACL reconstruction from 60 to 61 functions, preserving the Production grant set. Protected Auth Production Schema Baseline [#46245417226](https://github.com/taufx98/sykabelajar4.0/actions/runs/46245417226) passed **88/88 steps** on commit `79926fecbdd65198c25bb2d6558b979bcf4edb48`. Steps 47 and 48 applied the trusted-issuer and SECURITY DEFINER drafts to the disposable restore; step 56 completed the Stage 3 trusted-issuer RLS acceptance including the Tranche 35 follow/referral regression. The subsequent Stage 7 individual owner, certificate, RLS, portal, rollback, and payment/Cloudinary checks also passed. The earlier #421–#423 failures were resolved without changing Production.

## Count and remaining gate

Previous accepted unique manual review: **152/202** (Tranche 34).  
New unique signatures source-reviewed in this tranche: **5**.  
**Cumulative accepted unique manual review: 157/202 exact signatures (77.7%); 45 remain.** Tranche 35 adds five new signatures after the protected disposable runtime acceptance passed.

The detailed review and protected disposable runtime acceptance are complete. The canonical all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. All Production inspections in this tranche were SELECT-only. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS, or secrets changed.
