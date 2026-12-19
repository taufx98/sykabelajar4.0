import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (relativePath) => readFileSync(path.join(root, relativePath), "utf8");
const readJson = (relativePath) => JSON.parse(read(relativePath));

const runbook = read("docs/security/AUTH-STAGE-7-PRODUCTION-CUTOVER-RUNBOOK.md");
const bootstrap = read("docs/security/AUTH-PRODUCTION-EMAIL-AND-FIRST-ADMIN-BOOTSTRAP.md");
const identityDraft = read("docs/security/AUTH-STAGE-3-IDENTITY-ROOT-DRAFT.sql");
const productionConfig = read("services/auth-worker/wrangler.production.toml");
const ownerDecision = readJson("docs/security/AUTH-STAGE-7-OWNER-ZERO-START-DECISIONS-2026-12-09.json");
const rowManifest = readJson("docs/security/AUTH-STAGE-7-ROW-PROVENANCE-MANIFEST-TEMPLATE-2026-12-10.json");
const retentionReview = readJson("docs/security/AUTH-STAGE-7-AUDIT-RETENTION-SOURCE-REVIEW-2026-12-09.json");

const deployedVersion = "32660129-11b2-4239-813c-415dca42ae0f";
const deploymentRun = "48983076429";
const currentSnapshot = runbook.split("## Superseding verified snapshot — 19 December 2026")[1]?.split("\n---\n")[0] ?? "";
const bootstrapSnapshot = bootstrap.split("## Current superseding snapshot — 19 December 2026")[1]?.split("\n---\n")[0] ?? "";

