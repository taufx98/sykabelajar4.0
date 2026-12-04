import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const secdefDraft = read("docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql");
const aclGenerator = read("scripts/auth-migration/generate-stage3-function-acl-restore.mjs");
const aclGeneratorTest = read("scripts/auth-migration/generate-stage3-function-acl-restore.test.mjs");
const baselineMetadata = read("scripts/auth-migration/stage3-baseline-metadata.sql");

const userRpcDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-33-2026-11-29.md");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");

const targets = [
  { signature:"can_change_display_name(uuid)", name:"can_change_display_name", source:"0722fcd97ab1c9ead048fa5fe15b37b9", definition:"4f278f6736515c7df8fad80c5426d7f9", language:"sql", returns:"boolean", config:['search_path=public, private'] },
  { signature:"get_my_learning_insights()", name:"get_my_learning_insights", source:"24779c6a5ee657296bde88530468e30a", definition:"c4c68545cf81a9057547f30f8b21f039", language:"plpgsql", returns:"jsonb", config:['search_path=public, private, pg_catalog'] },
];

assert.equal(inventory.functions.length, 202);
for (const target of targets) {
  const entry = inventory.functions.find(fn => fn.signature === target.signature);
  assert.ok(entry, "immutable inventory missing " + target.signature);
  assert.equal(entry.source_md5, target.source);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.language, target.language);
  assert.equal(entry.returns, target.returns);
  assert.deepEqual(entry.config, target.config);
  assert.equal(entry.anon_execute, false);
  assert.equal(entry.authenticated_execute, true);
  assert.equal(entry.service_role_execute, true);
  assert.deepEqual([...entry.acl].sort(), ["postgres=X/postgres","authenticated=X/postgres","service_role=X/postgres"].sort());
  assert.ok(report.includes(target.signature));
  assert.ok(report.includes(target.source));
  assert.ok(report.includes(target.definition));
}

function extractFunction(source, name) {
  const pattern = new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  );
  return source.match(pattern)?.[0] ?? "";
}

