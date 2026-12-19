import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { summarizeForeignKeyGraph, verifyLiveCatalog } from "../../../scripts/auth-migration/verify-live-app-foreign-key-catalog.mjs";

const authUsersForeignKeySnapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-auth-users-fk-catalog.json", import.meta.url),
  "utf8",
));
const snapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-trigger-catalog.json", import.meta.url),
  "utf8",
));
const appForeignKeySnapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-foreign-key-catalog.json", import.meta.url),
  "utf8",
));
const postStage3AppForeignKeySnapshot = {
  ...appForeignKeySnapshot,
  application_fk_count: 216,
  foreign_keys: [
    ...appForeignKeySnapshot.foreign_keys,
    ...authUsersForeignKeySnapshot.foreign_keys.map((fk) => ({
      ...fk,
      target_schema: "private",
      target_table: "app_users",
      self_reference: false,
    })),
  ],
};
const zeroStartPlan = readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md", import.meta.url),
  "utf8",
);
const ownerZeroStartDecisions = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json", import.meta.url),
  "utf8",
));
const zeroStartDispositionDraft = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ZERO-START-TABLE-DISPOSITION-DRAFT.json", import.meta.url),
  "utf8",
));
const zeroStartImpactOverlay = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ZERO-START-IMPACT-OVERLAY-DRAFT.json", import.meta.url),
  "utf8",
));
const directAuthRowSelectors = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-DIRECT-AUTH-ROW-SELECTORS-DRAFT.json", import.meta.url),
  "utf8",
));
const dependentRowSelectorTemplates = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-DEPENDENT-ROW-SELECTOR-TEMPLATES-DRAFT.json", import.meta.url),
  "utf8",
));
const transitiveRowSelectorClosureDraft = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-TRANSITIVE-ROW-SELECTOR-CLOSURE-DRAFT.json", import.meta.url),
  "utf8",
));
const sourceSeedReconciliationDraft = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-SOURCE-SEED-RECONCILIATION-DRAFT.json", import.meta.url),
  "utf8",
));
const primaryKeyRowIdentityCatalog = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-primary-key-catalog.json", import.meta.url),
  "utf8",
));
const selectorDagDraft = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-SELECTOR-DAG-DRAFT.json", import.meta.url),
  "utf8",
));
const externalParentFkDecisionLedger = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-EXTERNAL-PARENT-FK-DECISION-LEDGER-2026-12-08.json", import.meta.url),
  "utf8",
));
const commentsSelfFkRehearsalSql = readFileSync(
  new URL("../../../scripts/auth-migration/stage7-comments-self-fk-selector-rehearsal.sql", import.meta.url),
  "utf8",
);
const organizerAccessCodesRlsReview = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ORGANIZER-ACCESS-CODES-RLS-REVIEW-2026-12-08.json", import.meta.url),
  "utf8",
));
const platformSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20260828_platform_settings.sql", import.meta.url), "utf8"
);
const adBannerSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20260828_ad_banners.sql", import.meta.url), "utf8"
);
const entitlementSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20260831_organizer_bank_referral_daily_event_v1.sql", import.meta.url), "utf8"
);
const badgeSeedMigration = readFileSync(
  new URL("../../../supabase/migrations/20260908_badge_management.sql", import.meta.url), "utf8"
);
const badgeShopMigration = readFileSync(
  new URL("../../../supabase/migrations/20261027114303_competition_shop_product_fulfillment.sql", import.meta.url), "utf8"
);
const chatSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20260904_chat_spam_penalty_settings.sql", import.meta.url), "utf8"
);
const referralSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20261101052650_referral_campaign_reward_settings.sql", import.meta.url), "utf8"
);
const referralUpdateMigration = readFileSync(
  new URL("../../../supabase/migrations/20261101053920_referral_campaign_realtime_invalidation.sql", import.meta.url), "utf8"
);
const referralPromoMigration = readFileSync(
  new URL("../../../supabase/migrations/20261101090004_referral_milestone_payouts_and_custom_promo.sql", import.meta.url), "utf8"
);
const paymentSettingsMigration = readFileSync(
  new URL("../../../supabase/migrations/20261029090000_unified_payment_gateway_settings.sql", import.meta.url), "utf8"
);
const academicSeasonConsumerMigration = readFileSync(
  new URL("../../../supabase/migrations/20261021124911_fix_linear_exam_completion_status_enum.sql", import.meta.url), "utf8"
);
const commerceProductAdminMigration = readFileSync(
  new URL("../../../supabase/migrations/20260901_admin_core_backend_consolidation.sql", import.meta.url), "utf8"
);
const schoolResultMigration = readFileSync(
  new URL("../../../supabase/migrations/20261031163648_stage_3_competition_results_publication.sql", import.meta.url), "utf8"
);
const schoolPrivacyMigration = readFileSync(
  new URL("../../../supabase/migrations/20261102061000_competition_result_badge_collection_privacy.sql", import.meta.url), "utf8"
);
const dailyTaskAdminPage = readFileSync(
  new URL("../../../src/pages/AdminDailyTaskPage.tsx", import.meta.url), "utf8"
);
const dailyTaskService = readFileSync(
  new URL("../../../src/services/daily-task.service.ts", import.meta.url), "utf8"
);
const runtimeService = readFileSync(
  new URL("../../../src/services/runtime.service.ts", import.meta.url), "utf8"
);

const organizerMembershipResetDraft = readFileSync(
  new URL("../../../docs/security/AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql", import.meta.url),
  "utf8",
);
const organizerResetFixtureSql = readFileSync(
  new URL("../../../scripts/auth-migration/stage7-organizer-membership-reset-fixture.sql", import.meta.url),
  "utf8",
);
const organizerResetPostflightSql = readFileSync(
  new URL("../../../scripts/auth-migration/stage7-organizer-membership-reset-postflight.sql", import.meta.url),
  "utf8",
);
const organizerResetCleanupSql = readFileSync(
  new URL("../../../scripts/auth-migration/stage7-organizer-membership-reset-cleanup.sql", import.meta.url),
  "utf8",
);
const baselineWorkflow = readFileSync(
  new URL("../../../.github/workflows/auth-schema-baseline.yml", import.meta.url),
  "utf8",
);

