# Stage 7 SECURITY DEFINER manual review — Tranche 32

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: six individual linear-exam participant SECURITY DEFINER RPCs  
Decision: **accepted as Better Auth user-scoped RPCs with issuer-first and attempt-owner boundaries; Production remains NO-GO**

## Exact signatures and read-only Production evidence

SELECT-only Production DB2 catalog inspection confirmed all six exact `md5(prosrc)` and `md5(pg_get_functiondef)` values match the immutable 21 November inventory:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Owner | Language | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|
| `answer_linear_exam_question(uuid,uuid,jsonb,boolean)` | `4c51c354d8d5215a59f61199bc049966` | `e40beb731fbd907afaa7f1b473624c18` | postgres | PL/pgSQL | yes | empty |
| `get_linear_exam_state(uuid)` | `1f223da47c6beffbf91f135ff337cd2d` | `3dd5c54691f880464dd6858bae93ed7a` | postgres | PL/pgSQL | yes | empty |
| `resolve_linear_exam_timeout(uuid)` | `f037f3c64c2c4299a23822eb76dabc97` | `0c453099fafedf5793f06f91ec59ff8b` | postgres | PL/pgSQL | yes | empty |
| `save_linear_exam_draft(uuid,uuid,jsonb)` | `4c1b2b538754dfc3bdc1d90e0334d7f3` | `d8d48d7307955f2578452fbfc828a9a9` | postgres | PL/pgSQL | yes | empty |
| `skip_linear_exam_question(uuid)` | `a616c554cc550c57dab2fb4517948b34` | `5dfd77a010f4a94daa604db339ec6dbc` | postgres | PL/pgSQL | yes | empty |
| `start_linear_exam_attempt(uuid)` | `04edc4504123d2afddd186c1d3fa750e` | `8a7c520a386687f4a1696f9cd4200a1c` | postgres | PL/pgSQL | yes | empty |

All six exact ACLs allow `authenticated`, `service_role`, and `postgres`; `anon` and `PUBLIC` do not have EXECUTE. All six retain an empty `search_path`.

## Source review

- `answer_linear_exam_question`, `get_linear_exam_state`, `resolve_linear_exam_timeout`, `save_linear_exam_draft`, and `skip_linear_exam_question` call `private.assert_individual_linear_exam_access(p_attempt_id)` before reading or mutating the protected attempt state.
- `start_linear_exam_attempt` derives the actor from `auth.uid()` and scopes existing attempt lookup to `participant_id = v_uid` and the requested competition.
- The Stage 3 user-RPC draft places `private.current_user_is_better_auth()` as the first executable authorization check in all six replacements, before the owner helper or protected attempts read.
- The Stage 3 SECURITY DEFINER draft also replaces `private.assert_individual_linear_exam_access` with an issuer-first helper. It then checks whether the attempt is a preview and binds it to `preview_owner_id`, or binds a normal attempt to `participant_id`. Foreign or missing attempts produce the same `ATTEMPT_NOT_FOUND` response.
- The six exact signatures and hashes are absent from accepted Tranches 01–27 (the existing Tranche 28 contract enforces this deduplication) and from Tranches 29–31. Tranche 28 itself repaired and runtime-tested the common helper boundary but deliberately did not increment the manual-review counter; this tranche formalises the six per-RPC source/ACL reviews.

## Disposable runtime evidence

Protected Auth Production Schema Baseline [#46227548458](https://github.com/taufx98/sykabelajar4.0/actions/runs/46227548458) passed **84/84 steps** on commit `8fa2930977184bd320cb5c33432023f934c6197f`. Step 53, **Run Stage 7 individual linear-exam owner boundary acceptance on disposable restore only**, passed after the Stage 3 identity-root and issuer drafts were applied to the schema-only PostgreSQL 17.6 restore.

The rollback-only regression uses two Better Auth owners plus an unrelated Better Auth caller and covers:
- cross-owner IDOR denial for normal and preview attempts;
- owner-positive controls for both normal and preview attempts;
- foreign start/resume attempts not being resumed or created for the attacker;
- legacy Supabase issuer rejection before the attempt-owner helper;
- `ATTEMPT_NOT_FOUND` for foreign attempts and positive calls reaching the expected deeper fixture boundary;
- transaction rollback of all synthetic fixtures.

The regression does not claim a full exam-answer/grade lifecycle with seeded question and runtime rows; it establishes authorization, ownership and issuer boundaries without importing user data.

## Count and remaining gate

Previous accepted unique manual review: **139/202** (Tranche 31).  
New unique signatures accepted in this tranche: **6**.  
**Cumulative accepted unique manual review: 145/202 exact signatures (71.8%); 57 remain.**

The immutable 202-function inventory is not modified. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
