# Stage 7 Production zero-start data plan — DRAFT, not approved

Date: 6 December 2026  
Target: Production Supabase DB2 `mvdczyitbkxkldjughor`  
Status: **OWNER APPROVED FRESH-START GOAL AND FREE-ONLY INFRASTRUCTURE (6 DECEMBER 2026); EXACT ROW MANIFEST AND PRODUCTION EXECUTION APPROVAL STILL PENDING. DO NOT EXECUTE.**

This document translates the owner-approved fresh-start directive into a reviewable table/data boundary. It is a planning and metadata record only. It contains no executable cleanup SQL and does not authorize Production DDL, DML, Auth API deletion, Worker deployment, secret changes, DNS changes or frontend routing.

## 1. Non-negotiable owner scope

- The new application starts with zero legacy/demo accounts and zero legacy/demo user-linked application data.
- Do not migrate, export, back up, restore, merge, backfill, tombstone or attach any old account, password, identity, session, profile, role, referral, wallet, order, registration, exam, chat, participant or activity row to a fresh Better Auth UUID.
- Preserve the reviewed application schema and explicitly approved system/configuration setup only.
- Do not delete schema objects or platform services as a shortcut. Do not run a broad `TRUNCATE ... CASCADE`, `DROP SCHEMA`, or an unreviewed bulk delete.
- No account/application-data backup, restore or checksum is a prerequisite. Disposable PostgreSQL acceptance remains schema/catalog-only.
- Owner decision on 6 December 2026: start with zero legacy/demo accounts and zero old user-linked application data; use free service tiers only; do not activate paid plans, add-ons, usage overages or paid alternatives. When a free quota is reached, reject/defer work until the quota resets or reduce usage; never auto-upgrade.
- All Production execution remains blocked until the table-scoped preservation list, dependency plan, zero-state assertions and exact operations have been reviewed and explicitly approved.

## 2. Read-only Production metadata snapshot

The following was collected on 5 December 2026 using project metadata, table metadata and PostgreSQL system-catalog `SELECT` only. No application rows, Auth user contents, secrets, payment configuration values, Storage objects or user metadata values were read.

| Metadata | Observed |
|---|---:|
| Database | PostgreSQL 17.6.1 |
| Application schemas `public` + `private` | 125 tables (120 public, 5 private) |
| Application FK constraints | 216 |
| FK references to `auth.users(id)` | 69 across 62 source tables |
| Internal application FK constraints | 147 |
| FK dependency graph | 125/125 tables topologically ordered child-first; no cycle in this catalog snapshot |
| Application tables with non-zero row-count metadata | 72 |
| `auth.users` / `auth.identities` | 12 / 12 |
| `auth.sessions` / `auth.refresh_tokens` | 46 / 76 |
| `public.profiles` / `public.user_roles` | 12 / 17 |
| `storage.objects` / `storage.buckets` | 0 / 1 |
| `supabase_migrations.schema_migrations` | 236 |

The row-count figures are inventory metadata, not a row-level review and not a substitute for fresh `count(*)` assertions during the later preflight. The 5 December snapshot confirms the target is **not yet zero-start**.

The live FK catalog has these `ON DELETE` actions across all 216 application constraints:

| Action | Count |
|---|---:|
| CASCADE | 124 |
| SET NULL | 62 |
| NO ACTION | 12 |
| RESTRICT | 18 |
| SET DEFAULT | 0 |

The 69 `auth.users` FK inventory still matches the expected 21 November count, but the checked-in `scripts/auth-migration/live-auth-users-fk-catalog.json` is a review snapshot, not an execution input. Re-export the current live catalog immediately before any approved operation.

### 2A. Follow-up identity/FK, Auth-trigger and Storage audit — 6 December 2026

A second read-only Production DB2 query revalidated the full application FK inventory and the legacy Auth-trigger/Storage metadata. It queried PostgreSQL catalogs and a count of Storage objects only; it did not read Auth user identifiers, account/profile payloads, Storage object paths, configuration values or secrets. No writes or platform operations were performed.

| Check | Live result |
|---|---:|
| Application FK constraints from public/private | 216 across 104 source tables |
| Application FKs targeting public | 147 |
| Application FKs targeting auth.users(id) | 69 across 62 source tables |
| Auth FK source distribution | 65 from public, 4 from private |
| Auth FKs validated | 69/69 |
| Auth FK source columns with non-NULL references | 37/69 (702 aggregate FK cells; not unique users or rows) |
| Auth FK delete actions | 42 CASCADE, 18 SET NULL, 8 NO ACTION, 1 RESTRICT |
| Non-internal triggers attached to auth.users | 3, all enabled in origin mode |
| storage.objects / storage.buckets | 0 / 1 |

The three live Auth triggers and their functions are:

| Trigger | Function | Current state |
|---|---|---|
| on_auth_user_created | public.handle_new_auth_user() | Enabled |
| trg_referral_signup_attribution | private.capture_signup_referral() | Enabled |
| trg_referral_email_confirmed | private.process_referral_email_confirmation() | Enabled |

This confirms the three-trigger count previously recorded in the identity design. The Stage 3 identity-root draft now pins each trigger's exact function, enabled state, event/timing bits, update-column list and WHEN-clause fingerprint before any identity-root DDL. It groups creation of private.app_users, the trusted provisioning surface and retirement of these three legacy Auth triggers in one transaction; it does not perform the FK re-home. The 69-FK re-home is a separate three-phase plan: bounded NOT VALID replacement constraints, validation, then one atomic drop/rename cutover. Preserve this transaction boundary in the runbook and execution review. Do not disable the Auth triggers early: the Production website has not been switched and the Auth-backed legacy environment remains live.

The Storage result is a snapshot, not a permanent guarantee. Recheck object ownership and bucket metadata at the execution window; do not remove the existing bucket. Non-NULL references remain in 37 of the 69 FK source columns (702 aggregate FK cells, not 702 unique records) as recorded in §3.2C, so zero-start remains blocked.

This follow-up supersedes any older statement that the three Auth triggers were not revalidated after 20 November. It does not supersede the need for a fresh execution-window preflight, exact zero-state assertions, owner approval of the keep manifest, or explicit approval of the exact Production operation.

## 3. What must remain intact

### 3.1 Schema and platform setup

Retain the existing schema objects and platform configuration. This includes application tables, views, types, indexes, functions, triggers, RLS policies, grants, extensions and migration history. Stage 3 is a schema/identity transition, not an application rebuild.

Keep the Supabase-managed `auth`, `storage`, `realtime`, `vault`, `cron` and `supabase_migrations` schemas and their service configuration. Do not truncate or drop these schemas, edit their managed definitions, or expose secret contents. Keep the current Storage bucket configuration; the metadata snapshot reported zero Storage object rows.

