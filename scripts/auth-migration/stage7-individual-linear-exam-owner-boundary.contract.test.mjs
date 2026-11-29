import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (relativePath) =>
  readFileSync(path.join(here, "../../", relativePath), "utf8");

const triage = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const userDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const issuerRegression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const regression = read("scripts/auth-migration/stage7-individual-linear-exam-owner-boundary.regression.sql");
const individualExamMigration = read("supabase/migrations/20261021140005_organizer_exam_simulation_same_tables.sql");
const stage3SecurityDefinerDraft = read("docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");

const targets = [
  {
    signature: "answer_linear_exam_question(uuid,uuid,jsonb,boolean)",
    name: "answer_linear_exam_question",
    sourceMd5: "4c51c354d8d5215a59f61199bc049966",
    definitionMd5: "e40beb731fbd907afaa7f1b473624c18",
  },
  {
    signature: "get_linear_exam_state(uuid)",
    name: "get_linear_exam_state",
    sourceMd5: "1f223da47c6beffbf91f135ff337cd2d",
    definitionMd5: "3dd5c54691f880464dd6858bae93ed7a",
  },
  {
    signature: "resolve_linear_exam_timeout(uuid)",
    name: "resolve_linear_exam_timeout",
    sourceMd5: "f037f3c64c2c4299a23822eb76dabc97",
    definitionMd5: "0c453099fafedf5793f06f91ec59ff8b",
  },
  {
    signature: "save_linear_exam_draft(uuid,uuid,jsonb)",
    name: "save_linear_exam_draft",
    sourceMd5: "4c1b2b538754dfc3bdc1d90e0334d7f3",
    definitionMd5: "d8d48d7307955f2578452fbfc828a9a9",
  },
  {
    signature: "skip_linear_exam_question(uuid)",
    name: "skip_linear_exam_question",
    sourceMd5: "a616c554cc550c57dab2fb4517948b34",
    definitionMd5: "5dfd77a010f4a94daa604db339ec6dbc",
  },
  {
    signature: "start_linear_exam_attempt(uuid)",
    name: "start_linear_exam_attempt",
    sourceMd5: "04edc4504123d2afddd186c1d3fa750e",
    definitionMd5: "8a7c520a386687f4a1696f9cd4200a1c",
  },
];

const previousReports = [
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
].map(read);

function extractFunction(source, name, schema = "public") {
  const marker = "CREATE OR REPLACE FUNCTION " + schema + "." + name + "(";
  const start = source.toLowerCase().indexOf(marker.toLowerCase());
  if (start < 0) return "";
  const end = source.indexOf("$function$;", start);
  return end > start ? source.slice(start, end + 11) : "";
}

assert.equal(triage.functions.length, 202);
assert.equal(targets.length, 6);

for (const target of targets) {
  const entry = triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Exact signature missing from immutable triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5, "Production source fingerprint drift: " + target.signature);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.suggestedClassification, "better_auth_user");
  assert.deepEqual(entry.searchPathConfig, ['search_path=""']);
  assert.equal(entry.execute.anon, false);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);

  const previousMentions = previousReports.filter((report) =>
    report.includes(target.sourceMd5) || report.includes(target.signature)
  );
  assert.equal(previousMentions.length, 0,
    "Tranche 28 duplicates a previously accepted signature: " + target.signature);

  const replacement = extractFunction(userDraft, target.name);
  assert.ok(replacement, "Stage 3 user-RPC issuer replacement missing: " + target.signature);
  assert.match(replacement, /SECURITY DEFINER/i);
  assert.match(replacement, /SET search_path TO ''/i);
  const issuerGuard = replacement.indexOf("private.current_user_is_better_auth()");
  assert.ok(issuerGuard >= 0, "Better Auth issuer guard missing: " + target.signature);

  if (target.name === "start_linear_exam_attempt") {
    assert.ok(issuerGuard < replacement.indexOf("from public.attempts"));
    assert.match(replacement, /a\.participant_id = v_uid/i);
    assert.match(replacement, /a\.competition_id = p_competition_id/i);
  } else {
    const ownerGuard = replacement.indexOf("private.assert_individual_linear_exam_access(p_attempt_id)");
    assert.ok(ownerGuard > issuerGuard,
      "Issuer guard must precede private owner helper: " + target.signature);
    assert.match(replacement, /private\.assert_individual_linear_exam_access\(p_attempt_id\)/);
  }

  assert.ok(
    issuerRegression.includes("'public." + target.signature + "'"),
    "Existing 68-function legacy issuer regression missing " + target.signature
  );
  assert.ok(
    issuerRegression.split("'public." + target.signature + "'").length - 1 >= 2,
    "Existing legacy and Better Auth regression loops must both include " + target.signature
  );
}

