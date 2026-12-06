import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const snapshot = JSON.parse(readFileSync(
  new URL("../../../scripts/auth-migration/live-app-trigger-catalog.json", import.meta.url),
  "utf8",
));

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
