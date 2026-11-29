import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(path.join(here, "../../", p), "utf8");

const triage = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const entry = triage.functions.find((fn) =>
  fn.signature === "resolve_daily_checkin_reward(date,integer)"
);
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-26-2026-11-29.md");
const draft = read("docs/security/AUTH-STAGE-7-DAILY-CHECKIN-HELPER-INTERNAL-ACL-DRAFT.sql");
const regression = read("scripts/auth-migration/stage7-daily-checkin-helper-internal-acl.regression.sql");
const helperMigration = read("supabase/migrations/20260831_organizer_bank_referral_daily_event_v1.sql");
const dailyMigration = read("supabase/migrations/20261101104239_daily_tasks_wib_wallet_integrity.sql");
const rlsMigration = read("supabase/migrations/20260831_security_and_twibbon_external_v1.sql");
const stage3UserDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const dailyTasksPage = read("src/pages/DailyTasksPage.tsx");
const adminDailyTaskPage = read("src/pages/AdminDailyTaskPage.tsx");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const auditGate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");

assert.ok(entry, "Helper must be present in the immutable 202-function inventory");
assert.equal(entry.sourceMd5, "e590061cb9b4e2e76a4727707296d752");
assert.equal(entry.owner, "postgres");
assert.equal(entry.suggestedClassification, "scheduler_trigger",
  "Do not mutate the original triage suggestion; record the manual class override in the report");
assert.equal(entry.reviewStatus, "not_reviewed");
assert.equal(entry.searchPathConfig[0], "search_path=public, private");
assert.equal(entry.execute.anon, false);
assert.equal(entry.execute.authenticated, true);
assert.equal(entry.execute.serviceRole, true);
assert.deepEqual(entry.acl, [
  "postgres=X/postgres",
  "authenticated=X/postgres",
  "service_role=X/postgres",
]);

const helperStart = helperMigration.indexOf("CREATE OR REPLACE FUNCTION public.resolve_daily_checkin_reward");
const helperEnd = helperMigration.indexOf("$$;", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, "Original helper migration definition missing");
const helperBody = helperMigration.slice(helperStart, helperEnd + 3);
for (const marker of [
  "RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER",
  "SET search_path TO 'public','private'",
  "FROM public.daily_checkin_settings",
  "FROM public.daily_checkin_overrides",
  "FROM public.daily_checkin_events",
  "'event_name'",
  "'event_description'",
  "'icon_url'",
  "'frame_style'",
  "'regular_xp'",
  "'regular_coin'",
]) assert.ok(helperBody.includes(marker), "Original helper source marker missing: " + marker);
const helperUpper = helperBody.toUpperCase();
assert.ok(!helperUpper.includes("INSERT INTO"));
assert.ok(!helperUpper.includes("UPDATE PUBLIC."));
assert.ok(!helperUpper.includes("DELETE FROM"));
assert.ok(!helperUpper.includes("AUTH.UID()"));
assert.ok(!helperUpper.includes("AUTH.JWT()"));