test("pinned Production application trigger inventory contains only enabled, non-internal triggers", () => {
  assert.equal(snapshot.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(snapshot.snapshot_date, "2026-12-06");
  assert.equal(snapshot.trigger_count, 63);
  assert.equal(snapshot.delete_trigger_count, 4);
  assert.equal(snapshot.triggers.length, 63);
  assert.ok(snapshot.triggers.every((trigger) =>
    trigger.is_internal === false && trigger.enabled_mode === "origin"
  ));
  assert.ok(snapshot.triggers.every((trigger) =>
    typeof trigger.function_definition_md5 === "string" &&
    /^[a-f0-9]{32}$/.test(trigger.function_definition_md5)
  ));
});


test("organizer membership relation pins all three non-internal triggers", () => {
  const organizer = snapshot.triggers
    .filter((trigger) => trigger.table_name === "organizer_members")
    .map((trigger) => ({
      name: trigger.trigger_name,
      type: trigger.trigger_type,
      enabled: trigger.enabled_mode,
      function: trigger.function_name,
      md5: trigger.function_definition_md5,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  assert.deepEqual(organizer, [
    {
      name: "trg_guard_organizer_member_governance",
      type: 31,
      enabled: "origin",
      function: "guard_organizer_member_governance",
      md5: "59526e1e7353e7ba53d698889f811da0",
    },
    {
      name: "trg_organizer_members_updated_at",
      type: 19,
      enabled: "origin",
      function: "set_updated_at",
      md5: "42a4d011b7ede419d85ec8d8fa0b14b3",
    },
    {
      name: "trg_sync_organizer_member_user_role",
      type: 29,
      enabled: "origin",
      function: "sync_organizer_member_user_role",
      md5: "158df34eab77fb74def3c1195d0d52ce",
    },
  ]);
});

test("the four DELETE triggers and their exact functions are pinned", () => {
  const deletes = snapshot.triggers
    .filter((trigger) => trigger.fires_on_delete)
    .map((trigger) => ({
      table: trigger.table_name,
      name: trigger.trigger_name,
      function: trigger.function_name,
      md5: trigger.function_definition_md5,
      type: trigger.trigger_type,
    }))
    .sort((a, b) => a.table.localeCompare(b.table) || a.name.localeCompare(b.name));

  assert.deepEqual(deletes, [
    {
      table: "organizer_members",
      name: "trg_guard_organizer_member_governance",
      function: "guard_organizer_member_governance",
      md5: "59526e1e7353e7ba53d698889f811da0",
      type: 31,
    },
    {
      table: "organizer_members",
      name: "trg_sync_organizer_member_user_role",
      function: "sync_organizer_member_user_role",
      md5: "158df34eab77fb74def3c1195d0d52ce",
      type: 29,
    },
    {
      table: "question_options",
      name: "protect_question_options_during_linear_exam",
      function: "prevent_option_mutation_during_exam",
      md5: "4e6d1a46cd4e6df0de7b331951261799",
      type: 31,
    },
    {
      table: "questions",
      name: "protect_question_during_linear_exam",
      function: "prevent_question_mutation_during_exam",
      md5: "966a2a4887406d3da30d6c3100bcce78",
      type: 27,
    },
  ]);
});

test("organizer membership role-sync and active-exam guards remain part of zero-start reset ordering", () => {
  const byName = new Map(snapshot.triggers.map((trigger) => [trigger.trigger_name, trigger]));
  const governance = byName.get("trg_guard_organizer_member_governance");
  const roleSync = byName.get("trg_sync_organizer_member_user_role");
  const optionGuard = byName.get("protect_question_options_during_linear_exam");
  const questionGuard = byName.get("protect_question_during_linear_exam");

  assert.match(governance.trigger_definition, /BEFORE INSERT OR DELETE OR UPDATE ON organizer_members/);
  assert.match(roleSync.trigger_definition, /AFTER INSERT OR DELETE OR UPDATE ON organizer_members/);
  assert.match(optionGuard.trigger_definition, /BEFORE INSERT OR DELETE OR UPDATE ON question_options/);
  assert.match(questionGuard.trigger_definition, /BEFORE DELETE OR UPDATE ON questions/);
});

test("zero-start table order overlays the live organizer role-sync and exam guards", () => {
  const outsideHeading = zeroStartPlan.indexOf("### 3.3 Hold for classification");
  const outsideTable = zeroStartPlan.indexOf("| Table | Initial disposition | Evidence / guardrail |", outsideHeading);
  const outsideEnd = zeroStartPlan.indexOf("\n\nThe live `public.home_slides` table", outsideTable);
  assert.ok(outsideHeading >= 0 && outsideTable > outsideHeading && outsideEnd > outsideTable);
  const outsideRows = zeroStartPlan.slice(outsideTable, outsideEnd)
    .split("\n").filter((line) => /^\| `(?:public|private)\./.test(line));
  assert.equal(outsideRows.length, 23, "all and only the 23 tables outside the Auth-linked closure must be dispositioned");
  assert.ok(!outsideRows.some((line) => line.includes("public.home_slides")));
  assert.match(zeroStartPlan, /public.home_slides.*auth\.users/);
  const orderStart = zeroStartPlan.indexOf("public.xp_ledger");
  const orderEnd = zeroStartPlan.indexOf("\n\x60\x60\x60", orderStart);
  assert.ok(orderStart >= 0 && orderEnd > orderStart, "the pinned child-first table order must exist");
  const order = zeroStartPlan.slice(orderStart, orderEnd).split("\n").map((line) => line.trim()).filter(Boolean);
  assert.equal(order.length, 102, "all tables in the Auth-linked dependency closure must be listed once");
  const index = (table) => order.indexOf(table);
  for (const table of [
    "public.organizer_members", "public.user_roles", "public.profiles",
    "public.attempts", "public.exam_attempt_questions", "public.question_options",
    "public.questions", "public.comment_likes", "public.comment_reports", "public.comments",
  ]) {
    assert.notEqual(index(table), -1, table + " must be in the child-first plan");
  }
  assert.ok(index("public.profiles") < index("public.organizer_members"));
  assert.ok(index("public.organizer_members") < index("public.user_roles"));
  assert.ok(index("public.exam_attempt_questions") < index("public.attempts"));
  assert.ok(index("public.attempts") < index("public.question_options"));
  assert.ok(index("public.question_options") < index("public.questions"));
  assert.ok(index("public.comment_likes") < index("public.comments"));
  assert.ok(index("public.comment_reports") < index("public.comments"));
  assert.match(zeroStartPlan, /(?:one|1) owner-membership row/i);
  assert.match(zeroStartPlan, /owner identity alone does not bypass this guard/i);
  assert.match(organizerMembershipResetDraft, /auth\.uid\(\) equal to the owner UUID does NOT bypass that DELETE branch/);
  assert.match(zeroStartPlan, /active non-preview attempts and 2 exam-question link rows/);
});

test("organizer membership reset draft disables only the pinned guard and restores it before commit", () => {
  const sql = organizerMembershipResetDraft;
  const disable = sql.indexOf("DISABLE TRIGGER trg_guard_organizer_member_governance");
  const deletion = sql.indexOf("DELETE FROM public.organizer_members;");
  const enable = sql.indexOf("ENABLE TRIGGER trg_guard_organizer_member_governance");
  const commit = sql.lastIndexOf("COMMIT;");

  assert.ok(sql.trimStart().startsWith("-- DRAFT ONLY"));
  assert.ok(sql.includes("BEGIN;") && commit > 0);
  assert.ok(disable > 0 && deletion > disable && enable > deletion && commit > enable);
  assert.equal((sql.match(/DISABLE TRIGGER/g) || []).length, 1);
  assert.equal((sql.match(/ENABLE TRIGGER/g) || []).length, 1);
  assert.match(sql, /LOCK TABLE public\.organizer_members, public\.profiles, public\.user_roles\s+IN ACCESS EXCLUSIVE MODE/);
  assert.match(sql, /current_user <> 'postgres'/);
  assert.match(sql, /v_row_count <> 2 OR v_owner_count <> 1/);
  assert.match(sql, /v_organizer_profile_count <> 0/);
  assert.match(sql, /v_trigger_count <> 3/);
  assert.match(sql, /v_guard_type IS DISTINCT FROM 31/);
  assert.match(sql, /v_sync_type IS DISTINCT FROM 29/);
  assert.match(sql, /v_updated_at_type IS DISTINCT FROM 19/);
  assert.ok(sql.includes("v_updated_at_function IS DISTINCT FROM 'public.set_updated_at()'::regprocedure"));
  assert.match(sql, /v_updated_at_hash IS DISTINCT FROM '42a4d011b7ede419d85ec8d8fa0b14b3'/);
  assert.match(sql, /ORGANIZER_ZERO_START_UPDATED_AT_TRIGGER_CHANGED/);
  assert.match(sql, /v_guard_function IS DISTINCT FROM 'private\.guard_organizer_member_governance\(\)'::regprocedure/);
  assert.match(sql, /v_sync_function IS DISTINCT FROM 'private\.sync_organizer_member_user_role\(\)'::regprocedure/);
  assert.match(sql, /v_guard_hash IS DISTINCT FROM '59526e1e7353e7ba53d698889f811da0'/);
  assert.match(sql, /v_sync_hash IS DISTINCT FROM '158df34eab77fb74def3c1195d0d52ce'/);
  assert.match(sql, /IF v_guard_enabled IS DISTINCT FROM 'O'/);
  assert.match(sql, /IF v_sync_enabled IS DISTINCT FROM 'O'/);
  assert.doesNotMatch(sql, /DELETE\s+FROM\s+auth\./i);
  assert.doesNotMatch(sql, /TRUNCATE|DROP SCHEMA|session_replication_role/i);
  assert.ok(sql.indexOf("DISABLE TRIGGER trg_guard_organizer_member_governance") <
    sql.indexOf("DELETE FROM public.organizer_members;"));
  assert.ok(sql.indexOf("DELETE FROM public.organizer_members;") <
    sql.indexOf("ENABLE TRIGGER trg_guard_organizer_member_governance"));
});




test("pre-Stage-3 disposable rehearsal uses synthetic legacy Auth rows and removes them afterwards", () => {
  assert.ok(organizerResetFixtureSql.startsWith("\\set ON_ERROR_STOP on"));
  assert.ok(organizerResetFixtureSql.includes("INSERT INTO auth.users"));
  assert.ok(organizerResetFixtureSql.includes("INSERT INTO auth.identities"));
  assert.ok(organizerResetFixtureSql.includes("on_auth_user_created"));
  assert.ok(organizerResetFixtureSql.includes("stage7-reset-owner@example.test"));
  assert.ok(organizerResetFixtureSql.includes("stage7-reset-member@example.test"));
  assert.ok(organizerResetFixtureSql.includes("'00000000-0000-4000-8000-00000000a701'::uuid"));
  assert.ok(organizerResetFixtureSql.includes("'00000000-0000-4000-8000-00000000a702'::uuid"));
  assert.match(organizerResetFixtureSql, /STAGE7_DISPOSABLE_AUTH_USERS_NOT_EMPTY/);
  assert.match(organizerResetFixtureSql, /STAGE7_DISPOSABLE_ORGANIZER_MEMBERS_NOT_EMPTY/);
  assert.match(organizerResetFixtureSql, /OWNER_MEMBERSHIP_PROTECTED/);
  assert.match(organizerResetFixtureSql, /STAGE7_OWNER_DELETE_GUARD_DID_NOT_BLOCK/);
  assert.match(organizerResetFixtureSql, /COMMIT;/);
  assert.ok(!organizerResetFixtureSql.includes("private.app_users"));
  assert.ok(!organizerResetFixtureSql.includes("better_auth_provision_user"));
  assert.ok(!organizerResetFixtureSql.includes("SET LOCAL ROLE service_role"));

  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_AUTH_FIXTURE_USERS_MISSING/);
  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_MEMBERSHIPS_REMAIN/);
  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_ORGANIZER_ROLE_STILL_ACTIVE/);
  assert.match(organizerResetPostflightSql, /v_count <> 3/);
  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_GOVERNANCE_TRIGGER_NOT_RESTORED/);
  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_ROLE_SYNC_TRIGGER_CHANGED/);
  assert.match(organizerResetPostflightSql, /STAGE7_DISPOSABLE_UPDATED_AT_TRIGGER_CHANGED/);

  assert.ok(organizerResetCleanupSql.startsWith("\\set ON_ERROR_STOP on"));
  assert.ok(organizerResetCleanupSql.includes("DELETE FROM public.organizers"));
  assert.ok(organizerResetCleanupSql.includes("DELETE FROM auth.users"));
  assert.match(organizerResetCleanupSql, /STAGE7_DISPOSABLE_CLEANUP_IDENTITIES_REMAIN/);
  assert.match(organizerResetCleanupSql, /STAGE7_DISPOSABLE_CLEANUP_PROFILES_REMAIN/);
  assert.match(organizerResetCleanupSql, /STAGE7_DISPOSABLE_CLEANUP_ROLES_REMAIN/);
  assert.match(organizerResetCleanupSql, /STAGE7_DISPOSABLE_CLEANUP_SETTINGS_REMAIN/);

  assert.ok(baselineWorkflow.includes("stage7-organizer-membership-reset-fixture.sql"));
  assert.ok(baselineWorkflow.includes("AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql"));
  assert.ok(baselineWorkflow.includes("stage7-organizer-membership-reset-postflight.sql"));
  assert.ok(baselineWorkflow.includes("stage7-organizer-membership-reset-cleanup.sql"));
  assert.ok(
    baselineWorkflow.indexOf("Run Stage 7 organizer membership runtime rehearsal on the pre-Stage-3 disposable schema") <
    baselineWorkflow.indexOf("Apply Better Auth Stage 3 identity-root draft to disposable restore only"),
    "the legacy Auth user fixture/reset/cleanup must run before the Stage 3 identity-root migration",
  );
  assert.ok(
    baselineWorkflow.indexOf("Run Stage 7 organizer membership runtime rehearsal on the pre-Stage-3 disposable schema") <
    baselineWorkflow.indexOf("Stop disposable local Supabase"),
    "the synthetic runtime rehearsal must execute before the disposable project is stopped",
  );
});



test("zero-start row inventory covers the 102-table Auth closure and 23 outside tables exactly once", () => {
  const newline = String.fromCharCode(10);
  const doubleNewline = newline + newline;
  const closureStart = zeroStartPlan.indexOf("public.xp_ledger");
  const closureEnd = zeroStartPlan.indexOf(newline + "```", closureStart);
  assert.ok(closureStart >= 0 && closureEnd > closureStart);
  const closure = zeroStartPlan.slice(closureStart, closureEnd)
    .split(newline).map((line) => line.trim()).filter(Boolean);

  const outsideHeading = zeroStartPlan.indexOf("### 3.3 Hold for classification");
  const outsideTable = zeroStartPlan.indexOf("| Table | Initial disposition | Evidence / guardrail |", outsideHeading);
  const outsideEnd = zeroStartPlan.indexOf(doubleNewline + "The live `public.home_slides` table", outsideTable);
  assert.ok(outsideHeading >= 0 && outsideTable > outsideHeading && outsideEnd > outsideTable);
  const tableFromRow = (line) => {
    if (!line.startsWith("| `")) return null;
    const end = line.indexOf("`", 3);
    return end > 3 ? line.slice(3, end) : null;
  };
  const tableRows = (section) => section.split(newline)
    .filter((line) => line.startsWith("| `public.") || line.startsWith("| `private."))
    .map(tableFromRow);
  const outside = tableRows(zeroStartPlan.slice(outsideTable, outsideEnd));
  assert.ok(outside.every(Boolean), "every outside-closure disposition row must name one schema-qualified table");

  const noFkHeading = zeroStartPlan.indexOf("### 3.2G Tables without application-to-application FK edges");
  const noFkTable = zeroStartPlan.indexOf("| Table | Initial classification for the Better Auth reset |", noFkHeading);
  const noFkEnd = zeroStartPlan.indexOf(doubleNewline + "This is a conservative source/usage classification", noFkTable);
  assert.ok(noFkHeading >= 0 && noFkTable > noFkHeading && noFkEnd > noFkTable);
  const noFk = tableRows(zeroStartPlan.slice(noFkTable, noFkEnd));
  assert.ok(noFk.every(Boolean), "every no-application-FK row must name one schema-qualified table");

  assert.equal(closure.length, 102);
  assert.equal(new Set(closure).size, 102, "the child-first closure must not contain duplicate tables");
  assert.ok(closure.every((table) => table.startsWith("public.") || table.startsWith("private.")));
  assert.equal(outside.length, 23);
  assert.equal(new Set(outside).size, 23, "the outside-closure list must not contain duplicate tables");
  assert.equal(noFk.length, 28);
  assert.equal(new Set(noFk).size, 28, "the no-application-FK inventory must not contain duplicate tables");

  const closureSet = new Set(closure);
  const outsideSet = new Set(outside);
  assert.ok(outside.every((table) => !closureSet.has(table)), "outside-closure tables must not overlap the 102-table Auth closure");
  const fullInventory = new Set([...closure, ...outside]);
  assert.equal(fullInventory.size, 125, "the closure plus outside-closure list must cover 125 unique application tables");
  for (const table of noFk) {
    assert.ok(fullInventory.has(table), table + " must be represented in the 125-table inventory");
  }

  assert.ok(noFk.includes("public.user_roles"), "the no-app-FK subset must retain Auth-linked user_roles in the inventory");
  assert.ok(noFk.includes("public.user_settings"), "the no-app-FK subset must retain Auth-linked user_settings in the inventory");
  assert.ok(outsideSet.has("public.roles"), "the legacy roles lookup must stay visible in the outside-closure review");
  assert.ok(closureSet.has("public.home_slides"), "home_slides remains in the Auth closure because of its created_by Auth FK");
  assert.ok(!outsideSet.has("public.home_slides"));
});


test("live application FK graph validates the exact child-first zero-start order", () => {
  assert.equal(appForeignKeySnapshot.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(appForeignKeySnapshot.snapshot_date, "2026-12-07");
  assert.equal(appForeignKeySnapshot.application_fk_count, 147);
  assert.equal(appForeignKeySnapshot.foreign_keys.length, 147);

  const newline = String.fromCharCode(10);
  const closureStart = zeroStartPlan.indexOf("public.xp_ledger");
  const closureEnd = zeroStartPlan.indexOf(newline + "```", closureStart);
  assert.ok(closureStart >= 0 && closureEnd > closureStart);
  const order = zeroStartPlan.slice(closureStart, closureEnd)
    .split(newline).map((line) => line.trim()).filter(Boolean);
  assert.equal(order.length, 102);
  assert.equal(new Set(order).size, 102);
  const position = new Map(order.map((table, index) => [table, index]));

  const edges = appForeignKeySnapshot.foreign_keys;
  const qualified = (schema, table) => schema + "." + table;
  assert.ok(edges.every((edge) =>
    ["public", "private"].includes(edge.source_schema) &&
    ["public", "private"].includes(edge.target_schema) &&
    Array.isArray(edge.source_columns) && edge.source_columns.length > 0 &&
    Array.isArray(edge.target_columns) && edge.target_columns.length > 0
  ));

  const sourceIn = (edge) => position.has(qualified(edge.source_schema, edge.source_table));
  const targetIn = (edge) => position.has(qualified(edge.target_schema, edge.target_table));
  const inside = edges.filter((edge) => sourceIn(edge) && targetIn(edge));
  const closureToOutside = edges.filter((edge) => sourceIn(edge) && !targetIn(edge));
  const outsideToClosure = edges.filter((edge) => !sourceIn(edge) && targetIn(edge));
  const outsideToOutside = edges.filter((edge) => !sourceIn(edge) && !targetIn(edge));

  assert.equal(inside.length, 130);
  assert.equal(closureToOutside.length, 15);
  assert.equal(outsideToClosure.length, 0);
  assert.equal(outsideToOutside.length, 2);
  assert.equal(inside.length + closureToOutside.length + outsideToClosure.length + outsideToOutside.length, 147);

  const selfReferences = inside.filter((edge) => edge.self_reference);
  assert.equal(selfReferences.length, 1);
  assert.deepEqual(selfReferences.map((edge) => ({
    table: qualified(edge.source_schema, edge.source_table),
    name: edge.name,
    on_delete: edge.on_delete,
  })), [{
    table: "public.comments",
    name: "comments_parent_id_fkey",
    on_delete: "CASCADE",
  }]);

  const orderViolations = inside.filter((edge) => {
    const source = qualified(edge.source_schema, edge.source_table);
    const target = qualified(edge.target_schema, edge.target_table);
    return source !== target && position.get(source) > position.get(target);
  });
  assert.deepEqual(orderViolations, [], "every non-self FK child must appear before its parent in the 102-table order");

  const unvalidated = edges.filter((edge) => edge.validated === false)
    .map((edge) => ({
      source: qualified(edge.source_schema, edge.source_table),
      target: qualified(edge.target_schema, edge.target_table),
      name: edge.name,
      on_delete: edge.on_delete,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(unvalidated, [
    {
      source: "public.attempts",
      target: "public.profiles",
      name: "attempts_participant_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.awards",
      target: "public.profiles",
      name: "awards_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.certificates",
      target: "public.profiles",
      name: "certificates_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.registrations",
      target: "public.profiles",
      name: "registrations_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
  ]);
});


test("125-table disposition manifest is complete, owner-gated and non-executable", () => {
  const manifest = zeroStartDispositionDraft;
  assert.equal(manifest.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(manifest.status, "DRAFT_OWNER_REVIEW_REQUIRED");
  assert.equal(manifest.table_count, 125);
  assert.equal(manifest.groups.auth_linked_closure, 102);
  assert.equal(manifest.groups.outside_auth_closure, 23);
  assert.equal(manifest.sql_generation_allowed, false);
  assert.equal(manifest.production_execution_allowed, false);
  assert.equal(manifest.requires_explicit_owner_approval_for_every_row_action, true);
  assert.equal(manifest.row_level_manifest_complete, false);
  assert.ok(!Object.hasOwn(manifest, "sql"));
  assert.ok(!Object.hasOwn(manifest, "statements"));

  const entries = manifest.entries;
  assert.equal(entries.length, 125);
  assert.equal(new Set(entries.map((entry) => entry.table)).size, 125);
  assert.ok(entries.every((entry) =>
    entry.owner_approval_required === true &&
    entry.execution_allowed === false &&
    typeof entry.disposition === "string" &&
    typeof entry.action === "string"
  ));

  const closure = entries.filter((entry) => entry.dependency_group === "auth_linked_closure_102")
    .sort((a, b) => a.child_first_order - b.child_first_order);
  const outside = entries.filter((entry) => entry.dependency_group === "outside_auth_closure_23");
  assert.equal(closure.length, 102);
  assert.equal(outside.length, 23);
  assert.deepEqual(closure.map((entry) => entry.child_first_order), Array.from({ length: 102 }, (_, i) => i + 1));
  assert.ok(outside.every((entry) => entry.child_first_order === null));

  const byTable = new Map(entries.map((entry) => [entry.table, entry]));
  const protectedTables = entries.filter((entry) => entry.disposition === "protected_no_touch")
    .map((entry) => entry.table).sort();
  assert.deepEqual(protectedTables, [
    "public.ad_banner_settings",
    "public.organizer_payment_field_settings",
    "public.organizer_payment_methods",
    "public.payment_gateway_configs",
    "public.payment_gateway_state",
  ]);
  for (const entry of entries.filter((item) => item.disposition.startsWith("hold_") || item.disposition === "protected_no_touch")) {
    assert.match(entry.action, /^no_change/, entry.table + " must remain actionless while HOLD/PROTECTED");
  }

  const clearCandidates = entries.filter((entry) => entry.disposition.startsWith("clear_"));
  assert.ok(clearCandidates.length > 0);
  assert.ok(clearCandidates.every((entry) =>
    entry.action.includes("candidate") || entry.action.includes("approval")
  ), "clear entries must remain candidate-only and require exact approval");
  assert.ok(clearCandidates.every((entry) => !Object.hasOwn(entry, "sql")));

  const badges = byTable.get("public.badges");
  assert.equal(badges.disposition, "recreate_source_seed");
  assert.equal(badges.source, "supabase/migrations/20260908_badge_management.sql");
  assert.deepEqual(badges.row_selector.code_in, [
    "COMPETITION_MASTER", "SEVEN_DAY_STREAK", "PREMIUM_MEMBER",
    "CERTIFIED_STUDENT", "COMMUNITY_CONTRIBUTOR", "EVENT_SPECIAL",
  ]);

  const daily = byTable.get("public.daily_checkin_settings");
  assert.equal(daily.row_selector.id, true);
  assert.equal(daily.action, "reseed_exact_source_defaults_after_approval");
  const referral = byTable.get("private.referral_program_settings");
  assert.equal(referral.row_selector.id, true);
  assert.equal(referral.action, "reseed_exact_source_defaults_after_approval");

  const notification = byTable.get("public.notification_settings");
  assert.equal(notification.disposition, "recreate_schema_defaults_after_seed_is_added");
  assert.ok(notification.action.includes("after_source_seed"));
  const entitlements = byTable.get("public.plan_entitlements");
  assert.equal(entitlements.disposition, "partial_source_seed_other_rows_hold");
  assert.ok(entitlements.reason.includes("Other 29 rows remain HOLD"));

  const organizerMembers = byTable.get("public.organizer_members");
  assert.equal(organizerMembers.disposition, "clear_after_owner_guard_reset_rehearsal_candidate");
  assert.ok(organizerMembers.source.endsWith("AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql"));
  assert.ok(organizerMembers.preconditions.some((item) => item.includes("exact-operation approval")));
  assert.ok(byTable.get("public.profiles").preconditions.some((item) => item.includes("69 live auth.users FK")));
  assert.ok(byTable.get("public.questions").preconditions.some((item) => item.includes("active/non-preview exam attempts")));
  assert.ok(byTable.get("public.comments").preconditions.some((item) => item.includes("set-based delete unit")));

  for (const table of ["public.audit_logs", "public.system_error_events", "public.currency_adjustment_logs", "public.badge_audit_logs"]) {
    assert.ok(byTable.get(table).disposition.includes("retention_review") || byTable.get(table).disposition.includes("audit_retention"));
  }
  assert.equal(byTable.get("public.daily_checkin_overrides").disposition, "hold_exact_override_classification");
});


test("owner zero-start decisions are recorded without authorizing row actions", () => {
  const record = ownerZeroStartDecisions;
  assert.equal(record.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(record.decision_date, "2026-12-09");
  assert.equal(record.status, "OWNER_DECISIONS_RECORDED_NON_EXECUTABLE");
  assert.equal(record.guardrails.production_execution_allowed, false);
  assert.equal(record.guardrails.sql_generated, false);
  assert.equal(record.guardrails.selector_execution_allowed, false);
  assert.equal(record.guardrails.backup_or_restore_required, false);

  const manifest = new Map(zeroStartDispositionDraft.entries.map(entry => [entry.table, entry]));
  const overlay = new Map(zeroStartImpactOverlay.tables.map(entry => [entry.table, entry]));
  for (const group of ["audit", "configuration_and_seed", "catalog_and_content"]) {
    for (const [table, decision] of Object.entries(record[group].tables)) {
      assert.equal(decision.execution_allowed, false, table);
      assert.equal(manifest.get(table)?.owner_decision.decision, decision.decision, table);
      assert.equal(overlay.get(table)?.owner_decision.decision, decision.decision, table);
      assert.equal(manifest.get(table).execution_allowed, false, table);
      assert.equal(manifest.get(table).owner_approval_required, true, table);
    }
  }

  assert.equal(record.audit.owner_choice, "clear");
  assert.deepEqual(Object.keys(record.audit.tables).sort(), [
    "public.badge_audit_logs", "public.currency_adjustment_logs", "public.system_error_events",
  ]);
  assert.equal(record.audit.tables["public.currency_adjustment_logs"].decision,
    "CLEAR_LEGACY_DEMO_TEST_ROWS_AFTER_RETENTION_PREFLIGHT");
  assert.ok(record.audit.exclusions.includes("public.audit_logs was not included in this owner selection and remains under its existing retention-review classification."));

  const entitlements = record.configuration_and_seed.tables["public.plan_entitlements"];
  assert.equal(entitlements.approved_source_keys.length, 3);
  assert.equal(entitlements.remaining_rows.includes("other 29"), true);
  assert.equal(record.configuration_and_seed.tables["public.badges"].approved_source_codes.length, 6);
  assert.deepEqual(record.configuration_and_seed.tables["private.referral_program_settings"].approved_defaults,
    { is_active: true, base_reward_amount: 5, updated_by: null });

  for (const table of ["public.schools", "public.academic_seasons", "public.commerce_products", "public.daily_tasks"]) {
    assert.equal(record.catalog_and_content.tables[table].decision,
      table === "public.academic_seasons" ? "RECREATE_NEW_SITE_SEASON_FROM_SCRATCH" :
      table === "public.commerce_products" ? "RECREATE_NEW_SITE_PRODUCT_CATALOG_FROM_SCRATCH" :
      table === "public.daily_tasks" ? "RECREATE_NEW_SITE_TASK_CATALOG_FROM_SCRATCH" :
      "RECREATE_NEW_SITE_REFERENCE_CATALOG_FROM_SCRATCH");
    assert.equal(record.catalog_and_content.tables[table].execution_allowed, false);
  }
});

test("protected baseline live-FK drift verifier accepts the post-Stage-3 graph and rejects drift", () => {
  const verified = verifyLiveCatalog(
    postStage3AppForeignKeySnapshot,
    appForeignKeySnapshot,
    zeroStartPlan,
    authUsersForeignKeySnapshot,
  );
  assert.equal(verified.edge_count, 216);
  assert.equal(verified.table_count, 102);
  assert.equal(verified.inside_closure, 130);
  assert.equal(verified.closure_to_outside, 84);
  assert.equal(verified.order_violations.length, 0);
  assert.equal(verified.unvalidated.length, 4);

  const changed = structuredClone(postStage3AppForeignKeySnapshot);
  changed.foreign_keys[0].on_delete =
    changed.foreign_keys[0].on_delete === "CASCADE" ? "NO ACTION" : "CASCADE";
  assert.throws(
    () => verifyLiveCatalog(changed, appForeignKeySnapshot, zeroStartPlan, authUsersForeignKeySnapshot),
    /LIVE_APPLICATION_FK_METADATA_DRIFT/,
  );

  const orderStart = zeroStartPlan.indexOf("public.xp_ledger");
  const newline = String.fromCharCode(10);
  const orderEnd = zeroStartPlan.indexOf(newline + "```", orderStart);
  const order = zeroStartPlan.slice(orderStart, orderEnd)
    .split(newline).map((line) => line.trim()).filter(Boolean);
  const positions = new Map(order.map((table, index) => [table, index]));
  const edge = appForeignKeySnapshot.foreign_keys.find((item) => {
    const source = item.source_schema + "." + item.source_table;
    const target = item.target_schema + "." + item.target_table;
    return source !== target && positions.has(source) && positions.has(target);
  });
  assert.ok(edge, "at least one FK edge must lie inside the child-first closure");
  const source = edge.source_schema + "." + edge.source_table;
  const target = edge.target_schema + "." + edge.target_table;
  const sourceIndex = positions.get(source);
  const targetIndex = positions.get(target);
  assert.ok(sourceIndex < targetIndex);
  [order[sourceIndex], order[targetIndex]] = [order[targetIndex], order[sourceIndex]];
  assert.ok(summarizeForeignKeyGraph(appForeignKeySnapshot.foreign_keys, order)
    .order_violations.length > 0);
});


test("zero-start impact overlay matches all 125 tables, 147 FK edges and 63 trigger definitions", () => {
  const overlay = zeroStartImpactOverlay;
  assert.equal(overlay.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(overlay.status, "DRAFT_METADATA_ONLY_OWNER_REVIEW_REQUIRED");
  assert.equal(overlay.counts.table_count, 125);
  assert.equal(overlay.counts.auth_linked_closure, 102);
  assert.equal(overlay.counts.outside_auth_closure, 23);
  assert.equal(overlay.counts.foreign_key_edge_count, 147);
  assert.deepEqual(overlay.counts.on_delete_actions, {
    CASCADE: 82, "SET NULL": 44, RESTRICT: 17, "NO ACTION": 4,
  });
  assert.equal(overlay.counts.trigger_count, 63);
  assert.equal(overlay.counts.tables_with_triggers, 36);
  assert.equal(overlay.counts.delete_trigger_count, 4);
  assert.equal(overlay.counts.tables_with_delete_triggers, 3);
  assert.equal(overlay.guardrails.row_data_exported, false);
  assert.equal(overlay.guardrails.row_counts_captured, false);
  assert.equal(overlay.guardrails.exact_row_selectors_complete, false);
  assert.equal(overlay.guardrails.sql_generation_allowed, false);
  assert.equal(overlay.guardrails.production_execution_allowed, false);
  assert.equal(overlay.guardrails.explicit_owner_approval_required_for_each_row_action, true);
  assert.equal(overlay.guardrails.zero_start_is_not_authorized, true);
  assert.match(zeroStartPlan, /### 3\.2J Live FK and DELETE-trigger impact overlay — 7 December 2026/);
  assert.match(zeroStartPlan, /### 3\.2K Latest post-merge schema-only baseline — 7 December 2026/);
  assert.match(zeroStartPlan, /run #47777886254[\s\S]*?91\/91 steps successfully/);
  assert.match(zeroStartPlan, /AUTH-STAGE-7-ZERO-START-IMPACT-OVERLAY-DRAFT\.json/);
  assert.match(zeroStartPlan, /public\.organizers.*organizer_members/s);
  assert.match(zeroStartPlan, /public\.competitions.*question_options/s);
  assert.match(zeroStartPlan, /public\.question_banks.*question_options/s);
  assert.match(zeroStartPlan, /SQL generation and Production execution remain disabled/);

  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const overlayByTable = new Map(overlay.tables.map((entry) => [entry.table, entry]));
  assert.equal(overlay.tables.length, 125);
  assert.equal(overlayByTable.size, 125);
  assert.deepEqual([...overlayByTable.keys()].sort(), [...manifestByTable.keys()].sort());

  const q = (schema, table) => schema + "." + table;
  const edgeSnapshot = appForeignKeySnapshot.foreign_keys;
  const cascadeAdjacency = new Map();
  for (const edge of edgeSnapshot.filter((item) => item.on_delete === "CASCADE" &&
    q(item.source_schema, item.source_table) !== q(item.target_schema, item.target_table))) {
    const parent = q(edge.target_schema, edge.target_table);
    if (!cascadeAdjacency.has(parent)) cascadeAdjacency.set(parent, []);
    cascadeAdjacency.get(parent).push(edge);
  }
  const deleteTriggersByTable = new Map();
  for (const trigger of snapshot.triggers.filter((item) => item.fires_on_delete)) {
    const table = q(trigger.schema_name, trigger.table_name);
    if (!deleteTriggersByTable.has(table)) deleteTriggersByTable.set(table, []);
    deleteTriggersByTable.get(table).push(trigger.trigger_name);
  }
  const cascadeGuardPaths = (root) => {
    const paths = [];
    const queue = [{ table: root, path: [], seen: new Set([root]) }];
    while (queue.length) {
      const current = queue.shift();
      for (const edge of cascadeAdjacency.get(current.table) || []) {
        const child = q(edge.source_schema, edge.source_table);
        if (current.seen.has(child)) continue;
        const path = [...current.path, edge.name];
        if (deleteTriggersByTable.has(child)) {
          paths.push({ guarded_table: child, constraint_path: path,
            delete_triggers: [...deleteTriggersByTable.get(child)].sort() });
        }
        const seen = new Set(current.seen);
        seen.add(child);
        queue.push({ table: child, path, seen });
      }
    }
    return paths.sort((a, b) => a.guarded_table.localeCompare(b.guarded_table) ||
      a.constraint_path.join("/").localeCompare(b.constraint_path.join("/")));
  };
  const normalizeEdge = (edge, parentEffect) => ({
    constraint: edge.name,
    related_table: parentEffect ? q(edge.source_schema, edge.source_table) : q(edge.target_schema, edge.target_table),
    on_delete: edge.on_delete,
    on_update: edge.on_update,
    validated: edge.validated,
    deferrable: edge.deferrable,
    initially_deferred: edge.initially_deferred,
    match_type: edge.match_type,
    source_columns: edge.source_columns,
    target_columns: edge.target_columns,
    self_reference: edge.self_reference,
  });
  const normalizeTrigger = (trigger) => ({
    name: trigger.trigger_name,
    trigger_type: trigger.trigger_type,
    enabled_mode: trigger.enabled_mode,
    fires_on_delete: trigger.fires_on_delete,
    function_schema: trigger.function_schema,
    function_name: trigger.function_name,
    function_language: trigger.function_language,
    function_security_definer: trigger.function_security_definer,
    function_definition_md5: trigger.function_definition_md5,
    trigger_definition: trigger.trigger_definition,
  });

  for (const [table, manifestEntry] of manifestByTable) {
    const actual = overlayByTable.get(table);
    assert.equal(actual.dependency_group, manifestEntry.dependency_group, table);
    assert.equal(actual.child_first_order, manifestEntry.child_first_order, table);
    assert.equal(actual.disposition, manifestEntry.disposition, table);
    assert.equal(actual.readiness.exact_row_selector_complete, false, table);
    assert.equal(actual.readiness.execution_window_count_captured, false, table);
    assert.equal(actual.readiness.owner_approval_required, true, table);
    assert.equal(actual.readiness.production_execution_allowed, false, table);

    const expectedTriggers = snapshot.triggers.filter((item) => q(item.schema_name, item.table_name) === table)
      .map(normalizeTrigger).sort((a, b) => a.name.localeCompare(b.name));
    assert.deepEqual(actual.relation_triggers, expectedTriggers, table + " trigger catalog drift");
    assert.deepEqual(actual.delete_triggers, expectedTriggers.filter((item) => item.fires_on_delete), table + " DELETE trigger set");

    const expectedParentEffects = edgeSnapshot.filter((item) => q(item.target_schema, item.target_table) === table)
      .map((item) => normalizeEdge(item, true)).sort((a, b) => a.constraint.localeCompare(b.constraint));
    assert.deepEqual(actual.parent_delete_effects, expectedParentEffects, table + " incoming FK delete effects");
    const expectedChildRefs = edgeSnapshot.filter((item) => q(item.source_schema, item.source_table) === table)
      .map((item) => normalizeEdge(item, false)).sort((a, b) => a.constraint.localeCompare(b.constraint));
    assert.deepEqual(actual.child_fk_dependencies, expectedChildRefs, table + " outgoing FK dependencies");
    assert.deepEqual(actual.cascaded_delete_guard_paths, cascadeGuardPaths(table), table + " transitive CASCADE/DELETE trigger paths");
  }

  assert.equal(overlayByTable.get("public.organizers").cascaded_delete_guard_paths.some((path) =>
    path.guarded_table === "public.organizer_members" && path.delete_triggers.includes("trg_guard_organizer_member_governance")
  ), true, "deleting an organizer can cascade into its guarded memberships");
  assert.equal(overlayByTable.get("public.competitions").cascaded_delete_guard_paths.some((path) =>
    path.guarded_table === "public.questions" || path.guarded_table === "public.question_options"
  ), true, "competition deletion can reach active-exam guarded question rows");
  assert.equal(overlayByTable.get("public.question_banks").cascaded_delete_guard_paths.some((path) =>
    path.guarded_table === "public.questions" || path.guarded_table === "public.question_options"
  ), true, "question-bank deletion can reach active-exam guarded question rows");
});


test("direct Auth row selector draft maps all 69 auth.users FKs across 62 tables without row access", () => {
  const selectors = directAuthRowSelectors;
  assert.match(zeroStartPlan, /### 3\.2L Direct Auth-user row selector templates — 7 December 2026/);
  assert.match(zeroStartPlan, /AUTH-STAGE-7-DIRECT-AUTH-ROW-SELECTORS-DRAFT\.json/);
  assert.match(zeroStartPlan, /row_level_manifest_complete=false/);
  assert.match(zeroStartPlan, /tracked Stage 7 checklist remains \*\*18\/27 \(66\.7%\)\*\*/);
  assert.equal(selectors.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(selectors.status, "DRAFT_DIRECT_AUTH_SELECTOR_METADATA_ONLY");
  assert.equal(selectors.counts.constraint_count, 69);
  assert.equal(selectors.counts.table_count, 62);
  assert.equal(selectors.guardrails.row_values_read, false);
  assert.equal(selectors.guardrails.row_counts_read, false);
  assert.equal(selectors.guardrails.predicate_queries_executed, false);
  assert.equal(selectors.guardrails.delete_sql_generated, false);
  assert.equal(selectors.guardrails.sql_generation_allowed, false);
  assert.equal(selectors.guardrails.selector_execution_allowed, false);
  assert.equal(selectors.guardrails.production_execution_allowed, false);
  assert.equal(selectors.guardrails.zero_start_authorized, false);

  const expectedEdges = authUsersForeignKeySnapshot.foreign_keys;
  assert.equal(expectedEdges.length, 69);
  const q = (schema, table) => schema + "." + table;
  const expectedByTable = new Map();
  for (const edge of expectedEdges) {
    assert.equal(edge.target_schema, "auth");
    assert.equal(edge.target_table, "users");
    assert.deepEqual(edge.target_columns, ["id"]);
    const table = q(edge.source_schema, edge.source_table);
    if (!expectedByTable.has(table)) expectedByTable.set(table, []);
    expectedByTable.get(table).push({
      constraint: edge.name,
      source_columns: edge.source_columns,
      target_columns: edge.target_columns,
      on_delete: edge.on_delete,
      on_update: edge.on_update,
      validated: edge.validated,
      deferrable: edge.deferrable,
      initially_deferred: edge.initially_deferred,
      match_type: edge.match_type,
    });
  }

  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const overlayByTable = new Map(zeroStartImpactOverlay.tables.map((entry) => [entry.table, entry]));
  const actualByTable = new Map(selectors.tables.map((entry) => [entry.table, entry]));
  assert.equal(actualByTable.size, 62);
  assert.deepEqual([...actualByTable.keys()].sort(), [...expectedByTable.keys()].sort());

  const expectedStatus = (entry) => {
    if (entry.disposition === "protected_no_touch") return "PROTECTED_NO_TOUCH_NO_ROW_SELECTOR";
    if (entry.disposition.includes("retention_review")) return "RETENTION_REVIEW_REQUIRED";
    if (entry.disposition.startsWith("hold_")) return "HOLD_OWNER_REVIEW_REQUIRED";
    if (entry.disposition.includes("recreate_source_seed") || entry.disposition.includes("source_seed")) return "SOURCE_SEED_RECREATE_REVIEW";
    return "CANDIDATE_DIRECT_AUTH_LINK_ROWS";
  };
  for (const [table, edges] of expectedByTable) {
    const actual = actualByTable.get(table);
    const manifest = manifestByTable.get(table);
    assert.ok(manifest, table + " must exist in the 125-table disposition manifest");
    assert.deepEqual(actual.constraints, edges.sort((a, b) => a.constraint.localeCompare(b.constraint)), table);
    assert.equal(actual.disposition, manifest.disposition, table);
    assert.equal(actual.selection_status, expectedStatus(manifest), table);
    assert.equal(actual.readiness.direct_auth_fk_predicate_derived, true, table);
    assert.equal(actual.readiness.row_values_read, false, table);
    assert.equal(actual.readiness.matching_row_count_captured, false, table);
    assert.equal(actual.readiness.child_dependency_rows_covered, false, table);
    assert.equal(actual.readiness.explicit_owner_approval_required, true, table);
    assert.equal(actual.readiness.selector_execution_allowed, false, table);
    assert.equal(actual.readiness.production_execution_allowed, false, table);

    const cols = [...new Set(edges.flatMap((edge) => edge.source_columns))].sort();
    assert.deepEqual(actual.predicate_columns, cols, table);
    if (manifest.disposition === "protected_no_touch") {
      assert.equal(actual.predicate_template, null, table + " must not expose a row predicate for protected no-touch data");
    } else {
      assert.ok(typeof actual.predicate_template === "string" && actual.predicate_template.length > 0, table);
      for (const col of cols) assert.ok(actual.predicate_template.includes('source_row."' + col + '" IS NOT NULL'), table + " missing selector column " + col);
    }
    const expectedDeleteTriggers = (overlayByTable.get(table)?.delete_triggers || []).map((trigger) => trigger.name).sort();
    assert.deepEqual(actual.trigger_delete_preconditions, expectedDeleteTriggers, table + " DELETE trigger preconditions");
  }
  assert.equal(actualByTable.get("public.attempts").predicate_template.includes('"participant_id" IS NOT NULL'), true);
  assert.equal(actualByTable.get("public.attempts").predicate_template.includes('"preview_owner_id" IS NOT NULL'), true);
  assert.equal(actualByTable.get("public.chat_blocks").predicate_template.includes('"blocked_id" IS NOT NULL'), true);
  assert.equal(actualByTable.get("public.chat_blocks").predicate_template.includes('"blocker_id" IS NOT NULL'), true);
  assert.equal(actualByTable.get("public.organizer_members").trigger_delete_preconditions.includes("trg_guard_organizer_member_governance"), true);
  assert.equal(actualByTable.get("public.currency_adjustment_logs").selection_status, "RETENTION_REVIEW_REQUIRED");
  assert.equal(actualByTable.get("public.audit_logs").selection_status, "RETENTION_REVIEW_REQUIRED");
  assert.equal(actualByTable.get("public.payment_gateway_configs").predicate_template, null);
  assert.equal(actualByTable.get("public.payment_gateway_state").predicate_template, null);
});


test("dependent row selector templates match all 147 application FK edges and remain non-executable", () => {
  const plan = dependentRowSelectorTemplates;
  assert.match(zeroStartPlan, /### 3\.2M One-hop dependent child-row selector templates — 7 December 2026/);
  assert.match(zeroStartPlan, /AUTH-STAGE-7-DEPENDENT-ROW-SELECTOR-TEMPLATES-DRAFT\.json/);
  assert.match(zeroStartPlan, /\<PARENT_ROW_SELECTOR\>/);
  assert.match(zeroStartPlan, /row_level_manifest_complete=false/);
  assert.equal(plan.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(plan.status, "DRAFT_FK_DEPENDENCY_SELECTOR_TEMPLATES_ONLY");
  assert.equal(plan.counts.edge_count, 147);
  assert.equal(plan.edges.length, 147);
  assert.equal(plan.counts.self_reference_count, 1);
  assert.equal(plan.guardrails.row_data_read, false);
  assert.equal(plan.guardrails.row_count_captured, false);
  assert.equal(plan.guardrails.selector_executed, false);
  assert.equal(plan.guardrails.delete_sql_generated, false);
  assert.equal(plan.guardrails.selector_execution_allowed, false);
  assert.equal(plan.guardrails.production_execution_allowed, false);
  assert.equal(plan.guardrails.zero_start_authorized, false);

  const q = (schema, table) => schema + "." + table;
  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const directByTable = new Map(directAuthRowSelectors.tables.map((entry) => [entry.table, entry]));
  const expected = new Map(appForeignKeySnapshot.foreign_keys.map((edge) => [edge.name, edge]));
  const actual = new Map(plan.edges.map((edge) => [edge.constraint, edge]));
  assert.equal(actual.size, 147);
  assert.deepEqual([...actual.keys()].sort(), [...expected.keys()].sort());

  for (const [name, source] of expected) {
    const edge = actual.get(name);
    const child = q(source.source_schema, source.source_table);
    const parent = q(source.target_schema, source.target_table);
    assert.equal(edge.child_table, child, name);
    assert.equal(edge.parent_table, parent, name);
    assert.deepEqual(edge.child_columns, source.source_columns, name);
    assert.deepEqual(edge.parent_columns, source.target_columns, name);
    assert.equal(edge.on_delete, source.on_delete, name);
    assert.equal(edge.on_update, source.on_update, name);
    assert.equal(edge.validated, source.validated, name);
    assert.equal(edge.deferrable, source.deferrable, name);
    assert.equal(edge.initially_deferred, source.initially_deferred, name);
    assert.equal(edge.match_type, source.match_type, name);
    assert.equal(edge.self_reference, source.self_reference, name);
    assert.ok(manifestByTable.has(child), name + " child must be dispositioned");
    assert.ok(manifestByTable.has(parent), name + " parent must be dispositioned");
    assert.equal(edge.parent_disposition, manifestByTable.get(parent).disposition, name);
    assert.equal(edge.parent_has_direct_auth_selector, !!(directByTable.get(parent)?.predicate_template), name);
    assert.equal(edge.readiness.row_values_read, false, name);
    assert.equal(edge.readiness.row_count_captured, false, name);
    assert.equal(edge.readiness.predicate_executed, false, name);
    assert.equal(edge.readiness.selector_execution_allowed, false, name);
    assert.equal(edge.readiness.production_execution_allowed, false, name);
    if (edge.self_reference) {
      assert.equal(edge.parent_selector_status, "DIRECT_AUTH_ROOT_COVERS_ALL_ROWS", name);
      assert.equal(edge.child_row_selector_template, null, name);
      assert.equal(edge.selector_notes.recursive_selector_required, false, name);
      assert.equal(edge.selector_notes.self_reference_selection_covered_by_direct_auth_root, true, name);
      assert.equal(edge.selector_notes.direct_auth_source_column, "user_id", name);
      assert.equal(edge.selector_notes.direct_auth_source_column_is_not_null, true, name);
      assert.equal(edge.selector_notes.set_based_self_cascade_rehearsal_required, true, name);
      continue;
    }
    assert.ok(edge.child_row_selector_template.includes("FROM " + parent + " AS parent_row"), name);
    assert.ok(edge.child_row_selector_template.includes("(<PARENT_ROW_SELECTOR>)"), name);
    for (let i = 0; i < source.source_columns.length; i++) {
      assert.ok(edge.child_row_selector_template.includes('source_row."' + source.source_columns[i] + '" = parent_row."' + source.target_columns[i] + '"'), name);
    }
  }
  const self = plan.edges.find(edge => edge.self_reference);
  assert.equal(self.constraint, "comments_parent_id_fkey");
  assert.equal(self.selector_notes.self_reference_requires_recursive_closure, false);
  assert.equal(self.selector_notes.self_reference_selection_covered_by_direct_auth_root, true);
  assert.equal(self.selector_notes.direct_auth_source_column, "user_id");
  assert.equal(self.selector_notes.direct_auth_source_column_is_not_null, true);
  assert.equal(self.selector_notes.set_based_self_cascade_rehearsal_required, true);
  assert.equal(plan.edges.find(edge => edge.constraint === "comments_parent_id_fkey").selector_notes.one_hop_only, true);
  assert.ok(plan.edges.filter(edge => edge.on_delete === "SET NULL").every(edge => edge.selector_notes.set_null_does_not_delete_child));
  assert.ok(plan.edges.filter(edge => edge.on_delete === "RESTRICT" || edge.on_delete === "NO ACTION").every(edge => edge.selector_notes.no_action_or_restrict_requires_child_dependency_resolution));
  assert.ok(plan.edges.some(edge => edge.parent_selector_status === "BLOCKED_PARENT_PROTECTED_NO_TOUCH"));
});


test("transitive row selector closure covers the 100-table FK-reachable set and excludes protected roots", () => {
  const plan = transitiveRowSelectorClosureDraft;
  assert.equal(plan.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(plan.status, "DRAFT_TRANSITIVE_FK_SELECTOR_TEMPLATES_ONLY");
  assert.equal(plan.counts.direct_auth_fk_source_table_count, 62);
  assert.equal(plan.counts.direct_auth_selector_root_count, 60);
  assert.equal(plan.counts.protected_direct_auth_tables_excluded, 2);
  assert.equal(plan.counts.transitive_selector_closure_table_count, 100);
  assert.equal(plan.tables.length, 100);
  assert.equal(plan.counts.auth_linked_graph_inventory_table_count, 102);
  assert.equal(plan.counts.internal_dependency_edge_count, 129);
  assert.equal(plan.internal_dependency_edges.length, 129);
  assert.equal(plan.counts.self_reference_count, 1);
  assert.equal(plan.self_referencing_edges[0].constraint, "comments_parent_id_fkey");
  assert.equal(plan.self_referencing_edges[0].child_columns[0], "parent_id");
  assert.equal(plan.self_referencing_edges[0].parent_columns[0], "id");
  assert.equal(plan.self_referencing_edges[0].selection_coverage.recursive_selector_required, false);
  assert.equal(plan.self_referencing_edges[0].selection_coverage.direct_auth_source_column, "user_id");
  assert.equal(plan.self_referencing_edges[0].selection_coverage.direct_auth_source_column_nullable, false);
  assert.equal(plan.self_referencing_edges[0].selection_coverage.every_table_row_satisfies_direct_auth_predicate, true);
  assert.equal(plan.self_referencing_edges[0].selection_coverage.set_based_cascade_rehearsal_required, true);
  assert.equal(plan.counts.closure_child_to_external_parent_edge_count, 15);
  assert.equal(plan.counts.external_child_to_closure_parent_edge_count, 0);
  assert.equal(plan.counts.external_to_external_edge_count, 2);
  assert.equal(plan.counts.topologically_ordered_nonself_table_count, 100);
  assert.deepEqual(plan.counts.dependency_depth_distribution, { "0": 60, "1": 28, "2": 9, "3": 1, "4": 2 });

  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const directByTable = new Map(directAuthRowSelectors.tables.map((entry) => [entry.table, entry]));
  const directRoots = new Set(directAuthRowSelectors.tables.filter((entry) => entry.predicate_template).map((entry) => entry.table));
  const excluded = new Map(plan.protected_direct_auth_exclusions.map((entry) => [entry.table, entry]));
  assert.deepEqual([...excluded.keys()].sort(), [
    "public.payment_gateway_configs",
    "public.payment_gateway_state",
  ]);
  for (const entry of plan.protected_direct_auth_exclusions) {
    assert.equal(entry.predicate_template, null);
    assert.equal(entry.disposition, "protected_no_touch");
    assert.equal(entry.selector_execution_allowed, false);
    assert.equal(entry.production_execution_allowed, false);
    assert.equal(entry.application_fk_adjacency, "NONE_IN_PINNED_SNAPSHOT");
  }

  const catalogEdges = appForeignKeySnapshot.foreign_keys.map((edge) => ({
    ...edge,
    child: edge.source_schema + "." + edge.source_table,
    parent: edge.target_schema + "." + edge.target_table,
  }));
  const closureNames = new Set(plan.tables.map((entry) => entry.table));
  const expectedEdges = catalogEdges.filter((edge) =>
    closureNames.has(edge.child) && closureNames.has(edge.parent) && !edge.self_reference
  );
  const actualEdges = new Map(plan.internal_dependency_edges.map((edge) => [edge.constraint, edge]));
  assert.equal(actualEdges.size, expectedEdges.length);
  assert.deepEqual([...actualEdges.keys()].sort(), expectedEdges.map((edge) => edge.name).sort());

  const childrenByParent = new Map();
  for (const edge of catalogEdges) {
    if (edge.self_reference) continue;
    if (!childrenByParent.has(edge.parent)) childrenByParent.set(edge.parent, []);
    childrenByParent.get(edge.parent).push(edge.child);
  }
  const reachable = new Set(directRoots);
  const queue = [...directRoots];
  for (let i = 0; i < queue.length; i++) {
    for (const child of childrenByParent.get(queue[i]) || []) {
      if (!reachable.has(child)) {
        reachable.add(child);
        queue.push(child);
      }
    }
  }
  assert.deepEqual([...closureNames].sort(), [...reachable].sort());
  assert.deepEqual([...directRoots].sort(), plan.tables.filter((entry) => entry.direct_auth_selector).map((entry) => entry.table).sort());

  for (const entry of plan.tables) {
    const manifest = manifestByTable.get(entry.table);
    assert.ok(manifest, entry.table);
    assert.equal(entry.disposition, manifest.disposition, entry.table);
    assert.equal(entry.child_first_order, manifest.child_first_order, entry.table);
    assert.equal(entry.selector_formula.executable, false, entry.table);
    assert.equal(entry.selector_formula.exact_row_keys_resolved, false, entry.table);
    assert.equal(entry.selector_execution_allowed, false, entry.table);
    assert.equal(entry.production_execution_allowed, false, entry.table);
    assert.equal(entry.selector_formula.combine, "OR", entry.table);

    const direct = directByTable.get(entry.table);
    assert.equal(entry.direct_auth_selector?.predicate_template ?? null, direct?.predicate_template ?? null, entry.table);
    const expectedParents = expectedEdges.filter((edge) => edge.child === entry.table).map((edge) => edge.name).sort();
    const actualParents = entry.parent_dependency_branches.map((edge) => edge.constraint).sort();
    assert.deepEqual(actualParents, expectedParents, entry.table);
    assert.deepEqual(entry.selector_formula.branches.filter((branch) => branch.kind === "selected_parent_fk").map((branch) => branch.constraint).sort(), expectedParents, entry.table);
  }

  assert.equal(plan.guardrails.row_data_read, false);
  assert.equal(plan.guardrails.row_count_captured, false);
  assert.equal(plan.guardrails.selector_predicates_executed, false);
  assert.equal(plan.guardrails.delete_sql_generated, false);
  assert.equal(plan.guardrails.sql_generation_allowed, false);
  assert.equal(plan.guardrails.selector_execution_allowed, false);
  assert.equal(plan.guardrails.production_execution_allowed, false);
  assert.equal(plan.guardrails.zero_start_authorized, false);
  assert.equal(plan.guardrails.row_level_manifest_complete, false);
});

test("source-seed reconciliation stays metadata-only and matches reviewed migration keys", () => {
  const plan = sourceSeedReconciliationDraft;
  assert.equal(plan.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(plan.status, "DRAFT_SOURCE_CODE_EVIDENCE_OWNER_REVIEW_REQUIRED");
  assert.equal(plan.counts.source_managed_candidate_tables, 5);
  assert.equal(plan.counts.protected_or_out_of_scope_tables, 4);
  assert.equal(plan.counts.approved_preserve_tables, 0);
  assert.equal(plan.counts.approved_recreate_tables, 0);
  assert.equal(plan.owner_decision_record, "docs/security/AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json");
  assert.equal(plan.counts.owner_approved_source_recreate_intent_tables, 3);
  assert.equal(plan.source_managed_candidates.find(entry => entry.table === "public.badges").owner_decision.decision,
    "RECREATE_SIX_MIGRATION_SOURCE_DEFINITIONS_ONLY");
  assert.equal(plan.source_managed_candidates.find(entry => entry.table === "private.referral_program_settings").owner_decision.decision,
    "RECREATE_SINGLETON_FROM_MIGRATION_DEFAULTS_ONLY");
  assert.equal(plan.counts.external_parent_source_reviewed_tables, 7);
  assert.equal(plan.counts.tables_without_source_insert_found_in_reviewed_search, 12);

  const platform = plan.source_managed_candidates.find(entry => entry.table === "public.platform_settings");
  for (const key of ["admin_banks", "whatsapp_number", "chat_enabled", "chat_type"]) {
    assert.match(platformSettingsMigration, new RegExp("'" + key + "'"));
    assert.ok(platform.evidence.source_keys.includes(key));
  }
  assert.match(chatSettingsMigration, /insert into public\.platform_settings\s*\(key,value\)[\s\S]*?'chat_spam_policy'/i);
  assert.equal(platform.evidence.additional_source_key, "chat_spam_policy");

  const adBanner = plan.protected_or_out_of_scope.find(entry => entry.table === "public.ad_banner_settings");
  assert.ok(adBannerSettingsMigration.includes("INSERT INTO ad_banner_settings (slide_duration_seconds, price_per_lot_daily)"));
  assert.ok(adBannerSettingsMigration.includes("ON CONFLICT DO NOTHING;"));
  assert.equal(adBanner.classification, "PROTECTED_NO_TOUCH");
  assert.equal(adBanner.execution_authorized, false);

  const entitlements = plan.source_managed_candidates.find(entry => entry.table === "public.plan_entitlements");
  for (const key of entitlements.evidence.source_seed_keys) {
    const escapedPlan = key.plan_code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const escapedCapability = key.capability.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(entitlementSettingsMigration, new RegExp("SELECT '" + escapedPlan + "','" + escapedCapability + "',1", "i"));
  }
  assert.equal(entitlements.evidence.source_seed_keys.length, 3);

  const daily = plan.source_managed_candidates.find(entry => entry.table === "public.daily_checkin_settings");
  assert.match(entitlementSettingsMigration, /INSERT INTO public\.daily_checkin_settings\(id\) VALUES\(true\) ON CONFLICT\(id\) DO NOTHING/i);
  assert.deepEqual(daily.evidence.singleton_key, { id: true });

  const badges = plan.source_managed_candidates.find(entry => entry.table === "public.badges");
  const badgeInsert = badgeSeedMigration.slice(badgeSeedMigration.toLowerCase().indexOf("insert into public.badges"));
  for (const code of badges.evidence.source_managed_codes) {
    assert.match(badgeInsert, new RegExp("\\('" + code + "'"));
  }
  assert.equal(badges.evidence.source_managed_codes.length, 6);

  const referral = plan.source_managed_candidates.find(entry => entry.table === "private.referral_program_settings");
  assert.match(referralSettingsMigration, /INSERT INTO private\.referral_program_settings\s*\(id\)\s*VALUES\s*\(true\)\s*ON CONFLICT\s*\(id\)\s*DO NOTHING/i);
  assert.match(referralUpdateMigration, /INSERT INTO private\.referral_program_settings\s*\([\s\S]*?base_reward_amount[\s\S]*?updated_by/i);
  assert.match(referralPromoMigration, /INSERT INTO private\.referral_program_settings\s*\([\s\S]*?milestone_tiers[\s\S]*?promo_is_enabled[\s\S]*?updated_by/i);
  assert.equal(referral.evidence.later_mutable_update_migrations.length, 2);

  const paymentState = plan.protected_or_out_of_scope.find(entry => entry.table === "public.payment_gateway_state");
  const paymentConfigs = plan.protected_or_out_of_scope.find(entry => entry.table === "public.payment_gateway_configs");
  const paymentMethods = plan.protected_or_out_of_scope.find(entry => entry.table === "public.organizer_payment_methods");
  assert.match(paymentSettingsMigration, /insert into public\.payment_gateway_state\s*\(id,\s*active_provider,\s*automatic_payments_enabled\)/i);
  assert.match(paymentSettingsMigration, /insert into public\.organizer_payment_methods\s*\(/i);
  for (const entry of [paymentState, paymentConfigs, paymentMethods]) {
    assert.equal(entry.execution_authorized, false);
    assert.notEqual(entry.classification, "APPROVED_PRESERVE");
  }

  assert.deepEqual(plan.no_source_seed_identified_in_reviewed_search.sort(), [
    "public.academic_seasons",
    "public.achievements",
    "public.commerce_products",
    "public.daily_checkin_events",
    "public.daily_tasks",
    "public.feature_flags",
    "public.global_settings",
    "public.notification_settings",
    "public.organizer_payment_field_settings",
    "public.plan_catalog",
    "public.roles",
    "public.schools",
  ].sort());

  const externalReviews = new Map(plan.external_parent_source_reviews.map(entry => [entry.table, entry]));
  assert.equal(externalReviews.size, 7);
  for (const table of [
    "public.schools", "public.academic_seasons", "public.achievements",
    "public.commerce_products", "public.daily_checkin_events", "public.daily_tasks",
  ]) {
    assert.equal(externalReviews.get(table).source_seed_found, false, table);
    assert.equal(externalReviews.get(table).owner_decision_required, true, table);
    assert.equal(externalReviews.get(table).parent_mutation_allowed, false, table);
  }
  assert.equal(externalReviews.get("public.schools").evidence.fk_edges, 5);
  assert.match(schoolResultMigration, /LEFT JOIN public\.schools s ON s\.id = p\.school_id/i);
  assert.match(schoolPrivacyMigration, /FROM public\.schools s WHERE s\.id = v_participant\.school_id/i);

  assert.equal(externalReviews.get("public.academic_seasons").evidence.fk_edges, 1);
  assert.match(academicSeasonConsumerMigration, /from public\.academic_seasons s[\s\S]*where s\.is_active = true[\s\S]*order by s\.start_at desc/i);
  assert.match(academicSeasonConsumerMigration, /insert into public\.xp_ledger\s*\(user_id, season_id/i);

  assert.equal(externalReviews.get("public.achievements").classification, "HOLD_SOURCE_CONSUMER_UNRESOLVED");
  assert.equal(externalReviews.get("public.achievements").evidence.fk_edges, 1);

  assert.equal(externalReviews.get("public.commerce_products").evidence.fk_edges, 3);
  assert.match(commerceProductAdminMigration, /create or replace function public\.admin_save_product[\s\S]*private\.current_user_is_admin\(\)[\s\S]*insert into public\.commerce_products/i);
  assert.match(runtimeService, /from\('commerce_products'\)\.select\('[^']+'\)\.eq\('is_active',\s*true\)/i);

  assert.equal(externalReviews.get("public.daily_checkin_events").evidence.fk_edges, 1);
  assert.match(dailyTaskAdminPage, /from\('daily_checkin_events'\)\.update\(payload\)[\s\S]*from\('daily_checkin_events'\)\.insert\(payload\)/);
  assert.match(entitlementSettingsMigration, /create table if not exists public\.daily_checkin_events/i);
  assert.equal(externalReviews.get("public.daily_tasks").evidence.fk_edges, 1);
  assert.match(dailyTaskAdminPage, /from\('daily_tasks'\)\.update\(payload\)[\s\S]*from\('daily_tasks'\)\.insert\(payload\)/);
  assert.match(dailyTaskService, /from\('daily_tasks'\)\.select\('\*'\)\.eq\('is_active', true\)/);
  assert.equal(externalReviews.get("public.organizer_payment_methods").source_seed_found, true);
  assert.equal(externalReviews.get("public.organizer_payment_methods").classification, "PROTECTED_PAYMENT_FEATURE_NO_TOUCH");
  assert.equal(externalReviews.get("public.organizer_payment_methods").parent_mutation_allowed, false);
  assert.equal(plan.guardrails.live_row_data_read, false);
  assert.equal(plan.guardrails.payment_values_or_secret_config_read, false);
  assert.equal(plan.guardrails.delete_sql_generated, false);
  assert.equal(plan.guardrails.ddl_or_dml_executed, false);
  assert.equal(plan.guardrails.row_action_authorized, false);
  assert.equal(plan.guardrails.production_execution_allowed, false);
  assert.equal(plan.guardrails.zero_start_authorized, false);
  assert.equal(plan.guardrails.row_level_manifest_complete, false);
});

test("live primary-key row identity catalog covers all 125 zero-start tables without capturing row keys", () => {
  const plan = primaryKeyRowIdentityCatalog;
  assert.equal(plan.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(plan.snapshot_date, "2026-12-08");
  assert.equal(plan.counts.schema_inventory_table_count, 125);
  assert.equal(plan.counts.manifest_table_count, 125);
  assert.equal(plan.counts.matched_manifest_table_count, 125);
  assert.equal(plan.counts.tables_with_single_column_primary_key, 112);
  assert.equal(plan.counts.tables_with_composite_primary_key, 13);
  assert.equal(plan.counts.tables_without_primary_key, 0);
  assert.equal(plan.counts.missing_from_live_schema_inventory, 0);
  assert.equal(plan.counts.duplicate_manifest_table_entries, 0);
  assert.equal(plan.tables.length, 125);

  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const directByTable = new Map(directAuthRowSelectors.tables.map((entry) => [entry.table, entry]));
  const closureByTable = new Map(transitiveRowSelectorClosureDraft.tables.map((entry) => [entry.table, entry]));
  const seen = new Set();

  for (const entry of plan.tables) {
    assert.ok(!seen.has(entry.table), entry.table);
    seen.add(entry.table);
    const manifest = manifestByTable.get(entry.table);
    assert.ok(manifest, entry.table);
    assert.equal(entry.disposition, manifest.disposition, entry.table);
    assert.ok(Array.isArray(entry.primary_key_columns) && entry.primary_key_columns.length > 0, entry.table);
    assert.equal(entry.primary_key_column_count, entry.primary_key_columns.length, entry.table);
    assert.equal(entry.row_identity_metadata_available, true, entry.table);
    assert.equal(entry.exact_row_key_values_captured, false, entry.table);
    assert.equal(entry.selector_execution_allowed, false, entry.table);
    assert.equal(entry.production_execution_allowed, false, entry.table);

    const direct = directByTable.get(entry.table);
    assert.deepEqual(entry.direct_auth_fk_selector.predicate_columns, direct?.predicate_columns ?? [], entry.table);
    assert.equal(entry.direct_auth_fk_selector.predicate_template, direct?.predicate_template ?? null, entry.table);
    assert.equal(entry.direct_auth_fk_selector.status, direct?.selection_status ?? "NO_DIRECT_AUTH_FK_SELECTOR", entry.table);

    const closure = closureByTable.get(entry.table);
    assert.deepEqual(entry.transitive_selector.parent_constraints, closure?.parent_dependency_branches?.map((x) => x.constraint) ?? [], entry.table);
    assert.equal(entry.transitive_selector.dependency_depth, closure?.minimum_dependency_depth_from_direct_auth_selector ?? null, entry.table);
  }
  assert.equal(seen.size, 125);
  assert.equal(plan.guardrails.row_payloads_read, false);
  assert.equal(plan.guardrails.primary_key_values_read, false);
  assert.equal(plan.guardrails.user_identifiers_or_emails_exported, false);
  assert.equal(plan.guardrails.live_row_counts_extracted, false);
  assert.equal(plan.guardrails.delete_sql_generated, false);
  assert.equal(plan.guardrails.ddl_or_dml_executed, false);
  assert.equal(plan.guardrails.exact_row_key_values_captured, false);
  assert.equal(plan.guardrails.row_level_manifest_complete, false);
  assert.equal(plan.guardrails.sql_generation_allowed, false);
  assert.equal(plan.guardrails.selector_execution_allowed, false);
  assert.equal(plan.guardrails.production_execution_allowed, false);
  assert.equal(plan.guardrails.zero_start_authorized, false);
});

test("organizer access-code RLS review records private-schema isolation and function-only access", () => {
  const review = organizerAccessCodesRlsReview;
  assert.equal(review.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(review.snapshot_date, "2026-12-08");
  assert.equal(review.table.qualified_name, "private.organizer_access_codes");
  assert.equal(review.table.owner, "postgres");
  assert.equal(review.table.rls_enabled, false);
  assert.equal(review.table.force_row_level_security, false);
  assert.deepEqual(review.table.policies, []);
  for (const role of ["anon", "authenticated", "service_role"]) {
    assert.equal(review.direct_role_access_checks[role].private_schema_usage, false, role);
    assert.equal(review.direct_role_access_checks[role].table_select, false, role);
    assert.equal(review.direct_role_access_checks[role].table_insert, false, role);
  }
  assert.equal(review.privileged_function_paths.length, 4);
  assert.deepEqual(review.privileged_function_paths.map(x => x.name).sort(), [
    "admin_create_organizer",
    "create_organizer",
    "join_organizer",
    "rotate_organizer_access_code",
  ]);
  for (const fn of review.privileged_function_paths) {
    assert.equal(fn.security_definer, true, fn.name);
    assert.equal(fn.owner, "postgres", fn.name);
    assert.equal(fn.anon_execute, false, fn.name);
    assert.equal(fn.authenticated_execute, true, fn.name);
    assert.equal(fn.service_role_execute, true, fn.name);
  }
  assert.deepEqual(review.privileged_function_paths.find(x=>x.name==="rotate_organizer_access_code").search_path, []);
  assert.equal(review.assessment.classification, "PRIVATE_FUNCTION_ONLY_ACCESS_RLS_DISABLED_DEFENSE_IN_DEPTH_GAP");
  assert.equal(review.guardrails.row_data_read, false);
  assert.equal(review.guardrails.access_code_hashes_read, false);
  assert.equal(review.guardrails.ddl_executed, false);
  assert.equal(review.guardrails.dml_executed, false);
  assert.equal(review.guardrails.grants_modified, false);
  assert.equal(review.guardrails.policies_modified, false);
  assert.equal(review.guardrails.functions_modified, false);
  assert.equal(review.guardrails.production_execution_allowed, false);
});

test("selector DAG composes all 100 table selector nodes without free-text parent placeholders", () => {
  const dag = selectorDagDraft;
  assert.equal(dag.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(dag.status, "DRAFT_SYMBOLIC_SELECTOR_DAG_OWNER_REVIEW_REQUIRED");
  assert.equal(dag.counts.selector_nodes, 100);
  assert.equal(dag.nodes.length, 100);
  assert.equal(dag.counts.direct_auth_selector_nodes, 60);
  assert.equal(dag.counts.transitive_only_nodes, 40);
  assert.equal(dag.counts.internal_parent_selector_references, 129);
  assert.equal(dag.counts.unresolved_parent_node_references, 0);
  assert.equal(dag.counts.nodes_without_any_selector_branch, 0);
  assert.equal(dag.counts.primary_key_columns_bound, 100);
  assert.equal(dag.counts.external_parent_review_edges, 15);
  assert.equal(dag.counts.self_referencing_fk_edges, 1);

  const nodeMap = new Map(dag.nodes.map(entry => [entry.node_id, entry]));
  const pkMap = new Map(primaryKeyRowIdentityCatalog.tables.map(entry => [entry.table, entry]));
  const directMap = new Map(directAuthRowSelectors.tables.map(entry => [entry.table, entry]));
  const closureMap = new Map(transitiveRowSelectorClosureDraft.tables.map(entry => [entry.table, entry]));
  const manifestMap = new Map(zeroStartDispositionDraft.entries.map(entry => [entry.table, entry]));
  assert.equal(nodeMap.size, 100);

  for (const node of dag.nodes) {
    assert.equal(node.node_id, "selector:" + node.table);
    assert.ok(manifestMap.has(node.table), node.table);
    assert.ok(closureMap.has(node.table), node.table);
    assert.deepEqual(node.row_identity.primary_key_columns, pkMap.get(node.table).primary_key_columns, node.table);
    assert.equal(node.row_identity.values_captured, false, node.table);
    assert.equal(node.action_gate, (() => {
      const d = manifestMap.get(node.table).disposition;
      if (d === "protected_no_touch") return "PROTECTED_NO_TOUCH";
      if (d.startsWith("hold")) return "HOLD_OWNER_DECISION";
      if (d.startsWith("recreate")) return "SOURCE_SEED_OWNER_REVIEW";
      if (d.includes("retention")) return "RETENTION_APPROVAL_REQUIRED";
      return "CANDIDATE_REQUIRES_EXPLICIT_OWNER_APPROVAL";
    })(), node.table);
    assert.equal(node.selector.combine, "OR", node.table);
    assert.equal(node.selector.executable_sql_generated, false, node.table);
    assert.equal(node.selector_execution_allowed, false, node.table);
    assert.equal(node.production_execution_allowed, false, node.table);

    const direct = directMap.get(node.table);
    assert.equal(node.selector.direct_auth_branch?.predicate_template ?? null, direct?.predicate_template ?? null, node.table);
    assert.deepEqual(node.selector.direct_auth_branch?.predicate_columns ?? [], direct?.predicate_columns ?? [], node.table);

    const closure = closureMap.get(node.table);
    const expectedParentConstraints = closure.parent_dependency_branches.map(edge => edge.constraint).sort();
    const actualParentConstraints = node.selector.parent_dependency_branches.map(edge => edge.constraint).sort();
    assert.deepEqual(actualParentConstraints, expectedParentConstraints, node.table);
    for (const parent of node.selector.parent_dependency_branches) {
      assert.ok(nodeMap.has(parent.parent_selector_node_id), node.table + " -> " + parent.parent_selector_node_id);
      assert.deepEqual(parent.parent_primary_key_columns, pkMap.get(parent.parent_table).primary_key_columns, parent.constraint);
      assert.equal(parent.parent_selection_approved, false, parent.constraint);
      assert.equal(parent.join_pairs.length, parent.child_fk_columns.length, parent.constraint);
      assert.equal(parent.join_pairs.length, parent.parent_fk_target_columns.length, parent.constraint);
    }
    assert.equal(node.external_parent_review.length, closure.external_parent_dependencies.length, node.table);
  }

  const expectedEdgeIds = new Set(transitiveRowSelectorClosureDraft.internal_dependency_edges.map(edge => edge.constraint));
  const actualEdgeIds = new Set(dag.internal_parent_selector_edges.map(edge => edge.constraint));
  assert.deepEqual([...actualEdgeIds].sort(), [...expectedEdgeIds].sort());
  assert.equal(dag.external_parent_review_edges.length, 15);
  assert.equal(dag.self_referencing_dependencies[0].constraint, "comments_parent_id_fkey");
  assert.deepEqual(dag.self_referencing_dependencies[0].child_columns, ["parent_id"]);
  assert.deepEqual(dag.self_referencing_dependencies[0].parent_columns, ["id"]);
  assert.equal(dag.self_referencing_dependencies[0].recursive_selector_required, false);
  assert.equal(dag.self_referencing_dependencies[0].direct_auth_source_column, "user_id");
  assert.equal(dag.self_referencing_dependencies[0].direct_auth_source_column_nullable, false);
  assert.equal(dag.self_referencing_dependencies[0].every_table_row_satisfies_direct_auth_predicate, true);
  assert.equal(dag.self_referencing_dependencies[0].set_based_cascade_rehearsal_required, true);
  assert.equal(dag.guardrails.row_payloads_read, false);
  assert.equal(dag.guardrails.primary_key_values_read, false);
  assert.equal(dag.guardrails.selector_predicates_executed, false);
  assert.equal(dag.guardrails.delete_sql_generated, false);
  assert.equal(dag.guardrails.ddl_or_dml_executed, false);
  assert.equal(dag.guardrails.row_level_manifest_complete, false);
  assert.equal(dag.guardrails.selector_execution_allowed, false);
  assert.equal(dag.guardrails.production_execution_allowed, false);
});

test("external-parent FK ledger preserves all 15 out-of-closure links as non-executable HOLD edges", () => {
  const ledger = externalParentFkDecisionLedger;
  assert.equal(ledger.project_ref, "mvdczyitbkxkldjughor");
  assert.equal(ledger.status, "DRAFT_EXTERNAL_PARENT_KEEP_HOLD_REVIEW_REQUIRED");
  assert.equal(ledger.counts.external_parent_fk_edges, 15);
  assert.equal(ledger.edges.length, 15);
  assert.equal(ledger.counts.distinct_external_parent_tables, 7);
  assert.equal(ledger.counts.child_tables_referencing_external_parents, 15);
  assert.deepEqual(ledger.counts.on_delete_actions, {
    "SET NULL": 10,
    "RESTRICT": 1,
    "CASCADE": 3,
    "NO ACTION": 1,
  });
  assert.equal(ledger.counts.child_fk_columns_nullable, 11);
  assert.equal(ledger.counts.child_fk_columns_not_null, 4);
  assert.equal(ledger.counts.unresolved_nullability_columns, 0);
  assert.equal(ledger.counts.set_null_on_not_null_edges, 0);
  assert.equal(ledger.counts.parent_rows_authorized_for_selection, 0);
  assert.equal(ledger.counts.parent_mutations_authorized, 0);
  assert.equal(ledger.counts.parent_mutations_required_to_clear_child_rows, 0);
  assert.equal(ledger.counts.child_fk_edges_without_parent_delete_requirement, 15);
  assert.equal(ledger.source_review.completed_on, "2026-12-09");
  assert.equal(ledger.owner_decision_record, "docs/security/AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json");
  for (const table of ["public.schools", "public.academic_seasons", "public.commerce_products", "public.daily_tasks"]) {
    const group = ledger.grouped_parent_decisions.find(entry => entry.parent_table === table);
    assert.ok(group.owner_decision.decision.startsWith("RECREATE_NEW_SITE_"), table);
    assert.equal(group.parent_selection_allowed, false, table);
  }

  const dagEdges = new Map(selectorDagDraft.external_parent_review_edges.map(edge => [edge.constraint, edge]));
  const manifestByTable = new Map(zeroStartDispositionDraft.entries.map(entry => [entry.table, entry]));
  assert.equal(dagEdges.size, 15);
  const seen = new Set();
  const groupCounts = new Map();
  for (const edge of ledger.edges) {
    assert.ok(!seen.has(edge.constraint), edge.constraint);
    seen.add(edge.constraint);
    const dagEdge = dagEdges.get(edge.constraint);
    assert.ok(dagEdge, edge.constraint);
    assert.equal(edge.child_table, dagEdge.child_table, edge.constraint);
    assert.equal(edge.parent_table, dagEdge.parent_table, edge.constraint);
    assert.deepEqual(edge.child_fk_columns.map(x => x.name), dagEdge.child_columns, edge.constraint);
    assert.deepEqual(edge.parent_pk_columns, dagEdge.parent_columns, edge.constraint);
    assert.equal(edge.parent_action, dagEdge.on_delete, edge.constraint);
    assert.equal(edge.parent_selection_allowed, false, edge.constraint);
    assert.equal(edge.parent_mutation_allowed, false, edge.constraint);
    assert.equal(edge.on_delete_applies_when, "REFERENCED_PARENT_ROW_IS_DELETED", edge.constraint);
    assert.equal(edge.child_row_delete_effect_on_parent, "NO_EFFECT", edge.constraint);
    assert.equal(edge.child_row_delete_requires_parent_mutation, false, edge.constraint);
    assert.equal(edge.selection_note.includes("does not propagate child selection"), true, edge.constraint);
    assert.ok(edge.child_fk_columns.every(column => typeof column.nullable === "boolean"), edge.constraint);
    assert.equal(edge.child_table.startsWith("public.") || edge.child_table.startsWith("private."), true);
    assert.equal(edge.parent_disposition, manifestByTable.get(edge.parent_table)?.disposition ?? "not_in_disposition_manifest");
    groupCounts.set(edge.parent_table, (groupCounts.get(edge.parent_table) || 0) + 1);
  }
  assert.equal(seen.size, 15);
  assert.deepEqual([...groupCounts.entries()].sort((a,b)=>a[0].localeCompare(b[0])), [
    ["public.academic_seasons",1],
    ["public.achievements",1],
    ["public.commerce_products",3],
    ["public.daily_checkin_events",1],
    ["public.daily_tasks",1],
    ["public.organizer_payment_methods",3],
    ["public.schools",5],
  ]);
  for (const group of ledger.grouped_parent_decisions) {
    assert.equal(group.parent_selection_allowed, false, group.parent_table);
    assert.equal(group.owner_decision_required, true, group.parent_table);
    assert.ok(group.child_dependencies.length > 0, group.parent_table);
    assert.equal(group.child_row_cleanup_requires_parent_delete, false, group.parent_table);
    assert.equal(group.parent_row_affected_by_child_delete, false, group.parent_table);
    assert.ok(group.source_review_status, group.parent_table);
  }
  assert.equal(ledger.guardrails.row_payloads_read, false);
  assert.equal(ledger.guardrails.row_count_values_extracted, false);
  assert.equal(ledger.guardrails.primary_key_values_read, false);
  assert.equal(ledger.guardrails.direct_parent_selector_added, false);
  assert.equal(ledger.guardrails.delete_sql_generated, false);
  assert.equal(ledger.guardrails.ddl_or_dml_executed, false);
  assert.equal(ledger.guardrails.parent_mutation_authorized, false);
  assert.equal(ledger.guardrails.production_execution_allowed, false);
  assert.equal(ledger.guardrails.zero_start_authorized, false);
});

test("comments self-FK is covered by the non-null direct Auth root and disposable cascade rehearsal", () => {
  const direct = directAuthRowSelectors.tables.find(entry => entry.table === "public.comments");
  const transitive = transitiveRowSelectorClosureDraft.self_referencing_edges.find(entry => entry.constraint === "comments_parent_id_fkey");
  const dag = selectorDagDraft.self_referencing_dependencies.find(entry => entry.constraint === "comments_parent_id_fkey");

  assert.ok(direct);
  assert.deepEqual(direct.predicate_columns, ["user_id"]);
  assert.equal(direct.predicate_template, '((source_row."user_id" IS NOT NULL))');
  assert.equal(direct.readiness.child_dependency_rows_covered, false);
  assert.equal(direct.self_fk_coverage.direct_auth_source_column_nullable, false);
  assert.equal(direct.self_fk_coverage.every_table_row_satisfies_direct_auth_predicate, true);
  assert.equal(direct.self_fk_coverage.self_fk_child_column, "parent_id");
  assert.equal(direct.self_fk_coverage.self_fk_parent_column, "id");
  assert.equal(direct.self_fk_coverage.self_fk_on_delete, "CASCADE");
  assert.equal(direct.self_fk_coverage.recursive_selector_required, false);
  assert.equal(direct.self_fk_coverage.set_based_cascade_rehearsal_required, true);

  assert.equal(transitive.selection_coverage.recursive_selector_required, false);
  assert.equal(transitive.selection_coverage.set_based_cascade_rehearsal_status, "PASSED_DISPOSABLE_POSTGRESQL_REHEARSAL");
  assert.equal(transitive.selection_coverage.set_based_cascade_rehearsal_workflow_run_id, 48017345398);
  assert.equal(transitive.selection_coverage.set_based_cascade_rehearsal_commit, "4edb182dceebe4e1c7e827a3ec7082c5e37b4797");
  assert.equal(transitive.selection_coverage.set_based_cascade_rehearsal_scope, "ROLLBACK_ONLY_TEMP_FIXTURE_NO_PUBLIC_COMMENTS_DML");
  assert.equal(dag.recursive_selector_required, false);
  assert.equal(dag.selection_strategy, "direct_auth_root_covers_every_comment_row");
  assert.equal(dag.set_based_cascade_rehearsal_required, true);
  assert.equal(dag.set_based_cascade_rehearsal_status, "PASSED_DISPOSABLE_POSTGRESQL_REHEARSAL");
  assert.equal(dag.set_based_cascade_rehearsal_workflow_run_id, 48017345398);
  assert.equal(dag.set_based_cascade_rehearsal_commit, "4edb182dceebe4e1c7e827a3ec7082c5e37b4797");
  assert.equal(dag.set_based_cascade_rehearsal_scope, "ROLLBACK_ONLY_TEMP_FIXTURE_NO_PUBLIC_COMMENTS_DML");
  assert.equal(selectorDagDraft.unresolved.comments_recursive_runtime_and_cycle_rehearsal, false);
  assert.equal(transitiveRowSelectorClosureDraft.unresolved.comments_recursive_closure_execution_plan, false);

  assert.match(commentsSelfFkRehearsalSql, /attname = 'user_id'[\s\S]*attnotnull/i);
  assert.match(commentsSelfFkRehearsalSql, /comments_user_id_fkey[\s\S]*auth\.users[\s\S]*confdeltype = 'c'/i);
  assert.match(commentsSelfFkRehearsalSql, /comments_parent_id_fkey[\s\S]*confdeltype = 'c'[\s\S]*attname = 'parent_id'/i);
  assert.match(commentsSelfFkRehearsalSql, /tgtype::integer & 8/);
  assert.match(commentsSelfFkRehearsalSql, /CREATE TEMP TABLE stage7_comments_self_fk_fixture/);
  assert.match(commentsSelfFkRehearsalSql, /FOREIGN KEY \(parent_id\)[\s\S]*ON DELETE CASCADE/);
  assert.match(commentsSelfFkRehearsalSql, /WHERE source_row\.user_id IS NOT NULL/);
  assert.match(commentsSelfFkRehearsalSql, /DELETE FROM stage7_comments_self_fk_fixture[\s\S]*WHERE id = v_root_id/);
  assert.match(commentsSelfFkRehearsalSql, /ROLLBACK;/);
  assert.doesNotMatch(commentsSelfFkRehearsalSql, /(?:INSERT\s+INTO|UPDATE\s+public\.comments|DELETE\s+FROM)\s+public\.comments/i);

  assert.ok(baselineWorkflow.includes("scripts/auth-migration/stage7-comments-self-fk-selector-rehearsal.sql"));
  assert.ok(baselineWorkflow.includes("Run Stage 7 comments direct-selector self-FK rehearsal on the pre-Stage-3 disposable schema"));
  assert.ok(baselineWorkflow.includes("--file=/baseline/stage7-comments-self-fk-selector-rehearsal.sql"));
});

test("audit-table source review requires positive synthetic provenance and keeps live history on hold", () => {
  const review = JSON.parse(readFileSync(
    new URL("../../../docs/security/AUTH-STAGE-7-AUDIT-RETENTION-SOURCE-REVIEW-2026-12-09.json", import.meta.url),
    "utf8",
  ));
  const directSelectors = JSON.parse(readFileSync(
    new URL("../../../docs/security/AUTH-STAGE-7-DIRECT-AUTH-ROW-SELECTORS-DRAFT.json", import.meta.url),
    "utf8",
  ));
  const manifest = new Map(zeroStartDispositionDraft.entries.map((entry) => [entry.table, entry]));
  const overlay = new Map(zeroStartImpactOverlay.tables.map((entry) => [entry.table, entry]));

  assert.equal(review.status, "STATIC_SOURCE_REVIEW_COMPLETE_ROW_PROVENANCE_AND_RETENTION_SIGNOFF_PENDING");
  assert.equal(review.global_rules.row_may_be_cleared_only_with_positive_row_specific_proof_of_legacy_demo_or_test_provenance, true);
  assert.equal(review.global_rules.preserve_if_provenance_is_ambiguous, true);
  assert.equal(review.global_rules.age_alone_is_not_test_evidence, true);
  assert.equal(review.global_rules.auth_fk_presence_or_nullability_is_not_test_evidence, true);
  assert.equal(review.evidence_status.row_values_read, false);
  assert.equal(review.evidence_status.row_counts_captured, false);
  assert.equal(review.guardrails.sql_generated, false);
  assert.equal(review.guardrails.selector_execution_allowed, false);
  assert.equal(review.guardrails.production_execution_allowed, false);

  const byTable = new Map();
  const visit = (value) => {
    if (!value || typeof value !== "object") return;
    if (typeof value.table === "string") byTable.set(value.table, value);
    for (const child of Object.values(value)) visit(child);
  };
  visit(directSelectors);

  for (const table of [
    "public.currency_adjustment_logs",
    "public.badge_audit_logs",
    "public.system_error_events",
  ]) {
    assert.equal(review.tables[table].execution_allowed, false, table);
    assert.equal(manifest.get(table).execution_allowed, false, table);
    assert.equal(manifest.get(table).owner_approval_required, true, table);
    assert.equal(overlay.get(table).readiness.production_execution_allowed, false, table);
    assert.equal(overlay.get(table).readiness.exact_row_selector_complete, false, table);
    assert.equal(byTable.get(table).readiness.selector_execution_allowed, false, table);
    assert.match(byTable.get(table).predicate_scope_warning, /not|does not/i);
  }

  assert.match(byTable.get("public.currency_adjustment_logs").predicate_scope_warning, /matches every row/i);
  assert.equal(manifest.get("public.currency_adjustment_logs").disposition, "hold_financial_audit_retention_review");
  assert.equal(manifest.get("public.badge_audit_logs").disposition, "hold_audit_retention_review");
  assert.equal(manifest.get("public.system_error_events").disposition, "clear_after_retention_review_candidate");
  for (const table of ["public.currency_adjustment_logs", "public.badge_audit_logs", "public.system_error_events"]) {
    assert.equal(manifest.get(table).source_review_gate.status, "HOLD_NO_ROW_ACTION_UNTIL_POSITIVE_SYNTHETIC_PROVENANCE_AND_RETENTION_CLEARANCE", table);
    assert.equal(overlay.get(table).source_review_gate.execution_allowed, false, table);
    assert.equal(overlay.get(table).source_review_gate.exact_row_keys_complete, false, table);
  }
  assert.match(review.tables["public.system_error_events"].retain_when.join(" "), /reopened/i);
  assert.match(review.tables["public.badge_audit_logs"].observed_consumers.join(" "), /AWARDED_SHOP_PURCHASE/i);
  assert.match(review.tables["public.currency_adjustment_logs"].observed_consumers.join(" "), /before\/after balances/i);
});


test("owner-approved source seeds expose insert-if-absent conflicts without treating old values as approved", () => {
  const conflicts = sourceSeedReconciliationDraft.seed_conflict_semantics;
  assert.equal(conflicts.status, "STATIC_SEED_SOURCE_REVIEW_COMPLETE_EXISTING_KEY_CONFLICTS_REQUIRE_SEPARATE_APPROVAL");
  assert.equal(conflicts.rule.includes("matching existing key is a hard stop"), true);

  const review = JSON.parse(readFileSync(
    new URL("../../../docs/security/AUTH-STAGE-7-SEED-CONFLICT-SEMANTICS-2026-12-09.json", import.meta.url),
    "utf8",
  ));
  assert.equal(review.global_rules.on_conflict_do_nothing_is_not_reconciliation, true);
  assert.equal(review.global_rules.where_not_exists_is_not_reconciliation, true);
  assert.equal(review.global_rules.existing_key_conflict_is_a_hard_stop, true);
  assert.equal(review.global_rules.sql_generated, false);
  assert.equal(review.global_rules.production_execution_allowed, false);
  assert.equal(review.exact_live_conflicts.queried, false);

  const entitlement = review.source_seed_targets["public.plan_entitlements"];
  assert.equal(entitlement.migration_insert_payload.limit_value, 1);
  assert.deepEqual(entitlement.migration_insert_payload.config, { enabled: true });
  assert.match(entitlement.existing_key_behavior, /remain unchanged/i);
  assert.equal(entitlement.execution_allowed, false);
  assert.match(entitlement.insert_semantics, /WHERE NOT EXISTS/i);
  assert.equal(entitlement.migration_source_exact_default_for_selected_keys.length, 3);

  const badge = review.source_seed_targets["public.badges"];
  assert.match(badge.insert_semantics, /DO NOTHING/i);
  assert.equal(badge.approved_source_definitions.length, 6);
  assert.match(badge.existing_key_behavior, /remain unchanged/i);
  assert.match(badge.dependency_notes.join(" "), /ON DELETE RESTRICT/i);
  assert.equal(badge.execution_allowed, false);

  const referral = review.source_seed_targets["private.referral_program_settings"];
  assert.match(referral.insert_semantics, /DO NOTHING/i);
  assert.deepEqual(referral.owner_enumerated_defaults, { is_active: true, base_reward_amount: 5, updated_by: null });
  assert.match(referral.existing_key_behavior, /remain unchanged/i);
  assert.match(referral.approval_boundary, /milestone_tiers/i);
  assert.equal(referral.execution_allowed, false);

  assert.match(entitlementSettingsMigration, /WHERE NOT EXISTS\s*\(SELECT 1 FROM public\.plan_entitlements/i);
  assert.match(badgeSeedMigration, /ON CONFLICT\s*\(code\)\s*DO NOTHING/i);
  assert.match(referralSettingsMigration, /ON CONFLICT\s*\(id\)\s*DO NOTHING/i);
  assert.match(referralPromoMigration, /ADD COLUMN IF NOT EXISTS milestone_tiers jsonb NOT NULL DEFAULT/i);
});


test("source seed manifest matches complete migration payloads and all secondary uniqueness/default rules", () => {
  const review = JSON.parse(readFileSync(
    new URL("../../../docs/security/AUTH-STAGE-7-SEED-CONFLICT-SEMANTICS-2026-12-09.json", import.meta.url),
    "utf8",
  ));
  const entitlement = review.source_seed_targets["public.plan_entitlements"];
  assert.equal(entitlement.migration_source_exact_default_for_selected_keys.length, 3);
  for (const key of entitlement.migration_source_exact_default_for_selected_keys) {
    const statement = "INSERT INTO public.plan_entitlements(plan_code,capability,limit_value,config) " +
      "SELECT '" + key.plan_code + "','" + key.capability + "'," +
      key.limit_value + ",'" + JSON.stringify(key.config) + "'::jsonb";
    assert.ok(entitlementSettingsMigration.includes(statement), key.plan_code + "/" + key.capability);
  }

  const badge = review.source_seed_targets["public.badges"];
  assert.match(badgeSeedMigration, /code text not null unique/i);
  assert.match(badgeSeedMigration, /slug text not null unique/i);
  assert.deepEqual(badge.additional_unique_keys, ["slug"]);
  assert.match(badge.conflict_action, /different row already using one of the six source slugs/i);
  assert.match(badge.conflict_action, /ON CONFLICT \(code\) DO NOTHING/i);
  assert.match(badgeShopMigration, /add column if not exists is_purchasable boolean not null default false/i);
  assert.deepEqual(badge.implicit_schema_defaults, {
    created_by: null,
    icon_url: null,
    is_purchasable: false,
    id: "gen_random_uuid()",
    created_at: "now()",
    updated_at: "now()",
  });
  for (const definition of badge.approved_source_definitions) {
    const fields = [
      definition.code, definition.name, definition.slug, definition.description,
      definition.icon_emoji, definition.category, definition.rarity,
      definition.status, definition.award_type,
    ];
    const sqlValues = "('" + fields.join("','") + "','" +
      JSON.stringify(definition.rule_config) + "'::jsonb)";
    assert.ok(badgeSeedMigration.includes(sqlValues), definition.code);
  }

  const referral = review.source_seed_targets["private.referral_program_settings"];
  assert.deepEqual(referral.owner_enumerated_defaults, {
    is_active: true, base_reward_amount: 5, updated_by: null,
  });
  const tierDefault = referralPromoMigration.match(
    /ADD COLUMN IF NOT EXISTS milestone_tiers jsonb NOT NULL DEFAULT '([\s\S]*?)'::jsonb/i,
  );
  assert.ok(tierDefault, "milestone_tiers migration default is present");
  assert.deepEqual(
    JSON.parse(tierDefault[1]),
    referral.later_schema_defaults_defined_by_migration.milestone_tiers,
  );
  for (const [column, type, value] of [
    ["promo_is_enabled", "boolean", "true"],
    ["promo_title", "text", "'Ajak Teman, Dapatkan Edu Coin!'"],
    ["promo_description", "text", "'Dapatkan {reward} Edu Coin untuk setiap teman yang memenuhi syarat program referral.'"],
    ["promo_badge", "text", "'Bonus Aktif'"],
    ["promo_cta", "text", "'Buka Program Referral'"],
  ]) {
    assert.ok(
      referralPromoMigration.includes("ADD COLUMN IF NOT EXISTS " + column + " " + type + " NOT NULL DEFAULT " + value),
      column,
    );
    assert.equal(referral.later_schema_defaults_defined_by_migration[column], value === "true" ? true : value.slice(1,-1));
  }
  assert.equal(review.global_rules.unique_secondary_key_conflicts_are_hard_stops, true);
  assert.equal(review.global_rules.derived_schema_defaults_are_not_automatically_owner_approved, true);
  assert.equal(review.exact_live_conflicts.badge_slug_presence_queried, false);
  assert.equal(review.guardrails.production_execution_allowed, false);
});


test("row provenance manifest template binds all 125 PKs and stays empty and non-executable", () => {
  const template = JSON.parse(readFileSync(
    new URL("../../../docs/security/AUTH-STAGE-7-ROW-PROVENANCE-MANIFEST-TEMPLATE-2026-12-10.json", import.meta.url),
    "utf8",
  ));
  assert.equal(template.status, "TEMPLATE_ONLY_NO_LIVE_ROW_IDENTITIES_OR_VALUES");
  assert.equal(template.coverage.schema_table_count, 125);
  assert.equal(template.coverage.table_entries, 125);
  assert.equal(template.coverage.selector_dag_table_count, 100);
  assert.equal(template.coverage.selector_references_present, 100);
  assert.equal(template.coverage.tables_without_selector_dag_reference, 25);
  assert.equal(template.coverage.primary_key_metadata_complete, true);
  assert.equal(template.coverage.exact_row_key_values_captured, 0);
  assert.equal(template.entries.length, 125);

  const pkMap = new Map(primaryKeyRowIdentityCatalog.tables.map(entry => [entry.table, entry]));
  const dispositionMap = new Map(zeroStartDispositionDraft.entries.map(entry => [entry.table, entry]));
  const seen = new Set();
  for (const entry of template.entries) {
    assert.equal(seen.has(entry.table), false, entry.table);
    seen.add(entry.table);
    assert.deepEqual(entry.primary_key_columns, pkMap.get(entry.table).primary_key_columns, entry.table);
    assert.equal(entry.primary_key_column_count, entry.primary_key_columns.length, entry.table);
    assert.equal(entry.disposition, dispositionMap.get(entry.table).disposition, entry.table);
    assert.equal(entry.row_candidates.length, 0, entry.table);
    assert.equal(entry.row_keys_captured, false, entry.table);
    assert.equal(entry.row_provenance_complete, false, entry.table);
    assert.equal(entry.retention_review_complete, false, entry.table);
    assert.equal(entry.owner_operation_approval, false, entry.table);
    assert.equal(entry.execution_allowed, false, entry.table);
    assert.deepEqual(entry.row_candidate_contract.primary_key_values_required, entry.primary_key_columns);
    assert.equal(entry.row_candidate_contract.positive_provenance_required, true, entry.table);
    assert.equal(entry.row_candidate_contract.operation_specific_owner_approval_required, true, entry.table);
  }

  for (const table of [
    "public.currency_adjustment_logs",
    "public.badge_audit_logs",
    "public.system_error_events",
  ]) {
    const entry = template.entries.find(x => x.table === table);
    assert.ok(entry.selector_scope_warning, table);
    assert.equal(entry.direct_auth_fk_selector.test_data_classifier, false);
  }
  assert.equal(template.semantics.fk_predicates_are_not_test_provenance, true);
  assert.equal(template.outstanding.exact_row_key_values, "NOT_CAPTURED");
  assert.equal(template.guardrails.live_row_values_read, false);
  assert.equal(template.guardrails.live_row_counts_read, false);
  assert.equal(template.guardrails.production_execution_allowed, false);
});
