import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
const read = (relativePath) => readFileSync(path.join(root, relativePath), "utf8");

const draft = read("docs/security/AUTH-STAGE-7-ORGANIZER-SERIAL-ISSUER-GUARDS-DRAFT.sql");
const regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const triage = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
assert.ok(gate.includes("187/202 exact signatures individually reviewed (15 remain)"),
  "Audit gate must reflect the six newly accepted Tranche 36 signatures.");

const targets = [
  {
    name: "create_organizer_competition",
    signature: "create_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text,text)",
    sourceMd5: "602772e251e3c627f544a4ef0fa01c01",
    definitionMd5: "5a51a37aae2f7598574e80fc0f6e43dc",
  },
  {
    name: "save_organizer_competition",
    signature: "save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)",
    sourceMd5: "f6d0123a8e48e8e48bdcecdcccbd6660",
    stage3PostIssuerSourceMd5: "cb54294642b431237d14a987b89bc643",
    definitionMd5: "83aa3589737ad9df382ad8c313c24806",
    stage3PostIssuerDefinitionMd5: "dc7028b1f99b6b1a2b185822b159d849",
  },
  {
    name: "transition_competition",
    signature: "transition_competition(uuid,competition_status,text)",
    sourceMd5: "07906f81bc8e7877c9bc6dc122671504",
    definitionMd5: "3f965b121c645ebee613b4e6967d5135",
  },
  {
    name: "generate_organizer_serials",
    signature: "generate_organizer_serials(uuid,integer)",
    sourceMd5: "dc3a028026f50cc15dae2031bd9f3e8b",
    definitionMd5: "0df4f741b787282adaeccd594b89f2b5",
  },
  {
    name: "revoke_organizer_serial",
    signature: "revoke_organizer_serial(uuid)",
    sourceMd5: "51e70f8049bf8e562925bcb1178df7fb",
    definitionMd5: "4ef44db3ee3af1b2e5ca0af217c1e1e3",
  },
  {
    name: "rotate_organizer_access_code",
    signature: "rotate_organizer_access_code(uuid)",
    sourceMd5: "91187cc8afefb4ec656e93e464c0987a",
    definitionMd5: "d695f3e028223e5a399f1dad94595388",
  },
];

assert.equal(inventory.count, 202, "The immutable Production inventory must remain at 202 signatures.");
assert.equal(inventory.functions.length, 202, "The immutable Production inventory content changed.");
assert.equal(triage.functions.length, 202, "The immutable triage inventory content changed.");

const reviewDirectory = path.join(root, "docs/security");
const acceptedReports = readdirSync(reviewDirectory)
  .filter((name) => /^AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE.*\.md$/i.test(name))
  .map((name) => ({ name, content: readFileSync(path.join(reviewDirectory, name), "utf8") }));
const tranche36Report = acceptedReports.find((report) =>
  report.name === "AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-36-2026-11-30.md"
);
assert.ok(tranche36Report, "Accepted Tranche 36 report must be present.");
assert.ok(tranche36Report.content.includes("90/90 steps"));
assert.ok(tranche36Report.content.includes("46475666288"));
assert.ok(tranche36Report.content.includes("46475666726"));
const priorAcceptedReports = acceptedReports.filter((report) => report !== tranche36Report);