assert.equal((dailyMigration.match(/public\.resolve_daily_checkin_reward\(/g) || []).length, 2,
  "The two daily-task wrappers must remain the only direct SQL callers");
const claimWrapperStart = dailyMigration.indexOf("CREATE OR REPLACE FUNCTION public.claim_daily_checkin");
const claimWrapperEnd = dailyMigration.indexOf("$function$;", claimWrapperStart);
const claimWrapper = dailyMigration.slice(claimWrapperStart, claimWrapperEnd + 11);
assert.match(claimWrapper, /SECURITY DEFINER/i);
assert.ok(claimWrapper.includes("public.resolve_daily_checkin_reward(p_date, next_day);"));
const displayWrapperStart = dailyMigration.indexOf("CREATE OR REPLACE FUNCTION public.get_daily_checkin_streak_rewards");
const displayWrapperEnd = dailyMigration.indexOf("$function$;", displayWrapperStart);
const displayWrapper = dailyMigration.slice(displayWrapperStart, displayWrapperEnd + 11);
assert.match(displayWrapper, /SECURITY DEFINER/i);
assert.ok(displayWrapper.includes("public.resolve_daily_checkin_reward(p_date, day_number)"));


assert.ok(rlsMigration.includes("CREATE POLICY daily_checkin_settings_admin_all ON public.daily_checkin_settings FOR ALL TO authenticated USING (private.current_user_is_admin())"));
assert.ok(rlsMigration.includes("CREATE POLICY daily_checkin_overrides_admin_all ON public.daily_checkin_overrides FOR ALL TO authenticated USING (private.current_user_is_admin())"));
assert.ok(rlsMigration.includes("CREATE POLICY daily_checkin_events_admin_all ON public.daily_checkin_events FOR ALL TO authenticated USING (private.current_user_is_admin())"));

assert.ok(dailyTasksPage.includes("supabase.rpc('get_daily_checkin_streak_rewards'"));
assert.ok(!dailyTasksPage.includes("resolve_daily_checkin_reward"));
assert.ok(adminDailyTaskPage.includes("supabase.from('daily_checkin_settings').select('*')"));
assert.ok(adminDailyTaskPage.includes("supabase.from('daily_checkin_overrides').select('*')"));
assert.ok(adminDailyTaskPage.includes("supabase.from('daily_checkin_events').select('*')"));

const wrapperStart = stage3UserDraft.indexOf("CREATE OR REPLACE FUNCTION public.get_daily_checkin_streak_rewards");
const wrapperEnd = stage3UserDraft.indexOf("$function$;", wrapperStart);
assert.ok(wrapperStart >= 0 && wrapperEnd > wrapperStart, "Stage 3 Better Auth wrapper replacement missing");
const wrapperBody = stage3UserDraft.slice(wrapperStart, wrapperEnd + 11);
assert.ok(wrapperBody.indexOf("private.current_user_is_better_auth()") < wrapperBody.indexOf("public.resolve_daily_checkin_reward("));
for (const marker of [
  "'day_number'",
  "'reward_type'",
  "'reward_amount'",
  "'coin_amount'",
  "'sparkle'",
]) assert.ok(wrapperBody.includes(marker), "Limited wrapper projection missing: " + marker);
for (const forbidden of ["'event_name'", "'event_description'", "'icon_url'", "'frame_style'", "'regular_xp'", "'regular_coin'"]) {
  assert.ok(!wrapperBody.includes(forbidden), "Wrapper must not expose raw helper field: " + forbidden);
}

for (const marker of [
  "e590061cb9b4e2e76a4727707296d752",
  "686248cc5c5567eae783e88966a7136d",
  "REVOKE ALL PRIVILEGES ON FUNCTION public.resolve_daily_checkin_reward(date,integer)",
  "FROM PUBLIC, anon, authenticated, service_role",
  "STAGE7_DAILY_CHECKIN_HELPER_INTERNAL_ACL_POSTCONDITION_FAILED",
  "authenticated",
  "service_role",
  "STAGE7_DAILY_CHECKIN_HELPER_SOURCE_OR_METADATA_DRIFT",
  "acl.grantee = 0",
  "v_authenticated_acl <> 1",
  "v_service_acl <> 1",
  "v_owner_acl <> 1",
]) assert.ok(draft.includes(marker), "Internal ACL draft marker missing: " + marker);

for (const marker of [
  "STAGE7_DAILY_CHECKIN_HELPER_INTERNAL_ACL_NOT_ENFORCED",
  "STAGE7_DAILY_CHECKIN_HELPER_AUTHENTICATED_DIRECT_EXECUTE_ALLOWED",
  "STAGE7_DAILY_CHECKIN_PUBLIC_WRAPPER_RESULT_SHAPE_FAILED",
  "STAGE7_DAILY_CHECKIN_PUBLIC_WRAPPER_PROJECTION_TOO_BROAD",
  "STAGE7_DAILY_CHECKIN_HELPER_ANON_EXECUTE_ALLOWED",
  "STAGE7_DAILY_CHECKIN_HELPER_SERVICE_DIRECT_EXECUTE_ALLOWED",
  "STAGE7_DAILY_CHECKIN_HELPER_FIXTURE_UUID_COLLISION",
  "get_daily_checkin_streak_rewards",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "Internal ACL regression marker missing: " + marker);

const helperApplyAt = baselineWorkflow.indexOf("Apply Stage 7 daily-checkin helper internal-only ACL to disposable restore only");
const paymentApplyAt = baselineWorkflow.indexOf("Apply Stage 7 owner-scoped payment issuer guards to disposable restore only");
const helperRegressionAt = baselineWorkflow.indexOf("Run Stage 7 daily-checkin helper internal ACL acceptance on disposable restore only");
const stage3RegressionAt = baselineWorkflow.indexOf("Run Stage 3 trusted-issuer RLS acceptance on disposable restore");
assert.ok(helperApplyAt > 0 && helperApplyAt < paymentApplyAt);
assert.ok(helperRegressionAt > stage3RegressionAt);
assert.ok(baselineWorkflow.includes("Apply Stage 7 daily-checkin helper internal-only ACL to disposable restore only"));
assert.ok(baselineWorkflow.includes("Run Stage 7 daily-checkin helper internal ACL acceptance on disposable restore only"));
assert.ok(prWorkflow.includes("stage7-daily-checkin-helper-internal-acl.contract.test.mjs"));

for (const marker of [
  "129/202 exact signatures; 73 remain (63.9%)",
  "e590061cb9b4e2e76a4727707296d752",
  "46189804445",
  "13a883e91d23a580ad0801b11b7e993fa03180e2",
  "78/78 steps",
  "Production DB2 remains **NO-GO**",
]) assert.ok(report.includes(marker));
assert.ok(auditGate.includes("129/202 exact authenticated-executable SECURITY DEFINER signatures (63.9%); 73 remain"));
assert.ok(auditGate.includes("Production DB2 remains **NO-GO**"));

console.log("Stage 7 daily-checkin helper internal ACL contract passed: exact Production fingerprint, Admin-only source tables, owner-only helper ACL, and narrow Better Auth wrapper projection.");
