import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const triage = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const identity = read("docs/security/AUTH-STAGE-3-IDENTITY-ROOT-DRAFT.sql");
const issuer = read("docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql");
const supplemental = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const baselineMetadata = read("scripts/auth-migration/stage3-baseline-metadata.sql");
const aclRestoreGenerator = read("scripts/auth-migration/generate-stage3-function-acl-restore.mjs");
const baselineMetadataVerifier = read("scripts/auth-migration/verify-stage3-baseline-metadata.mjs");


const functions = triage.functions.filter((f) =>
  f.suggestedClassification === "better_auth_user" ||
  f.suggestedClassification === "worker_internal"
);
functions.push(
  { name: "create_collective_certificate_order", signature: "create_collective_certificate_order(uuid)" },
  { name: "create_product_order", signature: "create_product_order(uuid,integer)" },
);
assert.equal(functions.length, 68,
  "User-bound RPC scope must include 62 personal RPCs, four frontend diagnostics RPCs, and two account-bound order RPCs.");

const certificateOrderDefinition = definitionsFor(supplemental, "create_collective_certificate_order")[0] ?? "";
assert.ok(certificateOrderDefinition, "Missing guarded create_collective_certificate_order(uuid) replacement.");
assert.match(certificateOrderDefinition, /v_price numeric;/,
  "Certificate price must not be read in DECLARE before the issuer check.");
assert.doesNotMatch(certificateOrderDefinition, /v_price numeric := public\.get_collective_certificate_price\(\)/,
  "Certificate price initializer must be removed from DECLARE.");
assert.ok(
  certificateOrderDefinition.indexOf("private.current_user_is_better_auth()") <
    certificateOrderDefinition.indexOf("public.get_collective_certificate_price()"),
  "Better Auth issuer must be checked before reading certificate pricing.",
);

assert.match(certificateOrderDefinition,
  /v_cp\.managed_by_user_id\s*=\s*v_uid[\s\S]*?private\.current_user_is_admin\(\)/i,
  "Collective certificate Admin override must use the Stage 3 issuer-gated shared role helper.");
assert.doesNotMatch(certificateOrderDefinition, /FROM\s+(?:public\.)?user_roles\b/i,
  "Collective certificate order must not read legacy user_roles directly.");

const supplementalNames = new Set([...supplemental.matchAll(
  /CREATE OR REPLACE FUNCTION public\.([a-z_][a-z0-9_]*)\s*\(/gi,
)].map((m) => m[1].toLowerCase()));

function definitionsFor(source, name) {
  // Function names are taken from the fixed snake_case catalog manifest.
  return [...source.matchAll(new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "gi",
  ))].map((m) => m[0]);
}

const base = identity + "\n" + issuer;
assert.equal([...supplemental.matchAll(/CREATE OR REPLACE FUNCTION public\./g)].length, 65,
  "The supplemental draft must replace exactly 65 functions; the three previously hardened profile/referral RPCs remain in the earlier issuer draft.");
for (const alreadyGuarded of ["get_follow_status", "get_my_verified_referrals", "get_public_profile_social"]) {
  assert.equal(definitionsFor(base, alreadyGuarded).slice(-1).length, 1,
    "Previously hardened RPC must remain covered by the preceding Stage 3 draft: " + alreadyGuarded);
  assert.equal(definitionsFor(supplemental, alreadyGuarded).length, 0,
    "Do not overwrite the hardened function with its older Production definition: " + alreadyGuarded);
}
for (const name of new Set(functions.map((f) => f.name))) {
  const definitions = supplementalNames.has(name)
    ? definitionsFor(supplemental, name)
    : definitionsFor(base, name).slice(-1);
  const expectedOverloads = functions.filter((f) => f.name === name).length;
  assert.equal(definitions.length, expectedOverloads,
    "Missing exact overload definition(s): " + name);
  for (const definition of definitions) {
    assert.match(definition, /private\.current_user_is_better_auth\(\)/,
      "User-bound SECURITY DEFINER RPC must verify exact issuer and private.app_users identity_origin: " + name);
  }
}