for (const target of targets) {
  const inv = inventory.functions.find((item) => item.signature === target.signature);
  const tri = triage.functions.find((item) => item.signature === target.signature);
  assert.ok(inv, "Missing exact immutable inventory signature: " + target.signature);
  assert.ok(tri, "Missing exact immutable triage signature: " + target.signature);
  assert.equal(inv.source_md5, target.sourceMd5, "Inventory source fingerprint drift: " + target.name);
  assert.equal(tri.sourceMd5, target.sourceMd5, "Triage source fingerprint drift: " + target.name);
  assert.equal(tri.owner, "postgres", "Unexpected owner: " + target.name);
  assert.equal(tri.suggestedClassification, "admin_organizer", "Unexpected caller class: " + target.name);
  assert.deepEqual(tri.searchPathConfig, [target.name === "rotate_organizer_access_code"
    ? 'search_path=""'
    : "search_path=public, private"]);
  assert.equal(tri.execute.anon, false, "Anonymous EXECUTE must remain revoked: " + target.name);
  assert.equal(tri.execute.authenticated, true, "Authenticated EXECUTE inventory changed: " + target.name);
  assert.equal(tri.execute.serviceRole, true, "service_role EXECUTE inventory changed: " + target.name);
  assert.deepEqual(tri.acl, [
    "postgres=X/postgres",
    "authenticated=X/postgres",
    "service_role=X/postgres",
  ], "Unexpected Production ACL inventory: " + target.name);

  const duplicate = priorAcceptedReports.find((report) =>
    report.content.includes("`" + target.signature + "`")
  );
  assert.equal(duplicate, undefined,
    "Tranche 36 signature was already accepted before this tranche: " + target.signature);
  assert.ok(tranche36Report.content.includes("`" + target.signature + "`"),
    "Accepted Tranche 36 report is missing exact signature: " + target.signature);

  if (target.stage3PostIssuerSourceMd5) {
    // The Stage 3 issuer guard draft runs earlier in the same protected restore.
    // Production's original hash stays pinned in immutable triage/Tranche 36 and
    // Stage 3 Tranche 42 preflight; this downstream preflight pins the replacement.
    assert.ok(draft.includes(target.stage3PostIssuerSourceMd5),
      "Missing post-Stage-3 source fingerprint preflight: " + target.name);
    assert.ok(draft.includes(target.stage3PostIssuerDefinitionMd5),
      "Missing post-Stage-3 definition fingerprint preflight: " + target.name);
    assert.ok(tranche36Report.content.includes(target.sourceMd5),
      "Original Production source hash must remain in accepted Tranche 36 report: " + target.name);
    assert.ok(tranche36Report.content.includes(target.definitionMd5),
      "Original Production definition hash must remain in accepted Tranche 36 report: " + target.name);
  } else {
    assert.ok(draft.includes(target.sourceMd5), "Missing source fingerprint preflight: " + target.name);
    assert.ok(draft.includes(target.definitionMd5), "Missing definition fingerprint preflight: " + target.name);
  }
  assert.ok(draft.includes(target.signature.replaceAll("competition_status", "public.competition_status")) ||
    target.name !== "transition_competition",
    "Missing exact signature preflight: " + target.name);

  const escaped = target.name.replaceAll(".", "\\.");
  const definition = draft.match(new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + escaped + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  ))?.[0] ?? "";
  assert.ok(definition, "Missing full Better Auth replacement definition: " + target.name);
  const issuerAt = definition.indexOf("private.current_user_is_better_auth()");
  assert.ok(issuerAt >= 0, "Missing Better Auth issuer gate: " + target.name);
  assert.ok(definition.includes("BETTER_AUTH_ISSUER_REQUIRED"), "Missing fail-closed issuer error: " + target.name);
  assert.ok(definition.indexOf("auth.uid()") < 0 || definition.indexOf("auth.uid()") > issuerAt,
    "Issuer guard must precede auth.uid(): " + target.name);
}

const definition = (name) => {
  const escaped = name.replaceAll(".", "\\.");
  return draft.match(new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + escaped + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  ))?.[0] ?? "";
};

const createCompetition = definition("create_organizer_competition");
assert.ok(createCompetition.indexOf("private.current_user_is_organizer_for(p_organizer_id)") >
  createCompetition.indexOf("private.current_user_is_better_auth()"));
assert.ok(createCompetition.indexOf("private.get_effective_organizer_plan") >
  createCompetition.indexOf("private.current_user_is_organizer_for(p_organizer_id)"));

const saveCompetition = definition("save_organizer_competition");
assert.ok(saveCompetition.indexOf("private.current_user_is_organizer_for(v_org)") <
  saveCompetition.indexOf("FOR UPDATE OF c"));
assert.ok(saveCompetition.indexOf("FOR UPDATE OF c") <
  saveCompetition.lastIndexOf("private.current_user_is_organizer_for(v_locked_org)"));
assert.match(saveCompetition, /v_locked_org IS DISTINCT FROM v_org/);

const transition = definition("transition_competition");
assert.match(transition, /v_is_admin boolean := FALSE/);
assert.ok(transition.indexOf("private.current_user_is_better_auth()") <
  transition.indexOf("v_is_admin := coalesce(private.current_user_is_admin()"));
assert.ok(transition.indexOf("FOR UPDATE") > transition.indexOf("private.current_user_is_better_auth()"));
assert.match(transition, /private\.monthly_organizer_competition_quota/);
assert.match(transition, /private\.write_audit/);
assert.match(transition, /competition_status_history/);

const generateSerials = definition("generate_organizer_serials");
assert.ok(generateSerials.indexOf("private.current_user_is_better_auth()") <
  generateSerials.indexOf("private.current_user_can_manage_organizer(p_organizer_id)"));
assert.match(generateSerials, /INVALID_QUANTITY/);
assert.match(generateSerials, /SERIAL_QUOTA_EXCEEDED/);
assert.match(generateSerials, /pg_advisory_xact_lock/);
assert.match(generateSerials, /certificate_serials/);

const revokeSerial = definition("revoke_organizer_serial");
assert.ok(revokeSerial.indexOf("private.current_user_can_manage_organizer(v_organizer_id)") <
  revokeSerial.indexOf("FOR UPDATE OF os"));
assert.ok(revokeSerial.indexOf("FOR UPDATE OF os") <
  revokeSerial.lastIndexOf("private.current_user_can_manage_organizer(v_serial.organizer_id)"));
assert.match(revokeSerial, /v_serial\.organizer_id IS DISTINCT FROM v_organizer_id/);

