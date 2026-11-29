import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const userRpcDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const securityDefinerDraft = read("docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql");
const regression = read("scripts/auth-migration/stage7-individual-linear-exam-owner-boundary.regression.sql");
const tranche28Contract = read("scripts/auth-migration/stage7-individual-linear-exam-owner-boundary.contract.test.mjs");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-32-2026-11-29.md");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");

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

assert.equal(inventory.functions.length, 202);
assert.equal(targets.length, 6);
for (const target of targets) {
  const entry = inventory.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "immutable inventory missing " + target.signature);
  assert.equal(entry.source_md5, target.sourceMd5);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.returns, "jsonb");
  assert.equal(entry.language, "plpgsql");
  assert.deepEqual(entry.config, ['search_path=""']);
  assert.equal(entry.anon_execute, false);
  assert.equal(entry.authenticated_execute, true);
  assert.equal(entry.service_role_execute, true);
  assert.deepEqual(
    [...entry.acl].sort(),
    ["postgres=X/postgres", "authenticated=X/postgres", "service_role=X/postgres"].sort(),
  );
  assert.ok(report.includes(target.signature), "Tranche 32 report missing " + target.signature);
  assert.ok(report.includes(target.sourceMd5), "Tranche 32 report missing Production source hash " + target.signature);
  assert.ok(report.includes(target.definitionMd5), "Tranche 32 report missing definition hash " + target.signature);
}

function extractFunction(source, name, schema = "public") {
  const re = new RegExp(
    "create\\s+or\\s+replace\\s+function\\s+" + schema + "\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  );
  return source.match(re)?.[0] ?? "";
}

for (const target of targets) {
  const replacement = extractFunction(userRpcDraft, target.name);
  assert.ok(replacement, "Stage 3 user-RPC replacement missing " + target.signature);
  assert.match(replacement, /SECURITY DEFINER/i);
  assert.match(replacement, /SET search_path TO ''/i);
  const issuerGuard = replacement.indexOf("private.current_user_is_better_auth()");
  assert.ok(issuerGuard >= 0, "Better Auth issuer guard missing " + target.signature);
  assert.match(replacement, /BETTER_AUTH_ISSUER_REQUIRED/);

  if (target.name === "start_linear_exam_attempt") {
    const firstProtectedRead = replacement.toLowerCase().indexOf("from public.attempts");
    assert.ok(firstProtectedRead > issuerGuard,
      "start_linear_exam_attempt issuer check must precede attempt reads");
    assert.match(replacement, /a\.participant_id = v_uid/i);
    assert.match(replacement, /a\.competition_id = p_competition_id/i);
  } else {
    const ownerGuard = replacement.indexOf("private.assert_individual_linear_exam_access(p_attempt_id)");
    assert.ok(ownerGuard > issuerGuard,
      "issuer guard must precede the private attempt-owner helper: " + target.signature);
  }

  if (target.name === "start_linear_exam_attempt") {
    assert.ok(regression.includes("public.start_linear_exam_attempt("),
      "rollback regression missing start-attempt RPC call");
  } else {
    assert.ok(regression.includes("'public." + target.signature + "'"),
      "Tranche 28 rollback regression missing " + target.signature);
  }
    "Tranche 28 rollback regression missing " + target.signature);
}

const helper = extractFunction(securityDefinerDraft, "assert_individual_linear_exam_access", "private");
assert.ok(helper, "Stage 3 issuer-aware private attempt-owner helper missing");
const helperIssuer = helper.indexOf("private.current_user_is_better_auth()");
const firstAttemptRead = helper.toLowerCase().indexOf("from public.attempts");
assert.ok(helperIssuer >= 0 && firstAttemptRead > helperIssuer,
  "Better Auth issuer must be checked before reading an attempt");
assert.match(helper, /v_attempt\.is_preview/i);
assert.match(helper, /v_attempt\.preview_owner_id IS DISTINCT FROM v_uid/i);
assert.match(helper, /v_attempt\.participant_id IS DISTINCT FROM v_uid/i);
assert.match(helper, /ATTEMPT_NOT_FOUND/);

for (const marker of [
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_MISSING",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_METADATA_FAILED",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_GUARDS_FAILED",
  "STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_ACL_FAILED",
  "STAGE7_TRANCHE28_FOREIGN_ATTEMPT_NOT_DENIED",
  "STAGE7_TRANCHE28_FOREIGN_START_ATTEMPT_BOUNDARY_FAILED",
  "STAGE7_TRANCHE28_FOREIGN_START_CREATED_ATTEMPT",
  "STAGE7_TRANCHE28_OWNER_POSITIVE_CONTROL_FAILED",
  "STAGE7_TRANCHE28_OWNER_START_ATTEMPT_POSITIVE_CONTROL_FAILED",
  "STAGE7_TRANCHE28_LEGACY_ISSUER_NOT_DENIED",
  "BETTER_AUTH_ISSUER_REQUIRED",
  "ATTEMPT_NOT_FOUND",
  "EXAM_RUNTIME_NOT_FOUND",
  "REGISTRATION_NOT_APPROVED",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "existing rollback regression missing " + marker);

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
].map(read);

for (const previousReport of priorManualReports) {
  for (const target of targets) {
    assert.ok(!previousReport.includes(target.signature), "Duplicate prior-tranche acceptance: " + target.signature);
  }
}


assert.match(prWorkflow, /stage7-individual-linear-exam-rpc-manual-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /stage7-individual-linear-exam-rpc-manual-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /Run Stage 7 individual linear-exam owner boundary acceptance on disposable restore only/);
assert.match(gate, /145\/202 exact signatures individually reviewed \(57 remain\)/);

console.log("Stage 7 individual linear-exam six-RPC manual review contract passed.");
