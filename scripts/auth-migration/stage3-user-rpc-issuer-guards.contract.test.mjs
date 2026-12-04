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
const tranche37Review = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-37-2026-12-01.md");
const regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const supabaseClientSource = read("src/lib/supabase.ts");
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
assert.match(stage3FingerprintPreflight, /acl\.grantee IN \([\s\S]*?rolname='service_role'[\s\S]*?rolname='anon'/);
assert.match(stage3FingerprintPreflight, /acl\.grantee = 0/);
assert.match(stage3FingerprintPreflight, /v_acl_public_entries NOT IN \(0,1\)/);
assert.match(stage3FingerprintPreflight, /v_acl_anon_entries NOT IN \(0,1\)/);
assert.match(stage3FingerprintPreflight, /v_acl_entries <> 3 \+ v_acl_public_entries \+ v_acl_anon_entries/);
assert.match(stage3FingerprintPreflight, /v_acl_postgres_entries <> 1/);
assert.match(stage3FingerprintPreflight, /v_acl_authenticated_entries <> 1/);
assert.match(stage3FingerprintPreflight, /v_acl_service_role_entries <> 1/);
assert.match(stage3FingerprintPreflight, /v_acl_anon_entries integer/);
assert.match(stage3FingerprintPreflight, /cardinality\(p\.proacl\)/);
assert.match(stage3FingerprintPreflight, /p\.proacl::text/);
assert.match(stage3FingerprintPreflight, /acl_detail/);
assert.match(stage3FingerprintPreflight, /grantee=%s\[oid=%s\],grantor=%s\[oid=%s\],privilege=%s,grantable=%s/);
assert.match(stage3FingerprintPreflight, /acl_raw=%:acl_detail=%/);
assert.match(stage3FingerprintPreflight, /acl\.grantee=\(SELECT oid FROM pg_catalog\.pg_roles WHERE rolname='anon'\)/);
assert.match(stage3FingerprintPreflight, /v_acl_anon_entries NOT IN \(0,1\)/);
assert.match(tranche37Review, /\{postgres=X\/postgres,anon=X\/postgres,authenticated=X\/postgres,service_role=X\/postgres\}/);
assert.match(tranche37Review, /sole extra entry was a direct `anon` EXECUTE grant/i);
const tranche37AclNormalization = supplemental.slice(
  supplemental.indexOf("REVOKE ALL PRIVILEGES ON FUNCTION public.get_organizer_payment_config() FROM PUBLIC;"),
  supplemental.indexOf("DO $user_rpc_preflight$"),
);
for (const signature of [
  "public.get_organizer_payment_config()",
  "public.list_claimable_organizer_vouchers()",
  "public.validate_organizer_voucher(text,text,text)",
  "public.validate_organizer_voucher(text)",
]) {
  assert.ok(tranche37AclNormalization.includes("REVOKE ALL PRIVILEGES ON FUNCTION " + signature + " FROM PUBLIC;"),
    "Restore-only Tranche 37 PUBLIC ACL normalization missing: " + signature);
  assert.ok(tranche37AclNormalization.includes("REVOKE ALL PRIVILEGES ON FUNCTION " + signature + " FROM anon;"),
    "Restore-only Tranche 37 anon ACL normalization missing: " + signature);
}
assert.match(tranche37AclNormalization, /cardinality\(p\.proacl\) FROM pg_catalog\.pg_proc/);
assert.match(tranche37AclNormalization, /has_function_privilege\('anon',v_oid,'EXECUTE'\)/);
assert.match(tranche37AclNormalization, /cardinality\(p\.proacl\)[\s\S]*<> 3/);
assert.match(tranche37AclNormalization, /grantee\.rolname NOT IN \('postgres','authenticated','service_role'\)/);
assert.match(tranche37AclNormalization, /STAGE3_TRANCHE37_RESTORE_ACL_NORMALIZATION_FAILED/);
assert.match(tranche37AclNormalization, /STAGE3_TRANCHE37_RESTORE_ACL_GRANTEE_DRIFT/);
assert.ok(
  supplemental.indexOf("REVOKE ALL PRIVILEGES ON FUNCTION public.get_organizer_payment_config() FROM anon;") <
    supplemental.indexOf("CREATE TEMP TABLE stage3_user_rpc_acl_snapshot"),
  "Restore-only anon ACL normalization must precede the metadata/ACL snapshot used by postflight",
);
assert.ok(
  supplemental.indexOf("REVOKE ALL PRIVILEGES ON FUNCTION public.get_organizer_payment_config() FROM PUBLIC;") <
    supplemental.indexOf("CREATE TEMP TABLE stage3_user_rpc_acl_snapshot"),
  "Restore-only PUBLIC ACL normalization must precede the metadata/ACL snapshot used by postflight",
);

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


const tranche38 = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-38-2026-12-01.md");
const tranche38Targets = [
  {signature:"register_for_competition(uuid,text,uuid,text,boolean,text,text,text)",sourceMd5:"044958a8a43f78660da4f23990ab71b5",definitionMd5:"eec37f303e70c18afd9f3e32035b1646"},
  {signature:"register_for_competition_with_integrity(uuid,text,uuid,text,boolean,text,text,text,boolean)",sourceMd5:"175b92cb674f4ec44a9c18dfbbef80f2",definitionMd5:"221fcf6ea7e41414fd2eb559f343a2d7"},
  {signature:"register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)",sourceMd5:"0a66fb700a787e576f0e51a9f0c0e2b6",definitionMd5:"d3135003958dbe60cd6e024cd824f6c9"},
  {signature:"join_organizer(text,text)",sourceMd5:"b26a3855131ca49b68662ffe9509af8b",definitionMd5:"1c0e4ed5cbceeec687ea9a898efc03c2"},
  {signature:"list_my_canonical_certificates()",sourceMd5:"1071c4222c4a5905200f61175cfdbb96",definitionMd5:"f353e105215c221c33a3671d3ac3d243"},
];
for (const target of tranche38Targets) {
  const entry = triage.functions.find((f) => f.signature === target.signature);
  assert.ok(entry, "Tranche 38 signature missing from immutable Production triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5,
    "Tranche 38 Production source fingerprint drift: " + target.signature);
  assert.ok(tranche38.includes("`" + target.signature + "`"),
    "Tranche 38 manual review report missing exact signature: " + target.signature);
  assert.ok(tranche38.includes(target.sourceMd5) && tranche38.includes(target.definitionMd5),
    "Tranche 38 report must pin both Production fingerprints: " + target.signature);
  assert.ok(regression.includes("`STAGE3_LEGACY_USER_RPC_NOT_DENIED`") ||
            regression.includes("STAGE3_LEGACY_USER_RPC_NOT_DENIED"),
    "Stage 3 legacy issuer denial remains covered");
  assert.ok(regression.includes("'public." + target.signature + "'"),
    "Stage 3 runtime issuer matrix missing: " + target.signature);
}

const registrationDefinition = definitionsFor(supplemental, "register_for_competition")[0] ?? "";
assert.ok(registrationDefinition, "Missing corrected register_for_competition(uuid,...) replacement");
assert.match(registrationDefinition,
  /FROM private\.app_users au[\s\S]*?au\.identity_origin\s*=\s*'better_auth'[\s\S]*?au\.email_verified_at IS NOT NULL/i,
  "Competition referral eligibility must use the trusted Better Auth identity projection");
assert.doesNotMatch(registrationDefinition, /auth\.users|email_confirmed_at/i,
  "Competition referral eligibility must not depend on legacy Supabase Auth shadow users");
assert.ok(
  registrationDefinition.indexOf("private.current_user_is_better_auth()") <
    registrationDefinition.indexOf("INSERT INTO public.registrations"),
  "Registration must reject a legacy issuer before any registration write",
);
assert.match(registrationDefinition, /IF v_referrer_id = v_user_id THEN\s+v_referrer_id := NULL;/i);

const integrityDefinition = definitionsFor(supplemental, "register_for_competition_with_integrity")[0] ?? "";
assert.match(integrityDefinition, /private\.current_user_is_better_auth\(\)/);
assert.match(integrityDefinition, /v_registration := public\.register_for_competition\(/);
assert.match(integrityDefinition, /WHERE id = v_registration\.id/i);

const coinBypassDefinition = definitionsFor(supplemental, "register_for_competition_with_integrity_and_coin_bypass")[0] ?? "";
assert.match(coinBypassDefinition, /private\.current_user_is_better_auth\(\)/);
assert.match(coinBypassDefinition, /WHERE p\.id = v_user_id\s+FOR UPDATE/i);
assert.match(coinBypassDefinition, /v_balance_before < 100/);
assert.match(coinBypassDefinition, /WHERE id = v_user_id\s+AND coalesce\(edu_coin, 0\) >= 100/i);
assert.match(coinBypassDefinition, /'COMPETITION_REGISTRATION_BYPASS'/);

const joinOrganizerDefinition = definitionsFor(supplemental, "join_organizer")[0] ?? "";
assert.match(joinOrganizerDefinition, /private\.current_user_is_better_auth\(\)/);
assert.match(joinOrganizerDefinition, /crypt\(v_code,\s*ac\.code_hash\)\s*=\s*ac\.code_hash/i);
assert.match(joinOrganizerDefinition, /VALUES\s*\(v_org\.id,\s*v_uid,/i);
assert.match(joinOrganizerDefinition, /CASE WHEN public\.organizer_members\.role='owner' THEN 'owner' ELSE 'editor' END/i);

const myCertificatesDefinition = definitionsFor(supplemental, "list_my_canonical_certificates")[0] ?? "";
assert.match(myCertificatesDefinition, /private\.current_user_is_better_auth\(\)/);
assert.match(myCertificatesDefinition, /pc\.user_id\s*=\s*auth\.uid\(\)/);
assert.match(myCertificatesDefinition, /cp\.user_id\s*=\s*auth\.uid\(\)/);
assert.match(myCertificatesDefinition, /SET search_path TO ''/i);

for (const marker of [
  "STAGE7_TRANCHE38_REFERRAL_FIXTURE_COLLISION",
  "STAGE7_TRANCHE38_ORGANIZER_FIXTURE_MISSING",
  "STAGE7_TRANCHE38_VERIFIED_REFERRAL_REGISTRATION_FAILED",
  "STAGE7_TRANCHE38_UNVERIFIED_REFERRER_REGISTRATION_FAILED",
  "STAGE7_TRANCHE38_VERIFIED_REFERRAL_ATTRIBUTION_MISSING",
  "STAGE7_TRANCHE38_UNVERIFIED_REFERRER_WAS_ATTRIBUTED",
  "STAGE7_TRANCHE38_BETTER_AUTH_SHADOW_USER_CREATED",
]) {
  assert.ok(regression.includes(marker), "missing Tranche 38 disposable assertion: " + marker);
}
assert.match(tranche38, /Cumulative accepted count:\*\* \*\*177\/202/);
assert.match(tranche38, /This tranche is accepted after protected baseline #46683203389/);


const tranche39 = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-39-2026-12-01.md");
const collectiveHistoryPage = read("src/pages/CollectiveHistoryPage.tsx");
const myDashboard = definitionsFor(supplemental, "list_my_competition_dashboard")[0] ?? "";
const myParticipantCore = definitionsFor(supplemental, "list_my_participant_core")[0] ?? "";
const myClaimedCollectiveHistory = definitionsFor(supplemental, "list_my_claimed_collective_history")[0] ?? "";
const tranche39Targets = [
  {signature:"list_my_competition_dashboard()",sourceMd5:"935735851888170379f0ab66b07a9d0f",definitionMd5:"5c545ff9ba45ce32f8349a1e74789c32"},
  {signature:"list_my_participant_core()",sourceMd5:"23f6c90e3b17b5f96e246fca91209ae6",definitionMd5:"7a1f4217601bee77be2583e247afbe5a"},
  {signature:"list_my_claimed_collective_history()",sourceMd5:"b6001e7c051d62561a02b3f0b254df0a",definitionMd5:"b4a55196fc3100733e242a1d283bef37"},
];
for (const target of tranche39Targets) {
  const entry = triage.functions.find((f) => f.signature === target.signature);
  assert.ok(entry, "Tranche 39 signature missing from immutable Production triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5,
    "Tranche 39 Production source fingerprint drift: " + target.signature);
  assert.ok(tranche39.includes("`" + target.signature + "`"),
    "Tranche 39 report missing exact signature: " + target.signature);
  assert.ok(tranche39.includes(target.sourceMd5) && tranche39.includes(target.definitionMd5),
    "Tranche 39 report must pin both Production fingerprints: " + target.signature);
  assert.ok(regression.includes("'public." + target.signature + "'"),
    "Stage 3 runtime issuer matrix missing: " + target.signature);
}

for (const [name, definition] of [
  ["list_my_competition_dashboard", myDashboard],
  ["list_my_participant_core", myParticipantCore],
]) {
  assert.ok(definition, "Missing personal RPC replacement: " + name);
  assert.match(definition, /v_uid uuid;/i,
    name + " must not resolve auth.uid() in DECLARE before the issuer guard");
  const issuerPosition = definition.indexOf("private.current_user_is_better_auth()");
  const uidPosition = definition.indexOf("v_uid := auth.uid()");
  assert.ok(issuerPosition >= 0 && uidPosition > issuerPosition,
    name + " must validate issuer before resolving auth.uid()");
}
assert.match(myDashboard, /r\.user_id\s*=\s*v_uid/i);
assert.match(myDashboard, /p\.user_id\s*=\s*v_uid[\s\S]*?p\.participant_type\s*=\s*'INDIVIDUAL'/i);
assert.match(myDashboard, /cp\.user_id\s*=\s*v_uid/i);
assert.match(myDashboard, /a1\.is_preview\s*=\s*false/i);
assert.match(myDashboard, /a1\.status\s*=\s*'FINALIZED'[\s\S]*?a1\.is_preview\s*=\s*false/i);
assert.match(myDashboard, /when latest_finalized.id is not null[\s\S]*?c.status::text in \('RESULT_PUBLISHED', 'ARCHIVED'\)[\s\S]*?then latest_finalized.score/i);

assert.match(myParticipantCore, /private.current_user_is_better_auth()[\s\S]*?v_uid := auth.uid()/i);
assert.match(myParticipantCore, /p\.user_id\s*=\s*v_uid[\s\S]*?p\.participant_type\s*=\s*'INDIVIDUAL'/i);
assert.match(myParticipantCore, /a1\.is_preview\s*=\s*false/i);
assert.match(myParticipantCore, /c.status::text in \('RESULT_PUBLISHED', 'ARCHIVED'\) then a.score/i);
assert.match(myParticipantCore, /cert\.canonical_participant_id\s*=\s*p\.id/i);

assert.ok(myClaimedCollectiveHistory, "Missing claimed collective-history RPC replacement");
assert.ok(
  myClaimedCollectiveHistory.indexOf("private.current_user_is_better_auth()") <
    myClaimedCollectiveHistory.indexOf("auth.uid()"),
  "Claimed collective history must verify issuer before resolving auth.uid()");
assert.match(myClaimedCollectiveHistory, /cp\.user_id\s*=\s*auth\.uid\(\)/i);
assert.match(myClaimedCollectiveHistory, /a1\.is_preview\s*=\s*false/i);
assert.match(myClaimedCollectiveHistory, /a.status::text = 'FINALIZED'[\s\S]*?c.status::text in \('RESULT_PUBLISHED', 'ARCHIVED'\)/i);
assert.match(myClaimedCollectiveHistory, /a.score[\s\S]*?else null::numeric/i);
assert.match(collectiveHistoryPage, /row.certificate_status==='PUBLISHED'&&row.verification_code/,
  "Collective history UI must not display verification links before PUBLISHED");

assert.match(tranche39, /Cumulative accepted count:\*\* \*\*177\/202/);
assert.match(tranche39, /Related function held out[\s\S]*?list_teacher_collective_participants\(uuid\)/i);


const issuerBeforeIdentityTargets = [
  ["archive_my_order_history", "v_uid"],
  ["bulk_import_roster_students", "v_uid"],
  ["cancel_my_pending_order", "v_uid"],
  ["claim_and_complete_daily_task", "u"],
  ["claim_collective_participant", "v_uid"],
  ["claim_daily_checkin", "u"],
  ["claim_daily_task", "u"],
  ["complete_daily_task", "u"],
  ["create_collective_certificate_order", "v_uid"],
  ["get_my_canonical_competition_result", "v_user"],
  ["get_my_learning_insights", "v_uid"],
  ["get_organizer_exam_preview_report", "v_uid"],
  ["join_organizer", "v_uid"],
  ["provision_collective_registration", "v_uid"],
  ["regenerate_collective_participant_password", "v_uid"],
  ["register_for_competition_with_integrity_and_coin_bypass", "v_user_id"],
  ["register_for_competition", "v_user_id"],
  ["report_competition_comment", "v_uid"],
  ["report_system_error", "v_uid"],
  ["save_my_commerce_product_review", "v_user_id"],
  ["set_collective_participant_password", "caller"],
  ["start_linear_exam_attempt", "v_uid"],
  ["sync_collective_registration_order_payment", "v_uid"],
];
assert.equal(issuerBeforeIdentityTargets.length, 23,
  "Issuer-before-identity regression inventory must stay pinned to all 23 affected RPCs");
for (const [name, variable] of issuerBeforeIdentityTargets) {
  const definition = definitionsFor(supplemental, name)[0] ?? "";
  assert.ok(definition, "Missing Stage 3 user RPC definition: " + name);
  const beginIndex = definition.toLowerCase().indexOf("begin");
  assert.ok(beginIndex >= 0, "Missing executable BEGIN block: " + name);
  const declaration = definition.slice(0, beginIndex);
  assert.equal(declaration.toLowerCase().includes("auth.uid()"), false,
    name + " must not resolve caller identity in a DECLARE initializer");
  const issuerPosition = definition.indexOf("private.current_user_is_better_auth()");
  const identityPosition = definition.toLowerCase().indexOf((variable + " := auth.uid()").toLowerCase());
  assert.ok(issuerPosition >= 0 && identityPosition > issuerPosition,
    name + " must resolve auth.uid() only after the Better Auth issuer guard");
}



const frontendHealthRpcTargets = [
  "claim_rpc_recovery",
  "mark_rpc_healthy",
  "report_rpc_failure",
];
const frontendHealthRpcSignatures = [
  "claim_rpc_recovery(text)",
  "mark_rpc_healthy(text)",
  "report_rpc_failure(text,text,text)",
];
for (let i = 0; i < frontendHealthRpcTargets.length; i++) {
  const name = frontendHealthRpcTargets[i];
  const definition = definitionsFor(supplemental,name)[0] ?? "";
  assert.ok(definition, "Missing Better Auth replacement for frontend health RPC: " + name);
  const beginIndex = definition.toLowerCase().indexOf("begin");
  assert.ok(beginIndex > 0, "Missing executable body for health RPC: " + name);
  const declaration = definition.slice(0,beginIndex);
  assert.equal(declaration.toLowerCase().includes("auth.uid()"),false,
    name + " must not resolve identity in DECLARE");
  const issuerPosition = definition.toLowerCase().indexOf("private.current_user_is_better_auth()");
  const uidPosition = definition.toLowerCase().indexOf("auth.uid()");
  assert.ok(issuerPosition >= 0 && uidPosition > issuerPosition,
    name + " must validate Better Auth issuer before reading auth.uid()");
  assert.ok(regression.includes("'public." + frontendHealthRpcSignatures[i] + "'"),
    "Trusted-issuer runtime matrix missing frontend health RPC: " + frontendHealthRpcSignatures[i]);
}
assert.ok(issuerBeforeIdentityTargets.some(([name]) => name === "report_system_error"),
  "report_system_error remains covered by the issuer-before-identity 23-RPC contract");
assert.ok(regression.includes("'public.report_system_error(text,text,text,text,jsonb,text,text)'"),
  "Trusted-issuer runtime matrix missing report_system_error");

// Three global circuit-breaker mutations require the shared, issuer-gated Admin
// role helper before any lock or global_settings state change.
for (const name of ["claim_rpc_recovery", "mark_rpc_healthy", "report_rpc_failure"]) {
  const definition = definitionsFor(supplemental, name)[0] ?? "";
  const issuerPosition = definition.indexOf("private.current_user_is_better_auth()");
  const uidPosition = definition.indexOf("auth.uid()");
  const adminPosition = definition.indexOf("private.current_user_is_admin()");
  const mutationPositions = [
    definition.indexOf("pg_advisory_xact_lock"),
    definition.indexOf("UPDATE public.global_settings"),
    definition.indexOf("INSERT INTO public.global_settings"),
    definition.indexOf("SELECT value INTO v_value FROM public.global_settings"),
  ].filter((position) => position >= 0);
  const firstMutation = Math.min(...mutationPositions);
  assert.ok(issuerPosition >= 0 && uidPosition > issuerPosition,
    name + " must verify the Better Auth issuer before resolving auth.uid()");
  assert.ok(adminPosition > uidPosition && adminPosition < firstMutation,
    name + " must require the Admin role before any circuit-breaker state access/mutation");
  const runtimeVersionPosition = definition.indexOf("private.rpc_runtime_version()");
  assert.ok(runtimeVersionPosition > adminPosition,
    name + " must not read backend runtime state before the Admin authorization check");
  assert.match(definition, /RAISE EXCEPTION 'ADMIN_REQUIRED'/,
    name + " must fail closed for non-Admin Better Auth callers");
}

// Error reporting remains available to users, but each non-Admin can only
// update their own fingerprint namespace, cannot claim CRITICAL severity,
// and is rate-limited when creating new incident groups.
const reportSystemErrorDefinition = definitionsFor(supplemental, "report_system_error")[0] ?? "";
assert.ok(reportSystemErrorDefinition, "missing report_system_error replacement");
assert.match(reportSystemErrorDefinition, /v_is_admin\s*:=\s*private\.current_user_is_admin\(\)/);
assert.match(reportSystemErrorDefinition, /v_severity\s*=\s*'critical'[\s\S]{0,100}v_severity\s*:=\s*'error'/i);
assert.match(reportSystemErrorDefinition, /v_fingerprint\s*:=\s*pg_catalog\.md5\([\s\S]{0,220}v_uid::text/i);
assert.match(reportSystemErrorDefinition, /AND\s*\(v_is_admin\s+OR\s+user_id\s*=\s*v_uid\)/i);
assert.match(reportSystemErrorDefinition, /v_recent_count\s*>?=\s*20/);
assert.match(reportSystemErrorDefinition, /first_seen_at\s*>=\s*now\(\)\s*-\s*interval\s+'10 minutes'/);
assert.match(regression, /CREATE FUNCTION pg_temp\.stage7_tranche44_count_user_error_events\(p_user_id uuid\)[\s\S]{0,700}SECURITY DEFINER[\s\S]{0,300}first_seen_at >= now\(\) - interval '10 minutes'/,
  "the rate-limit row-count assertion must read protected incident rows through a rollback-only privileged inspector");
assert.match(regression, /v_count := pg_temp\.stage7_tranche44_count_user_error_events\(/,
  "the regression must not query RLS-protected user incident rows directly as authenticated");

for (const marker of [
  "STAGE7_TRANCHE44_NON_ADMIN_RECOVERY_CLAIM_ALLOWED",
  "STAGE7_TRANCHE44_NON_ADMIN_HEALTHY_MARK_ALLOWED",
  "STAGE7_TRANCHE44_NON_ADMIN_FAILURE_REPORT_ALLOWED",
  "STAGE7_TRANCHE44_NON_ADMIN_SYSTEM_ERROR_NOT_SCOPED",
  "STAGE7_TRANCHE44_NON_ADMIN_REWROTE_ADMIN_INCIDENT",
  "STAGE7_TRANCHE44_NON_ADMIN_SYSTEM_ERROR_FINGERPRINT_NOT_SCOPED",
  "STAGE7_TRANCHE44_USER_TELEMETRY_RATE_LIMIT_NOT_ENFORCED",
  "STAGE7_TRANCHE44_ADMIN_RECOVERY_CLAIM_FAILED",
]) assert.ok(regression.includes(marker), "Tranche 44 health authorization regression missing " + marker);

// Admin-only global health mutations must not prevent a non-Admin Better Auth
// user from performing an isolated browser-local recovery probe.
assert.match(supabaseClientSource, /function isAdminRequiredRpcError\(error: unknown\)/);
assert.match(supabaseClientSource, /isAdminRequiredRpcError\(result\.error\)[\s\S]{0,180}probeOwners\.add\(rpcName\)/);
assert.match(supabaseClientSource, /state\?\.status === 'PROBING'[\s\S]{0,260}claimRecovery\(client, rpcName\)/);
assert.match(supabaseClientSource, /async function markRpcHealthy[\s\S]{0,900}finally \{ probeOwners\.delete\(rpcName\); \}/);
assert.match(supabaseClientSource, /async function reportRpcFailure[\s\S]{0,220}Promise<boolean>/,
  "global report result must distinguish an Admin-persisted circuit block from local-only failure state");
assert.match(supabaseClientSource, /const persistedGlobalBlock = await reportRpcFailure\(client, rpcName, result\.error\)[\s\S]{0,500}status: persistedGlobalBlock \? 'BLOCKED' : 'RECOVERY_PENDING'/,
  "non-Admin global failures must remain locally recoverable instead of blocking the user until a backend-version bump");
assert.match(supabaseClientSource, /state\?\.status === 'RECOVERY_PENDING'[\s\S]{0,240}claimRecovery\(client, rpcName\)/,
  "RECOVERY_PENDING must enter the local-only probe path when global mutation is Admin-only");

console.log("Stage 3 issuer contract passed: 68 user-bound SECURITY DEFINER signatures use the Better Auth identity helper; global health mutations are Admin-only and user telemetry is caller-scoped and rate-limited.");
