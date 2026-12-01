# Stage 7 Security-Definer Manual Review — Tranche 39

**Review date:** 1 December 2026  
**Status:** Accepted after exact-merge protected baseline gates 51 and 54–56 passed on commit `e8ab67d8`; overall Stage 7 remains blocking due to later independent step-72 portal migration failure.  
**Cumulative accepted count:** **177/202 (87.6%)**; this tranche contributes 3 accepted signatures.  
**Scope:** three user-owned personal-history RPCs from the immutable 21 November Production triage inventory. A related teacher-monitoring RPC is explicitly held out.

## Production catalog evidence (read-only)

The three exact functions were resolved on Production DB2 `mvdczyitbkxkldjughor` using catalog-only SELECTs. Each is owned by `postgres`, is SECURITY DEFINER, is PL/pgSQL, has empty `search_path`, grants EXECUTE only to `postgres`, `authenticated`, and `service_role`, and denies `anon`.

| Exact signature | `prosrc` MD5 | `pg_get_functiondef` MD5 |
|---|---|---|
| `list_my_competition_dashboard()` | `935735851888170379f0ab66b07a9d0f` | `5c545ff9ba45ce32f8349a1e74789c32` |
| `list_my_participant_core()` | `23f6c90e3b17b5f96e246fca91209ae6` | `7a1f4217601bee77be2583e247afbe5a` |
| `list_my_claimed_collective_history()` | `b6001e7c051d62561a02b3f0b254df0a` | `b4a55196fc3100733e242a1d283bef37` |

## Manual review

1. **`list_my_competition_dashboard()` — own registrations and canonical participants.** Individual rows are reached only through `registrations.user_id=v_uid` or `participants.user_id=v_uid`; the collective branch requires `collective_participants.user_id=v_uid`, i.e. a claimed participant. Lateral attempt queries exclude preview attempts, finalized results are included only for `RESULT_PUBLISHED` or `ARCHIVED`, and certificate counts are tied to the caller's canonical participant / certificate user. The existing function initialized `v_uid := auth.uid()` in DECLARE before the issuer check. The Stage 3 draft now checks `private.current_user_is_better_auth()` first, then resolves `auth.uid()`.
2. **`list_my_participant_core()` — own individual participant core.** The query filters `participants.user_id=v_uid` and `participant_type='INDIVIDUAL'`; it returns only a caller-owned participant, joins that participant's own registration, excludes preview attempts, and hides score until official publication. Certificate count is scoped by the participant ID selected from the caller-owned row. As above, the Stage 3 draft moves `auth.uid()` resolution after the issuer check.
3. **`list_my_claimed_collective_history()` — own claimed collective records.** The function verifies issuer before resolving `auth.uid()`, filters `collective_participants.user_id=auth.uid()`, excludes preview attempts, and only returns score/rank for finalized results after publication. It returns certificate attributes only for that same claimed participant; the current page exposes the verification link only when `certificate_status='PUBLISHED'` and a verification code exists.

The existing Stage 3 68-function issuer matrix covers the exact signatures for legacy-issuer rejection and Better Auth issuer handling. New contract assertions pin the three Production fingerprints, issuer-before-UID ordering, owner filters, preview exclusion, score-publication conditions, and the UI's published-certificate gate.

## Related function held out — not counted

`list_teacher_collective_participants(uuid)` is **not accepted in this tranche**. Production catalog fingerprint: `prosrc=297245260db7874235edbf619414276f`, `pg_get_functiondef=7bef3c6b500b98dab9db0f84cf3bbffa`. It filters records by `managed_by_user_id=auth.uid()`, but the function itself has no active-teacher/Admin role check, returns the latest attempt score without a publication-state condition, and does not exclude `is_preview` attempts. The Stage 5 teacher achievement report has an active teacher/Admin role gate, excludes preview attempts, and hides official score/rank/certificate details until results are published. The teacher monitoring UI consumes the RPC's live score fields, so changing it without resolving the product's live-monitoring policy could break an intended workflow. Keep it held until the required teacher role and preview/live-score visibility policy are explicitly reconciled.

## Acceptance gate

The three reviewed functions remain **pending**, not counted, until this branch is merged and the protected Auth Production Schema Baseline passes on the exact merge commit, including Stage 3 issuer runtime coverage. PR static contracts alone do not accept the tranche.

All Production inspection for this review was SELECT-only. No Production DDL/DML, grants, policies, roles, accounts, user-linked data, Worker deployments, DNS or secrets were changed. Production remains **NO-GO**.


## Final acceptance — 1 December 2026

This tranche is accepted based on protected Auth Production Schema Baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389) on exact merge commit `e8ab67d8bbf3f481b96aa678e9db89b228ed93c8`. The tranche's required disposable-restore issuer/ACL application and runtime acceptance gates passed: step 51 (Stage 3 Better Auth user-bound issuer guards), step 54 (owner-scoped payment issuer guards), step 55 (post-Stage-3 issuer/ACL verification), and step 56 (post-Stage-3 runtime acceptance). This tranche contributes 3 signatures to cumulative accepted manual review **177/202 (87.6%); 25 remain**.

The run later stopped at step 72 in a separate portal password-lookup migration due to a stale post-Stage-3 fingerprint and an issuer-before-UID regression in two replacement RPCs. That independent blocker is being corrected in PR #416, merged as `d6bcc2232c7b0a50815cc974935aef1702c88dac`; the protected baseline is rerunning as [#46698104232](https://github.com/taufx98/sykabelajar4.0/actions/runs/46698104232). The later step-72 failure does not invalidate this tranche's already-passed acceptance gates.
