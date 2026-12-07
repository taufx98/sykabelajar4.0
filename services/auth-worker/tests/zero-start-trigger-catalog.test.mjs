import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { summarizeForeignKeyGraph, verifyLiveCatalog } from "../../../scripts/auth-migration/verify-live-app-foreign-key-catalog.mjs";

const snapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-trigger-catalog.json", import.meta.url),
  "utf8",
));
const appForeignKeySnapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-foreign-key-catalog.json", import.meta.url),
  "utf8",
));
const zeroStartPlan = readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md", import.meta.url),
  "utf8",
);
const zeroStartDispositionDraft = JSON.parse(readFileSync(
  new URL("../../../docs/security/AUTH-STAGE-7-ZERO-START-TABLE-DISPOSITION-DRAFT.json", import.meta.url),
  "utf8",
));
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


test("protected baseline live-FK drift verifier accepts the reviewed graph and rejects drift", () => {
  const verified = verifyLiveCatalog(appForeignKeySnapshot, appForeignKeySnapshot, zeroStartPlan);
  assert.equal(verified.edge_count, 147);
  assert.equal(verified.table_count, 102);
  assert.equal(verified.order_violations.length, 0);
  assert.equal(verified.unvalidated.length, 4);

  const changed = structuredClone(appForeignKeySnapshot);
  changed.foreign_keys[0].on_delete =
    changed.foreign_keys[0].on_delete === "CASCADE" ? "NO ACTION" : "CASCADE";
  assert.throws(
    () => verifyLiveCatalog(changed, appForeignKeySnapshot, zeroStartPlan),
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
