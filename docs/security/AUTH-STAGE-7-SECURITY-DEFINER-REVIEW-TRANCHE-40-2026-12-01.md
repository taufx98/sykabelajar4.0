# Stage 7 Security-Definer Manual Review — Tranche 40

**Review date:** 1 December 2026  
**Status:** Accepted after exact-merge protected baseline gates 51 and 54–56 passed on commit `e8ab67d8`; overall Stage 7 remains blocking due to later independent step-72 portal migration failure.  
**Cumulative accepted count:** **177/202 (87.6%)**; this tranche contributes 1 accepted signature.  
**Scope:** `list_teacher_collective_participants(uuid)`, a teacher-owned SECURITY DEFINER live-monitor RPC.

## Production catalog evidence (read-only)

Production DB2 `mvdczyitbkxkldjughor` was inspected with catalog-only SELECTs. The exact function is:

| Exact signature | Production source MD5 | Definition MD5 | Language | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|
| `list_teacher_collective_participants(uuid)` | `297245260db7874235edbf619414276f` | `7bef3c6b500b98dab9db0f84cf3bbffa` | SQL | postgres | yes | `public, private` |

The exact Production ACL is `{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}`; `anon` and `PUBLIC` have no EXECUTE. The function's return contract exposes participant code, access-enabled/version/last-login metadata, attempt status, score and expiry; it does not return the password hash.

## Findings in the original Production definition

The original function filtered rows by `collective_participants.managed_by_user_id=auth.uid()`, which was a useful row-ownership boundary, but it did not:

- require the exact Better Auth issuer before reading caller identity;
- require an active `teacher` role (or Admin);
- exclude preview attempts in its latest-attempt lateral query; or
- explicitly stabilize the latest attempt ordering with attempt number and ID tie-breakers.

The UI confirms that this RPC powers the teacher's private “Akses Peserta” workspace: it displays participant codes, attempt status and score, and uses finalized attempts as the entry point for certificate preparation. The existing live status/score fields are therefore intentionally preserved for the owning teacher; this is not the public/official Teacher Achievement report, which gates official score and rank until results are published.

## Corrected boundary

The Stage 7 post-Stage-3 disposable draft converts the function to PL/pgSQL while preserving its exact signature, return columns, SECURITY DEFINER property, postgres ownership, search path and ACL. It now:

1. checks `private.current_user_is_better_auth()` before `auth.uid()`;
2. fails closed when the UID is missing;
3. requires `private.current_user_is_admin()` or an active `public.user_roles` row with role `teacher`;
4. keeps the original manager predicate exactly: `cp.managed_by_user_id = v_user_id` (Admin role does not broaden the row scope);
5. associates only non-preview attempts and orders the latest attempt deterministically by created time, attempt number and ID.

The live score/status remains visible only inside the manager-scoped teacher workspace. No raw participant password/hash is returned. The Stage 5 official achievement report's publication rules remain unchanged.

## Disposable runtime coverage

The rollback-only Tranche 40 fixture creates two synthetic Better Auth teachers, one synthetic Better Auth student, separate teacher rosters and one collective participant for each teacher, plus credentials and a live attempt. It verifies:

- a legacy Supabase issuer is rejected before protected reads;
- a valid Better Auth user without teacher/Admin authority receives `TEACHER_ROLE_REQUIRED`;
- a Better Auth student role is denied;
- Teacher A receives only A's managed participant, not B's;
- Teacher B receives only B's managed participant, not A's;
- the private monitor retains the actual `IN_PROGRESS` status and score for the owning teacher;
- a synthetic high-score preview attempt does not replace the real participant's monitor result.

All users, roles, profiles, competitions, rosters, participants, credentials and attempts are synthetic and inserted inside the disposable rollback transaction. The script ends in the existing outer `ROLLBACK;`.

## Protected acceptance gate

