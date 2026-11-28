# Stage 7 SECURITY DEFINER manual review — Tranche 27

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: six collective linear-exam RPCs authorized by participant bearer token  
Decision: **accepted after disposable invalid-token, valid-token and cross-participant runtime regression; Production remains NO-GO**

## Exact signatures and read-only Production evidence

All six current Production definitions were inspected with SELECT-only catalog queries on 29 November. The hashes match the immutable 21 November triage inventory. All are postgres-owned PL/pgSQL SECURITY DEFINER functions with an empty search_path and intentional EXECUTE for `anon`, `authenticated` and `service_role`. This is the collective portal's bearer-token design, not the Better Auth browser/session design; adding a Better Auth issuer guard to these endpoints would break the portal authentication contract.

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return |
|---|---|---|---|
| `answer_collective_linear_exam_question(uuid,text,uuid,jsonb,boolean)` | `127d65f07194685cc631e2a934a762b1` | `43d3b67295d64a1eb02c765a2d891484` | `jsonb` |
| `choose_collective_linear_exam_timeout(uuid,text,text)` | `f0fbd6c869fdef4264dcacf4647de9c1` | `d4a7bf44ea58ec008c1e684f1d823b78` | `jsonb` |
| `save_collective_linear_exam_draft(uuid,text,uuid,jsonb)` | `c00ff9db0800c4ebad0197ce8f49f90a` | `754e055e5ca0f37ba32b215a74576903` | `jsonb` |
| `skip_collective_linear_exam_question(uuid,text)` | `9db307e948270835d17b305d5609d6d4` | `7d13018b775dc37a2b93ccd5d862f6c6` | `jsonb` |
| `start_collective_linear_exam_attempt(uuid,text)` | `e0cb760153c8d32cfc3a4dd7a094bf3f` | `f01300e4165bf8147046559fc90df8b4` | `jsonb` |
| `resolve_collective_linear_exam_timeout(uuid,text)` | `5bd3a26adec70278ed45b14f0c0cc00f` | `78a8aa95d3e42f405c4af2b26071bf43` | `jsonb` |

Each has owner `postgres`, `SECURITY DEFINER = true`, `search_path=""`, and effective EXECUTE for anon/authenticated/service_role. These exact six signatures were not accepted in Tranches 01–26. The eight different portal RPCs accepted in Tranche 21 are excluded from this tranche.

## Token and attempt ownership boundary

- `start_collective_linear_exam_attempt` resolves the supplied access token through `private.collective_session_participant(p_access_token)`, then starts/resumes only the competition attempt bound to that resolved collective participant.
- The other five entrypoints call `private.assert_collective_linear_exam_access(p_attempt_id,p_access_token)` before attempt/runtime/question reads or writes.
- That private helper resolves the bearer token to a collective participant and requires the requested attempt row to have the same `collective_participant_id`; foreign or unknown attempts use the `ATTEMPT_NOT_FOUND` boundary.
- The Stage 7 parent-session hardening binds session to portal identity, credential and collective participant, and checks enabled identity/credential, session expiry, revocation and credential-version consistency.

## Disposable runtime evidence

Protected Auth Production Schema Baseline [#46191331301](https://github.com/taufx98/sykabelajar4.0/actions/runs/46191331301) passed **80/80 steps** on merge commit `9588f5b990c6bd0b9a2af75040d76676bcda4403`.

- Step 55 tested the collective portal invalid-token contract — success. The six exact RPCs are included in the 14-function anon invalid-token boundary; invalid/unprovisioned tokens cannot start, answer, save draft, skip or run timeout actions.
- Step 56 tested the valid participant-token regression — success. It covers start/replay, draft autosave, answer advancement, skip completion and timeout decisions/reconciliation.
- The same rollback-only regression uses distinct participant/token fixtures and rejects cross-participant draft, answer, skip, choose-timeout and resolve-timeout access.
- Step 57 tested parent-session/child-token boundaries — success, including revocation/expiry/credential-version behavior.
- Step 61 applied parent-session hardening to the disposable restore only; step 67 verified valid portal password, listing, opening and revocation.
- All synthetic participant/session/attempt fixtures roll back.

Auth Schema PR Contracts, Supabase Local Auth Claims and Auth Worker CI for PR #370 passed **3/3**; the PR pins all six fingerprints, token classification, empty search_path, token-helper boundary and exact regression/workflow references.

## Count

Previous accepted unique manual review after Tranche 26: **129/202**.  
New unique signatures accepted in this tranche: **6**.  
**Cumulative accepted unique manual review: 135/202 (66.8%); 67 remain.**

The 202-function triage manifest was not changed. No Production role, grant, function, policy, account or application data was modified. Production DB2 remains **NO-GO**. No Production DDL/DML, Worker, DNS or secret changes occurred.