// The later 65-function issuer draft also replaces this RPC. It must
// preserve the private-competition visibility/organizer boundary from the
// earlier SECURITY DEFINER draft, not merely add the Better Auth issuer gate.
const collectiveOptions = definitionsFor(supplemental, "get_collective_registration_options")[0] ?? "";
assert.ok(collectiveOptions, "missing supplemental collective-options RPC replacement");
assert.match(collectiveOptions, /private\.current_user_is_better_auth\(\)/);
assert.match(collectiveOptions, /visibility IS DISTINCT FROM 'PUBLIC'/);
assert.match(collectiveOptions, /private\.current_user_is_admin\(\)/);
assert.match(collectiveOptions, /private\.current_user_is_organizer_for\(v_comp\.organizer_id\)/);
assert.match(collectiveOptions, /RAISE EXCEPTION 'COMPETITION_NOT_FOUND'/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_COLLECTIVE_OPTIONS_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PUBLIC_COLLECTIVE_OPTIONS_FAILED/);

for (const fn of functions) {
  const signature = "public." + fn.signature;
  assert.ok(regression.includes("'" + signature + "'"),
    "Missing runtime issuer-boundary test for " + signature);
}
assert.match(supplemental, /CREATE TEMP TABLE stage3_user_rpc_acl_snapshot/);
assert.match(supplemental, /p\.proacl IS DISTINCT FROM old\.proacl/);
assert.match(supplemental, /STAGE3_USER_RPC_FUNCTION_METADATA_OR_ACL_DRIFT/);
assert.match(regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(regression, /STAGE3_BETTER_AUTH_USER_RPC_REJECTED/);
assert.match(regression, /v_count <> 68/);
for (const name of [
  "create_follow_request", "remove_follow", "respond_follow_request", "ensure_referral_code",
]) {
  const sources = name === "ensure_referral_code"
    ? [supplemental]
    : [issuer, supplemental];
  const definitions = sources.flatMap((source) => definitionsFor(source, name).slice(-1));
  assert.ok(definitions.length >= sources.length,
    "Both applicable Stage 3 drafts must contain the exact issuer-first replacement: " + name);
  for (const definition of definitions) {
    const issuerIndex = definition.indexOf("private.current_user_is_better_auth()");
    const uidIndex = definition.indexOf("auth.uid()");
    assert.ok(issuerIndex >= 0 && (uidIndex < 0 || issuerIndex < uidIndex),
      "Better Auth issuer must be evaluated before auth.uid(): " + name);
  }
}
const tranche35Diagnostic = issuer.slice(
  issuer.indexOf("DO $stage7_tranche35_referral_social_source_preflight$"),
  issuer.indexOf("$stage7_tranche35_referral_social_source_preflight$;") +
    "$stage7_tranche35_referral_social_source_preflight$;".length,
);
assert.ok(tranche35Diagnostic.includes("source_md5_mismatch=%"), "Tranche 35 preflight must diagnose source hash drift");
for (const diagnosticField of [
  "definition_md5_mismatch=%",
  "owner_mismatch=%",
  "security_definer_mismatch=%",
  "language_mismatch=%",
  "result_mismatch=%",
  "config_mismatch=%",
  "acl_mismatch=%",
  "actual_source_md5=%",
  "actual_definition_md5=%",
  "actual_acl=%",
  "expected_source_md5=%",
  "expected_definition_md5=%",
  "expected_acl=%",
]) {
  assert.ok(tranche35Diagnostic.includes(diagnosticField),
    "Tranche 35 preflight diagnostic must include " + diagnosticField);
}
for (const hash of [
  "783cea2b5a2842683166212efdec4e37",
  "4de5acbad08b9aeabc75d5169fde67a7",
  "722724a439d85cac1181d31017383eca",
  "adaadc2b222586a6ba7f4c586cddb9ea",
]) {
  assert.ok(issuer.includes(hash), "missing exact Tranche 35 Production fingerprint: " + hash);
}

const tranche35Report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-35-2026-11-29.md");
for (const signature of [
  "create_follow_request(uuid)",
  "remove_follow(uuid)",
  "respond_follow_request(uuid,boolean)",
  "ensure_referral_code()",
  "get_my_verified_referrals()",
]) {
  assert.ok(tranche35Report.includes("`" + signature + "`"),
    "Tranche 35 review report must contain exact signature: " + signature);
}
for (const fingerprint of [
  "783cea2b5a2842683166212efdec4e37",
  "4de5acbad08b9aeabc75d5169fde67a7",
  "722724a439d85cac1181d31017383eca",
  "adaadc2b222586a6ba7f4c586cddb9ea",
  "62edae46657affa808e469311f25d85f",
]) {
  assert.ok(tranche35Report.includes(fingerprint),
    "Tranche 35 review report must record exact Production source fingerprint: " + fingerprint);
}
assert.ok(tranche35Report.includes("Cumulative accepted unique manual review: 157/202 exact signatures (77.7%); 45 remain"));
assert.match(tranche35Report, /Protected Auth Production Schema Baseline #420[\s\S]*?88\/88 steps/);
assert.match(tranche35Report, /Baseline #422[\s\S]*?anon=EXECUTE\/postgres[\s\S]*?Production ACL/);
assert.match(tranche35Report, /corrective branch adds the function to the metadata set[\s\S]*?60 to 61 functions/);
assert.ok(issuer.includes("'public.ensure_referral_code()'"),
  "ensure_referral_code must be included in the personal-RPC owner/ACL postflight");
const personalMetadataStart = baselineMetadata.indexOf("personal_rpc_issuer_function_meta AS (");
const personalMetadataEnd = baselineMetadata.indexOf("stage5_payment_function_meta AS (", personalMetadataStart);
assert.ok(personalMetadataStart >= 0 && personalMetadataEnd > personalMetadataStart);
assert.ok(baselineMetadata.slice(personalMetadataStart, personalMetadataEnd).includes("'ensure_referral_code'"),
  "ensure_referral_code must be included in the Production metadata export snapshot");
assert.ok(aclRestoreGenerator.includes('"public.ensure_referral_code", "public.ensure_referral_code()"'),
  "ensure_referral_code Production ACL must be restored on the disposable schema");
assert.match(baselineMetadataVerifier, /personal_rpc_issuer_functions:\s*16/);

assert.match(identity, /STAGE3_VERIFIED_REFERRALS_PRODUCTION_FINGERPRINT_OR_ACL_DRIFT/);
assert.ok(identity.includes(
  "REVOKE ALL ON FUNCTION public.get_my_verified_referrals()\n  FROM PUBLIC, anon, authenticated, service_role;",
), "legacy PUBLIC/anon/service_role access must be removed for verified-referral details");
assert.ok(identity.includes(
  "GRANT EXECUTE ON FUNCTION public.get_my_verified_referrals() TO authenticated;",
), "verified-referral details remain available to authenticated Better Auth users");
const profileAnonBlock = regression.match(/DO \$profile_anon\$[\s\S]*?\$profile_anon\$;/)?.[0] ?? "";
assert.match(profileAnonBlock, /DECLARE\s+v_count integer;/,
  "profile anon regression must declare v_count before count assertions");
assert.ok(regression.includes(
  "UPDATE public.follows\nSET status = 'pending'\nWHERE follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid\n  AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;",
), "incoming D -> B fixture must be pending before remove-follow ownership acceptance");
for (const marker of [
  "STAGE7_TRANCHE35_INCOMING_FOLLOW_FIXTURE_DRIFT",
  "STAGE7_TRANCHE35_REFERRAL_FIXTURE_COLLISION",
  "STAGE7_TRANCHE35_FOLLOW_FIXTURE_MISSING",
  "STAGE7_TRANCHE35_PROFILE_VISIBILITY_FIXTURE_DRIFT",
  "STAGE7_TRANCHE35_PRIVATE_FOLLOW_REQUEST_SCOPE_FAILED",
  "STAGE7_TRANCHE35_FOLLOW_REQUEST_NOT_IDEMPOTENT",
  "STAGE7_TRANCHE35_FOREIGN_FOLLOW_RESPONSE_ALLOWED",
  "STAGE7_TRANCHE35_FOLLOW_REQUEST_ACCEPT_FAILED",
  "STAGE7_TRANCHE35_FOLLOW_REQUEST_REJECT_FAILED",
  "STAGE7_TRANCHE35_REMOVE_FOLLOW_INCOMING_EDGE_DAMAGED",
  "STAGE7_TRANCHE35_REFERRAL_CODE_IDEMPOTENCY_FAILED",
  "STAGE7_TRANCHE35_VERIFIED_REFERRAL_OWNER_SCOPE_FAILED",
  "STAGE7_TRANCHE35_REMOVE_FOLLOW_DID_NOT_DELETE_OWN_EDGE",
  "STAGE7_TRANCHE35_REJECTED_REQUEST_NOT_REMOVED",
  "STAGE7_TRANCHE35_PUBLIC_FOLLOW_REQUEST_FAILED",
  "STAGE7_TRANCHE35_PUBLIC_FOLLOW_REQUEST_NOT_IDEMPOTENT",
  "STAGE7_TRANCHE35_VERIFIED_REFERRAL_CROSS_OWNER_LEAK",
]) {
  assert.ok(regression.includes(marker), "missing Tranche 35 runtime assertion: " + marker);
}


const tranche37Stage3Targets = [
  {signature:"get_organizer_payment_config()",anchor:"CREATE OR REPLACE FUNCTION public.get_organizer_payment_config()",sourceMd5:"2464eaafdd9fcd534886a2336161b608",definitionMd5:"3ad292b0288832e81800a7a76006eb99"},
  {signature:"list_claimable_organizer_vouchers()",anchor:"CREATE OR REPLACE FUNCTION public.list_claimable_organizer_vouchers()",sourceMd5:"319c92afd67f36e7ba574fbe8f592aa4",definitionMd5:"961380d59195411262b062088a0e6be1"},
  {signature:"validate_organizer_voucher(text,text,text)",anchor:"CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(p_code text, p_plan_code text DEFAULT NULL::text, p_billing_period text DEFAULT NULL::text)",sourceMd5:"a1f9ce863fa59858022cfa4a2fcebfe8",definitionMd5:"b60bd63227c4f950c2c31ba31aa50532"},
  {signature:"validate_organizer_voucher(text)",anchor:"CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(p_code text)",sourceMd5:"e84c0154c453c3a61932847bf9921a2d",definitionMd5:"3717e0851ce9195ff32fa26a1b4f0fa2"},
];
const stage3FingerprintPreflight = supplemental.slice(
  supplemental.indexOf("DO $stage3_tranche37_source_preflight$"),
  supplemental.indexOf("$stage3_tranche37_source_preflight$;") + "$stage3_tranche37_source_preflight$;".length,
);
assert.ok(stage3FingerprintPreflight.length > 0,
  "Stage 3 must preflight exact Production snapshots for these four RPC replacements.");
assert.match(stage3FingerprintPreflight, /aclexplode\(p\.proacl\)/);
assert.match(stage3FingerprintPreflight, /v_acl_bad_entries/);
assert.match(stage3FingerprintPreflight, /NOT IN \('postgres','authenticated','service_role'\)/);
assert.match(stage3FingerprintPreflight, /cardinality\(p\.proacl\)/);

for (const target of tranche37Stage3Targets) {
  assert.ok(stage3FingerprintPreflight.includes(target.signature));
  assert.ok(stage3FingerprintPreflight.includes(target.sourceMd5));
  assert.ok(stage3FingerprintPreflight.includes(target.definitionMd5));
  const start = supplemental.indexOf(target.anchor);
  assert.ok(start >= 0, "Stage 3 replacement missing: " + target.signature);
  const bodyStart = supplemental.indexOf("AS $function$", start);
  const bodyEnd = supplemental.indexOf("$function$;", bodyStart);
  assert.ok(bodyStart >= 0 && bodyEnd > bodyStart);
  const definition = supplemental.slice(start, bodyEnd);
  const issuerAt = definition.indexOf("private.current_user_is_better_auth()");
  const uidAt = definition.indexOf("auth.uid()");
  assert.ok(issuerAt >= 0 && (uidAt < 0 || issuerAt < uidAt),
    "Stage 3 issuer must precede auth.uid(): " + target.signature);
  assert.match(definition, /BETTER_AUTH_ISSUER_REQUIRED/);
  assert.ok(regression.includes("'public." + target.signature + "'"),
    "Stage 3 runtime matrix missing: " + target.signature);
}
assert.match(regression, /v_count\s*<>\s*68/);
assert.match(regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(regression, /STAGE3_BETTER_AUTH_USER_RPC_REJECTED/);

console.log("Stage 3 issuer contract passed: 68 user-bound SECURITY DEFINER signatures use the Better Auth identity helper and are covered by legacy-denial/Better Auth-acceptance fixtures.");
