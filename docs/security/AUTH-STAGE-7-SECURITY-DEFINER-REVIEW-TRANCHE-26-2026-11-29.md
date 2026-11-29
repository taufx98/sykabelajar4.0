# Stage 7 SECURITY DEFINER manual review — Tranche 26

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: authenticated-executable daily-check-in reward resolver helper  
Decision: **accepted for partial unique-signature manual review; direct browser/service EXECUTE removed in disposable cutover draft; Production remains NO-GO**

## Exact signature and read-only Production evidence

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Return | Owner / SECURITY DEFINER | Original `search_path` | Original EXECUTE |
|---|---|---|---|---|---|---|
| `resolve_daily_checkin_reward(date,integer)` | `e590061cb9b4e2e76a4727707296d752` | `686248cc5c5567eae783e88966a7136d` | `jsonb` | `postgres / true` | `public, private` | `postgres, authenticated, service_role`; no `PUBLIC` or `anon` |

The live Production definition is PL/pgSQL, STABLE and SECURITY DEFINER. Its source/definition hashes, owner, search path, signature, return type and original three-entry ACL match the immutable 21 November triage snapshot. The immutable triage suggestion says `scheduler_trigger`; this manual review overrides that suggestion to **internal SECURITY DEFINER helper** because actual callers are two public SECURITY DEFINER wrappers, not a scheduler or browser RPC. The immutable 21 November files remain unchanged.

Production catalog inspection was SELECT-only. No Production function, grant, policy, role, account or application row was changed.

## Why the original direct EXECUTE boundary was too broad

The helper reads three configuration tables:
- `public.daily_checkin_settings`
- `public.daily_checkin_overrides`
- `public.daily_checkin_events`

Those tables have RLS enabled and explicit `FOR ALL TO authenticated` policies requiring `private.current_user_is_admin()`. The helper is SECURITY DEFINER, so direct invocation bypasses those table policies. Its JSON result contains a broader set of raw configuration fields than the user-facing wrapper, including event name/description/icon/frame and regular XP/coin configuration. It also accepts caller-supplied date and streak-day parameters.

Repository caller search found exactly two SQL call sites, both internal wrapper calls:
- `public.claim_daily_checkin(date,integer)` uses the database-computed streak day to resolve the reward inside its own owner-executed SECURITY DEFINER transaction.
- `public.get_daily_checkin_streak_rewards(date)` builds the browser-facing seven-day display.

The application `DailyTasksPage.tsx` calls only `get_daily_checkin_streak_rewards`, not the raw helper. The Stage 3 replacement for that wrapper first requires the Better Auth issuer/identity, restricts the requested date to today in Jakarta, and returns only `day_number`, `reward_type`, `reward_amount`, `coin_amount` and `sparkle` for days 1–7. It deliberately does not expose the raw event descriptions, icons, frame or global settings. The Admin page reads the three configuration tables directly under their Admin-only RLS policies.

A read-only Production catalog scan found exactly two stored-function source references to the helper, both callers are `SECURITY DEFINER`, and zero trigger-definition references. No direct browser RPC or service Worker caller for `resolve_daily_checkin_reward` was found. Neither wrapper needs a separate EXECUTE grant to this helper: PostgreSQL invokes it inside their postgres-owned SECURITY DEFINER context.

## Disposable-only ACL correction

The new draft `AUTH-STAGE-7-DAILY-CHECKIN-HELPER-INTERNAL-ACL-DRAFT.sql`:
1. Pins the exact live Production source/definition hashes, owner, SECURITY DEFINER flag, return type, arguments, STABLE volatility, PL/pgSQL language, search path and original ACL before touching the isolated restore.
2. Revokes EXECUTE from `PUBLIC`, `anon`, `authenticated` and `service_role` on the disposable restore only.
3. Postflights that the only remaining explicit ACL is postgres owner EXECUTE, that all browser/service roles are denied, and that function body, owner, signature, return type and search path are unchanged.

This does not change the function body or its intended public-facing seven-day projection wrapper. All changes are confined to the disposable PostgreSQL 17.6 restore until the full Stage 7 cutover is separately authorized.

## Rollback-only runtime acceptance

The new regression:
- confirms the helper's exact source hash and owner-only effective EXECUTE after the draft;
- rejects direct calls as `authenticated`, `anon` and `service_role`;
- seeds one synthetic Better Auth identity inside the enclosing transaction;
- calls `get_daily_checkin_streak_rewards(today)` as that Better Auth identity and proves the SECURITY DEFINER wrapper still returns exactly seven projected reward entries;
- asserts that the browser wrapper exposes only the five documented fields and not raw event/configuration fields;
- rolls back the synthetic identity and every fixture.

The existing `claim_daily_checkin` wrapper remains postgres-owner-executed when it calls the helper; its issuer/owner checks and ledger logic are unchanged. The daily check-in wrapper has no direct grant requirement on the internal resolver.

## Protected baseline and CI context

The protected baseline after Tranche 25, [#46189804445](https://github.com/taufx98/sykabelajar4.0/actions/runs/46189804445), passed **78/78 steps** on merge commit `13a883e91d23a580ad0801b11b7e993fa03180e2`. Supabase Local Auth Claims [#46189804486](https://github.com/taufx98/sykabelajar4.0/actions/runs/46189804486) also passed. These runs precede the new Tranche 26 helper-specific disposable ACL regression; the new regression must pass in the next protected baseline before this tranche is merged.

## Count and remaining gate

Previous accepted unique manual review: **128/202** (Tranche 25).  
New unique signatures accepted in this tranche: **1**.  
**Cumulative accepted unique manual review: 129/202 exact signatures; 73 remain (63.9%).**

This tranche reclassifies one previously unreviewed helper based on its actual callers and adds an owner-only ACL correction/test. It does not modify the 202-function immutable triage snapshot. The full machine-readable classification/activation manifest remains blocked until the remaining 73 signatures and their class-specific tests are complete. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets were changed.
