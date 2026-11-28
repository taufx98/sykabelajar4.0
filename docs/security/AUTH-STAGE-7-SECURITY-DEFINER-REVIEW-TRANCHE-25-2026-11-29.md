# Stage 7 SECURITY DEFINER manual review — Tranche 25

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: six authenticated daily-task, daily-check-in and individual linear-exam timeout RPCs  
Decision: **accepted for partial unique-signature manual review only; Production remains NO-GO**

## Exact signatures and read-only Production evidence

The six current Production definitions were read with SELECT-only `pg_proc` catalog queries on 29 November. Their `md5(prosrc)` values match the immutable 21 November triage inventory exactly. All are owned by `postgres`, SECURITY DEFINER, and have EXECUTE for `postgres`, `authenticated` and `service_role`; none has EXECUTE for PUBLIC or `anon`.

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return type | Original `search_path` |
|---|---|---|---|---|
| `claim_and_complete_daily_task(uuid)` | `f38e665b4004845e947d689a0e49b00c` | `583f28492cc8d0018b31d5517cde522e` | `jsonb` | `public, private` |
| `claim_daily_checkin(date,integer)` | `2f2f5558786187e21706d71b4c1de079` | `f5530d91feb9aae91f6567573d3b8820` | `jsonb` | `public, private` |
| `claim_daily_task(uuid)` | `107d6b6c6de213dc67b8088c0009f4e5` | `602b7d3f84fd02974d88628f033b2089` | `daily_task_claims` | `public, private` |
| `complete_daily_task(uuid)` | `b454b6b462bf4781b603a58a3c3449ec` | `1a42e1996744bc3460e01866c6aded34` | `jsonb` | `public, private` |
| `get_daily_checkin_streak_rewards(date)` | `bf3c493974897d5ff79c67c76c9cb787` | `6a1dc0ea3f79943d4a70850e37131ff2` | `jsonb` | empty |
| `choose_linear_exam_timeout(uuid,text)` | `9e040e324f07b5f8965d36cf293c2bab` | `2031c90c1dd9d074e59fbcd0e95c7df2` | `jsonb` | empty |

All six exact signatures, hashes, owners, function settings and role grants match the immutable triage snapshot. No Production DDL/DML, grant, role, policy, account or application-data change was made.

## Manual source review

The Stage 3 replacement bodies call `private.current_user_is_better_auth()` before their first protected read, helper call or write. That shared helper requires the exact Production Better Auth issuer and a matching `private.app_users.identity_origin='better_auth'` row.

- **`claim_and_complete_daily_task`:** takes the actor only from `auth.uid()` (local variable `u`). The task must be active and within its start/end window. `private.is_daily_task_eligible(u, ...)` validates objective task requirements from trusted rows. The per-user/task advisory lock serializes retries; claims and both XP/coin ledgers use the same `u`. Ledger uniqueness makes reward credits idempotent.
- **`claim_daily_checkin`:** binds every check-in and reward ledger row to `u = auth.uid()`, requires the supplied date to equal the current Jakarta date, and serializes claims per user. The database calculates the streak from the previous day's row and resolves the reward from that calculated streak; the caller-supplied `p_day_number` does not set the reward day. A duplicate claim returns the existing record instead of crediting twice.
- **`claim_daily_task`:** checks the active task window and eligibility, serializes per user/task, enforces the claim limit, and inserts/upserts the claim using `user_id = u`. The unique key includes task, user and claim date.
- **`complete_daily_task`:** locks only the claim row matching `task_id`, `user_id = u` and today's Jakarta claim date. It verifies eligibility again, returns idempotently for an already-completed claim, and writes reward ledgers for `u` only.
- **`get_daily_checkin_streak_rewards`:** requires the Better Auth issuer and non-null `auth.uid()`, restricts the requested date to today, then calls the reward resolver for the seven-day display projection. It does not accept arbitrary historical/future date lookups.
- **`choose_linear_exam_timeout`:** checks the Better Auth issuer before calling `private.assert_individual_linear_exam_access(p_attempt_id)`, before timeout resolution, and before locking attempt/runtime/question rows. The live Production private helper is postgres-owned, SECURITY DEFINER, has empty `search_path`, and its ACL is owner-only. Its source checks `auth.uid()` and compares the attempt against the current participant identity; preview attempts additionally compare `preview_owner_id`. A foreign or missing attempt raises the same `ATTEMPT_NOT_FOUND` boundary.

The Stage 3 user-RPC draft preserves each signature, return type, postgres ownership, SECURITY DEFINER flag, original search path and reviewed ACLs. The private daily-task eligibility and currency-credit helpers are not browser-executable; they are invoked from the SECDEF wrapper with the wrapper-derived user UUID.

## Runtime evidence and limits

All five daily-task/check-in functions and the timeout decision RPC are in the existing Stage 3 68-function legacy-issuer regression list. Under the legacy Supabase Auth issuer, each must return `BETTER_AUTH_ISSUER_REQUIRED`. The paired Better Auth loop verifies they are not rejected at the issuer gate. The regression runs inside the protected disposable PostgreSQL 17.6 restore and ends with `ROLLBACK`.

This tranche adds no new per-function two-user state-mutation fixture for all six functions. Their owner boundaries are accepted from the inspected exact row predicates, helper ACL/source and the existing issuer regression; the report does **not** claim a new end-to-end cross-user test for every daily-task path. The individual-exam timeout's private access helper is separately pinned to its live Production source hash and owner check.

## Separate helper ACL follow-up — not counted in this tranche

`public.resolve_daily_checkin_reward(date,integer)` is another authenticated-executable SECURITY DEFINER signature in the 202-function population. Its live Production source hash is `e590061cb9b4e2e76a4727707296d752`; the triage classifies it as `scheduler_trigger`, while its ACL still includes `authenticated`. Source search found only internal references from the two SECDEF wrappers `claim_daily_checkin` and `get_daily_checkin_streak_rewards`, not a direct frontend `supabase.rpc` caller. Those wrappers execute it under their owner context, so direct authenticated EXECUTE may be unnecessary; however, no ACL change is included here. It remains unreviewed pending a dedicated caller/role-classification and disposable ACL test, and stays in the 80 remaining signatures.

## Protected baseline and CI

Protected Auth Production Schema Baseline [#46188696132](https://github.com/taufx98/sykabelajar4.0/actions/runs/46188696132) passed **78/78 steps** on merge commit `267f56d16c67c5935bf37a1fdf24c87c5848c385`. It applied the Better Auth issuer guard, Stage 3 SECURITY DEFINER issuer guards, and all 68 user-bound RPC issuer guards to the disposable restore only (steps 41–43), then passed the trusted-issuer RLS regression (step 48).

Supabase Local Auth Claims CI [#46188696141](https://github.com/taufx98/sykabelajar4.0/actions/runs/46188696141) also passed after Tranche 24 merge.

## Count and remaining gate

Previous accepted unique manual review: **122/202** (Tranche 24).  
New unique signatures accepted in this tranche: **6**.  
**Cumulative accepted unique manual review: 128/202 exact signatures; 74 remain (63.4%).**

All six signatures were checked against Tranches 01–24; none had previously been accepted. Tranche 15 is a recheck of earlier signatures and is not counted twice. The immutable triage inventory remains unchanged.

This is a partial manual-review tranche only. The all-202 machine-readable classification/activation manifest remains blocked until the remaining 74 signatures and their class-specific tests are complete. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secret updates occurred.