const rotateCode = definition("rotate_organizer_access_code");
assert.match(rotateCode, /SET search_path TO ''/);
assert.match(rotateCode, /extensions\.crypt\(v_code, extensions\.gen_salt\('bf', 10\)\)/);
assert.match(rotateCode, /private\.organizer_access_codes/);
assert.match(rotateCode, /pg_catalog\.encode\(extensions\.gen_random_bytes\(5\), 'hex'\)/);
assert.doesNotMatch(rotateCode, /UPDATE\s+public\.organizers/i);

assert.match(draft, /stage7_tranche36_organizer_serial_fingerprint_preflight/);
assert.match(draft, /stage7_tranche36_organizer_serial_postflight/);
assert.match(draft, /v_acl_count <> 3/);
assert.match(draft, /v_acl_count = 4/);
assert.match(draft, /v_public_execute_count \+ v_anon_direct_execute_count = 1/);
assert.match(draft, /acl\.grantee = 0/);
assert.match(draft, /grantee\.rolname = 'anon'/);
assert.match(draft, /REVOKE EXECUTE ON FUNCTION [\s\S]*?FROM PUBLIC, anon;/);
assert.equal((draft.match(/REVOKE EXECUTE ON FUNCTION public\./g) ?? []).length, 6,
  "Only the six reviewed functions may have disposable browser EXECUTE grants normalized.");
assert.equal((draft.match(/FROM PUBLIC, anon;/g) ?? []).length, 6,
  "Both browser principals are revoked on exactly the six reviewed functions.");
assert.match(draft, /has_function_privilege\('anon'/);
assert.match(draft, /has_function_privilege\('authenticated'/);
assert.match(draft, /has_function_privilege\('service_role'/);

for (const marker of [
  "STAGE7_TRANCHE36_LEGACY_%_NOT_DENIED",
  "STAGE7_TRANCHE36_OWNER_CREATE_FAILED",
  "STAGE7_TRANCHE36_OWNER_SAVE_FAILED",
  "STAGE7_TRANCHE36_OWNER_TRANSITION_FAILED",
  "STAGE7_TRANCHE36_OWNER_SERIAL_GENERATION_FAILED",
  "STAGE7_TRANCHE36_OUTSIDER_%_NOT_DENIED",
  "STAGE7_TRANCHE36_%_NOT_DENIED",
  "STAGE7_TRANCHE36_ADMIN_CREATE_FAILED",
  "STAGE7_TRANCHE36_ADMIN_SAVE_FAILED",
  "STAGE7_TRANCHE36_ADMIN_TRANSITION_FAILED",
  "STAGE7_TRANCHE36_ADMIN_SERIAL_GENERATION_FAILED",
  "STAGE7_TRANCHE36_ADMIN_SERIAL_REVOKE_FAILED",
  "STAGE7_TRANCHE36_ADMIN_ACCESS_CODE_FORMAT_INVALID",
  "STAGE7_TRANCHE36_OWNER_SERIAL_REVOKE_FAILED",
  "STAGE7_TRANCHE36_OWNER_ACCESS_CODE_FORMAT_INVALID",
  "STAGE7_TRANCHE36_OWNER_INVITE_NOT_HASH_ONLY",
  "STAGE7_TRANCHE36_ADMIN_INVITE_NOT_HASH_ONLY",
  "STAGE7_TRANCHE36_LEGACY_PUBLIC_ACCESS_CODE_CHANGED",
  "STAGE7_TRANCHE36_SERIAL_OWNER_BOUNDARY_FAILED",
]) {
  assert.ok(regression.includes(marker), "Missing disposable runtime regression marker: " + marker);
}
assert.ok(regression.includes("OR v_admin_owner_access_code !~ '^[a-f0-9]{10}$' THEN"),
  "Admin access-code runtime assertion must be a complete PL/pgSQL condition.");
assert.ok(
  regression.includes("END IF;" + String.fromCharCode(10) + String.fromCharCode(10) + "  SELECT generated.id INTO v_foreign_serial_id"),
  "Admin access-code validation must close before the foreign-organizer serial fixture.",
);

assert.equal((regression.match(/^\s*ROLLBACK;\s*$/gm) ?? []).length, 1,
  "Regression SQL must contain one outer ROLLBACK terminator and no duplicated trailing statements.");
assert.ok(regression.trimEnd().endsWith("ROLLBACK;"),
  "All Stage 7 Tranche 36 fixtures must remain inside the outer rollback-only transaction.");

assert.ok(
  baselineWorkflow.includes("Test Stage 7 organizer competition and serial issuer guard contract"),
  "Protected baseline must run the Tranche 36 static contract.",
);
assert.ok(
  baselineWorkflow.includes("Apply Stage 7 organizer competition and serial issuer guards to disposable restore only"),
  "Protected baseline must apply the Tranche 36 draft only to the disposable restore.",
);
assert.ok(
  prWorkflow.includes("Verify Stage 7 organizer competition and serial issuer guards"),
  "PR contracts must run the Tranche 36 static contract.",
);

console.log("Stage 7 organizer competition and serial issuer-guard contract passed: six exact fingerprints, owner/Admin scope, row-lock ordering, hash-only invitation storage and rollback coverage.");