The old Supabase Auth identities are **not** part of the fresh Better Auth population. If the separately approved reset includes deleting those 12 demo/test Auth users, use the supported server-side Auth Admin operation after application FK dependencies and Storage ownership have been handled. Never issue direct SQL against managed Auth tables or truncate Auth sessions/tokens. Supabase documents that deleting a user does not immediately invalidate already-issued JWTs, and a user who owns Storage objects cannot be deleted until those objects are removed or ownership is reassigned. Recheck both facts immediately before any approved Auth cleanup: [Supabase user management](https://supabase.com/docs/guides/auth/managing-user-data) and [Auth Admin deleteUser](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser).

### 3.2 Candidate system/configuration row allowlist — needs owner/code review

These tables are candidate configuration/system records to preserve, not a blanket approval to retain every current row. Confirm each exact row or key against application defaults, current repository configuration and owner intent before marking it approved:

- `public.global_settings`
- `public.platform_settings`
- `public.feature_flags`
- `public.plan_catalog`
- `public.plan_entitlements`
- `public.roles`
- `public.notification_settings`
- `public.ad_banner_settings`
- `public.daily_checkin_settings`
- `public.organizer_payment_field_settings`
- `public.payment_gateway_configs`
- `public.payment_gateway_state`
- `private.referral_program_settings`

Do not inspect or modify `public.payment_gateway_configs.secret_config`; preserve its current value without logging, copying or transforming it. Do not make payment feature changes as part of Better Auth. The table is only a configuration-preservation candidate; no live secret/provider value was read and no payment setting is being recommended for change.

Code/migration source confirms these specific configuration seed candidates:
- `public.platform_settings(key='chat_spam_policy')` is inserted idempotently by `20260904_chat_spam_penalty_settings.sql`. The live table has five rows, so this is a candidate key only; the other four keys are not classified here.
- `public.ad_banner_settings` has a source default from `20260828_ad_banners.sql`: `slide_duration_seconds=45` and `price_per_lot_daily=50000`. The live table has one row; verify its stable ID and owner intent before retaining it.
- `public.daily_checkin_settings(id=true)` is inserted by `20260831_organizer_bank_referral_daily_event_v1.sql`. Its nullable `updated_by` pointer references `auth.users` with `NO ACTION`; if this row is preserved, clear that old actor pointer only after exact review.
- `public.plan_entitlements` has three explicit idempotent migration seed pairs in `20260831_organizer_bank_referral_daily_event_v1.sql`: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, and `PREMIUM/twibbon_canvas`. The live table has 32 rows; only those three pairs are confirmed by this source citation. Classify the rest individually.
- `public.badges` has six code-defined seed codes in `20260908_badge_management.sql`: `COMPETITION_MASTER`, `SEVEN_DAY_STREAK`, `PREMIUM_MEMBER`, `CERTIFIED_STUDENT`, `COMMUNITY_CONTRIBUTOR` and `EVENT_SPECIAL`. Only those source-managed definitions are candidates for preservation. Any extra/custom/test badge row is not automatically allowlisted. The `created_by` column is nullable but its Auth FK is `NO ACTION`; if seed rows are preserved, the old creator pointer must be cleared explicitly after review.

The following migration creates a default row in `public.payment_gateway_state` (`id=true`, `active_provider='MIDTRANS'`, `automatic_payments_enabled=true`) in `20261029090000_unified_payment_gateway_settings.sql`. This is environment/payment-enabling state, not a Better Auth setting. It remains **HOLD** until the owner explicitly decides whether the existing configuration must remain; do not read, log or alter its current live values.

No current migration seed was verified in this audit for exact `public.plan_catalog`, `public.roles`, `public.notification_settings`, `public.organizer_payment_field_settings`, `public.global_settings` or `public.feature_flags` rows. These tables remain candidates only; their exact rows/keys must be reconciled with migrations and product defaults before the keep manifest is approved.

### 3.2A Repository migration/source reconciliation — 5 December 2026

This source audit checked the exact migration files currently present in `security/auth-poc-stage-1`. It establishes which defaults are written by repository migrations; it does **not** prove that the live Production row values still equal those defaults. No live row contents were queried in this pass.

| Table | Source-backed fact | Zero-start classification |
|---|---|---|
| `public.platform_settings` | `20260828_platform_settings.sql` seeds the keys `admin_banks`, `whatsapp_number`, `chat_enabled`, and `chat_type`. | **HOLD.** These are mutable platform values, and the bank/WhatsApp defaults are sample-looking migration values. Do not copy them or assume they are valid Production configuration. Retain/recreate only the exact owner-confirmed settings; chat is outside the Better Auth workstream. |
| `public.ad_banner_settings` | `20260828_ad_banners.sql` seeds one settings row with a 45-second slide duration and 50,000 daily lot price; the table has an observed one-row metadata count. | **HOLD / outside Better Auth.** It is advertising configuration. Do not inspect or alter its live values as part of this task; confirm separately whether the existing setting must remain. |
| `public.badges` | `20260908_badge_management.sql` defines six code-managed badges: `COMPETITION_MASTER`, `SEVEN_DAY_STREAK`, `PREMIUM_MEMBER`, `CERTIFIED_STUDENT`, `COMMUNITY_CONTRIBUTOR`, and `EVENT_SPECIAL`. | **Source-backed preservation candidate:** only these six exact `code` keys, and only after the live key set and intended definitions are reconciled. Do not retain extra/custom rows or any `public.user_badges` assignments. The nullable legacy `created_by` pointer needs its separately reviewed FK treatment. |
| `public.plan_entitlements` | `20260831_organizer_bank_referral_daily_event_v1.sql` inserts three pairs: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, and `PREMIUM/twibbon_canvas`. The prior metadata inventory counted 32 rows. | **Partial source-backed candidate only:** the three exact pairs above. The remaining rows are not explained by this seed and must not be blanket-preserved. Reconcile them against current plan defaults and owner intent. |
| `public.daily_checkin_settings` | The same migration creates and idempotently seeds singleton `id=true`; declared defaults are 50 regular XP and 10 regular coin. `updated_by` is a nullable FK to `auth.users`. | **Singleton configuration candidate.** Preserve/recreate only `id=true` if daily-check-in configuration remains required; do not retain check-in events, overrides, claims or user history. Its legacy `updated_by` must not survive the zero-start boundary. Actual live values were not read. |
| `private.referral_program_settings` | `20261101052650_referral_campaign_reward_settings.sql` creates and seeds singleton `id=true`; schema default `base_reward_amount=5`. An Admin RPC can change reward amounts and event/campaign fields. | **HOLD.** The row is mutable business configuration, not a pure immutable seed. Do not copy old campaign/reward/date values without owner approval. Decide separately whether to recreate from migration defaults or retain a specifically reviewed configuration; clear the legacy `updated_by` actor pointer as part of any approved treatment. |
| `public.payment_gateway_state` | `20261029090000_unified_payment_gateway_settings.sql` seeds singleton `id=true` with the migration default provider and automatic-payment flag. | **Protected / outside Better Auth.** Do not read, rewrite, reset or include it in the auth cleanup. Keep the current payment setting untouched unless the owner separately directs payment work. |
| `public.payment_gateway_configs` | The same migration marks `secret_config` as server-only and revokes browser access. | **Protected / outside Better Auth.** Do not query, log, export, copy or transform `secret_config`; do not include this table in the Better Auth data-reset work. |
| `public.global_settings` | Repository functions use keys with the `__rpc_health:` prefix for shared RPC circuit/health state (for example, the organizer-serial generator). No immutable default-row seed allowlist was established in this search. | **No blanket keep.** Treat RPC-health entries as volatile operational/diagnostic state, not durable configuration to copy into a fresh population. Other keys remain unclassified until an exact source/owner mapping exists. |

The source search did not establish an exact row/key seed manifest for `public.plan_catalog`, `public.roles`, `public.feature_flags`, `public.notification_settings`, `public.organizer_payment_field_settings`, `public.home_slides`, or the other held catalog/content tables. This is **not** proof that these tables have no important settings; they remain HOLD until their live keys are mapped to a current migration, code default or owner-confirmed configuration. A historical row count or an existing table name is not sufficient evidence to preserve its rows.

No source-backed candidate above is execution-approved. The exact manifest must still be checked against a fresh read-only live key/ID inventory and owner intent. Do not read payment secrets or sensitive configuration values to complete that review. No DML, Auth Admin call, DDL, Production Worker operation or DNS change was performed for this source audit.

### 3.2B Mutable Admin configuration and application catalogs — source review, 5 December 2026

This follow-up inspected the current branch's Admin pages, runtime services and migration sources for the candidates left unresolved in §3.2A. It classifies how the application uses these rows; it does **not** approve retaining, deleting or reseeding any live row. No Production row values were read.

| Table | Repository evidence | Zero-start classification |
|---|---|---|
| `public.plan_catalog` | `src/pages/AdminPlanUsagePage.tsx` reads the catalog and updates plan name, badge, description, monthly/yearly prices, discounts, currency, ordering, active status and JSON config. `src/services/commerce.service.ts` consumes only the `FREE`, `PREMIUM` and `PRO` plan codes for the organizer-plan surface. | **HOLD — mutable business configuration.** The three code names are application-supported identifiers, not a complete default row manifest. No migration seed for canonical prices/terms was established. Do not preserve current prices or infer defaults from a historical row count. A fresh row manifest needs owner-confirmed plan terms/prices or an explicit source-controlled seed. |
| `public.feature_flags` | `src/pages/AdminOperationsPage.tsx` loads flags and exposes an Admin toggle that updates each row's `enabled` value. No immutable default-key seed was established in the reviewed migrations. | **HOLD — mutable runtime switches.** Existing enabled/disabled values may reflect experiments or test state. Do not blanket-preserve them; require an exact key/default manifest before recreating any flags. |
| `public.notification_settings` | `src/pages/AdminSocialNotificationSettingsPage.tsx` reads the singleton `id=true` row and updates its fields from the Admin settings screen. No migration-provided canonical field-value seed was found in the reviewed source. | **HOLD — mutable singleton configuration.** The stable key `id=true` is evidenced by the reader, but the row's current values are not approved defaults. Recreate only from a separately reviewed baseline; do not carry current values forward automatically. |
| `public.daily_tasks` | `src/pages/AdminDailyTaskPage.tsx` supports create, update, activation/deactivation and deletion; `src/services/daily-task.service.ts` reads active tasks at runtime. The reviewed daily-task migrations implement claims/wallet integrity, not a canonical task-catalog seed. | **HOLD — Admin-authored app content.** Existing task rows are not immutable platform defaults. Do not retain demo tasks or task claims/history as Better Auth configuration. A new task catalog requires a separately approved content manifest. |
| `public.organizer_payment_field_settings` | `src/services/commerce.service.ts` reads configured checkout fields; the payment quote function in `20261029100000_unify_ad_banner_payments.sql` iterates enabled rows when validating payment contact fields. No default-row seed was established by this audit. | **OUTSIDE BETTER AUTH / PROTECTED.** Do not read or change these payment/checkout rows in the auth zero-start work. Any payment configuration decision must be separately directed and reviewed. |
| `public.roles` | The reviewed app and migration searches did not establish a row seed or confirmed application read/write path for this exact table. It must not be conflated with `public.user_roles`, which assigns roles to individual Auth users and is explicitly user-linked. | **HOLD — table identity/source unresolved.** Do not invent role catalog rows or carry legacy user assignments. Reconcile the exact table definition and its consumers before classification. |
| `public.home_slides`, `public.schools`, `public.academic_seasons` | No stable row seed was established in the reviewed migrations. They are presentation or application reference/content data, not Better Auth identity configuration. | **HOLD — app content/reference data.** Neither blanket preservation nor blanket deletion is authorized by the source audit. Identify any required new-site content separately; never transfer user ownership or actor UUIDs from legacy rows. |
| `public.shop_voucher_definitions`, `public.shop_promo_banners`, `public.commerce_products`, `public.commerce_product_benefits` | The reviewed shop migration provides Admin-managed voucher/banner/catalog behavior, but no fixed source-controlled row manifest for the existing catalog was established. | **OUTSIDE BETTER AUTH / HOLD.** Do not turn test promotions or mutable commerce catalog rows into auth keep-list entries. Leave payment/shop configuration untouched in this workstream; any fresh commerce catalog requires a separate owner-approved content task. |

Related source paths checked on `security/auth-poc-stage-1`:
- `src/pages/AdminPlanUsagePage.tsx` (catalog and entitlement Admin editing)
- `src/services/commerce.service.ts` (supported plan codes and payment-field reads)
- `src/pages/AdminOperationsPage.tsx` (runtime feature-flag toggles)
- `src/pages/AdminSocialNotificationSettingsPage.tsx` (singleton notification settings)
- `src/pages/AdminDailyTaskPage.tsx` and `src/services/daily-task.service.ts` (Admin-authored task catalog and runtime reads)
- `supabase/migrations/20260831_organizer_bank_referral_daily_event_v1.sql` (three explicit entitlement pairs and daily-check-in singleton)
- `supabase/migrations/20261029100000_unify_ad_banner_payments.sql` (checkout-field consumption; not an auth seed)
- `supabase/migrations/20261101104239_daily_tasks_wib_wallet_integrity.sql` and `20261101114059_daily_task_claim_serialization.sql` (claim/ledger logic, not a task-catalog seed)
- `supabase/migrations/20261103074001_shop_vouchers_and_carousel_banners.sql` (Admin-managed shop voucher/banner operations)

This narrows the source review, but it does **not** complete the keep manifest. Exact runtime key sets and the intended initial content/configuration still require owner review. The owner has not approved a destructive Production reset or any configuration copy. Do not run DML, Auth Admin deletion, Stage 3 DDL, provisioning, Worker deployment, DNS or secret operations as a result of this classification. The Stage 7 checklist percentage does not increase from documentation-only source review.


### 3.2C Live Production DB2 read-only revalidation — 6 December 2026

A fresh, read-only inspection was run directly against Production DB2 `mvdczyitbkxkldjughor` on PostgreSQL 17.6. The queries read catalog metadata, exact stable keys and aggregate counts only. They did not return user identifiers, emails, credentials, session data, mutable settings payloads or payment secrets. No DDL, DML, Auth Admin operation, Worker operation, DNS change or secret operation was performed.

**Identity and foreign-key state**

| Check | Live result | Interpretation |
|---|---:|---|
| `auth.users` rows | 12 | Legacy/demo identities still exist; do not delete by SQL |
| `private.app_users` | absent | Expected before the Stage 3 identity-root draft |
| All FK constraints targeting `auth.users` | 79 | Includes Supabase-owned internal Auth relationships |
| Application FKs from `public`/`private` to `auth.users(id)` | 69 | Exact application scope across 62 source tables |
| Validated application FKs | 69/69 | Matches the reviewed FK generator baseline |
| Application FK delete semantics | CASCADE 42; SET NULL 18; NO ACTION 8; RESTRICT 1 | Matches the committed 69-FK contract |
| FK source columns with non-NULL values | 37/69 | Zero-start assertion currently fails |
| Aggregate non-NULL FK cell values | 702 | Counts references across columns; not a count of unique users or unique child rows |

The 10 additional constraints are internal to Supabase's `auth` schema and are not part of the 69 application-FK rehome. The 702 figure is a sum across the 69 FK columns; the same underlying identity can appear in more than one column. It must not be interpreted as 702 unique records.

The live result confirms that no Stage 3 DDL may run yet. The application child references must be cleared under a separately approved, reviewed zero-start manifest, and the 12 Auth identities must be handled through the supported Auth Admin API only after all dependent application references are gone. Never issue direct `DELETE` or `TRUNCATE` statements against Supabase-managed Auth tables.

**Configuration key and row-count recheck**

| Candidate | Live metadata | Source review / current disposition |
|---|---|---|
| `public.badges` | 6 rows; exact six code keys match the six code-managed badge keys in `20260908_badge_management.sql` | Strong source-backed candidate by key set only. Live mutable descriptions/rules/status were not read or compared; do not retain row payloads blindly. Reseed from reviewed source defaults or compare exact definitions before any separately approved keep action. |
| `public.plan_entitlements` | 32 rows / key pairs | The reviewed migration seed contains only three explicit idempotent pairs: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, and `PREMIUM/twibbon_canvas`. The other 29 live pairs are not explained by those source inserts and remain HOLD. No limit/config payload was read. |
| `public.plan_catalog` | 3 rows: `FREE`, `PREMIUM`, `PRO` | Runtime-supported identifiers, but prices, discounts, display text and JSON config are mutable. HOLD; require an explicit fresh-site plan manifest rather than carrying live values forward. |
| `public.roles` | 4 role keys: `admin`, `organizer_member`, `student`, `teacher` | The table's seed/default source is not yet established. HOLD. User assignments in `public.user_roles` are user-linked and are not preserved. |
| `public.feature_flags` | 1 row | Runtime switch state is mutable; no immutable default manifest was established. HOLD. |
| `public.daily_checkin_settings` | 1 singleton key (`id=true`) | Migration defines a singleton and source defaults, but current mutable XP/coin values were not read. Candidate for recreation from source defaults only after review; do not retain the legacy updater UUID. |
| `private.referral_program_settings` | 1 singleton key (`id=true`) | Migration defines the singleton, but Admin can change reward/event/promo values. HOLD; never copy the live mutable row as a default. Recreate from source defaults only if explicitly accepted. |
| `public.notification_settings` | 1 singleton key (`id=true`) | The row is Admin-editable and no canonical value manifest was established. HOLD. |
| `public.home_slides`, `public.academic_seasons`, `public.schools` | 1, 1, and 0 rows respectively | Presentation/reference content, not Better Auth identity configuration. HOLD; do not copy content rows automatically. |
| `public.commerce_products`, `public.commerce_product_benefits`, `public.shop_voucher_definitions`, `public.shop_promo_banners` | 3, 0, 0, and 0 rows respectively | App/commerce content, outside the Better Auth keep-list. Keep schema, but do not import these rows as authentication configuration. Payment settings and secret-bearing tables were not inspected. |

The plan-entitlement source search covered the current migration files mentioning that table; it found the three seed inserts above, not a complete 32-pair source manifest. This does not prove the other 29 pairs are invalid; it proves they are not safe to preserve automatically without a source-controlled default or explicit fresh-site decision.

**Decision after this recheck:** the structural FK baseline is confirmed, and the six badge keys plus three exact entitlement seed pairs are identified as source-backed candidates. The complete configuration keep manifest is still unresolved. This read-only audit does not authorize any cleanup, row retention/copy, Auth Admin deletion, Stage 3 migration, provisioning or cutover. The Stage 7 completion percentage does **not** increase from this audit because no tracked production gate was completed.


### 3.2D Source-of-truth resolution for singleton defaults and role catalog — 6 December 2026

This follow-up reconciles the 5 December source-review holds against the exact migration definitions, live schema defaults and current frontend call sites. The live inspection was metadata-only: column definitions/default expressions, enum labels, row counts and stable keys. It did not read the contents of mutable settings rows, plan prices/limits, badge descriptions, presentation content or payment configuration. It does not authorize any row cleanup or reseed.

| Table | Confirmed source facts | Zero-start handling candidate |
|---|---|---|
| `public.badges` | The six live `code` keys match all six explicit baseline definitions in `supabase/migrations/20260908_badge_management.sql`: `COMPETITION_MASTER`, `SEVEN_DAY_STREAK`, `PREMIUM_MEMBER`, `CERTIFIED_STUDENT`, `COMMUNITY_CONTRIBUTOR`, `EVENT_SPECIAL`. The migration seed omits `created_by`, so it does not carry an Auth UUID. | **RECREATE FROM SOURCE SEED, NOT LIVE ROWS.** If the site wants the default badge catalog, use the six migration definitions as a fresh seed after reset. Never preserve live descriptions/rules/status merely because the codes match. |
| `public.daily_checkin_settings` | `20260831_organizer_bank_referral_daily_event_v1.sql` defines a singleton with `regular_xp=50`, `regular_coin=10`, `updated_by` nullable and explicitly inserts only `id=true`. | **RECREATE FROM MIGRATION DEFAULTS.** A new row can be seeded by the existing singleton key only, relying on the reviewed schema defaults; do not carry forward live XP/coin values or the old updater UUID. |
| `private.referral_program_settings` | `20261101052650_referral_campaign_reward_settings.sql` explicitly seeds only `id=true`; its schema default is `base_reward_amount=5` and `is_active=true`. `20261101090004_referral_milestone_payouts_and_custom_promo.sql` defines the milestone-tier and promo defaults. Admin RPCs can later mutate these settings. | **RECREATE FROM MIGRATION DEFAULTS ONLY.** Preserve no current event/reward/promo values. The approved seed candidate is the migration's singleton insert with the schema's exact defaults; `updated_by` remains NULL. |
| `public.notification_settings` | The current live schema has a singleton key `id=true`; all six behavior columns default to TRUE: `urgent_admin_required`, `certificate_action`, `xp_action`, `edu_action`, `badge_action`, `medal_action`. The Admin page edits them. No source migration seed was found. | **SCHEMA-DEFAULT RECREATION CANDIDATE, NOT LIVE ROW RETENTION.** A fresh singleton may be created from the preserved schema defaults only after the schema-only restore confirms the same defaults. Do not copy the current values. Add a source-controlled seed migration before using this as a reproducible baseline. |
| `public.roles` | The live four keys exactly match the PostgreSQL `public.app_role` enum labels: `student`, `teacher`, `organizer_member`, `admin`. The app's `src/services/role.service.ts` assigns/reads per-user roles through `public.user_roles`, not this lookup table. | **DO NOT PRESERVE THE FOUR LOOKUP ROWS AS AUTH DATA.** The enum and table schema are platform definitions and remain. User assignments in `user_roles` are disposable user-linked rows. The lookup table rows are not needed to create a Better Auth identity. |
| `public.plan_entitlements` | The live catalog has 32 plan/capability pairs. `AdminPlanUsagePage.tsx` exposes 16 supported capability codes and permits Admin edits. The source migrations contain only three explicit default inserts: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, `PREMIUM/twibbon_canvas`. Live limits/config payloads were not read. | **RESEED ONLY THE THREE EXPLICIT MIGRATION DEFAULTS; HOLD THE OTHER 29.** Do not copy live limits or JSON config. The 16 UI capability labels constrain allowed names but do not establish plan-to-capability assignments or values for the remaining rows. A complete new-site entitlement manifest still needs a reviewed source seed or owner decision. |
| `public.plan_catalog` | The three live plan codes `FREE`, `PREMIUM`, `PRO` are the only codes used by `src/services/commerce.service.ts`. Admin can edit prices, discounts, labels, currency, ordering, active status and JSON config. No canonical plan-row seed was found. | **HOLD — NEW PLAN TERMS REQUIRED.** Keep the schema and supported code contract; do not retain existing prices, benefits text or config. A fresh plan catalog must come from a reviewed source-controlled manifest or owner-confirmed terms. |
| `public.feature_flags` | The table is a generic Admin-controlled runtime toggle; its schema defaults `enabled=false` and `config={}`. No fixed key/default seed was found in reviewed source. | **NO DEFAULT ROW ALLOWLIST.** Do not carry the live toggle into the fresh baseline. Add a key only when a source-controlled feature contract requires it. |
| `public.academic_seasons`, `public.home_slides`, `public.schools` | No fixed row seed was found. The live row counts are 1, 1 and 0 respectively. Academic seasons are time-bound app reference data; slides are editable presentation content; schools are a reference catalog. | **OUTSIDE BETTER AUTH / NO LIVE ROW COPY.** Retain schema only. A new season, slide or school dataset is an independent content decision, not part of the identity foundation. |

This classification supersedes the earlier tentative `public.roles`, `public.daily_checkin_settings`, `private.referral_program_settings` and `public.notification_settings` holds in §§3.2B–3.2C. It identifies **recreation from source defaults**, not permission to retain or copy live rows. The table schemas and enum definitions remain in place; only row data is in scope for the future owner-approved zero-start plan.

The confirmed source paths are:
- `supabase/migrations/20260908_badge_management.sql` — six exact badge seed definitions.
- `supabase/migrations/20260831_organizer_bank_referral_daily_event_v1.sql` — daily-checkin singleton and 50 XP / 10 coin schema defaults; three plan-entitlement seed pairs.
- `supabase/migrations/20261101052650_referral_campaign_reward_settings.sql` and `supabase/migrations/20261101090004_referral_milestone_payouts_and_custom_promo.sql` — referral singleton and schema defaults.
- `src/services/role.service.ts` — per-user role assignment path uses `user_roles`.
- `src/services/commerce.service.ts` and `src/pages/AdminPlanUsagePage.tsx` — supported plan codes and Admin-editable catalog/entitlement behavior.
- `src/pages/AdminOperationsPage.tsx` and `src/pages/AdminSocialNotificationSettingsPage.tsx` — editable feature flags and notification singleton.

No live settings payload, plan price/limit, badge description or payment secret was used to create this classification. The owner has now approved the fresh-start target and free-only infrastructure constraint; the exact row manifest and Production execution approval remain **DRAFT / NO-GO**. No DDL/DML, Auth Admin deletion, provisioning or cutover occurred; the Stage 7 checklist percentage remains unchanged.

### 3.2E Owner decision and free-tier constraints — 6 December 2026

The owner explicitly accepted the **fresh zero-start direction** and the **free-only/no-new-service-cost requirement** on 6 December 2026. This approves the target state and constrains the implementation; it is not permission to run a broad Production DELETE, Auth Admin deletion, Stage 3 DDL or FK cutover immediately. The exact table/row manifest, dependency order, live execution-window preflight and exact Production operation must be reviewed before execution.

| Service | Current verified tier / free boundary | Implementation rule |
|---|---|---|
| Supabase organization `sykabelajar` | Verified through the connected Supabase organization record as `free / tier_free`; Production DB2 and staging are the two existing active projects | Keep both projects on Free. Do not create another project or upgrade. Free projects can pause after inactivity; plan around the inactivity policy rather than paying to prevent it |
| GitHub Actions | Repository `taufx98/sykabelajar4.0` is public | Use standard GitHub-hosted runners only; no larger runners or paid private-runner services |
| Cloudflare Workers / Pages / D1 | Account billing tier is not exposed to the connected repository/database tools; target must remain Workers Free and Pages Free | Do not upgrade or add paid bindings. Workers Free has 100,000 requests/day and 10 ms CPU/invocation; D1 Free has 5 million rows read/day, 100,000 rows written/day and 5 GB total storage. Pages static assets remain free; Pages Functions count against the Workers quota |
| SendPulse SMTP | Official SMTP Free allowance is 12,000 emails/month, 50/hour, 400/day, and up to 2 authenticated domains; the current Production SendPulse account tier still needs owner-side confirmation | Only use SMTP Free. Production bootstrap and Admin defaults must hard-cap at 50/hour, 400/day and 12,000/month. If SendPulse refuses a delivery at its free quota, stop/defer; do not activate another provider or paid plan as failover |
| Existing domain | `sykabelajar.my.id` is already in use | Domain registrar renewal is an existing external cost, not a new Better Auth service or migration charge |

Official free-tier references: [Supabase pricing](https://supabase.com/pricing), [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Cloudflare D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Cloudflare Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/), [SendPulse SMTP pricing](https://sendpulse.com/pricing/smtp), [SendPulse SMTP limits](https://sendpulse.com/knowledge-base/smtp/limits), and [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions).

**Free service tier is separate from the in-app `FREE/PREMIUM/PRO` product catalog.** Better Auth does not need old product prices, entitlements or payment-provider state. Keep `public.plan_catalog` and the unresolved entitlement assignments on HOLD; do not copy legacy prices or payment settings into the new identity baseline. No application payment/catalog change is approved by this infrastructure decision.

**Fresh-start seed direction, from repository source only:**
- Recreate the six source-managed badge definitions from `20260908_badge_management.sql`; do not reuse live mutable badge payloads or creator UUIDs.
- Recreate `public.daily_checkin_settings(id=true)` using migration defaults (50 XP / 10 coin) and no legacy updater UUID.
- Recreate `private.referral_program_settings(id=true)` using the migration's default values only; do not copy live campaign/reward/promo values.
- Recreate `public.notification_settings(id=true)` only from its confirmed schema defaults after the schema-only restore verifies them and a source-controlled seed is added.
- Do not recreate `public.roles` lookup rows or `public.feature_flags` rows by default. Keep enum/table schema; all user role assignments are disposable.
- Keep feature/content/catalog rows outside the above source defaults on HOLD or empty for the initial identity baseline. Payment gateway configuration, payment secrets and the existing payment state stay untouched because they are outside Better Auth.

No Production data was changed by recording this owner decision. The current 37/69 non-empty Auth FK source columns still block Stage 3. The 6 December read-only snapshot remains a planning reference only; repeat the live catalog/row/Storage preflight at the execution window.

### 3.2G Tables without application-to-application FK edges — 6 December 2026

The same live catalog query counted 125 application tables (`public` + `private`) and 147 FKs whose source and target are both in those application schemas. **28 tables have no FK edge to another `public`/`private` application table.** This does not mean they have no Auth FK, contain no user data, or are safe to preserve: for example, `public.user_roles` and `public.user_settings` are still account-linked by the separate 69-FK Auth inventory.

The 28 no-application-FK tables are recorded below so they cannot fall out of the zero-start row inventory:

| Table | Initial classification for the Better Auth reset |
|---|---|
| `private.referral_program_settings` | Recreate only from the reviewed migration defaults; never copy mutable campaign/reward values |
| `private.referral_tier_awards` | User/referral reward history — clear demo/test rows |
| `public.ad_banner_settings` | Advertising configuration, outside Better Auth — HOLD, do not inspect or change live values |
| `public.audit_logs` | Historical user/admin activity — clear demo/test rows after audit-retention review |
| `public.chat_blocks` | User moderation/social state — clear demo/test rows |
| `public.chat_spam_controls` | Moderation/runtime state — HOLD until schema and exact row keys are reconciled |
| `public.daily_checkin_overrides` | Per-user or per-organizer overrides — clear demo/test rows; do not infer global defaults |
| `public.daily_checkin_settings` | Recreate only the `id=true` singleton from source defaults (50 XP / 10 coin); no old updater UUID |
| `public.edu_coin_ledger` | User balance/reward history — clear all demo/test ledger rows, no balance carry-over |
| `public.feature_flags` | Mutable Admin toggles; no fixed default row — do not copy/reseed old values |
| `public.follows` | User-generated social relationships — clear demo/test rows |
| `public.global_settings` | Mixed operational keys — HOLD; classify exact keys; remove volatile RPC health state rather than carry it forward |
| `public.home_slides` | Editable presentation content — HOLD; no live-row copy by default |
| `public.job_runs` | Operational execution history — clear old run rows after operational dependency review |
| `public.notification_preferences` | Per-user notification choices — clear all demo/test rows |
| `public.notification_settings` | Recreate only `id=true` from confirmed schema defaults, after adding a source-controlled seed; do not copy live values |
| `public.organizer_payment_field_settings` | Payment/checkout configuration — protected, outside Better Auth; do not read or change |
| `public.payment_gateway_configs` | Payment secrets/configuration — protected, outside Better Auth; do not read, export or change |
| `public.payment_gateway_state` | Existing payment enablement/provider state — protected, outside Better Auth; do not read or change |
| `public.plan_catalog` | Mutable FREE/PREMIUM/PRO product terms/prices — HOLD; do not copy live prices/config or infer new pricing |
| `public.plan_entitlements` | Reseed only three explicitly source-backed pairs; other 29 assignments remain HOLD |
| `public.platform_settings` | Mutable mixed platform values — HOLD; only exact source-backed keys may be re-created after review |
| `public.referral_codes` | Demo/user referral attribution — clear old codes; newly generated codes must belong to fresh identities |
| `public.roles` | Keep enum/table schema; do not retain/reseed old lookup rows without a source consumer; user assignments live in `user_roles` |
| `public.supabase_system_logs` | Operational diagnostic history — clear old logs after retention/dependency review |
| `public.system_error_events` | Historical system error records — clear old logs after retention/dependency review |
| `public.user_roles` | User role assignments — clear all old rows; first new Admin is granted only after fresh owner verification |
| `public.user_settings` | Per-user preferences — clear all old rows |

This is a conservative source/usage classification, not an executed SQL manifest. The exact live primary keys, columns, nullability, trigger side-effects and retention requirements still need a schema/catalog check for each table at the execution window. The owner has approved the zero-user/zero-demo-data target, but not a bulk operation that treats every row in these 28 tables identically. Protected payment rows and secret-bearing fields remain explicitly out of scope. Rows with no FK must still be considered for reset or retention because absence of a constraint does not imply absence of an account relationship.


### 3.3 Hold for classification — do not preserve or delete by table name alone

The following 23 application tables are outside the 102-table dependency closure reachable from the 62 direct Auth-FK source tables. They still need an explicit row disposition; being outside the Auth FK graph does not imply that their rows should be copied or that they are disposable.

| Table | Initial disposition | Evidence / guardrail |
|---|---|---|
| `public.academic_seasons` | **HOLD / new-site reference data** | Time-bound season selected by grading/XP logic; no canonical default season seed was identified. Recreate only a new-site season with owner-approved dates; never copy the old period row. |
| `public.achievements` | **HOLD / source consumer unresolved** | No canonical seed or current row consumer was established in this pass. Keep schema; do not copy live rows until its exact use is mapped. |
| `public.ad_banner_settings` | **PROTECTED / outside Better Auth** | Advertising settings and pricing; do not read, export, reseed or change during auth work. |
| `public.commerce_products` | **HOLD / shop catalog** | Admin-managed catalog, not an immutable auth default; don't copy live product/pricing rows. |
| `public.commerce_product_benefits` | **HOLD / shop catalog** | Mutable product benefit rows; preserve no live values as an auth seed. |
| `public.daily_checkin_events` | **HOLD / event configuration** | Admin-managed date-range event and presentation settings consumed by check-in logic; no canonical active event seed. Create new events only through the app after fresh start. |
| `public.daily_checkin_overrides` | **HOLD / mutable reward configuration** | Admin-managed reward overrides; no old override or reward payload should carry over automatically. |
| `public.daily_tasks` | **HOLD / Admin-authored task catalog** | Admin page supports create/update/delete and no canonical seed was identified; don't copy demo task content or activate it by accident. |
| `public.feature_flags` | **NO DEFAULT ROWS** | Admin-controlled runtime toggles; schema default is disabled. Recreate only later when a source-controlled flag contract exists. |
| `public.follows` | **CLEAR old user-generated rows** | Social relationship edges without a direct Auth FK; none of the old demo follow graph is imported into new identities. |
| `public.global_settings` | **HOLD / classify exact keys** | Mixed config and volatile RPC-health state; do not blanket-retain. Recreate only stable source-backed keys; exclude old diagnostic/circuit state. |
| `public.job_runs` | **CLEAR old execution history** | Operational job history, not Better Auth identity or required app defaults; preserve schema only. |
| `public.notification_settings` | **RECREATE singleton from schema defaults only** | Stable `id=true` singleton and six TRUE column defaults were verified, but add a source-controlled seed and verify disposable restore before reseed; never copy live settings values. |
| `public.organizer_payment_field_settings` | **PROTECTED / outside Better Auth** | Checkout field configuration; do not inspect or modify in the auth workstream. |
| `public.organizer_payment_methods` | **PROTECTED / outside Better Auth** | Used by manual/gateway checkout and may contain payment destination details. Do not read, export, reseed or change these rows in the auth workstream. |
| `public.plan_catalog` | **HOLD / new-site plan terms required** | FREE/PREMIUM/PRO are supported codes, not canonical prices/terms. Don't copy old prices, discounts or JSON config. |
| `public.plan_entitlements` | **PARTIAL RESEED / remaining rows HOLD** | Only three explicit migration seed pairs are source-backed; the other 29 rows need a source manifest/owner decision. Don't blanket-retain current entitlement payloads. |
| `public.platform_settings` | **HOLD / exact-key review** | Mutable platform values with sample-looking defaults; don't copy bank/WhatsApp/chat values as Production configuration. |
| `public.roles` | **KEEP SCHEMA / NO LEGACY USER ASSIGNMENTS** | The business role enum/table definitions remain; per-user role assignments in `user_roles` are cleared. This lookup table has no verified need for old row data. |
| `public.schools` | **HOLD / reference catalog** | Referenced by new profiles/participants but no source-controlled default list was found; current snapshot has zero rows. Populate only through a separately reviewed new-site school catalog. |
| `public.shop_promo_banner_events` | **CLEAR historical event rows** | Impression/interaction telemetry for Admin-managed shop banners; not a required system default. |
| `public.shop_promo_banners` | **HOLD / Admin-authored content** | Presentation/marketing content, not an auth default. Do not copy old campaign banners into the new baseline without a new-site content decision. |
| `public.supabase_system_logs` | **CLEAR old diagnostic rows** | Operational/system log data; retain table/schema, not historical log rows. |

The live `public.home_slides` table is intentionally not in this 23-table outside-closure list: its nullable `created_by` FK points to `auth.users`, so it belongs to the 102-table Auth-linked closure and remains **HOLD / presentation content** there. Do not copy its live slide rows; any fresh slides are new-site content setup.

This resolves the initial table-level disposition for all 23 tables outside the Auth-linked closure. **HOLD** and **PROTECTED** are deliberate blockers, not permission to keep live rows: payment settings/methods and secret-bearing configuration remain untouched; mutable catalogs/content remain empty or unrecreated until a separately reviewed new-site seed exists. Only the explicitly labelled old event/log/follow rows are candidates for clearing after live trigger/retention preflight. This document still does not generate or authorize any DML.

The 102-table Auth-linked closure and the 23 outside-closure tables together cover the live 125-table `public`/`private` inventory. The 28-table no-application-FK inventory in §3.2G is an overlapping structural view, not an extra set of tables.

Do not infer that a row is system configuration merely because its table name contains `settings`, `catalog`, `products`, `badges` or `slides`. The final execution manifest still needs exact row selectors/source seeds and a fresh schema/trigger catalog. The table schema remains regardless of whether its rows are retained.

### 3.2F Live dependency-closure and cyclic-table audit — 6 December 2026

A fresh read-only PostgreSQL catalog query followed every application FK edge from the 62 tables that directly reference `auth.users(id)`, across the full 216-constraint `public`/`private` graph. No row contents were read.

| Check | Result |
|---|---:|
| Application FK edges inspected | 216 |
| Direct Auth FK source tables | 62 |
| Downstream dependency closure from those Auth-linked tables | 102 tables |
| Tables outside the special comment dependency cluster | 99 |
| Special comment dependency cluster | 3 tables: `public.comments`, `public.comment_likes`, `public.comment_reports` |
| Comment relationships | `comment_likes.comment_id` → `comments.id` CASCADE; `comment_reports.comment_id` → `comments.id` CASCADE; `comments.parent_id` → `comments.id` CASCADE |

The live catalog shows that the only cycle in this user-linked dependency closure is the self-referential `public.comments.parent_id` FK. The likes and reports tables also depend on comments, and all three links are `ON DELETE CASCADE`. Keep the acyclic closure tables in the child-first order with the row-trigger overlay in §3.2H; move `public.user_roles` after `public.organizer_members`. Handle the three-table comment cluster explicitly by deleting `public.comment_likes` and `public.comment_reports` before issuing one set-based `DELETE FROM public.comments` (which safely removes any remaining nested comments by its self-CASCADE). Never emit a row-by-row parent deletion sequence. The exact three FK definitions and delete actions must be rechecked at the execution window.

**Sanitized child-first dependency order from the 6 December catalog (102 tables; no row data):**

```text
public.xp_ledger
public.user_settings
public.user_product_entitlements
public.user_order_history_archives
public.user_badges
public.user_achievements
public.twibbon_templates
public.organizer_serials
public.grading_items
public.exam_attempt_runtime
public.exam_attempt_questions
public.exam_attempt_events
public.collective_certificate_orders
public.collective_certificates
public.certificate_verifications
public.certificate_assets
public.certificates
public.answers
public.attempts
public.participants
public.participant_access_credentials
public.collective_access_sessions
public.collective_portal_sessions
public.collective_portal_credentials
public.collective_portal_identities
public.collective_chat_messages
public.chat_group_messages
public.chat_group_members
public.chat_group_collective_reads
private.collective_chat_realtime_sessions
public.collective_participants
public.roster_students
public.teacher_rosters
public.system_error_events
public.shop_user_vouchers
public.shop_voucher_definitions
public.shipments
public.referral_events
public.registrations
public.registration_rules
public.referral_codes
public.question_options
public.questions
public.post_likes
public.comment_reports
public.comment_likes
public.comments
public.posts
public.competition_status_history
public.competition_rewards
public.collective_registrations
public.competition_levels
public.chat_group_reads
public.chat_group_invites
public.chat_groups
public.awards
public.competitions
public.question_banks
public.profile_ui_settings
public.currency_adjustment_logs
public.commerce_product_wishlist
public.commerce_product_reviews
public.chat_user_moderation
public.chat_media
public.badge_audit_logs
public.profiles
public.payment_events
public.payment_intents
public.payment_gateway_state
public.payment_gateway_configs
public.organizer_voucher_claims
public.organizer_plans
public.organizer_members
public.user_roles
public.organizer_custom_plan_requests
public.ad_banners
public.ad_banner_requests
private.organizer_free_identity_claims
private.organizer_access_codes
public.organizers
public.order_items
public.orders
public.organizer_vouchers
public.notification_deliveries
public.notifications
public.notification_preferences
public.home_slides
public.edu_coin_ledger
public.daily_task_claims
public.daily_checkins
public.daily_checkin_settings
public.chat_thread_reads
public.chat_thread_hidden
public.chat_messages
public.chat_threads
public.chat_spam_controls
public.chat_blocks
public.badges
public.audit_logs
public.addresses
private.referral_tier_awards
private.referral_program_settings
```

This order is a dependency report only, not a table-wide DELETE instruction. The final row manifest must skip protected/retained tables, use exact row scopes for any approved deletion, and use source-default INSERTs for approved reseeds. The list is stale if any FK is added, removed or altered; recompute it from a fresh Production catalog before execution.

This is a metadata dependency result, not an execution plan approval. It does not authorize any DELETE, Auth Admin deletion, Stage 3 DDL or FK cutover. The reset plan must also account for the remaining child tables in the 102-table dependency closure and preserve only the exact approved system/configuration rows. Do not assume the 69 Auth FK columns alone describe all user-linked data.

### 3.2H Live application DELETE-trigger audit — 6 December 2026

A fresh read-only catalog inspection found **63 non-internal triggers** on `public`/`private` application tables, all enabled in origin mode. Four include the DELETE event bit. No trigger was disabled or changed.

| Table / trigger | DELETE behavior | Zero-start consequence |
|---|---|---|
| `public.organizer_members.trg_guard_organizer_member_governance` | BEFORE DELETE; rejects deletion of a row where `member_role='owner'` or `role='owner'` unless `private.current_user_is_admin()` returns TRUE. The DELETE branch does not check `auth.uid()` against the owner UUID; owner identity alone does not bypass this guard. | **Disposable runtime rehearsal passed; Production operation remains gated.** The live aggregate inventory reports 1 owner-membership row. A normal child-first DELETE or an Auth Admin cascade fails closed on this row. Do not forge `auth.uid()`, impersonate an old demo Admin, or edit the function. The candidate one-transaction draft at [AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql](AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql) takes an exclusive table lock, pins all three non-internal trigger fingerprints (both DELETE paths plus UPDATE-only `updated_at`) and aggregate row counts, disables only the DELETE governance guard, deletes membership rows while role-sync and updated-at trigger definitions remain enabled, then restores the guard before commit. Its pre-Stage-3 runtime rehearsal passed on the schema-only PostgreSQL 17.6 disposable restore in [baseline #47666399419](https://github.com/taufx98/sykabelajar4.0/actions/runs/47666399419): an ordinary owner DELETE was rejected with `OWNER_MEMBERSHIP_PROTECTED`; exactly two synthetic membership rows were removed; role-sync deactivated both synthetic organizer roles; and the governance, role-sync and updated-at triggers were restored enabled with fingerprint-identical definitions. The synthetic workspace/Auth users/identities/profiles/roles/settings were then cleaned before Stage 3 identity-root. **This is not Production execution or authorization.** The exact row manifest, execution-window preflight, and owner approval of the specific Production maintenance operation remain pending.
| `public.organizer_members.trg_sync_organizer_member_user_role` | AFTER DELETE; calls `private.sync_organizer_member_role_for_user`. That helper can insert/reactivate `user_roles.organizer_member` when another active membership or an `organizer` profile remains; otherwise it deactivates that role | Delete old `organizer_members` only after the old profile/active memberships are being cleared, then clear `public.user_roles` **after** all organizer membership rows so the trigger cannot recreate an old role assignment. The zero-state assertion must verify no legacy role rows remain. |
| `public.question_options.protect_question_options_during_linear_exam` | BEFORE DELETE; rejects option deletion while a non-preview attempt is `IN_PROGRESS`, `SUBMITTED` or `GRADING` and still references the question | Delete attempt/event/runtime/question-link data first. At the execution window assert zero active exam attempts and no residual `exam_attempt_questions` links before deleting questions/options. |
| `public.questions.protect_question_during_linear_exam` | BEFORE DELETE; the same active-attempt guard for the question | Same order and assertions as above. The 6 December aggregate read found 0 active non-preview attempts and 2 exam-question link rows; those links are disposable and must be cleared before question/option cleanup. |

The count and trigger definitions are planning metadata only. The exact trigger/function hashes, enabled state, and event bits must be rechecked immediately before any separately approved operation. The sanitized 63-trigger catalog is pinned at `scripts/auth-migration/live-app-trigger-catalog.json` (project ref, relation/trigger/function names, trigger definitions/event bits, enabled state, function language/SECURITY DEFINER flag and function-definition MD5 only). `services/auth-worker/tests/zero-start-trigger-catalog.test.mjs` checks the 63/4 inventory and exact four DELETE-trigger fingerprints in CI. The candidate organizer-membership reset is now runtime-rehearsed on the isolated schema-only disposable restore in baseline #47666399419, including its trigger restoration and synthetic row cleanup. This is a comparison and rehearsal proof, not permission to disable/replace a Production trigger. A final postflight must show all 63 application triggers still exist with their expected enabled state/definitions (except only an expressly approved temporary maintenance treatment, which must be fully restored before commit), and all demo/user-linked trigger side effects are absent. Triggers that only run on INSERT/UPDATE do not fire for a pure DELETE, but their schema definitions remain intact.

**Ordering overlay:** the FK graph's 102-table order is not by itself sufficient because row-level triggers create side effects not represented by FKs. Move `public.user_roles` from the early FK-only position to **after `public.organizer_members`** in the final execution order. Delete `public.profiles` before `public.organizer_members`; then let the still-enabled role-sync trigger settle and delete `public.user_roles` last among these role-related rows. For the question cluster, keep `exam_attempt_questions` and attempts ahead of `public.question_options` and `public.questions`. The generator must overlay these trigger dependencies on the FK graph and abort if the owner-membership guard has not been specifically resolved.

This audit does not authorize DML, Production trigger disablement, function replacement, Auth Admin deletion, Stage 3 DDL or FK cutover. The owner-membership guard has now passed a dedicated pre-Stage-3 disposable runtime rehearsal, so the trigger-specific technical blocker is closed for the rehearsed procedure. The exact executable zero-start manifest, execution-window revalidation and explicit owner approval of the exact Production operation remain **DRAFT / NO-GO**; do not touch live `organizer_members` or affected Auth users until those gates are satisfied.


### 3.2I Live application FK dependency-order verification — 7 December 2026

A read-only DB2 catalog comparison rechecked every FK whose source and target are both in the `public` / `private` application schemas against the documented 102-table child-first order. It read only `pg_constraint`, relation and column metadata. No application row values, account identifiers, or configuration payloads were queried.

| Check | Live result |
|---|---:|
| Application-to-application FK edges | 147 |
| FK edges with both endpoints inside the 102-table Auth-linked closure | 130 |
| FK edges from the closure to one of the 23 outside tables | 15 |
| FK edges from an outside table into the Auth-linked closure | 0 |
| FK edges wholly between outside tables | 2 |
| Child-before-parent ordering violations in the documented 102-table order | **0** |
| Self-reference inside the closure | 1: `public.comments.comments_parent_id_fkey` (`ON DELETE CASCADE`) |

The 102-table sequence therefore respects all 130 inter-table FK edges inside its closure. The single comment self-FK remains a set-based delete unit after `comment_likes` and `comment_reports`. The 15 outbound edges to tables outside the closure must remain visible in the final row manifest: those target tables are not implicitly included in the 102-table delete sequence. The two outside-to-outside edges also remain covered by the 23-table disposition list.

**Four live application FKs are currently NOT VALID and still part of the dependency graph:**

| Source column | Constraint | Target | ON DELETE | Current state |
|---|---|---|---|---|
| `public.attempts.participant_id` | `attempts_participant_id_profiles_fkey` | `public.profiles(id)` | CASCADE | NOT VALID, NOT DEFERRABLE |
| `public.awards.user_id` | `awards_user_id_profiles_fkey` | `public.profiles(id)` | CASCADE | NOT VALID, NOT DEFERRABLE |
| `public.certificates.user_id` | `certificates_user_id_profiles_fkey` | `public.profiles(id)` | CASCADE | NOT VALID, NOT DEFERRABLE |
| `public.registrations.user_id` | `registrations_user_id_profiles_fkey` | `public.profiles(id)` | CASCADE | NOT VALID, NOT DEFERRABLE |

These four constraints do not change the separate 69-FK `auth.users(id)` inventory. They are additional live profile edges and must not be silently omitted, validated, dropped or replaced during zero-start planning. The current repository search did not find migrations naming these exact constraints; their origin remains unresolved. Treat their live names, source/target columns, delete semantics and validation state as execution-window preflight metadata. All four are ordered before `public.profiles` in the existing child-first sequence.

The sanitized catalog is pinned in `scripts/auth-migration/live-app-foreign-key-catalog.json`. The new CI contract checks the 147-edge count, closure/outer-set partition, all 102 table positions, the single comment self-FK and the exact four NOT VALID constraints. It is a drift detector, not DML or authorization to change a constraint. In addition, the protected `Auth Production Schema Baseline` now executes `scripts/auth-migration/live-app-foreign-key-catalog.sql` against the live project using catalog metadata only, then calls `scripts/auth-migration/verify-live-app-foreign-key-catalog.mjs` before the schema dump/restore is used. It fails closed if the live FK catalog differs from the pinned snapshot or if the 102-table sequence no longer respects the graph. The first successful protected execution of this live gate was [run #47730176424](https://github.com/taufx98/sykabelajar4.0/actions/runs/47730176424) on 7 December 2026 (91/91 steps successful). A later post-merge revalidation on commit `5a1407bbfd22cfaa31a9bac5b32e554e336f187d` is recorded in §3.2K; it repeated the full live-catalog preflight and disposable regression with all 91/91 steps successful.

This read-only graph check makes no row-level keep/delete decisions and does not approve the Production operation. The exact row manifest and explicit Production approval remain DRAFT / NO-GO.

### 3.2J Live FK and DELETE-trigger impact overlay — 7 December 2026

The read-only Production catalogs were combined into [AUTH-STAGE-7-ZERO-START-IMPACT-OVERLAY-DRAFT.json](AUTH-STAGE-7-ZERO-START-IMPACT-OVERLAY-DRAFT.json). This is a metadata-only impact map for all 125 tables in the table-disposition manifest. It pins the source manifest, all 147 application FK edges, and all 63 enabled non-internal application trigger definitions. For each table it records inbound FK delete effects, outgoing FK dependencies, trigger/function fingerprints, DELETE-trigger membership, and transitive CASCADE paths that can reach a DELETE trigger.

| Catalog check | Pinned result |
|---|---:|
| Application tables covered | 125 (102 Auth-linked closure + 23 outside) |
| Application FK edges | 147 |
| FK `ON DELETE CASCADE` | 82 |
| FK `ON DELETE SET NULL` | 44 |
| FK `ON DELETE RESTRICT` | 17 |
| FK `ON DELETE NO ACTION` | 4 |
| Enabled non-internal application triggers | 63 across 36 tables |
| DELETE-event triggers | 4 across 3 tables |
| Root tables whose CASCADE can reach a DELETE guard | 4 |

**Four root tables have transitive CASCADE paths into DELETE guards and must not be treated as ordinary table-clear candidates:**

| Root | Cascaded path | Guard reached | Required handling |
|---|---|---|---|
| `public.organizers` | `organizer_members_organizer_id_fkey` | `public.organizer_members`: owner-governance BEFORE DELETE and role-sync AFTER DELETE | Apply only the exact rehearsed organizer-membership procedure after the execution-window trigger fingerprint/count preflight and a separate explicit owner approval. Preserve role-sync while it runs; clear `public.user_roles` after it cannot recreate legacy role rows. |
| `public.questions` | `question_options_question_id_fkey` | `public.question_options`: active-linear-exam BEFORE DELETE guard | Prove zero active non-preview attempts and zero residual exam-question links before clearing this cluster. |
| `public.competitions` | `questions_competition_id_fkey`, then `question_options_question_id_fkey` | `public.questions` and `public.question_options`: both active-linear-exam guards | Do not rely on a direct competition DELETE to bypass child guards. Clear the attempt/link dependencies first and recheck all exact FK actions. |
| `public.question_banks` | `questions_question_bank_id_fkey`, then `question_options_question_id_fkey` | `public.questions` and `public.question_options`: both active-linear-exam guards | Same active-attempt/link preconditions; do not bulk-delete the bank while guarded questions/options remain. |

The four underlying DELETE triggers remain exactly those recorded in §3.2H: two on `organizer_members`, one on `questions`, and one on `question_options`. The existing disposable organizer-owner runtime rehearsal remains the only tested temporary guard treatment. The question and option guards must remain enabled; no function replacement, replication-role bypass, global `TRUNCATE CASCADE`, or trigger disablement is authorized.

The overlay's FK totals and trigger definitions are pinned to the 7 December FK catalog and the 6 December trigger catalog. Its contract test compares the exact table set, every incoming/outgoing edge, each trigger/function fingerprint, and every derived CASCADE-to-DELETE-trigger path. The post-merge baseline continues to run the same catalog/restore acceptance on an isolated disposable database; it never executes the proposed Production reset.

**Hard boundary:** this overlay does not add row selectors, capture live execution-window row counts, decide audit/financial retention, classify unresolved configuration keys, generate DELETE SQL or approve any operation. Its status remains `DRAFT_METADATA_ONLY_OWNER_REVIEW_REQUIRED`; SQL generation and Production execution remain disabled. Recompute the live catalogs immediately before any future owner-approved operation. Do not infer that a passing static contract or disposable baseline is permission to execute the zero-start reset.

### 3.2K Latest post-merge schema-only baseline — 7 December 2026

The latest protected **Auth Production Schema Baseline** is [run #47777886254](https://github.com/taufx98/sykabelajar4.0/actions/runs/47777886254), on commit `5a1407bbfd22cfaa31a9bac5b32e554e336f187d` (PR #470 merge). It completed **91/91 steps successfully**, with zero failed and zero skipped steps.

Key confirmations from that run:

| Step | Result |
|---|---|
| Export live Production schema only | Passed; catalog/export path is read-only |
| Live 147-edge application FK catalog and dependency order | Passed; pinned catalog accepted before restore |
| Pre-Stage-3 organizer-membership reset rehearsal | Passed on the disposable restore; guard behavior and trigger restoration checked |
| Stage 3 identity-root application and 69-FK expand/validate/cutover simulation | Passed on the disposable restore only |
| Provisioning/referral/email/phone/organizer regressions and rollback-only behavior tests | Passed on the disposable restore |
| 23-table RLS and 14 portal RPC boundary regressions | Passed |
| Fail-closed 69-FK rollback and complete Stage 3 rollback simulations | Passed on the disposable restore |
| Stage 5 Cloudinary/payment Edge integration | Passed with disposable-only fixtures |
| Stop local Supabase and remove export/temp artifacts | Passed |

The latest post-merge Auth Worker CI [#47777886198](https://github.com/taufx98/sykabelajar4.0/actions/runs/47777886198) and read-only Cloudflare staging preflight [#47777886384](https://github.com/taufx98/sykabelajar4.0/actions/runs/47777886384) also passed. The PR #470 Auth Schema PR Contracts run [#47777664013](https://github.com/taufx98/sykabelajar4.0/actions/runs/47777664013) passed before merge. These checks did not deploy or mutate staging or Production.

This repeat baseline supersedes the earlier run as the **latest evidence record**, not as authorization. The 125-table row/key manifest remains incomplete, audit/financial retention and new-site data decisions remain open, and no exact destructive Production operation has been approved. There was no Production DDL/DML, Auth Admin deletion, D1/Worker mutation, secret/Pages/DNS change, email send, owner bootstrap, Admin grant or frontend cutover. Stage 7 remains **18/27 (66.7%)** and Production remains **NO-GO**.

### 3.2L Direct Auth-user row selector templates — 7 December 2026

The new [AUTH-STAGE-7-DIRECT-AUTH-ROW-SELECTORS-DRAFT.json](AUTH-STAGE-7-DIRECT-AUTH-ROW-SELECTORS-DRAFT.json) converts the pinned 69-FK `auth.users(id)` catalog into metadata-only selector templates for all **62 source tables**. For a one-column FK, the template is `source_row."<column>" IS NOT NULL`; if a future catalog contains a composite FK, all source columns of that constraint are joined with AND, and distinct Auth FK constraints on one table are joined with OR. Every mapped constraint is verified as targeting `auth.users(id)`.

| Selector disposition | Source tables |
|---|---:|
| Candidate direct Auth-linked rows, subject to table disposition and owner approval | 52 |
| Recreate from source seed; do not copy live row payloads | 3 (`badges`, `daily_checkin_settings`, `private.referral_program_settings`) |
| Retention review before any row action | 4 (`audit_logs`, `badge_audit_logs`, `currency_adjustment_logs`, `system_error_events`) |
| Hold for new-site content review | 1 (`home_slides`) |
| Protected no-touch; no row selector is emitted | 2 (`payment_gateway_configs`, `payment_gateway_state`) |
| **Total** | **62** |

This closes an important *selector-definition* gap for direct Auth references, but it does **not** complete the row-level zero-start manifest:

- A non-NULL direct Auth FK identifies a row that points to an old Auth identity. It does not automatically approve deletion; the source table's disposition, retention requirement, seed action and trigger guard still apply.
- The 147 internal application FK graph contains dependent rows that do not themselves reference `auth.users`. Those children/parents need their own FK-derived dependency treatment; this artifact expressly marks `child_dependency_rows_covered=false`.
- Mixed settings, catalogs, content, operational logs and records without direct Auth FKs remain governed by their separate HOLD/retention/key classification.
- Protected payment settings receive no selector template. No query reads `secret_config`, payment values or any other row payload.

No selector query or row count was executed. The artifact contains schema-qualified table names, FK names/actions, source column names and predicate *templates* only; it contains no UUIDs, account identifiers, emails, row values, credentials or configuration payloads. The templates are not DELETE statements and are not enabled for execution. A fresh live FK catalog and execution-window count/preflight are still required immediately before any separately approved operation.

**Status remains DRAFT / NO-GO:** `row_level_manifest_complete=false`, `sql_generation_allowed=false`, `selector_execution_allowed=false` and `production_execution_allowed=false`. Explicit owner approval is still required for every row action. The tracked Stage 7 checklist remains **18/27 (66.7%)**.

### 3.2M One-hop dependent child-row selector templates — 7 December 2026

The new [AUTH-STAGE-7-DEPENDENT-ROW-SELECTOR-TEMPLATES-DRAFT.json](AUTH-STAGE-7-DEPENDENT-ROW-SELECTOR-TEMPLATES-DRAFT.json) adds one-hop child-row predicate templates for the complete **147-edge** application FK catalog over the 125-table manifest. For each FK, the template correlates the child's FK source column(s) with the parent's target column(s), then requires a placeholder `<PARENT_ROW_SELECTOR>` for the exact parent rows approved by the direct Auth selector or a reviewed transitive/owner selector.

| Dependency map | Count |
|---|---:|
| All application FK edges | 147 |
| Edges wholly inside the 102-table Auth-linked closure | 130 |
| Edges from the closure to the 23 outside tables | 15 |
| Edges from outside into the closure | 0 |
| Edges wholly between outside tables | 2 |
| Parent selector statuses: candidate child of selected parent | 127 |
| Parent selector statuses: HOLD / retention / seed review | 17 |
| Parent selector statuses: protected no-touch (blocked) | 3 |
| Self-FK within direct Auth root | 1 (`public.comments.comments_parent_id_fkey`); no recursive selector expansion required because `comments.user_id` is NOT NULL |

The template is intentionally **one hop only**. It does not automatically identify grandchildren. For `public.comments`, a recursive selector is unnecessary: its direct Auth selector is `user_id IS NOT NULL`, and the live `user_id` column is itself NOT NULL, so every comment row (including every parent/child descendant) already satisfies the direct root predicate. The self-FK remains a same-table `ON DELETE CASCADE` effect and is covered by a rollback-only disposable PostgreSQL rehearsal; no real comment row is selected or modified. The existing trigger overlay remains necessary for the organizer-membership and active-exam guards.

The FK action still governs the effect of a future parent action:

- `CASCADE`: the database deletes dependent child rows, and any child DELETE guards may fire.
- `SET NULL`: the child row survives with its FK cleared; that does not mean the child data itself was cleared.
- `NO ACTION` / `RESTRICT`: parent deletion remains blocked until the child reference is explicitly resolved.

A parent disposition of protected-no-touch blocks the associated child selector. HOLD, retention-review and source-seed statuses remain gated. The template does not turn an FK relationship into permission to delete a parent catalog or protected setting.

The artifact contains only the 147 FK names, qualified table names, source/target column names, delete/update actions, disposition flags and one-hop predicate templates. It contains no row values or counts and has executed no query. It does not generate a DELETE statement and cannot run by itself because `<PARENT_ROW_SELECTOR>` is a planning placeholder. The direct Auth selector file supplies exact predicates only for direct `auth.users` references; all other parent selectors require reviewed recursive/ownership treatment.

**Completeness status is unchanged:** these templates improve dependency-row selection but do not finish the exact row/key manifest. Exact composite-key row values, content/catalog ownership, retention decisions, 15 external-parent decisions, fresh execution-window counts and exact owner operation approval remain outstanding. The comments self-CASCADE rehearsal passed in protected disposable baseline #48017345398; it is not a remaining technical blocker. `row_level_manifest_complete=false`; SQL generation, selector execution and Production execution remain disabled. Stage 7 remains **18/27 (66.7%)** and Production remains **NO-GO**.

### 3.2N Transitive FK-derived selector closure — 7 December 2026

The companion [AUTH-STAGE-7-TRANSITIVE-ROW-SELECTOR-CLOSURE-DRAFT.json](AUTH-STAGE-7-TRANSITIVE-ROW-SELECTOR-CLOSURE-DRAFT.json) now derives the complete **row-selection dependency closure** from the direct Auth selector templates. This resolves the earlier table-reachability gap without treating every Auth-FK table as an authorized selector root.

| Selector graph check | Result |
|---|---:|
| Application tables in the graph-only Auth-linked inventory | 102 |
| Direct Auth-FK source tables | 62 |
| Direct Auth-FK tables with an actual non-NULL selector template | 60 |
| Protected direct Auth-FK tables excluded from selector roots | 2 |
| Tables reachable from the 60 selector roots through dependent child FKs | 100 |
| Internal non-self FK dependency edges across the 100-table selection closure | 129 |
| Self-reference covered by direct Auth root | 1 (`public.comments.comments_parent_id_fkey`); all rows are already selected by NOT NULL `user_id` |
| Child rows in the closure that reference an outside parent table | 15 |
| Outside child rows referencing a closure parent | 0 |
| FK edges wholly between outside tables | 2 |

The two excluded direct-Auth tables are `public.payment_gateway_configs` and `public.payment_gateway_state`. Both have `protected_no_touch` disposition, deliberately have no row predicate in the direct selector artifact, and have no application-FK adjacency in the pinned 7 December catalog. They remain preserved; neither is used to seed selection or propagate a child selector.

For each of the 100 reachable tables, the new artifact composes a **symbolic OR-of-branches selector plan** from (a) the table's direct `auth.users` FK predicate, when present, and (b) each internal FK path whose parent row is itself selected. The 129 internal edge definitions preserve ordered composite-key column pairs and FK actions. Every transitive branch contains a named `<PARENT_ROW_SELECTOR:qualified_table>` placeholder; the map therefore describes exact schema relationships but does not guess parent row keys or values. The 15 child-to-outside-parent references are recorded as review dependencies, not used to select or mutate their outside parent rows.

The `comments_parent_id_fkey` self-reference is excluded from selector expansion because the direct Auth root already covers every row: `public.comments.user_id` is NOT NULL and the direct predicate is `user_id IS NOT NULL`. The exact self-FK mapping remains `public.comments.parent_id → public.comments.id` with `ON DELETE CASCADE`. A rollback-only disposable TEMP-table rehearsal in protected baseline #48017345398 verified that deleting a parent cascades to child/grandchild rows while the direct root predicate includes all rows; the run log recorded the passing NOTICE and no DML against `public.comments`. No recursive CTE is required for this table. The non-self dependency graph topologically orders all 100 reachable tables; the shortest Auth-root dependency depth is at most four edges (60 / 28 / 9 / 1 / 2 tables at depths 0–4).

This is a **selector-graph completion only**, not a row-level zero-start manifest. It does not capture exact row keys, count rows, choose content/catalog owners, settle source-seed or audit/financial retention, or approve any parent/child row action. No row data was read, no selector predicate was executed, no DELETE SQL was generated, and no Production or staging DDL/DML was performed. `row_level_manifest_complete=false`; SQL generation, selector execution and Production execution remain disabled. Stage 7 remains **18/27 (66.7%)** and Production remains **NO-GO**.

### 3.2O Source-seed key reconciliation — 7 December 2026

The companion [AUTH-STAGE-7-SOURCE-SEED-RECONCILIATION-DRAFT.json](AUTH-STAGE-7-SOURCE-SEED-RECONCILIATION-DRAFT.json) records source-code evidence for selected configuration and catalog tables. It separates a key that exists in a migration from permission to preserve or recreate a live row.

| Table group | Source evidence | Current classification |
|---|---|---|
| `public.platform_settings` | Four original keys (`admin_banks`, `whatsapp_number`, `chat_enabled`, `chat_type`) plus `chat_spam_policy` in a later migration | Mutable settings; HOLD exact keys/values. No migration payload is copied. |
| `public.ad_banner_settings` | A migration seed statement exists, but the table is marked protected in the 125-table manifest | **PROTECTED NO-TOUCH**; do not read, export, reseed or change advertising settings as part of Better Auth. |
| `public.plan_entitlements` | Three source composite keys: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, `PREMIUM/twibbon_canvas` | Partial source-seed candidates only; all other live keys still need classification. |
| `public.daily_checkin_settings` | Singleton key `id=true`; nullable legacy actor `updated_by` | Source-recreate candidate only; this feature remains outside the Auth workstream. |
| `public.badges` | Six source keys under `code`: `COMPETITION_MASTER`, `SEVEN_DAY_STREAK`, `PREMIUM_MEMBER`, `CERTIFIED_STUDENT`, `COMMUNITY_CONTRIBUTOR`, `EVENT_SPECIAL` | Partial source-seed candidates; custom/extra rows remain HOLD. |
| `private.referral_program_settings` | Singleton seed `id=true`, followed by owner/Admin-managed reward and promo updates | HOLD; the migration proves the singleton key, not the correct current business settings. |

Advertising settings and payment state/configuration/payment methods are recorded only to preserve the boundary: `public.ad_banner_settings`, `public.payment_gateway_state`, and `public.payment_gateway_configs` remain protected no-touch; `public.organizer_payment_methods` and `public.organizer_payment_field_settings` remain payment-feature scope and are not Auth keep/reseed decisions. No secret-bearing configuration or live payment value was read or recorded.

The reviewed migration search did not identify explicit source INSERT seeds for `public.global_settings`, `public.feature_flags`, `public.plan_catalog`, `public.roles`, `public.notification_settings` or `public.organizer_payment_field_settings`. This is **not proof that those tables are empty or disposable**: they remain HOLD pending a separate reconciliation against application defaults and owner intent.

This pass is source-only. It does not query live row contents, select exact row IDs, capture counts, generate cleanup SQL, or authorize any delete/reseed action. There are **zero approved preserve tables and zero approved recreate tables** in this artifact. The 125-table row/key manifest is still incomplete; SQL generation, selector execution and Production execution remain disabled. Stage 7 stays **18/27 (66.7%)**, Production **NO-GO**.

### 3.2P Live primary-key row-identity catalog — 8 December 2026

The companion `scripts/auth-migration/live-app-primary-key-catalog.json` pins the live PostgreSQL primary-key column names and order for every table in the 125-table zero-start disposition. The exact set reconciliation is complete:

| Row identity check | Result |
|---|---:|
| Tables in live public/private schema inventory | 125 |
| Tables in zero-start disposition manifest | 125 |
| Tables matched with primary-key metadata | 125 / 125 |
| Single-column primary keys | 112 |
| Composite primary keys | 13 |
| Tables with no primary key | 0 |
| Missing/duplicate manifest table entries | 0 |

The catalog includes schema-qualified table names, ordered PK columns, current table disposition, direct Auth-FK predicate columns and transitive parent-constraint references. It stores **no primary-key values, UUIDs, emails, account data, application row payloads, or row counts**. Row-count metadata returned alongside the schema listing was not extracted, stored or used.

This closes the *schema-level row identity* gap. It does not mean that a deletion manifest exists: the PK values identifying the exact legacy/demo rows are not captured; parent-row selector placeholders and the 15 external-parent decisions remain unresolved. The row-level manifest remains incomplete, and selectors/SQL/Production execution remain disabled.

### 3.2Q Private organizer access-code table RLS observation — 8 December 2026

A read-only Supabase/PostgreSQL review flagged `private.organizer_access_codes` with RLS disabled. Separate privilege checks showed no schema `USAGE` or direct `SELECT`/`INSERT` for `anon`, `authenticated`, or `service_role`, and no RLS policies. Four authenticated SECURITY DEFINER RPCs owned by `postgres` are the current access path; `anon` cannot execute them. The structured evidence and exact function paths are in [AUTH-STAGE-7-ORGANIZER-ACCESS-CODES-RLS-REVIEW-2026-12-08.json](AUTH-STAGE-7-ORGANIZER-ACCESS-CODES-RLS-REVIEW-2026-12-08.json).

This is classified as a **private function-only access boundary with RLS disabled**, not proven direct public exposure. It remains a defense-in-depth gap because future grants/schema exposure could change the boundary. No row, hash, or code value was read. No RLS, grant, policy, function, or other Production change was made. The candidate hardening statement is documented separately and requires an explicit Production DDL decision; do not add browser-role grants/policies.
### 3.2R Composed selector-node DAG — 8 December 2026

The companion [AUTH-STAGE-7-SELECTOR-DAG-DRAFT.json](AUTH-STAGE-7-SELECTOR-DAG-DRAFT.json) replaces all free-text parent-selector placeholders with stable references to other selector nodes. It composes the direct Auth predicates, 129 internal FK parent-selector links, and the ordered primary-key columns for each node.

| Selector DAG check | Result |
|---|---:|
| Selector nodes | 100 |
| Nodes with direct Auth FK predicate | 60 |
| Transitive-only nodes | 40 |
| Internal parent-selector references | 129 |
| Unresolved parent-node references | 0 |
| Nodes without a selector branch | 0 |
| PK column sets bound | 100 / 100 |
| External parent review edges | 15 |
| Comments self-referencing FK | 1; already covered by the direct Auth predicate |

A selector node returns the table's primary-key columns and has an OR of (a) the direct Auth FK non-NULL predicate, when the table is a direct Auth root, and (b) each internal FK join to a referenced parent selector node. The graph preserves action/disposition gates; a selector node is **not** a deletion authorization. The `comments.parent_id -> comments.id` self-CASCADE passed a rollback-only disposable PostgreSQL rehearsal in protected baseline #48017345398; synthetic root/child/grandchild rows cascaded correctly, and no DML was issued against `public.comments`. Recursive selector expansion is not required because `comments.user_id` is NOT NULL.

This removes unresolved *schema graph references* only. Exact row-key values, retention/seed owner decisions, 15 external-parent decisions and execution-window preflight remain outstanding. The comments self-CASCADE disposable rehearsal passed in protected baseline #48017345398. No selector was executed and no SQL was generated. The zero-start manifest remains `row_level_manifest_complete=false`; SQL generation, selector execution and Production execution remain disabled.

### 3.2S External-parent FK decision ledger — 8 December 2026

The companion [AUTH-STAGE-7-EXTERNAL-PARENT-FK-DECISION-LEDGER-2026-12-08.json](AUTH-STAGE-7-EXTERNAL-PARENT-FK-DECISION-LEDGER-2026-12-08.json) groups all 15 edges from the 100-node Auth-linked selector DAG to seven parent tables outside that DAG. Live column metadata confirms every nullable/NOT NULL status for those 15 source FK columns; no row values or counts were read.

| Outside parent table | Existing disposition | Child FK edges | Parent `ON DELETE` effects |
|---|---|---:|---|
| `public.organizer_payment_methods` | PROTECTED NO-TOUCH | 3 | SET NULL × 3 |
| `public.schools` | HOLD new-site reference catalog | 5 | SET NULL × 5 |
| `public.commerce_products` | HOLD commerce catalog | 3 | CASCADE × 2; SET NULL × 1 |
| `public.daily_checkin_events` | HOLD event configuration | 1 | NO ACTION × 1 |
| `public.daily_tasks` | HOLD admin-authored catalog | 1 | CASCADE × 1 |
| `public.achievements` | HOLD source-consumer review | 1 | RESTRICT × 1 |
| `public.academic_seasons` | HOLD new-site reference data | 1 | SET NULL × 1 |

Across the 15 edges: 10 SET NULL, 3 CASCADE, 1 NO ACTION and 1 RESTRICT. Eleven child FK columns are nullable; four are NOT NULL. All 10 SET NULL edges point to nullable columns; there is no schema-level SET NULL/nullability conflict in this snapshot.

Important operation distinction: these are **effects of deleting the parent**, not instructions to delete the parent. No outside parent is a selector node or authorized for mutation. Keeping a parent preserves its referenced row. Child rows may independently appear in the Auth-linked cleanup candidate closure, but any exact child-row action remains gated by its own selector, table disposition, owner approval and execution-window preflight. In particular, parent CASCADE/NO ACTION/RESTRICT behavior must not be confused with permission to delete a parent catalog/configuration row.

No parent row is selected, counted, copied, retained or modified by this ledger. All seven parent dispositions remain PROTECTED or HOLD. The zero-start manifest remains incomplete; no SQL or Production execution is authorized.

### 3.2N — Owner zero-start classification decision (9 December 2026)

The owner has now confirmed three classification choices. The machine-readable record is [AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json](AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json). This records intent only; it does not complete the exact row-level manifest and is not permission to run SQL or mutate Production.

**Audit — clear conditionally.** Clear only legacy/demo/test rows from `public.currency_adjustment_logs`, `public.badge_audit_logs` and `public.system_error_events`, and only after each table's financial/audit/incident retention requirements and FK/trigger dependencies are checked. Do not delete legitimate financial adjustments or retained incidents merely because they are old. `public.audit_logs` was not part of this decision and remains on its existing retention-review path. Table schemas and audit mechanisms stay intact; no table-wide TRUNCATE/DELETE is permitted.

**Configuration and source seeds — recommended treatment accepted.**

| Table | Owner classification | Exact scope |
|---|---|---|
| `public.platform_settings` | Preserve schema; rebuild only exact settings required by the new site after key review | No legacy values are approved for copying. No exact key/value pair is approved here; payment/chat settings remain outside Better Auth. |
| `public.plan_entitlements` | Recreate source defaults only | Three pairs only: `PREMIUM/essay_ai_assessment`, `PRO/twibbon_canvas`, `PREMIUM/twibbon_canvas`. The other 29 previously inventoried pairs remain HOLD. |
| `public.badges` | Recreate six source-managed definitions | `COMPETITION_MASTER`, `SEVEN_DAY_STREAK`, `PREMIUM_MEMBER`, `CERTIFIED_STUDENT`, `COMMUNITY_CONTRIBUTOR`, `EVENT_SPECIAL`; do not copy old descriptions, custom rows or creator UUIDs. |
| `private.referral_program_settings` | Recreate the source singleton from migration defaults only | `id=true`, `is_active=true`, `base_reward_amount=5`, `updated_by=NULL`; no old reward/event/milestone/promo values. |

**Catalog and content — recreate for the new site, from scratch.** The owner selected new-site recreation for `public.schools`, `public.academic_seasons`, `public.commerce_products` and `public.daily_tasks`. No legacy row IDs or content payloads are to be reused. The exact school list, season dates, product definitions/prices and task schedules/rewards have not been supplied, so no content seed or data operation is generated here. Commerce products and Admin-authored daily tasks remain separate content workstreams, outside the Better Auth implementation.

The selected owner decisions are reflected in the table disposition manifest, source-seed reconciliation and external-parent ledger. Existing HOLD/PROTECTED dispositions remain where exact retention, key, content, FK or row-level work is still required. All 125 table entries remain `execution_allowed=false`; SQL generation, selector execution and Production execution remain disabled. This does not alter the official Stage 7 count of 18/27 (66.7%): the remaining checklist item still requires exact row identities, retention/source manifests, execution-window preflight and separate approval of each exact Production operation.

## 4. User-linked and demo/test data to clear

After the preservation allowlist is approved, the reset target is all remaining legacy/demo/user-linked application data in `public` and `private`, including (not limited to):

- Identity/profile and authorization rows: `profiles`, `user_roles`, `user_settings`, `profile_ui_settings`, referral codes/events/tier awards and profile badge assignments.
- Education and activity: organizers/members, competitions, organizer plans/serials, question banks/questions/options, registration rules/registrations, participants/collective participants, attempts/answers/grading, certificates/assets/events, academic activity and ledgers.
- Money/order and user entitlements: orders/order items, payment intents/events, shipments, addresses, vouchers/claims, user product entitlements, wishlists/reviews, currency adjustment logs and wallet ledgers. This is a data reset only; do not modify payment provider settings or secret values.
- Social, chat and moderation: posts, likes, comments, follows, chat threads/messages/media/groups/members/invites/reads/blocks, spam controls and user moderation.
- Notifications, logs and analytics: notifications/deliveries/preferences, audit logs, system error events, badge audit rows, exam-attempt event/runtime rows, and other user-generated diagnostic/activity records.
- Advertising and organizer-owned content: ad-banner requests/banners and organizer-created vouchers/templates, unless the exact row is explicitly approved as system configuration.

Do not import or retain old UUIDs as `private.app_users` tombstones. The expected final identity root is empty before the first new Better Auth owner is provisioned.

## 5. FK blockers that require explicit handling

The 6 December 2026 read-only live-column check confirmed the nullability and delete action for all nine blocking Auth FKs. Four source columns are **NOT NULL** and therefore their child rows must be removed before old Auth users can be deleted. Five source columns are nullable and can be set to NULL only if the exact row is explicitly approved for preservation; the fresh-start default is to clear the user-linked row or recreate a source-default system row without an actor UUID.

| Source | Column | Action | Nullability | Zero-start handling |
|---|---|---|---|---|
| `private.organizer_access_codes` | `rotated_by` | NO ACTION | nullable | Clear demo/test code row; only set NULL if an exact system code row is later allowlisted |
| `public.badges` | `created_by` | NO ACTION | nullable | Reseed six code-managed badge defaults without creator UUID; do not preserve live row payloads |
| `public.chat_threads` | `handled_by` | NO ACTION | nullable | Clear demo/test chat thread rows |
| `public.collective_certificate_orders` | `payer_user_id` | NO ACTION | NOT NULL | Delete demo/test order rows; cannot solve with SET NULL |
| `public.currency_adjustment_logs` | `admin_id` | NO ACTION | NOT NULL | Clear demo/test adjustment/audit rows |
| `public.daily_checkin_settings` | `updated_by` | NO ACTION | nullable | Recreate singleton from source defaults with updater NULL |
| `public.organizer_voucher_claims` | `claimed_by` | NO ACTION | NOT NULL | Delete demo/test claim rows; cannot solve with SET NULL |
| `public.user_badges` | `awarded_by` | NO ACTION | nullable | Clear all old user badge assignment rows |
| `public.collective_registrations` | `teacher_user_id` | RESTRICT | NOT NULL | Delete demo/test collective registration rows before deleting Auth identities |

The same read-only check confirmed nullable `SET NULL` actor pointers for `home_slides.created_by`, `payment_gateway_configs.updated_by`, `payment_gateway_state.updated_by` and `private.referral_program_settings.updated_by`. For protected payment configuration, retain the exact row and let its nullable actor pointer be set to NULL by the supported Auth Admin deletion semantics only if the live FK still confirms SET NULL; do not inspect or modify secret-bearing payloads. For referral settings, recreate from source defaults only with `updated_by=NULL`. Recheck the exact live constraint and nullability immediately before the reset; do not rely on a stale catalog.

## 6. Proposed dependency and execution sequence

This is the proposed order for a future, separately approved reset. It is not an executable runbook yet.

1. **Freeze and revalidate.** Keep the Production frontend disconnected and public signup closed. Confirm project ref, PostgreSQL version, schema/migration head and the full application FK catalog (216 constraints in the 5 December snapshot), separately reconciling the 69 application constraints that reference `auth.users(id)` against the 6 December read-only audit. No app writes should be occurring during the reset.
2. **Approve the keep manifest.** Lock the exact configuration table rows/keys that will remain, including source-controlled badge definitions. Anything not explicitly allowlisted is excluded from the target zero-start dataset. Do not read or echo secret-bearing config values.
3. **Generate filtered child-first order.** Recompute all 216 application FK edges from the live catalog and use the 102-table dependency closure reachable from the 62 Auth-linked source tables. The 99 acyclic closure tables can be ordered child-first; treat the `public.comments` self-FK as a single table-level delete unit because `comment_likes` and `comment_reports` both cascade to it and `comments.parent_id` self-cascades. Revalidate all actions and deferrability before producing SQL. Respect every `CASCADE`, `SET NULL`, `NO ACTION` and `RESTRICT` relationship.
4. **Clear application/demo rows.** Use explicit child-first `DELETE` batches from the reviewed FK order plus the trigger overlay in §3.2H. The owner-membership reset method has passed pre-Stage-3 runtime rehearsal on the disposable restore in baseline #47666399419; recheck exact trigger/function fingerprints and row counts at the execution window, then obtain separate owner approval for that exact Production operation before using it. Until approval, stop before touching live `organizer_members` or deleting affected Auth users. Remove organizer memberships before final clearing of `user_roles`; clear attempts/question links and assert no active attempt before deleting questions/options. Do not use global `TRUNCATE CASCADE`, and do not reset identities/sequences unless a separately reviewed requirement exists. Retain only approved configuration rows and clear only the approved nullable Auth actor pointers.
5. **Resolve Auth ownership dependencies.** Recheck `storage.objects` ownership. If any user-owned object exists, stop and review it; do not remove Storage buckets or platform schemas as a workaround. The current metadata reported zero objects, but this must be rechecked at the actual execution window.
6. **Remove old Auth demo identities through the Admin API.** Only after all application FK references are gone and the owner explicitly approves the exact user-reset operation. Never delete rows directly from `auth.users`, `auth.identities`, `auth.sessions` or `auth.refresh_tokens`. Do not treat Auth-user deletion as immediate invalidation of already-issued access JWTs.
7. **Apply Stage 3 only after zero assertions pass.** Create the empty `private.app_users` identity root from the reviewed Stage 3 draft, then run the freshly generated 69-FK three-phase plan: bounded replacement constraints `NOT VALID`, validation, and atomic cutover. No tombstone/user seeding is allowed.
8. **Continue the approved Better Auth owner bootstrap.** Follow the existing SendPulse, server-side provisioning, verified owner OTP, real Production OIDC token, issuer-guard, first-Admin and frontend gates in the Stage 7 cutover runbook. Do not open public signup as part of the reset.

PostgreSQL FK actions have different semantics: `CASCADE` deletes child rows, `SET NULL` retains the child row but clears its FK, and `NO ACTION`/`RESTRICT` block a parent delete while references remain. Confirm the live catalog before relying on any of them: [Supabase FK delete actions](https://supabase.com/docs/guides/database/postgres/cascade-deletes).

## 7. Required zero-state acceptance assertions

Before Stage 3 DDL:
- `private.app_users` does not exist yet; after the identity-root draft it exists and contains **zero rows**.
- Every one of the 69 live application FK source columns referencing `auth.users(id)` contains zero non-NULL values.
- No legacy organizer membership/owner row remains; `public.user_roles` has zero old assignments after the organizer-member role-sync trigger has run.
- Non-preview active attempts are zero and `exam_attempt_questions` has zero links before question/option cleanup.
- All 63 application triggers match the reviewed live definition/event/enabled-state inventory; no temporary trigger disablement or altered guard remains.
- All remaining application rows are exactly the approved preservation manifest; every non-allowlisted user/demo table is empty.
- User/profile/role/ledger/chat/registration/order/attempt/participant/referral/notification/diagnostic data is absent.
- No legacy Auth user, identity, session, refresh token or pending email/phone verification row remains after the approved Auth Admin deletion.
- No user-owned Storage object prevents Auth deletion; the approved bucket configuration remains.
- The complete live FK catalog matches the reviewed fingerprint and the generated FK plan reports 69 exact replacement constraints with unchanged ON DELETE semantics.
- Re-read the project ref, schema/migration version and system-config row allowlist; stop on any mismatch.

After Stage 3 FK cutover:
- Exactly 69 validated application FKs point to `private.app_users(id)`; none of those 69 points to `auth.users(id)`.
- `private.app_users` and the D1 Better Auth Production identity tables remain empty until the owner-only first-account bootstrap.
- The application configuration keep-list is unchanged; payment provider config values and all platform-managed schema definitions are untouched.
- The zero-state result is documented with counts and object fingerprints only; never export user data or credentials.

## 8. Current decision

**NO-GO — draft only.** The 5 December full-schema inventory records 216 application FK constraints across 125 tables; the 6 December targeted identity audit separately reconfirms 79 constraints targeting `auth.users`, of which 69 are application FKs across 62 source tables. These structural baselines do not settle the exact row-level keep manifest for configurable/catalog tables. This plan must be reviewed against migration seeds and owner intent before any destructive operation. It is not a Production change request, not a backup/restore instruction and not authorization to run a cleanup, Auth Admin deletion, Stage 3 DDL or any Worker/secret/DNS operation.


### 3.2L — comments direct-root and self-CASCADE disposable rehearsal (8 December 2026)

Protected Auth Production Schema Baseline [#48017345398](https://github.com/taufx98/sykabelajar4.0/actions/runs/48017345398), on merge commit `4edb182dceebe4e1c7e827a3ec7082c5e37b4797`, passed all 89 primary workflow steps. Step 45 ran `scripts/auth-migration/stage7-comments-self-fk-selector-rehearsal.sql` against the pre-Stage-3 disposable PostgreSQL 17.6 restore. The catalog assertions confirmed `comments.user_id` is NOT NULL and its Auth FK is `ON DELETE CASCADE`; `comments.parent_id` is nullable and self-referencing with `ON DELETE CASCADE`; and no user-defined DELETE trigger exists on `public.comments`. The rollback-only TEMP fixture proved that the direct `user_id IS NOT NULL` predicate includes root, child and grandchild rows, and deleting the fixture root cascades through descendants. The SQL NOTICE was `comments direct Auth root covers every row; self-CASCADE fixture passed`. The script ended with `ROLLBACK`; no `public.comments` row was inserted, updated or deleted. Steps 88–89 stopped the disposable local Supabase stack and removed the schema export and temporary project. This closes the comments self-FK rehearsal requirement only. Exact row-key values, all owner/retention/source-seed decisions, the 15 external-parent dispositions, execution-window checks and explicit authorization for any Production reset remain open; this result does not authorize DML, DDL or cutover on Production.


### 3.2M — external parent source/consumer review and FK direction (9 December 2026)

A targeted static review now records the seven external parent tables and the source paths found for each. No live row values, exact row keys, row counts, school names, product prices, task/event payloads, payment method details or secrets were read.

| External parent | Source/code finding | FK effect if the parent itself were deleted | Stage 7 treatment |
|---|---|---|---|
| `public.schools` | No migration default seed found. Result/participant read paths join school names; profile, participant, roster and collective-portal references are catalog links. | 5 `SET NULL` edges (all child FK columns nullable) | HOLD new-site school catalog; don't copy old rows |
| `public.academic_seasons` | No migration default seed found. Automatic competition XP reads the latest active season. | 1 `SET NULL` edge (nullable) | HOLD; decide a new-site season/date separately |
| `public.achievements` | No migration seed or direct application consumer was established in the targeted pass; `user_achievements.achievement_id` is the known child reference. | 1 `RESTRICT` edge (child FK NOT NULL) | HOLD until the catalog owner/consumer is identified |
| `public.commerce_products` | No canonical row seed found. `admin_save_product` is an Admin-gated runtime create/update path; active products are read by runtime catalog code. | 2 `CASCADE`, 1 `SET NULL` | HOLD mutable shop catalog; no product/price copy in Better Auth |
| `public.daily_checkin_events` | No fixed event seed found. The migration creates the event table/resolver; Admin UI creates and updates date-range event rows. | 1 `NO ACTION` edge (nullable child FK) | HOLD event dates and presentation content |
| `public.daily_tasks` | No task-catalog seed found. Admin UI creates/updates tasks; runtime reads active tasks. | 1 `CASCADE` edge (child FK NOT NULL) | HOLD task content/reward schedule |
| `public.organizer_payment_methods` | The payment migration contains a global-gateway seed; payment payloads were not inspected. | 3 `SET NULL` edges | PROTECTED / no-touch; outside Better Auth |

**FK direction clarified:** the 15 `ON DELETE` actions describe what happens to child rows only if an external parent row is deleted. Deleting a referencing Auth-linked child row does not affect the parent, does not invoke the parent's `ON DELETE` action, and does not require any parent deletion. Therefore, parent-row mutation is not a technical prerequisite for child cleanup in the Auth-linked selector closure. Keep all seven parent selectors disabled. This resolves FK direction/technical dependency only; it does not approve parent retention, recreation or deletion. Six catalog/content owner decisions remain open; `organizer_payment_methods` remains protected no-touch. Exact child row keys, all other retention/source-seed approvals, execution-window FK revalidation and explicit Production operation approval remain outstanding. No SQL was generated and no Production or staging DDL/DML was executed.


### 3.2O — Audit-table source/consumer and retention gate (9 December 2026)

This is a repository-only static review of the source migrations, the current UI/RPC consumers, and the existing selector/FK metadata. No Production or staging row values, row counts, account identifiers, secrets, or payment payloads were read. It does **not** close the retention gate and does not authorize SQL generation or selector execution. See [the machine-readable source review](AUTH-STAGE-7-AUDIT-RETENTION-SOURCE-REVIEW-2026-12-09.json).

**Common rule:** the owner-selected action is conditional clearing of legacy/demo/test records only. A candidate row must have positive, row-specific evidence that it is a disposable synthetic/demo/test record. Age, a non-null Auth FK, a nullable/deleted actor pointer, a free-text reason/error message, or an incident status by itself is not proof. Where provenance is ambiguous, keep the row on HOLD. Preserve all table schemas, audit mechanisms, RLS, indexes, functions and triggers.

| Table | Source/consumer finding | Current safe disposition |
|---|---|---|
| `public.currency_adjustment_logs` | The migration records `currency_type`, `delta`, `reason`, `balance_before`, `balance_after` and `created_at` after changing the profile balance. Per-user and Admin history RPCs read these records. Both `admin_id` and `target_user_id` are NOT NULL; the latter has a profile `NO ACTION` dependency. The direct Auth selector `admin_id IS NOT NULL` is true for every row and is not a test-data filter. | **HOLD.** Preserve genuine XP/Edu Coin changes and reconciliation evidence. Clear only exact rows with independently proven synthetic/test provenance and no remaining financial/support/retention purpose. |
| `public.badge_audit_logs` | The schema stores badge, target user, actor, action, reason, metadata and timestamp. Writers include automatic awards, Admin manual awards, revocations and Shop badge purchases (`AWARDED_SHOP_PURCHASE`, with order/product references). Its Auth actor and profile/badge links are `SET NULL`; that behavior does not establish a retention decision. | **HOLD.** Preserve legitimate award, revocation and Shop purchase history. Clear only exact rows with positive test provenance after cross-checking any related order/entitlement/support record. |
| `public.system_error_events` | The Admin Error Intelligence page reads incidents, listens to Realtime changes, displays new/investigating/resolved/ignored/reopened states, updates lifecycle status, runs diagnostics and creates linked reopened incidents. The monitoring dashboard counts new/investigating events as open incidents. | **HOLD.** Never clear active, unresolved, investigating or reopened incidents. Resolved/ignored history also stays until an approved incident-retention rule and positive test provenance are established. |

The current direct Auth selectors are identity-closure predicates, not row-level test classifiers. For `currency_adjustment_logs`, `admin_id IS NOT NULL` is especially broad because the column is declared NOT NULL. All three direct selectors remain `RETENTION_REVIEW_REQUIRED`; exact row keys, positive test provenance, retention evidence, child coverage and execution-window counts are still absent. The separately excluded `public.audit_logs` remains under its existing review and was not changed by this owner decision.

**Gate result:** source/consumer review is complete; legal/financial/incident retention authority, positive per-row demo/test provenance and exact execution-window selectors are not. No row is approved for deletion at this point. No SQL was generated, no selector was run, and no Production or staging resource changed.


### 3.2P — Source-seed collision semantics and exact migration payloads (9 December 2026)

A static review of the selected seed migrations is recorded in [AUTH-STAGE-7-SEED-CONFLICT-SEMANTICS-2026-12-09.json](AUTH-STAGE-7-SEED-CONFLICT-SEMANTICS-2026-12-09.json). This review did not read Production/staging key presence, row values, counts, secrets or payment settings. It adds a technical gate; it does not authorize seed writes.

**Important:** the existing migration statements are *insert-if-absent*, not reconciliation/upsert logic. If a key already exists, the statement does not refresh it to the source default. Therefore, a matching key must never be assumed to contain the approved default, and a rerun of the old migration cannot guarantee a fresh-source state.

| Table | Exact source behavior | Consequence for zero-start |
|---|---|---|
| `public.plan_entitlements` | The three owner-selected pairs are inserted with `limit_value=1` and `config={"enabled":true}` only where the same `plan_code, capability` pair does not exist. | If any of the three pairs already exists, stop. Do not preserve its current values as the new seed and do not alter the other 29 HOLD pairs. Any exact-key replacement needs a separate operation approval. |
| `public.badges` | Six migration definitions are inserted by stable `code` with `ON CONFLICT (code) DO NOTHING`. Source definitions include name, slug, description, emoji, category, rarity, status, award_type and rule_config. | A code collision leaves every existing definition field unchanged. Stop on collision; before any separately approved replace/reseed, resolve `user_badges.badge_id ON DELETE RESTRICT` and `badge_audit_logs.badge_id ON DELETE SET NULL` plus retention. |
| `private.referral_program_settings` | The singleton `id=true` is inserted with `ON CONFLICT (id) DO NOTHING`. | An existing row is left intact, including any mutable event/reward/milestone/promo fields and `updated_by`. Stop on conflict; replacement requires a separately approved source-default operation. |

For the referral singleton, the owner decision explicitly enumerates `is_active=true`, `base_reward_amount=5`, and `updated_by=NULL`. The migration also defines schema defaults for other columns; in particular, the later migration defines `milestone_tiers` and default promo text/flags. An `INSERT (id) VALUES (true)` automatically applies those schema defaults when creating a new row. Those additional generated defaults are documented in the evidence artifact but are not silently expanded into a Production operation; their acceptance must be confirmed before any such operation. Do not copy the current live singleton values.

**Gate:** exact live key presence/conflicts were not queried, so all three seed targets remain non-executable. No SQL was generated. For an approved future operation, first produce an exact conflict manifest without selecting any secret-bearing or out-of-scope payment settings, then obtain operation-specific approval before replacing any existing key. Keep the other 29 entitlement pairs, custom badges and all excluded platform/payment/chat configuration on their current HOLD/PROTECTED boundaries.
