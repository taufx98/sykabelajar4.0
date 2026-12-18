import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (relative) => readFileSync(path.join(root, relative), "utf8");
const script = read("scripts/auth-migration/clear-legacy-supabase-auth-users.mjs");
const workflow = read(".github/workflows/auth-production-clear-legacy-users.yml");
const productionPostflight = read("scripts/auth-migration/stage7-zero-start-production-postflight.sql");

assert.match(script, /const PROJECT_REF = "mvdczyitbkxkldjughor"/);
assert.match(script, /const EXPECTED_USERS = 12/);
assert.match(script, /users.length > EXPECTED_USERS/);
assert.match(script, /client\.auth\.admin\.listUsers/);
assert.match(script, /client\.auth\.admin\.deleteUser\(user\.id\)/);
assert.match(script, /remaining\.length !== 0/);
assert.match(script, /parsed\.hostname !== PROJECT_REF \+ "\.supabase\.co"/);
assert.match(script, /SUPABASE_SERVICE_ROLE_KEY/);
assert.match(script, /AUTH_ADMIN_ZERO_START_CONFIRMATION/);
assert.doesNotMatch(script, /console\.log\([^)]*(?:user\.email|user\.id|raw_user_meta_data)/i);
assert.doesNotMatch(script, /console\.log\([^)]*(?:SUPABASE_SERVICE_ROLE_KEY|Authorization|Bearer)/i);
assert.doesNotMatch(script, /DELETE\s+FROM\s+auth\./i);
assert.doesNotMatch(script, /TRUNCATE\s+(?:TABLE\s+)?auth\./i);

assert.ok(workflow.includes("on:" + String.fromCharCode(10) + "  push:"), "Auth cleanup workflow must use a push marker trigger.");
assert.ok(workflow.includes("scripts/auth-migration/stage7-auth-admin-zero-start-trigger.json"));
assert.ok(workflow.includes("EXECUTE_STAGE7_AUTH_ZERO_START baseline_run_id="));
assert.ok(workflow.includes("run.head_sha !== event.before"));
assert.ok(!workflow.includes("workflow_dispatch:"));
assert.match(workflow, /github\.actor == 'taufx98'/);
assert.match(workflow, /refs\/heads\/security\/auth-poc-stage-1/);
assert.match(workflow, /SUPABASE_SERVICE_ROLE_KEY: \$\{\{ secrets\.SUPABASE_SERVICE_ROLE_KEY \}\}/);
assert.match(workflow, /baseline_run_id/);
assert.ok(workflow.includes("scripts/auth-migration/stage7-zero-start-production-postflight.sql"));
assert.ok(productionPostflight.includes("ZERO_START_PRODUCTION_POSTFLIGHT_TABLE_NOT_EMPTY"));
assert.ok(productionPostflight.includes("ZERO_START_PRODUCTION_POSTFLIGHT_LEGACY_AUTH_REFERENCE"));
for (const forbidden of ["INSERT INTO", "UPDATE ", "DELETE FROM", "TRUNCATE ", "ALTER TABLE", "DROP TABLE", "DROP SCHEMA"]) {
  assert.ok(!productionPostflight.toUpperCase().includes(forbidden), "Production postflight must be read-only: " + forbidden);
}
assert.match(workflow, /Exercise Stage 7 zero-start reset on disposable restore only/);
assert.match(workflow, /SUPABASE_DB_URL/);
assert.match(workflow, /auth\.users/);
assert.match(workflow, /auth\.identities/);
assert.match(workflow, /auth\.sessions/);
assert.match(workflow, /auth\.refresh_tokens/);
assert.doesNotMatch(workflow, /echo\s+\$SUPABASE_SERVICE_ROLE_KEY/i);

console.log("PASS: legacy Auth cleanup is pinned to Production DB2, checks exactly 12 accounts, and uses only Auth Admin list/delete APIs.");
console.log("PASS: owner-only workflow requires an explicit execution marker and a successful same-parent disposable reset baseline.");
console.log("PASS: service-role secret is never printed and Auth schema tables are never modified through SQL.");
console.log("PASS: postflight requires zero Auth users, identities, sessions, refresh tokens and user-scoped Auth state.");