// New Tranche 33 replacement: the issuer denial is the first CASE branch,
// ahead of auth.uid(), the Admin override and the protected profile lookup.
const canPreflight = secdefDraft.match(
  /DO \$stage7_can_change_display_name_fingerprint_preflight\$[\s\S]*?\$stage7_can_change_display_name_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(canPreflight, "missing exact Production fingerprint/ACL preflight for can_change_display_name");
assert.ok(aclGenerator.includes('["public.can_change_display_name", "public.can_change_display_name(uuid)"]'));
assert.ok(aclGenerator.includes("all 61 reviewed auth identity"));
assert.ok(baselineMetadata.includes("'can_change_display_name'"));
assert.ok(aclGeneratorTest.includes("REVOKE ALL PRIVILEGES ON FUNCTION public.can_change_display_name(uuid)"));
assert.ok(aclGeneratorTest.includes("GRANT EXECUTE ON FUNCTION public.can_change_display_name(uuid)"));

assert.match(canPreflight, /0722fcd97ab1c9ead048fa5fe15b37b9/);
assert.match(canPreflight, /search_path=public, private/);
assert.ok(canPreflight.includes("pg_catalog.aclexplode"));
assert.ok(canPreflight.includes("acl.grantee = 0 THEN 'PUBLIC'"));
assert.ok(canPreflight.includes("'authenticated=EXECUTE/postgres'"));
assert.ok(canPreflight.includes("'postgres=EXECUTE/postgres'"));
assert.ok(canPreflight.includes("'service_role=EXECUTE/postgres'"));
assert.ok(!canPreflight.includes("has_function_privilege("));
const canChange = extractFunction(secdefDraft, "can_change_display_name");
assert.ok(canChange, "missing issuer-guarded can_change_display_name replacement");
assert.match(canChange, /LANGUAGE sql[\s\S]*?STABLE[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path TO 'public', 'private'/i);
const canIssuer = canChange.indexOf("private.current_user_is_better_auth()");
const canSubject = canChange.indexOf("(SELECT auth.uid())");
const canProfile = canChange.indexOf("FROM public.profiles");
assert.ok(canIssuer >= 0 && canIssuer < canSubject && canSubject < canProfile,
  "display-name issuer check must precede subject/admin/profile evaluation");
assert.ok(regression.includes(
  "UPDATE public.profiles\nSET last_name_change = now() - interval '8 days'\nWHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;",
), "Better Auth positive eligibility fixture must be beyond the seven-day cooldown");
assert.ok(regression.includes("STAGE3_BETTER_AUTH_CAN_CHANGE_DISPLAY_NAME_COOLDOWN_BYPASSED"),
  "fresh profile must retain the seven-day display-name cooldown");
assert.match(canChange, /WHEN NOT private\.current_user_is_better_auth\(\) THEN FALSE/i);
assert.match(canChange, /interval '7 days'/i);

// Tranche 24 already accepted is_active_admin(uuid); recheck its issuer-first
// replacement here as a control without adding it to this tranche's count.
const tranche24 = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-24-2026-11-29.md");
assert.ok(tranche24.includes("is_active_admin(uuid)"), "Tranche 24 prior acceptance for is_active_admin must remain explicit");
const isAdmin = extractFunction(secdefDraft, "is_active_admin");
assert.ok(isAdmin);
assert.match(isAdmin, /WHEN NOT private\.current_user_is_better_auth\(\) OR p_uid IS NULL THEN FALSE/i);
assert.ok(isAdmin.indexOf("private.current_user_is_better_auth()") < isAdmin.indexOf("FROM public.user_roles"));
assert.match(isAdmin, /JOIN private\.app_users au ON au\.id = ur\.user_id/i);
assert.match(isAdmin, /au\.identity_origin = 'better_auth'/i);

// Existing Stage 3 user-RPC replacement guards personal learning insights
// before reading attempts or participants.
const learning = extractFunction(userRpcDraft, "get_my_learning_insights");
assert.ok(learning);
assert.match(learning, /private\.current_user_is_better_auth\(\)/);
assert.ok(learning.indexOf("private.current_user_is_better_auth()") < learning.toLowerCase().indexOf("from public.attempts"));
assert.match(regression, /'public\.get_my_learning_insights\(\)'/);

// Runtime regression covers the newly guarded helper and existing identity RPCs.
assert.match(regression, /STAGE3_LEGACY_CAN_CHANGE_DISPLAY_NAME_ALLOWED/);
assert.match(regression, /STAGE3_BETTER_AUTH_CAN_CHANGE_DISPLAY_NAME_DENIED/);
assert.match(regression, /STAGE3_LEGACY_ISSUER_IS_ACTIVE_ADMIN_ALLOWED/);
assert.match(regression, /STAGE3_BETTER_AUTH_IS_ACTIVE_ADMIN_DENIED/);
assert.match(regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(regression, /STAGE3_BETTER_AUTH_USER_RPC_REJECTED/);
assert.match(regression, /ROLLBACK;/);

// No exact signature from this tranche was accepted in an earlier manual
// review. Stage 14/28 technical drafts alone do not imply a manual-count entry.
const priorManualReports = [
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-01-2026-11-23.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-02-2026-11-23.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-03-2026-11-23.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-04-2026-11-23.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-05-2026-11-23.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHES-06-10-2026-11-25.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-11-2026-11-24.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-12-2026-11-25.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-13-2026-11-25.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-14-2026-11-25.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-15-2026-11-25.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-16-2026-11-27.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-17-2026-11-27.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-18-2026-11-27.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-19-2026-11-28.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-20-2026-11-28.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-21-2026-11-28.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-22-2026-11-28.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-23-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-24-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-25-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-26-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-27-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-29-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-30-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-31-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-32-2026-11-29.md",
].map(read);
for (const previousReport of priorManualReports) {
  for (const target of targets) {
    assert.ok(!previousReport.includes(target.signature), "duplicate prior-tranche signature " + target.signature);
  }
}

assert.ok(gate.includes("202/202 exact signatures accepted (100%)"),
  "Audit gate must record Tranche 44 acceptance after the exact-merge protected baseline.");
assert.match(gate, /Final acceptance — Tranche 44 and exact 202-signature review — 4 December 2026/);
assert.match(prWorkflow, /stage7-profile-admin-helper-issuer-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /stage7-profile-admin-helper-issuer-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /Test Stage 7 profile\/Admin helper issuer review/);
console.log("Stage 7 Tranche 33 two-new-signature review contract passed; Tranche 24 Admin helper rechecked without recount.");
