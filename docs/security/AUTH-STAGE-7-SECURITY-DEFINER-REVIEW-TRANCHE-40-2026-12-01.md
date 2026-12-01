# Stage 7 Security-Definer Manual Review — Tranche 40

**Review date:** 1 December 2026  
**Status:** Source review complete; issuer/role/owner correction and disposable regression prepared; protected baseline acceptance pending.  
**Cumulative accepted count:** remains **163/202 (80.7%)**. This tranche is not counted yet.  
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

The post-Stage-3 SQL now pins both original Production fingerprints before replacement, tracks the exact function metadata and restores only the original three-role ACL on the disposable schema restore. The preflight snapshot includes 14 functions: ten Stage 7 post-Stage-3 functions plus four Stage 3-owned Tranche 37 functions retained for ACL postflight. A pre-existing snapshot-count mismatch was corrected from 9 to the actual 14 catalog entries; the separate Stage 7 replacement/ACL set is ten.

The tranche is **not accepted** until PR CI passes and the protected Auth Production Schema Baseline passes on the exact merged commit, including the disposable role/owner/preview regression. The accepted Stage 7 count remains **163/202** until that protected result is verified. Tranches 37–39 remain pending the same post-merge acceptance requirement.

All Production inspection was SELECT-only. No Production DDL/DML, grants, policies, roles, accounts, user-linked data, Worker deployment, DNS or secret changes were made. Production remains **NO-GO**.
