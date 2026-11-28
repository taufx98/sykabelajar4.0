# Stage 7 SECURITY DEFINER manual review — Tranche 26

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: one internal daily-check-in reward resolver and its direct EXECUTE boundary  
Decision: **accepted after disposable ACL reconstruction and rollback runtime proof; Production remains NO-GO**

## Exact signature and read-only Production evidence

Production catalog inspection on 29 November confirmed:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|
| `resolve_daily_checkin_reward(date,integer)` | `e590061cb9b4e2e76a4727707296d752` | `686248cc5c5567eae783e88966a7136d` | `jsonb` | `postgres` | yes | `public, private` |

The original Production ACL was exactly owner `postgres`, `authenticated` and `service_role`; `anon` had no EXECUTE. Current-source caller inspection found **zero cron callers and zero trigger callers**. The only database function callers are the two Better Auth user wrappers `claim_daily_checkin(date,integer)` and `get_daily_checkin_streak_rewards(date)`. Repository/frontend search found no direct browser `supabase.rpc('resolve_daily_checkin_reward', ...)` caller.

## Source and ACL decision

The resolver only reads daily-check-in settings, active overrides and event metadata, returning a JSON reward projection. It does not need browser-level execution: the user-facing wrappers compute the actor/streak, validate the issuer and invoke the helper inside their SECURITY DEFINER owner context.

The isolated schema-only restore initially differed from Production because the Stage 3 ACL generator intentionally reconstructs only its 59-function allowlist; this internal resolver is outside that list. The first protected run therefore failed closed at the helper prepatch ACL check, before later acceptance steps ran. No Production change occurred.

The corrected disposable-only ACL draft now:
1. Pins the live Production source/definition hashes, postgres owner, SECURITY DEFINER flag and exact search_path.
2. Reconstructs the known Production role set on the disposable restore.
3. Removes direct access for `PUBLIC`, `anon` and `authenticated`, while retaining explicit `service_role` EXECUTE and implicit owner access.
4. Verifies exactly two ACL entries and effective postgres/service_role access; anonymous and authenticated direct EXECUTE must be denied.
5. Rechecks that source, definition, owner, SECURITY DEFINER and search_path are unchanged.

This is an ACL-only disposable restore correction; no function body or Production grant was changed.

## Rollback-only runtime evidence

Protected Auth Production Schema Baseline [#46191331301](https://github.com/taufx98/sykabelajar4.0/actions/runs/46191331301) passed **80/80 steps** on merge commit `9588f5b990c6bd0b9a2af75040d76676bcda4403`.

- Step 44 applied the helper ACL reconstruction to the disposable restore only — success.
- Step 45 ran the helper ACL regression — success.
- The regression verified authenticated direct execution is denied, anon remains denied, postgres owner and service_role can execute, and the service-role call returns a valid JSON object.
- The existing rollback-only Stage 3 issuer regression called `get_daily_checkin_streak_rewards(today)` as a Better Auth actor after direct helper EXECUTE was revoked and verified the seven-day result still works.
- The baseline later passed Stage 3 trusted-issuer/RLS acceptance, the portal token contracts, rollback and cleanup.

Supabase Local Auth Claims CI [#46191331336](https://github.com/taufx98/sykabelajar4.0/actions/runs/46191331336) also passed.

## Count

Previous accepted unique manual review: **128/202** (Tranche 25).  
New unique signature accepted in this tranche: **1**.  
**Cumulative accepted unique manual review: 129/202 (63.9%); 73 remain.**

This helper remains classified as internal service/wrapper functionality, not a browser API. The immutable 202-function triage source is unchanged. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
