import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (relative) => readFileSync(path.join(root, relative), "utf8");
const readJson = (relative) => JSON.parse(read(relative));

const sql = read("scripts/auth-migration/stage7-zero-start-reset.sql");
const primaryKeys = readJson("scripts/auth-migration/live-app-primary-key-catalog.json");
const disposition = readJson("docs/security/AUTH-STAGE-7-ZERO-START-TABLE-DISPOSITION-DRAFT.json");
const ownerDecision = readJson("docs/security/AUTH-STAGE-7-ZERO-START-EXECUTION-DECISION-2026-12-19.json");

const protectedTables = [
  "public.ad_banner_settings",
  "public.organizer_payment_field_settings",
  "public.organizer_payment_methods",
  "public.payment_gateway_configs",
  "public.payment_gateway_state",
].sort();

assert.equal(primaryKeys.project_ref, "mvdczyitbkxkldjughor");
assert.equal(primaryKeys.tables.length, 125);
assert.equal(disposition.entries.length, 125);

const allTables = primaryKeys.tables.map((entry) => entry.table).sort();
assert.equal(new Set(allTables).size, 125);
const resetTables = allTables.filter((table) => !protectedTables.includes(table));
assert.equal(resetTables.length, 120);

const truncateMatch = sql.match(/TRUNCATE TABLE\s+([\s\S]*?)\s+RESTART IDENTITY;/i);
assert.ok(truncateMatch, "reset must contain one bounded, explicit TRUNCATE statement");
const actualTruncateTables = truncateMatch[1]
  .split(",")
  .map((table) => table.trim())
  .sort();
assert.equal(actualTruncateTables.length, 120);
assert.deepEqual(actualTruncateTables, resetTables,
  "reset must clear every unprotected application table and no protected/system table");
assert.equal(sql.match(/TRUNCATE TABLE/gi)?.length, 1,
  "reset must use one atomic TRUNCATE statement");
assert.doesNotMatch(truncateMatch[1], /auth\.|storage\./i);
assert.doesNotMatch(truncateMatch[0], /CASCADE/i,
  "never cascade outside the explicitly enumerated application table set");