The Production catalog review pins the original `prosrc` MD5 `297245260db7874235edbf619414276f` and `pg_get_functiondef` MD5 `7bef3c6b500b98dab9db0f84cf3bbffa`. Stage 3's earlier user-RPC issuer guard then intentionally changes the function body; the protected baseline observed the post-Stage-3 `prosrc` MD5 `311f8d0ec2b55ef2a3fbe49d5f78732b`. The Stage 7 post-Stage-3 preflight now pins that latter hash, rather than incorrectly requiring the pre-Stage-3 Production body a second time. Stage 3's own preflight/contract continue to pin the original Production source/definition before applying the first issuer guard. The snapshot includes 14 functions: ten Stage 7 post-Stage-3 functions plus four Stage 3-owned Tranche 37 functions retained for ACL postflight. A pre-existing snapshot count was corrected from 9 to 14; the Stage 7 replacement/ACL set remains ten.

The tranche is **not accepted** until PR CI passes and the protected Auth Production Schema Baseline passes on the exact merged commit, including the disposable role/owner/preview regression. The accepted Stage 7 count remains **163/202** until that protected result is verified. Tranches 37–39 remain pending the same post-merge acceptance requirement.

All Production inspection was SELECT-only. No Production DDL/DML, grants, policies, roles, accounts, user-linked data, Worker deployment, DNS or secret changes were made. Production remains **NO-GO**.


## Post-Stage-3 fingerprint ordering correction — 1 December 2026

Protected baseline run [#46608689853](https://github.com/taufx98/sykabelajar4.0/actions/runs/46608689853) passed Stage 3 Tranche 37 step 51 after the disposable anon ACL cleanup. Steps 36–54 passed, including export/restore, all 69 FK checks, identity-root acceptance and preceding Stage 3 issuer drafts. Step 55 then stopped at the Tranche 40 source preflight with:

```text
STAGE7_POST_STAGE3_RPC_SOURCE_OR_METADATA_DRIFT:list_teacher_collective_participants(uuid)
actual_md5=311f8d0ec2b55ef2a3fbe49d5f78732b
expected_md5=297245260db7874235edbf619414276f
owner=postgres; security_definer=true; search_path=public, private
```

The mismatch is the expected result of applying Stage 3 before Stage 7: Stage 3's generic user-RPC issuer guard changes the source body from the original Production hash `297245260db7874235edbf619414276f` to `311f8d0ec2b55ef2a3fbe49d5f78732b`. The Stage 7 post-Stage-3 preflight now expects the observed post-Stage-3 body hash, then applies the stricter active teacher/Admin and manager-owner boundary. The original Production source and definition hashes remain documented above and are checked by the preceding Stage 3 baseline/source contract; they are not used as the post-Stage-3 expected body hash.

The Tranche 40 runtime acceptance at step 56 did not run yet. Accepted review count remains `163/202`; Tranches 37–40 stay pending until a new protected baseline passes steps 51, 55 and 56.


## Final acceptance — 1 December 2026

This tranche is accepted based on protected Auth Production Schema Baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389) on exact merge commit `e8ab67d8bbf3f481b96aa678e9db89b228ed93c8`. The tranche's required disposable-restore issuer/ACL application and runtime acceptance gates passed: step 51 (Stage 3 Better Auth user-bound issuer guards), step 54 (owner-scoped payment issuer guards), step 55 (post-Stage-3 issuer/ACL verification), and step 56 (post-Stage-3 runtime acceptance). This tranche contributes 1 signatures to cumulative accepted manual review **177/202 (87.6%); 25 remain**.

The run later stopped at step 72 in a separate portal password-lookup migration due to a stale post-Stage-3 fingerprint and an issuer-before-UID regression in two replacement RPCs. That independent blocker is being corrected in PR #416, merged as `d6bcc2232c7b0a50815cc974935aef1702c88dac`; the protected baseline is rerunning as [#46698104232](https://github.com/taufx98/sykabelajar4.0/actions/runs/46698104232). The later step-72 failure does not invalidate this tranche's already-passed acceptance gates.