assert.ok(currentSnapshot.length > 0, "Stage 7 runbook must have the current verified snapshot.");
assert.match(currentSnapshot, new RegExp(deployedVersion.replaceAll("-", "\\-")));
assert.match(currentSnapshot, new RegExp(deploymentRun));
assert.match(currentSnapshot, /Production Worker source deployment is complete/i);
assert.match(currentSnapshot, /Production SendPulse bootstrap is still a separate pending operation/i);
assert.ok(currentSnapshot.includes("**21/27 (77.8%)**"), "The current snapshot must show 21/27 completion after Stage 3 Production identity/FK cutover.");
assert.match(currentSnapshot, /Workflow #49705259379/);
assert.match(currentSnapshot, /95\/95 job steps successful and zero failures/i);
assert.match(currentSnapshot, /zero imported user rows/i);
assert.match(currentSnapshot, /owner-approved table-scoped zero-start reset supersedes the older row-by-row candidate template/i);
assert.match(currentSnapshot, /Stage 3 Production DB2 identity-root and FK cutover completed/i);
assert.match(currentSnapshot, /69\/69 validated, 0 missing, 0 extra, 0 metadata mismatch/i);
assert.match(currentSnapshot, /five successful Supabase migrations were recorded/i);
assert.match(currentSnapshot, /AUTH_SIGNUP_DISABLED=true/i);
assert.match(currentSnapshot, /SUPABASE_PROVISIONING_ENABLED=false/i);
assert.match(currentSnapshot, /all 19 user-scoped Auth tables empty/i);
assert.match(currentSnapshot, /Owner zero-start clarification — 19 December 2026/i);
assert.match(currentSnapshot, /must not reuse, copy, restore, import or attach any old\/dummy\/test account/i);
assert.match(currentSnapshot, /User-linked application state starts empty/i);
assert.match(currentSnapshot, /owner-approved table-scoped zero-start reset supersedes the older row-by-row candidate template/i);
assert.match(currentSnapshot, /Auth Admin cleanup \[#50421068663\]/i);
assert.match(currentSnapshot, /all 19 user-scoped Auth tables empty/i);

const checklistStart = runbook.indexOf("## 9. Final GO / NO-GO checklist");
const checklistEnd = runbook.indexOf("\n## 9A.", checklistStart);
assert.ok(checklistStart >= 0 && checklistEnd > checklistStart, "The official 27-item checklist must remain in the runbook.");
const checklistItems = [...runbook.slice(checklistStart, checklistEnd).matchAll(/^- \[[ x]\] /gm)];
assert.equal(checklistItems.length, 27, "The official Stage 7 checklist must contain exactly 27 items.");
assert.equal(checklistItems.filter((match) => match[0].startsWith("- [x]")).length, 21, "Completed checklist count must match the 21/27 status.");
assert.doesNotMatch(currentSnapshot, /not yet deployed|deploy (?:the )?Worker again/i);

assert.ok(bootstrapSnapshot.length > 0, "Production bootstrap guide must have the current verified snapshot.");
assert.match(bootstrapSnapshot, new RegExp(deployedVersion.replaceAll("-", "\\-")));
assert.match(bootstrapSnapshot, new RegExp(deploymentRun));
assert.match(bootstrapSnapshot, /Do not run another Worker deploy/i);
assert.match(bootstrapSnapshot, /Do not repeat any staging setup or test/i);
assert.ok(bootstrapSnapshot.includes("`AUTH_SIGNUP_DISABLED=true`"));
assert.ok(bootstrapSnapshot.includes("`SUPABASE_PROVISIONING_ENABLED=false`"));
assert.match(bootstrapSnapshot, /Stage 3 core identity-root\/FK cutover is complete on Production DB2/i);
assert.match(bootstrapSnapshot, /\*\*69\/69\*\* application FKs/i);
assert.match(bootstrapSnapshot, /\*\*0\*\* application FKs still reference `auth\.users`/i);
assert.match(bootstrapSnapshot, /Production SendPulse SMTP Free sender bootstrap is still pending/i);
assert.match(bootstrapSnapshot, /Production app\/auth cutover remains \*\*NO-GO\*\*/i);
assert.doesNotMatch(bootstrapSnapshot, /Stage 3 DB2 identity root\/FK\/trigger DDL.*remain separate NO-GO gates/i);
assert.doesNotMatch(bootstrapSnapshot, /DB2 Stage 3 identity\/FK\/issuer DDL is not applied/i);
assert.match(bootstrap, /Enable Production provisioning after Stage 3 and SendPulse bootstrap/);
assert.match(bootstrap, /ENABLE-PRODUCTION-PROVISIONING-sykabelajar-auth-prod-DB2-IDENTITY-ROOT-SENDPULSE/);
assert.match(bootstrap, /Stage 3 core Production DB2 identity-root\/FK\/trigger DDL \*\*has been applied and verified\*\*/);
assert.match(bootstrap, /separate explicit owner approval for the Production issuer\/security DDL/);
assert.match(bootstrap, /AUTH-STAGE-7-ORGANIZER-SERIAL-ISSUER-GUARDS-DRAFT\.sql/);
assert.match(bootstrap, /AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT\.sql/);
assert.match(bootstrap, /AUTH-STAGE-7-DAILY-REWARD-HELPER-ACL-DRAFT\.sql/);
assert.match(bootstrap, /AUTH-STAGE-7-OWNER-SCOPED-PAYMENT-ISSUER-GUARDS-DRAFT\.sql/);
assert.match(bootstrap, /AUTH-STAGE-7-POST-STAGE3-USER-RPC-ISSUER-GUARDS-DRAFT\.sql/);
assert.match(bootstrap, /fix_admin_create_organizer_pgcrypto_search_path\.sql/);
assert.match(bootstrap, /Do not run any of these Production DDL drafts merely because the disposable baseline passed/);
assert.match(bootstrap, /first-Admin grant must not run before every required regression passes/);

assert.match(productionConfig, /^AUTH_SIGNUP_DISABLED = "true"$/m);
assert.match(productionConfig, /^SUPABASE_PROVISIONING_ENABLED = "false"$/m);
assert.match(productionConfig, /^AUTH_EMAIL_PROVIDER = "managed"$/m);

assert.equal(ownerDecision.status, "OWNER_DECISIONS_RECORDED_NON_EXECUTABLE");
assert.equal(ownerDecision.audit.owner_choice, "clear");
assert.equal(ownerDecision.configuration_and_seed.owner_choice, "recommended");
assert.equal(ownerDecision.catalog_and_content.owner_choice, "recreate");
assert.equal(ownerDecision.guardrails.production_execution_allowed, false);
assert.equal(ownerDecision.guardrails.sql_generated, false);
assert.equal(ownerDecision.guardrails.selector_execution_allowed, false);
assert.equal(ownerDecision.guardrails.row_counts_read, false);
assert.equal(ownerDecision.guardrails.live_row_values_read, false);
assert.equal(ownerDecision.remaining_gates.length, 5);

for (const table of ["public.currency_adjustment_logs", "public.badge_audit_logs", "public.system_error_events"]) {
  assert.equal(ownerDecision.audit.tables[table].execution_allowed, false, `${table} remains gated by row provenance and retention.`);
  assert.ok(ownerDecision.audit.tables[table].preconditions.length >= 3);
}
assert.deepEqual(
  ownerDecision.configuration_and_seed.tables["public.plan_entitlements"].approved_source_keys,
  [
    { plan_code: "PREMIUM", capability: "essay_ai_assessment" },
    { plan_code: "PRO", capability: "twibbon_canvas" },
    { plan_code: "PREMIUM", capability: "twibbon_canvas" },
  ],
);
assert.deepEqual(
  ownerDecision.configuration_and_seed.tables["public.badges"].approved_source_codes,
  [
    "COMPETITION_MASTER",
    "SEVEN_DAY_STREAK",
    "PREMIUM_MEMBER",
    "CERTIFIED_STUDENT",
    "COMMUNITY_CONTRIBUTOR",
    "EVENT_SPECIAL",
  ],
);
assert.deepEqual(
  ownerDecision.configuration_and_seed.tables["private.referral_program_settings"].approved_defaults,
  { is_active: true, base_reward_amount: 5, updated_by: null },
);
for (const table of ["public.schools", "public.academic_seasons", "public.commerce_products", "public.daily_tasks"]) {
  assert.equal(ownerDecision.catalog_and_content.tables[table].execution_allowed, false);
  assert.ok(ownerDecision.catalog_and_content.tables[table].required_input);
}

assert.equal(rowManifest.status, "TEMPLATE_ONLY_NO_LIVE_ROW_IDENTITIES_OR_VALUES");
assert.equal(rowManifest.coverage.table_entries, 125);
assert.equal(rowManifest.entries.length, 125);
for (const entry of rowManifest.entries) {
  assert.deepEqual(entry.row_candidates, [], `${entry.table} must not acquire live row keys in this template.`);
  assert.equal(entry.row_keys_captured, false);
  assert.equal(entry.row_provenance_complete, false);
  assert.equal(entry.retention_review_complete, false);
  assert.equal(entry.fk_trigger_review_complete, false);
  assert.equal(entry.execution_window_preflight_complete, false);
  assert.equal(entry.owner_operation_approval, false);
  assert.equal(entry.execution_allowed, false);
}

assert.equal(retentionReview.status, "STATIC_SOURCE_REVIEW_COMPLETE_ROW_PROVENANCE_AND_RETENTION_SIGNOFF_PENDING");
assert.equal(retentionReview.guardrails.production_execution_allowed, false);
assert.match(identityDraft, /CREATE TABLE private\.app_users/i);
for (const trigger of [
  "on_auth_user_created",
  "trg_referral_signup_attribution",
  "trg_referral_email_confirmed",
]) {
  assert.match(identityDraft, new RegExp(`DROP TRIGGER IF EXISTS ${trigger} ON auth\\.users`));
}
assert.match(identityDraft, /-- DRAFT ONLY/i);
assert.match(identityDraft, /COMMIT;/);
assert.match(identityDraft, /No SELECT from auth\.users, legacy-account backfill/i);

console.log("PASS: current Production Worker/closed-gate state, 21/27 Stage 7 checklist, Stage 3 Production FK cutover and RPC boundaries, owner zero-start boundaries, 125-table fail-closed manifest and audit retention gates are synchronized.");