for (const table of protectedTables) {
  assert.ok(sql.includes("'" + table + "'"), "missing protected config snapshot: " + table);
  assert.ok(!actualTruncateTables.includes(table), "protected configuration must not be truncated: " + table);
}
for (const forbidden of [
  /DROP\s+SCHEMA/i,
  /DROP\s+TABLE/i,
  /DELETE\s+FROM\s+auth\./i,
  /TRUNCATE\s+(?:TABLE\s+)?auth\./i,
  /TRUNCATE\s+(?:TABLE\s+)?storage\./i,
  /ALTER\s+TABLE/i,
]) {
  assert.doesNotMatch(sql, forbidden, "zero-start reset must not mutate managed schemas or drop schema objects");
}
assert.match(sql, /^BEGIN;/m);
assert.match(sql, /^COMMIT;/m);
assert.match(sql, /SET LOCAL lock_timeout = '5s'/);
assert.match(sql, /SET LOCAL statement_timeout = '5min'/);
assert.match(sql, /COALESCE\([\s\S]*to_regclass\('private\.app_users'\)[\s\S]*to_regclass\('auth\.users'\)/);
assert.match(sql, /ZERO_START_ABORT_IDENTITY_ROOT_NOT_EMPTY/);
assert.match(sql, /ZERO_START_ABORT_IDENTITY_ROOT_SECURITY_DRIFT/);
assert.match(sql, /v_fk_count <> 69 OR v_actual_validated_fk_count <> 69/);
assert.match(sql, /ZERO_START_ABORT_LEGACY_IDENTITY_FK_REMAINS/);
assert.match(sql, /v_expected_auth_trigger_count := 0/);
assert.match(sql, /v_expected_auth_trigger_count := 3/);
assert.match(sql, /ZERO_START_ABORT_LEGACY_AUTH_TRIGGER_REMAINS/);
assert.match(sql, /ZERO_START_ABORT_RETIRED_AUTH_TRIGGER_FINGERPRINT_DRIFT/);
assert.match(sql, /NOT \(n\.nspname='private' AND c\.relname='app_users'\)/);
assert.match(sql, /ZERO_START_ABORT_PROTECTED_TABLE_REFERENCES_RESET_TABLE/);
assert.match(sql, /ZERO_START_ABORT_EXTERNAL_SCHEMA_REFERENCES_RESET_TABLE/);
assert.match(sql, /ZERO_START_ABORT_UNREVIEWED_TRUNCATE_TRIGGER/);
assert.match(sql, /ZERO_START_POSTFLIGHT_IDENTITY_FK_COLUMN_NOT_EMPTY/);
assert.match(sql, /ZERO_START_POSTFLIGHT_IDENTITY_ROOT_NOT_EMPTY/);
assert.match(sql, /ZERO_START_POSTFLIGHT_IDENTITY_ROOT_SECURITY_DRIFT/);
assert.match(sql, /ZERO_START_POSTFLIGHT_LEGACY_IDENTITY_FK_REMAINS/);
assert.match(sql, /ZERO_START_POSTFLIGHT_PROTECTED_CONFIG_CHANGED/);
assert.ok(sql.includes("UPDATE public.payment_gateway_configs"));
assert.ok(sql.includes("UPDATE public.payment_gateway_state"));
assert.match(sql, /ZERO_START_POSTFLIGHT_PROTECTED_AUTH_ATTRIBUTION_NOT_EMPTY/);
assert.equal((sql.split("UPDATE public.payment_gateway_configs").length - 1) + (sql.split("UPDATE public.payment_gateway_state").length - 1), 2,
  "only two approved protected-table attribution columns may be nulled");
assert.match(sql, /ZERO_START_POSTFLIGHT_PLATFORM_DATA_CHANGED/);

assert.match(sql, /'PREMIUM','essay_ai_assessment',1,'\{"enabled":true\}'::jsonb/);
assert.match(sql, /'PRO','twibbon_canvas',1,'\{"enabled":true\}'::jsonb/);
assert.match(sql, /'PREMIUM','twibbon_canvas',1,'\{"enabled":true\}'::jsonb/);
for (const code of [
  "COMPETITION_MASTER",
  "SEVEN_DAY_STREAK",
  "PREMIUM_MEMBER",
  "CERTIFIED_STUDENT",
  "COMMUNITY_CONTRIBUTOR",
  "EVENT_SPECIAL",
]) {
  assert.ok(sql.includes("'" + code + "'"), "missing source-managed badge seed: " + code);
}
assert.match(sql, /INSERT INTO private\.referral_program_settings\(id,is_active,base_reward_amount,updated_by\)\s*VALUES\(true,true,5,NULL\)/i);
assert.match(sql, /Never copy old row payloads or identifiers/i);
assert.match(sql, /never by direct SQL against auth\.\*/i);

// The clean-start reset supports both the historical pre-cutover schema and
// the already-approved post-Stage-3 Production state without editing identity data.
assert.match(sql, /v_identity_target := COALESCE/);
assert.match(sql, /c\.confrelid=v_identity_target/);
assert.match(sql, /v_other_identity_target IS NOT NULL/);
assert.match(sql, /FROM private\.app_users/);
assert.match(sql, /oid='private\.app_users'::regclass/);
assert.match(sql, /has_table_privilege\('service_role','private\.app_users','SELECT'\)/);
assert.match(sql, /ZERO_START_ABORT_IDENTITY_ROOT_MISSING/);
assert.doesNotMatch(sql, /DROP\s+TABLE\s+private\.app_users/i);
assert.doesNotMatch(sql, /DELETE\s+FROM\s+private\.app_users/i);

assert.deepEqual(disposition.entries.map((entry) => entry.table).sort(), allTables);
assert.equal(disposition.production_execution_allowed, false);
assert.equal(ownerDecision.status, "PRODUCTION_STAGE3_CORE_IDENTITY_ROOT_AND_FK_CUTOVER_COMPLETE_PROVISIONING_PENDING");
assert.equal(ownerDecision.auth_and_storage.auth_users_observed, 0);
assert.equal(ownerDecision.auth_and_storage.identities_observed, 0);
assert.equal(ownerDecision.auth_and_storage.sessions_observed, 0);
assert.equal(ownerDecision.auth_and_storage.refresh_tokens_observed, 0);
assert.equal(ownerDecision.auth_and_storage.pre_auth_admin_delete.auth_users, 12);
assert.equal(ownerDecision.auth_and_storage.pre_auth_admin_delete.identities, 12);
assert.equal(ownerDecision.auth_and_storage.pre_auth_admin_delete.sessions, 46);
assert.equal(ownerDecision.auth_and_storage.pre_auth_admin_delete.refresh_tokens, 76);
assert.equal(ownerDecision.auth_and_storage.user_scoped_auth_tables_total, 19);
assert.equal(ownerDecision.auth_and_storage.user_scoped_auth_tables_empty, 19);
assert.equal(ownerDecision.auth_and_storage.auth_admin_postflight, "PASS");
assert.equal(ownerDecision.execution_gates.auth_admin_deletion_pending, false);
assert.equal(ownerDecision.execution_gates.auth_admin_deletion_executed, true);
assert.equal(ownerDecision.execution_gates.auth_admin_postflight_passed, true);
assert.equal(ownerDecision.execution_gates.stage3_create_organizer_prerequisite_applied, true);
assert.equal(ownerDecision.execution_gates.stage3_identity_root_applied, true);
assert.equal(ownerDecision.execution_gates.stage3_legacy_auth_triggers_retired, true);
assert.equal(ownerDecision.execution_gates.stage3_all_69_application_fks_moved, true);
assert.equal(ownerDecision.execution_gates.stage3_postflight_passed, true);
assert.equal(ownerDecision.stage3_execution.fk_cutover.expected_application_fks, 69);
assert.equal(ownerDecision.stage3_execution.fk_cutover.actual_private_app_users_fks, 69);
assert.equal(ownerDecision.stage3_execution.fk_cutover.application_fks_still_to_auth_users, 0);
assert.equal(ownerDecision.stage3_execution.identity_root.rows, 0);
assert.equal(ownerDecision.stage3_execution.identity_root.non_internal_auth_users_triggers_remaining, 0);
assert.equal(ownerDecision.stage3_execution.provisioning_enabled, false);
assert.equal(ownerDecision.stage3_execution.public_signup_disabled, true);
assert.equal(ownerDecision.guardrails.production_provisioning_enablement_allowed, false);
assert.equal(ownerDecision.auth_admin_execution.status, "COMPLETED");
assert.equal(ownerDecision.auth_admin_execution.successful_workflow_run_id, 50421068663);
assert.equal(ownerDecision.auth_admin_execution.baseline_run_id, 50369214407);
assert.equal(ownerDecision.auth_admin_execution.users_remaining, 0);
assert.equal(ownerDecision.auth_admin_execution.user_scoped_auth_tables_empty, 19);
assert.equal(ownerDecision.owner_decision.clean_start, true);
assert.equal(ownerDecision.owner_decision.old_or_dummy_accounts_migrated, false);
assert.equal(ownerDecision.owner_decision.old_or_dummy_application_rows_retained, false);
assert.equal(ownerDecision.scope.application_tables_total, 125);
assert.equal(ownerDecision.scope.clear_application_tables, 120);
assert.deepEqual(ownerDecision.scope.preserve_system_configuration_tables, protectedTables);
assert.equal(ownerDecision.scope.source_reseeds["public.badges"].length, 6);
assert.equal(ownerDecision.scope.source_reseeds["public.plan_entitlements"].length, 3);
assert.equal(ownerDecision.auth_and_storage.auth_users_deletion_method,
  "Supabase Auth Admin API only. Do not DELETE/TRUNCATE managed auth.* tables directly.");
assert.equal(ownerDecision.guardrails.direct_sql_delete_from_auth_users_allowed, false);
assert.equal(ownerDecision.execution_gates.run_reset_on_schema_only_disposable_restore_first, true);


console.log("PASS: Stage 7 zero-start reset explicitly clears all 120 unprotected application tables in one transaction.");
console.log("PASS: five protected system-configuration tables retain their settings; only two legacy updated_by Auth references are nulled.");
console.log("PASS: only six badge definitions, three plan-entitlement source pairs, and one referral singleton are recreated from approved defaults.");
console.log("PASS: project/table/FK/trigger/external-dependency preflights and postflight zero-state assertions fail closed.");