const privateHelperStart = individualExamMigration.indexOf(
  "create or replace function private.assert_individual_linear_exam_access("
);
const privateHelperEnd = individualExamMigration.indexOf("$;", privateHelperStart);
const privateAccessHelper = privateHelperStart >= 0 && privateHelperEnd > privateHelperStart
  ? individualExamMigration.slice(privateHelperStart, privateHelperEnd + 2)
  : "";
assert.ok(privateAccessHelper, "Private individual-attempt access helper migration missing");
assert.match(privateAccessHelper, /v_attempt\.is_preview/i);
assert.match(privateAccessHelper, /v_attempt\.preview_owner_id is distinct from v_uid/i);
assert.match(privateAccessHelper, /v_attempt\.participant_id is distinct from v_uid/i);
assert.match(privateAccessHelper, /ATTEMPT_NOT_FOUND/);
assert.match(individualExamMigration, /revoke all on function private\.assert_individual_linear_exam_access\(uuid\) from public, anon, authenticated/i);

const stage3HelperStart = stage3SecurityDefinerDraft.indexOf(
  "CREATE OR REPLACE FUNCTION private.assert_individual_linear_exam_access("
);
const stage3HelperEnd = stage3SecurityDefinerDraft.indexOf("$function$;", stage3HelperStart);
const stage3PrivateAccessHelper = stage3HelperStart >= 0 && stage3HelperEnd > stage3HelperStart
  ? stage3SecurityDefinerDraft.slice(stage3HelperStart, stage3HelperEnd + 11)
  : "";
assert.ok(stage3PrivateAccessHelper, "Stage 3 issuer-aware private helper replacement missing");
assert.match(stage3PrivateAccessHelper, /private\.current_user_is_better_auth\(\)/);
assert.match(stage3PrivateAccessHelper, /v_attempt\.is_preview/i);
assert.match(stage3PrivateAccessHelper, /v_attempt\.preview_owner_id IS DISTINCT FROM v_uid/i);
assert.match(stage3PrivateAccessHelper, /v_attempt\.participant_id IS DISTINCT FROM v_uid/i);
assert.ok(
  stage3PrivateAccessHelper.indexOf("private.current_user_is_better_auth()") <
  stage3PrivateAccessHelper.toLowerCase().indexOf("from public.attempts")
);

for (const marker of [
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_MISSING",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_METADATA_FAILED",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_GUARDS_FAILED",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_ACL_FAILED",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_METADATA_OR_ACL_FAILED",
  "STAGE7_TRANCHE28_FOREIGN_ATTEMPT_NOT_DENIED",
  "STAGE7_TRANCHE28_FOREIGN_START_ATTEMPT_BOUNDARY_FAILED",
  "STAGE7_TRANCHE28_FOREIGN_START_CREATED_ATTEMPT",
  "STAGE7_TRANCHE28_OWNER_POSITIVE_CONTROL_FAILED",
  "STAGE7_TRANCHE28_OWNER_START_ATTEMPT_POSITIVE_CONTROL_FAILED",
  "STAGE7_TRANCHE28_LEGACY_ISSUER_NOT_DENIED",
  "ATTEMPT_NOT_FOUND",
  "EXAM_RUNTIME_NOT_FOUND",
  "REGISTRATION_NOT_APPROVED",
  "EXAM_HAS_NO_PUBLISHED_QUESTIONS",
  "BETTER_AUTH_ISSUER_REQUIRED",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "Missing individual exam runtime assertion: " + marker);

for (const marker of [
  "f2800000-0000-4280-8280-000000000001",
  "f2800000-0000-4280-8280-000000000002",
  "f2800000-0000-4280-8280-000000000011",
  "f2800000-0000-4280-8280-000000000012",
  "stage7-tranche28-individual-exam-owner-probe",
]) assert.ok(regression.includes(marker), "Missing isolated fixture marker: " + marker);

const runtimeStep = "Run Stage 7 individual linear-exam owner boundary acceptance on disposable restore only";
const runtimeStepPosition = baselineWorkflow.indexOf("name: " + runtimeStep);
const stage3AcceptancePosition = baselineWorkflow.indexOf("name: Run Stage 3 trusted-issuer RLS acceptance on disposable restore");
const certContractPosition = baselineWorkflow.indexOf("name: Test Stage 7 public certificate verification RPC retirement contract");
assert.ok(runtimeStepPosition > stage3AcceptancePosition && runtimeStepPosition < certContractPosition,
  "Individual exam owner regression must run after Stage 3 issuer/RLS guards and before the remaining Stage 7 acceptance steps.");
assert.ok(baselineWorkflow.includes("stage7-individual-linear-exam-owner-boundary.regression.sql"));
assert.ok(prWorkflow.includes("stage7-individual-linear-exam-owner-boundary.contract.test.mjs"));

console.log("Stage 7 Tranche 28 individual linear-exam owner-boundary contract passed: six Production fingerprints, issuer-first guards, normal/preview attempt ownership and rollback regression are pinned.");
