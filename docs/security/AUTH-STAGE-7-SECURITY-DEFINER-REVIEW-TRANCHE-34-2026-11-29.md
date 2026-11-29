# Stage 7 SECURITY DEFINER manual review — Tranche 34

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: five authenticated referral-program SECURITY DEFINER RPCs  
Decision: **accepted as Better Auth issuer-gated referral and program-configuration reads; Production remains NO-GO**

## Exact signatures and read-only Production evidence

SELECT-only Production DB2 catalog inspection confirmed the live fingerprints and function metadata match the immutable 21 November 202-functions inventory:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Language | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|---|
| `get_my_referrals()` | `7684e1013a9b09c8ff10c86f7f863bb7` | `ac0b67db5104af70633e310c4f439d5a` | TABLE (8 columns) | SQL | postgres | yes | empty |
| `get_my_referrals_v2()` | `9195e22e63b6ba3a609148c370cf8b92` | `e0d2919bf75ca087b82e2f872c2b49cd` | TABLE (9 columns) | SQL | postgres | yes | empty |
| `get_my_referral_tier_awards()` | `abf2c91bfa3e3ad91e38d3c65ce65fc8` | `93b42ea9137e5d28d8df642715236e79` | TABLE (4 columns) | PL/pgSQL | postgres | yes | empty |
| `get_referral_program_settings()` | `c88865880ced8c12530535bb9c06c276` | `1b7831dbea296595e64d6ed488e1e855` | TABLE (10 columns) | PL/pgSQL | postgres | yes | empty |
| `get_referral_program_settings_v2()` | `44056ae36f72740e513eca22fcf3897f` | `723642c879df797789c608c0c8c8732d` | TABLE (16 columns) | PL/pgSQL | postgres | yes | empty |

All five exact ACLs permit EXECUTE for `authenticated`, `service_role`, and `postgres`; `anon` and `PUBLIC` have no EXECUTE. All five are postgres-owned SECURITY DEFINER functions with empty `search_path`. Their exact signatures were checked against every accepted Tranche 01–33 report and were not previously counted.

## Source review and data boundaries

All five Stage 3 user-RPC replacements begin by requiring `private.current_user_is_better_auth()` and raising `BETTER_AUTH_ISSUER_REQUIRED` before checking `auth.uid()` or reading referral data/configuration.

### `get_my_referrals()` and `get_my_referrals_v2()`

Both return referral rows scoped by `referral_events.referrer_user_id = auth.uid()` and only include `PENDING`, `VERIFIED`, or `CREDITED` states. For pending/unverified referrals, full name, username, and last-login data are masked; verified/credited rows may return those fields. V2 adds `reward_amount` and uses `statement_timestamp()` for expiry evaluation.

The frontend currently calls V2 from `ReferralProgramPanel.tsx`; the legacy non-V2 signature was not found among current frontend callers, but it remains an authenticated-executable database RPC and must retain the same issuer/ownership boundary.

### `get_my_referral_tier_awards()`

Returns milestone/bonus rows only where `private.referral_tier_awards.referrer_user_id = auth.uid()`. The backing table has RLS enabled and no direct SELECT grants for anon/authenticated/service_role, so this RPC is the intended narrow read boundary.

### `get_referral_program_settings()` and `get_referral_program_settings_v2()`

Both return a singleton row from `private.referral_program_settings` where `id = true`, and require a valid Better Auth issuer first. These are global referral-program configuration, not personal account data. V2 adds milestone tiers and promotional display fields; it is used by the referral panel, Daily Tasks, Notifications, and the Admin referral settings panel. The legacy non-V2 function has no current frontend caller surfaced by the repository search, but it remains an authenticated-executable API function and is reviewed here too.

The backing `private.referral_program_settings` table has RLS enabled, no direct policies, and no direct SELECT grants for anon/authenticated/service_role. The `public.referral_events` table has RLS enabled with a self-read policy for referrer/referred participants; the two referral-list RPCs additionally filter to the current referrer.

## Disposable runtime evidence

The existing generic Stage 3 user-RPC regression contains all five exact signatures in both its legacy-issuer denial loop and valid Better Auth acceptance loop. Its failure markers are `STAGE3_LEGACY_USER_RPC_NOT_DENIED` and `STAGE3_BETTER_AUTH_USER_RPC_REJECTED`; it also checks the complete 68-signature scope and rolls back the synthetic fixture transaction.

Protected Auth Production Schema Baseline [#46231317792](https://github.com/taufx98/sykabelajar4.0/actions/runs/46231317792) passed **86/86 steps** on commit `775b08b46fd1e3db2755f4b753fbe84598500c24`. Step 54, `Run Stage 3 trusted-issuer RLS acceptance on disposable restore`, executed this rollback-only regression after applying the same Stage 3 user-RPC issuer draft used by Tranche 34. The five referral function replacements and their regression coverage are unchanged from that passing run.

A later baseline after Tranche 33 has a separate failure during the newly added `can_change_display_name` SECURITY DEFINER draft application (step 47); that separate Tranche 33 blocker is not evidence of a referral RPC assertion failure. No Production mutation is performed by either workflow.

## Count and remaining gate

Previous accepted unique manual review: **147/202** (Tranche 33).  
New unique signatures accepted in this tranche: **5**.  
**Cumulative accepted unique manual review: 152/202 exact signatures (75.2%); 50 remain.**

The immutable 202-function inventory is unchanged. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
