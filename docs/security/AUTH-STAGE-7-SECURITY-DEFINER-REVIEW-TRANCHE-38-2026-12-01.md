# Stage 7 Security-Definer Manual Review — Tranche 38

**Review date:** 1 December 2026  
**Status:** Accepted after exact-merge protected baseline gates 51 and 54–56 passed on commit `e8ab67d8`; overall Stage 7 remains blocking due to later independent step-72 portal migration failure.  
**Cumulative accepted count:** **177/202 (87.6%)**; this tranche contributes 5 accepted signatures.  
**Scope:** five exact user-bound SECURITY DEFINER RPC signatures from the immutable 21 November triage inventory.

## Production catalog evidence (read-only)

The five exact signatures were resolved on Production DB2 `mvdczyitbkxkldjughor` with catalog-only SELECTs against `pg_proc`, `pg_language`, and `pg_namespace`. No application rows were read or changed. All five are owned by `postgres`, are SECURITY DEFINER, and have `EXECUTE` for `authenticated` and `service_role`, but not `anon`.

| Exact signature | `prosrc` MD5 | `pg_get_functiondef` MD5 | Language | `search_path` |
|---|---|---|---|---|
| `register_for_competition(uuid,text,uuid,text,boolean,text,text,text)` | `044958a8a43f78660da4f23990ab71b5` | `eec37f303e70c18afd9f3e32035b1646` | plpgsql | empty |
| `register_for_competition_with_integrity(uuid,text,uuid,text,boolean,text,text,text,boolean)` | `175b92cb674f4ec44a9c18dfbbef80f2` | `221fcf6ea7e41414fd2eb559f343a2d7` | plpgsql | public |
| `register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)` | `0a66fb700a787e576f0e51a9f0c0e2b6` | `d3135003958dbe60cd6e024cd824f6c9` | plpgsql | empty |
| `join_organizer(text,text)` | `b26a3855131ca49b68662ffe9509af8b` | `1c0e4ed5cbceeec687ea9a898efc03c2` | plpgsql | public, private |
| `list_my_canonical_certificates()` | `1071c4222c4a5905200f61175cfdbb96` | `f353e105215c221c33a3671d3ac3d243` | sql | empty |

For every function the exact ACL is limited to `postgres`, `authenticated`, and `service_role`; there is no `anon` or `PUBLIC` execution grant. The draft preserves the Production owner, ACL, SECURITY DEFINER attribute, return contract, arguments, and function search path. The SQL certificate reader is converted to PL/pgSQL solely to place the issuer check before the query; its return contract and empty search path remain unchanged.

## Manual security review

1. **`register_for_competition(...)` — referral identity and registration ownership.** The RPC binds the registration to `auth.uid()`; the client supplies only a referral code/UUID candidate, which is resolved server-side. Review found that the supplemental Stage 3 RPC draft accidentally reintroduced a legacy `auth.users.email_confirmed_at` lookup after the identity-root draft had correctly moved the trusted verification projection to `private.app_users.email_verified_at`. Better Auth users must not have shadow rows in `auth.users`. The draft is corrected to require a matching `private.app_users` row with `identity_origin='better_auth'` and non-null `email_verified_at`. This preserves the original self-referral rejection and pending-referral insert semantics.
2. **`register_for_competition_with_integrity(...)` — wrapper scope.** The wrapper delegates registration to the base RPC, then updates only the registration ID returned by that call. The issuer guard is placed before the wrapper's business logic; no client-supplied registration ID is used for the metadata update.
3. **`register_for_competition_with_integrity_and_coin_bypass(...)` — wallet ownership.** The wrapper locks the caller's own `profiles` row, checks the 100 Edu Coin balance, delegates to the base RPC, debits only `WHERE id = v_user_id`, and writes the matching negative ledger event. The issuer guard is added before the operation. The existing locked-row/debit invariant is retained.
4. **`join_organizer(text,text)` — invite and member scope.** The access code is checked against the stored hash with `crypt`; the inserted `organizer_members.user_id` is `auth.uid()`. Conflict handling reactivates that same user and explicitly preserves an existing `owner` role rather than promoting or replacing another member.
5. **`list_my_canonical_certificates()` — owner-only read.** Results are restricted to certificates where `participant_certificates.user_id=auth.uid()` or where the linked collective participant belongs to `auth.uid()`. The draft adds an issuer check before running the query and retains the empty search path.

## Regression and workflow coverage

- The existing Stage 3 runtime matrix covers all five signatures: legacy Supabase Auth is rejected and the exact Better Auth issuer is not rejected by the identity guard.
- A new rollback-only Tranche 38 test calls the real registration RPC for a Better Auth user whose referrer has `private.app_users.email_verified_at` set, and asserts that a pending referral event is created.
- The paired negative case uses an existing Better Auth referrer whose `email_verified_at` is NULL and asserts that no referral event is attributed.
- The test asserts that none of the four fresh synthetic identities is created in `auth.users`, and rolls back all users, profiles, codes, settings, registrations, notifications, ledger/referral rows, and competition fixtures.
- Static contract assertions bind the five definitions to the immutable triage fingerprints and verify the owner, wallet, invite, and certificate ownership boundaries.

The production catalog work was SELECT-only. Runtime fixture SQL is restricted to the protected baseline's disposable PostgreSQL restore and ends in ROLLBACK. No Production DDL/DML, grants, policies, roles, accounts, or user data were changed.

## Acceptance gate

Do **not** increase the cumulative manual-review count from 163/202 until the updated branch is merged and the protected Auth Production Schema Baseline succeeds against the exact merged commit, including the new disposable referral regression. PR checks alone are not the protected baseline. Production remains **NO-GO**.


## Final acceptance — 1 December 2026

This tranche is accepted based on protected Auth Production Schema Baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389) on exact merge commit `e8ab67d8bbf3f481b96aa678e9db89b228ed93c8`. The tranche's required disposable-restore issuer/ACL application and runtime acceptance gates passed: step 51 (Stage 3 Better Auth user-bound issuer guards), step 54 (owner-scoped payment issuer guards), step 55 (post-Stage-3 issuer/ACL verification), and step 56 (post-Stage-3 runtime acceptance). This tranche contributes 5 signatures to cumulative accepted manual review **177/202 (87.6%); 25 remain**.

The run later stopped at step 72 in a separate portal password-lookup migration due to a stale post-Stage-3 fingerprint and an issuer-before-UID regression in two replacement RPCs. That independent blocker is being corrected in PR #416, merged as `d6bcc2232c7b0a50815cc974935aef1702c88dac`; the protected baseline is rerunning as [#46698104232](https://github.com/taufx98/sykabelajar4.0/actions/runs/46698104232). The later step-72 failure does not invalidate this tranche's already-passed acceptance gates.
