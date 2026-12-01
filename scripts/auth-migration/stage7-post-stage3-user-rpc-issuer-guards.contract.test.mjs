import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const draft = read("docs/security/AUTH-STAGE-7-POST-STAGE3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const stage3UserRpcDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const shopVoucherMigration = read("supabase/migrations/20261103074001_shop_vouchers_and_carousel_banners.sql");
const adBannerPaymentMigration = read("supabase/migrations/20261029100000_unify_ad_banner_payments.sql");
const adBannerSchemaMigration = read("supabase/migrations/20260828_ad_banners.sql");
const runtime = read("scripts/auth-migration/stage7-post-stage3-user-rpc-issuer-guards.regression.sql");
const tranche40Review = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-40-2026-12-01.md");
const stage3Regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const workflow = read(".github/workflows/auth-schema-baseline.yml");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");

const targets = [
  { signature: "create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)", productionMd5: "8efe8ac377bf4eb71698eee52c61d03c", postStage3Md5: "98b2dd967c7fdd822604067d5f6569f2", searchPath: "search_path=public, private, pg_catalog" },
  { signature: "create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)", productionMd5: "55e3959c23dfc492155807f230ed16e4", postStage3Md5: "6bd26dfc3c2ea74a5aeda234723dbbc4", searchPath: "search_path=\"\"" },
  { signature: "create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])", productionMd5: "ed717139d1d9ec7053e25064b928bdf8", postStage3Md5: "b6f489a29525d0c893aca3f047ca2795", searchPath: "search_path=\"\"" },
  { signature: "create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])", productionMd5: "01148b79df5aaa2556c80cbb63a71c68", postStage3Md5: "65fc84c1ca725a2746a66dc67a6299e3", searchPath: "search_path=\"\"" },
  { signature: "create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])", productionMd5: "b3ff32e6f6ba86b371221a987ec9015a", postStage3Md5: "ea2fdde9078f369313a6a7a6928223f5", searchPath: "search_path=\"\"" },
  { signature: "list_my_shop_vouchers()", productionMd5: "99e46c89ba9adf33447f2ba4bfc75cd5", postStage3Md5: "44f8d1c2a5765720dd5c68c69b26ed36", searchPath: "search_path=\"\"" },
  { signature: "list_shop_checkout_vouchers(uuid,integer,numeric,numeric)", productionMd5: "2486c9c78abd60ada2c21fecec57fa81", postStage3Md5: "9b9fa2aafc79cde0ea5e16b81cebce62", searchPath: "search_path=\"\"" },
  { signature: "mark_my_shop_vouchers_seen()", productionMd5: "0761d56bbfee9ad3932ed5ba06e90dba", postStage3Md5: "c315de321fcd77bf43474254aa9509ee", searchPath: "search_path=\"\"" },
];

const tranche37Targets = [
  {
    signature: "check_registration_eligibility(uuid,text)",
    productionMd5: "7349b86c555079f55d6dc560e4dde55a",
    definitionMd5: "908ea59eb3d78f774c9eef79f6d0a729",
    anchor: "CREATE OR REPLACE FUNCTION public.check_registration_eligibility(",
    searchPath: "SET search_path TO 'public'",
  },
];

function extractTranche37Definition(target) {
  const start = draft.indexOf(target.anchor);
  assert.ok(start >= 0, "Missing Tranche 37 definition: " + target.signature);
  const bodyStart = draft.indexOf("AS $function$", start);
  const bodyEnd = draft.indexOf("$function$;", bodyStart);
  assert.ok(bodyStart >= 0 && bodyEnd > bodyStart, "Tranche 37 function delimiter missing: " + target.signature);
  return {
    definition: draft.slice(start, bodyEnd + "$function$;".length),
    body: draft.slice(bodyStart + "AS $function$".length, bodyEnd),
  };
}

const extractTranche37Body = (target) => extractTranche37Definition(target).body;

for (const target of targets.slice(0, 2)) {
  const body = extractFunctionBody(stage3UserRpcDraft, target.signature);
  const beginAt = body.toLowerCase().indexOf("begin");
  assert.ok(beginAt >= 0, "Stage 3 body has no BEGIN: " + target.signature);
  assert.ok(!body.slice(0, beginAt).toLowerCase().includes("auth.uid()"),
    "Caller identity must not resolve in a PL/pgSQL declaration initializer: " + target.signature);
}

for (const target of tranche37Targets) {
  assert.ok(draft.includes(target.signature), "Missing exact Tranche 37 signature: " + target.signature);
  assert.ok(draft.includes(target.productionMd5), "Missing exact Production source MD5: " + target.signature);
  assert.ok(draft.includes(target.definitionMd5), "Missing exact Production definition MD5: " + target.signature);
  const { definition, body } = extractTranche37Definition(target);
  assert.ok(definition.includes(target.searchPath), "Tranche 37 search_path changed: " + target.signature);
  const issuerAt = body.indexOf("private.current_user_is_better_auth()");
  const uidAt = body.indexOf("auth.uid()");
  assert.ok(issuerAt >= 0, "Tranche 37 issuer guard missing: " + target.signature);
  assert.ok(body.includes("BETTER_AUTH_ISSUER_REQUIRED"), "Tranche 37 fail-closed error missing: " + target.signature);
  assert.ok(uidAt < 0 || issuerAt < uidAt, "Tranche 37 issuer must precede auth.uid(): " + target.signature);
}

const eligibilityBody = extractTranche37Body(tranche37Targets[0]);
assert.match(eligibilityBody, /sync_competition_registration_status/);
assert.match(eligibilityBody, /REGISTRATION_OPEN/);
assert.match(eligibilityBody, /ALREADY_REGISTERED/);
assert.match(eligibilityBody, /competition_reserved_participant_count/);
assert.match(eligibilityBody, /competition_effective_participant_limit/);

const tranche37Stage3Covered = [
  {signature:"get_organizer_payment_config()",anchor:"CREATE OR REPLACE FUNCTION public.get_organizer_payment_config()",sourceMd5:"2464eaafdd9fcd534886a2336161b608",definitionMd5:"3ad292b0288832e81800a7a76006eb99",searchPath:"SET search_path TO 'public', 'private'"},
  {signature:"list_claimable_organizer_vouchers()",anchor:"CREATE OR REPLACE FUNCTION public.list_claimable_organizer_vouchers()",sourceMd5:"319c92afd67f36e7ba574fbe8f592aa4",definitionMd5:"961380d59195411262b062088a0e6be1",searchPath:"SET search_path TO 'public', 'private'"},
  {signature:"validate_organizer_voucher(text,text,text)",anchor:"CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(p_code text, p_plan_code text DEFAULT NULL::text, p_billing_period text DEFAULT NULL::text)",sourceMd5:"a1f9ce863fa59858022cfa4a2fcebfe8",definitionMd5:"b60bd63227c4f950c2c31ba31aa50532",searchPath:"SET search_path TO 'public', 'private'"},
  {signature:"validate_organizer_voucher(text)",anchor:"CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(p_code text)",sourceMd5:"e84c0154c453c3a61932847bf9921a2d",definitionMd5:"3717e0851ce9195ff32fa26a1b4f0fa2",searchPath:"SET search_path TO 'public', 'private'"},
];
const stage3Tranche37Preflight = stage3UserRpcDraft.slice(
  stage3UserRpcDraft.indexOf("DO $stage3_tranche37_source_preflight$"),
  stage3UserRpcDraft.indexOf("$stage3_tranche37_source_preflight$;") + "$stage3_tranche37_source_preflight$;".length,
);
assert.ok(stage3Tranche37Preflight.length > 0,
  "Stage 3 must pin the four original Production fingerprints before its replacements.");
function extractStage3CoveredDefinition(target) {
  const start = stage3UserRpcDraft.indexOf(target.anchor);
  assert.ok(start >= 0, "Missing Stage 3 definition: " + target.signature);
  const bodyStart = stage3UserRpcDraft.indexOf("AS $function$", start);
  const bodyEnd = stage3UserRpcDraft.indexOf("$function$;", bodyStart);
  assert.ok(bodyStart >= 0 && bodyEnd > bodyStart);
  return stage3UserRpcDraft.slice(start, bodyEnd);
}
for (const target of tranche37Stage3Covered) {
  assert.ok(stage3Tranche37Preflight.includes(target.signature));
  assert.ok(stage3Tranche37Preflight.includes(target.sourceMd5));
  assert.ok(stage3Tranche37Preflight.includes(target.definitionMd5));
  const definition = extractStage3CoveredDefinition(target);
  assert.ok(definition.includes(target.searchPath), "Stage 3 search_path drift: " + target.signature);
  const issuerAt = definition.indexOf("private.current_user_is_better_auth()");
  const uidAt = definition.indexOf("auth.uid()");
  assert.ok(issuerAt >= 0 && (uidAt < 0 || issuerAt < uidAt),
    "Stage 3 issuer must precede auth.uid(): " + target.signature);
  assert.match(definition, /BETTER_AUTH_ISSUER_REQUIRED/);
  if (target.signature === "get_organizer_payment_config()") {
    assert.match(definition, /organizer_payment_config/);
    assert.match(definition, /MANUAL_TRANSFER/);
    assert.match(definition, /midtrans/);
  } else if (target.signature === "list_claimable_organizer_vouchers()") {
    assert.match(definition, /owner_user_id/);
    assert.match(definition, /organizer_members/);
    assert.match(definition, /organizer_vouchers/);
    assert.match(definition, /CLAIMED/);
  } else if (target.signature === "validate_organizer_voucher(text,text,text)") {
    assert.match(definition, /target_plan_codes/);
    assert.match(definition, /target_billing_periods/);
    assert.match(definition, /FREE_PLAN/);
  } else {
    assert.match(definition, /SYKA\[A-Z0-9\]/);
    assert.match(definition, /used_count/);
  }
  assert.ok(stage3Regression.includes("'public." + target.signature + "'"),
    "Stage 3 generic runtime matrix must include " + target.signature);
}
assert.match(stage3Regression, /v_count\s*<>\s*68/);
assert.match(stage3Regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(stage3Regression, /STAGE3_BETTER_AUTH_USER_RPC_REJECTED/);



function extractFunctionBody(source, signature) {
  const name = signature.slice(0, signature.indexOf("("));
  const start = source.toLowerCase().indexOf("create or replace function public." + name.toLowerCase() + "(");
  assert.ok(start >= 0, "Stage 3 draft is missing function replacement: " + signature);
  const bodyStart = source.indexOf("AS $function$", start);
  const bodyEnd = source.indexOf("$function$;", bodyStart);
  assert.ok(bodyStart >= 0 && bodyEnd > bodyStart, "Stage 3 replacement delimiters missing: " + signature);
  return source.slice(bodyStart + "AS $function$".length, bodyEnd);
}

for (const target of targets) {
  assert.ok(draft.includes(target.signature), "Missing exact signature: " + target.signature);
  assert.match(target.productionMd5, /^[a-f0-9]{32}$/,
    "Original Production fingerprint must remain recorded in the contract: " + target.signature);
  assert.ok(draft.includes(target.postStage3Md5),
    "Exact post-Stage-3 fingerprint missing from SQL preflight: " + target.signature);
  assert.ok(draft.includes(target.searchPath), "Expected search_path is missing: " + target.signature);
  const body = extractFunctionBody(stage3UserRpcDraft, target.signature);
  const digest = createHash("md5").update(body, "utf8").digest("hex");
  assert.equal(digest, target.postStage3Md5,
    "Stage 3 issuer replacement changed after its preflight fingerprint was reviewed: " + target.signature);
  const issuerAt = body.indexOf("private.current_user_is_better_auth()");
  const uidAt = body.toLowerCase().indexOf("auth.uid()");
  assert.ok(issuerAt >= 0, "Stage 3 replacement must already include the Better Auth issuer check: " + target.signature);
  assert.ok(body.includes("'BETTER_AUTH_ISSUER_REQUIRED'"),
    "Stage 3 replacement must fail closed for a legacy issuer: " + target.signature);
  assert.ok(uidAt >= 0 && issuerAt < uidAt,
    "Stage 3 issuer guard must execute before auth.uid() resolves identity: " + target.signature);
}

for (const marker of [
  "STAGE7_POST_STAGE3_RPC_COUNT_MISMATCH",
  "STAGE7_POST_STAGE3_RPC_SOURCE_OR_METADATA_DRIFT",
  "STAGE7_POST_STAGE3_RPC_ACL_RESTORE_POSTCONDITION_FAILED",
  "STAGE7_POST_STAGE3_RPC_ACL_GRANTEE_SET_DRIFT",
  "STAGE7_POST_STAGE3_RPC_METADATA_OR_ACL_MUTATED",
  "STAGE7_POST_STAGE3_RPC_EXECUTE_BOUNDARY_MUTATED",
  "STAGE7_VOUCHER_TRIGGER_FUNCTION_FINGERPRINT_OR_ACL_DRIFT",
  "STAGE7_VOUCHER_TRIGGER_ACL_NOT_RESTRICTED",
  "STAGE7_VOUCHER_TRIGGER_DISABLED_OR_DETACHED",
]) {
  assert.ok(draft.includes(marker), "Missing SQL fail-closed assertion: " + marker);
}

// Every anonymous PL/pgSQL DO block must terminate as a complete SQL statement.
// The protected schema-only PostgreSQL restore executes this draft with ON_ERROR_STOP.
const doBlockTags = [...draft.matchAll(/^\s*DO\s+(\$[A-Za-z0-9_]*\$)/gim)];
assert.ok(doBlockTags.length > 0, "Expected SQL DO blocks in the post-Stage-3 draft.");
for (const match of doBlockTags) {
  const tag = match[1];
  const closing = draft.indexOf(tag + ";", match.index + match[0].length);
  assert.ok(closing > match.index, "DO block must close with its own dollar-quote terminator and semicolon: " + tag);
}

assert.match(draft, /private\.current_user_is_better_auth\(\)/);
assert.doesNotMatch(draft, /DO \$stage7_post_stage3_user_rpc_patch\$/,
  "Stage 3 owns four of the five reviewed Tranche 37 RPCs; this Stage 7 draft installs only the remaining eligibility guard.");
assert.ok(draft.includes("md5(v_source) IS DISTINCT FROM v_expected.source_md5"),
  "Postflight must preserve each exact post-Stage-3 function body.");

assert.ok(draft.includes("pg_catalog.strpos(v_source, 'auth.uid()') = 0"),
  "Postflight must require auth.uid() in each user-bound RPC.");
assert.ok(draft.includes("pg_catalog.strpos(v_source, 'auth.uid()') THEN"),
  "Postflight must compare issuer ordering against identity resolution, not an error-message literal.");


assert.ok(draft.includes("v_oid := pg_catalog.to_regprocedure(v_expected.signature);"));
assert.ok(runtime.includes("INSERT INTO private.app_users (id, identity_origin)"),
  "Independent acceptance must seed its Better Auth identity in the rollback transaction.");
assert.match(draft, /REVOKE ALL PRIVILEGES ON FUNCTION private\.sync_shop_voucher_order_status\(\)/);
assert.ok(draft.includes(") IN (1, 2)"),
  "Trigger preflight may accept only the default PUBLIC+postgres ACL or normalized postgres-only ACL.");
assert.ok(draft.includes("grantee.rolname = 'postgres'"));
assert.ok(draft.includes("acl.grantee = 0"));
assert.doesNotMatch(draft, /p\.proacl IS NULL/,
  "The schema-only restore may represent the same safe ACL as an explicit owner-only ACL.");
assert.ok(draft.includes("STAGE7_VOUCHER_TRIGGER_FUNCTION_FINGERPRINT_OR_ACL_DRIFT:expected_md5=%:actual_md5=%"));
assert.ok(draft.includes("n.nspname = 'private'"));
assert.ok(draft.includes("p.proname = 'sync_shop_voucher_order_status'"));
assert.match(draft, /pg_catalog\.cardinality\(p\.proargtypes::oid\[\]\)\s*=\s*0/,
  "Zero-argument voucher trigger must be checked by cardinality; empty-array equality is not stable for oidvector casts.");
assert.doesNotMatch(draft, /p\.proargtypes::oid\[\]\s*=\s*ARRAY\[\]::oid\[\]/);

assert.doesNotMatch(draft, /b\.signature\s*=/,
  "Trigger preflight must not depend on search_path-sensitive regprocedure display text.");


assert.equal(draft.split("REVOKE ALL PRIVILEGES ON FUNCTION public.").length - 1, 10,
  "Reconstruct only nine reviewed user RPC ACLs in the disposable restore.");
assert.equal(draft.split("GRANT EXECUTE ON FUNCTION public.").length - 1, 10);
assert.ok(draft.includes("FROM PUBLIC, anon, authenticated, service_role;"));
assert.ok(draft.includes("TO authenticated, service_role;"));
assert.ok(draft.includes("STAGE7_POST_STAGE3_RPC_ACL_RESTORE_POSTCONDITION_FAILED"));
assert.doesNotMatch(draft, /ALTER TABLE|TRUNCATE|DELETE FROM|INSERT INTO|UPDATE public[.]/i,
  "Draft may not mutate application tables or data.");

for (const target of tranche37Targets) {
  assert.ok(runtime.includes(target.signature.split("(")[0]),
    "Runtime regression missing Tranche 37 RPC: " + target.signature);
}
assert.ok(runtime.includes("SELECT public.check_registration_eligibility("),
  "Stage 7 runtime regression must exercise the one RPC not yet covered by Stage 3.");

for (const signature of targets.map((x) => x.signature)) {
  assert.ok(runtime.includes(signature.split("(")[0]), "Runtime regression missing: " + signature);
}
assert.match(runtime, /mvdczyitbkxkldjughor\.supabase\.co\/auth\/v1/);
assert.match(runtime, /https:\/\/auth-prod\.sykabelajar\.my\.id\/api\/auth/);
assert.match(runtime, /STAGE7_POST_STAGE3_LEGACY_ISSUER_NOT_DENIED/);
assert.match(runtime, /STAGE7_POST_STAGE3_BETTER_AUTH_SCOPE_FAILED/);
assert.match(runtime, /STAGE7_POST_STAGE3_VOUCHER_TRIGGER_EXECUTE_OVERBROAD/);

for (const marker of [
  "STAGE7_VOUCHER_OWNER_A_CANNOT_READ_OWN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_A_READ_FOREIGN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_A_MARK_SEEN_CROSSED_BOUNDARY",
  "STAGE7_VOUCHER_OWNER_B_CANNOT_READ_OWN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_B_READ_FOREIGN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_B_MARK_SEEN_CROSSED_BOUNDARY",
  "STAGE7_AD_BANNER_OWNER_A_FOREIGN_REQUEST_NOT_DENIED",
  "STAGE7_AD_BANNER_OWNER_A_OWN_REQUEST_SCOPE_FAILED",
  "STAGE7_AD_BANNER_OWNER_B_FOREIGN_REQUEST_NOT_DENIED",
  "STAGE7_AD_BANNER_OWNER_B_OWN_REQUEST_SCOPE_FAILED",
  "STAGE7_VOUCHER_NON_ADMIN_ADMIN_RPC_NOT_DENIED",
  "STAGE7_VOUCHER_TRIGGER_A_RESERVATION_FIXTURE_FAILED",
  "STAGE7_VOUCHER_TRIGGER_B_RESERVATION_FIXTURE_FAILED",
  "STAGE7_VOUCHER_TRIGGER_PAID_CROSS_OWNER_BOUNDARY",
  "STAGE7_VOUCHER_TRIGGER_CANCEL_CROSS_OWNER_BOUNDARY",
  "STAGE7_PAYMENT_VOUCHER_FIXTURE_UUID_COLLISION",
]) {
  assert.ok(runtime.includes(marker), "Missing two-actor owner-scope runtime assertion: " + marker);
}
assert.match(runtime, /stage7_payment_and_voucher_owner_runtime/);
assert.match(runtime, /INSERT INTO public\.profiles \(id, username, full_name, is_public\)/);
assert.match(runtime, /INSERT INTO public\.shop_user_vouchers/);
assert.match(runtime, /INSERT INTO public\.ad_banner_requests/);
assert.match(runtime, /CREATE TEMP TABLE stage7_voucher_order_trigger_probe/);
assert.match(runtime, /CREATE TRIGGER stage7_voucher_order_trigger_probe_status/);
assert.match(runtime, /SET status='PAID'/);
assert.match(runtime, /SET status='CANCELLED'/);
assert.match(runtime, /status='USED'.*used_order_id/s);
assert.match(runtime, /status='READY'.*reserved_order_id IS NULL/s);
assert.match(runtime, /ROLLBACK;/);

// Keep the actual SECURITY DEFINER row predicates that these runtime probes
// exercise pinned to their reviewed owner identities.
assert.match(shopVoucherMigration, /where uv\.user_id=auth\.uid\(\)/i);
assert.match(shopVoucherMigration, /where user_id=auth\.uid\(\) and viewed_at is null/i);
assert.match(adBannerPaymentMigration, /where id=p_request_id and user_id=v_uid/i);
assert.match(adBannerPaymentMigration, /raise exception 'AD_BANNER_REQUEST_NOT_FOUND'/i);
assert.match(adBannerSchemaMigration, /user_id uuid NOT NULL REFERENCES auth\.users\(id\)/i);
assert.match(stage3UserRpcDraft, /list_my_shop_vouchers\(\)/i);
assert.match(stage3UserRpcDraft, /mark_my_shop_vouchers_seen\(\)/i);
assert.match(runtime, /ROLLBACK;/);

assert.ok(workflow.includes("docs/security/AUTH-STAGE-7-POST-STAGE3-USER-RPC-ISSUER-GUARDS-DRAFT.sql"));
assert.ok(workflow.includes("scripts/auth-migration/stage7-post-stage3-user-rpc-issuer-guards.contract.test.mjs"));
assert.ok(workflow.includes("scripts/auth-migration/stage7-post-stage3-user-rpc-issuer-guards.regression.sql"));
assert.match(workflow, /Verify Stage 7 post-Stage-3 user RPC issuer guards and restore exact ACLs in disposable restore only/);
assert.match(workflow, /Run Stage 7 post-Stage-3 user RPC issuer acceptance on disposable restore only/);
assert.ok(prWorkflow.includes("stage7-post-stage3-user-rpc-issuer-guards.contract.test.mjs"));


const tranche40Signature = "list_teacher_collective_participants(uuid)";
const tranche40ProductionSourceMd5 = "297245260db7874235edbf619414276f";
const tranche40ProductionDefinitionMd5 = "7bef3c6b500b98dab9db0f84cf3bbffa";
const tranche40PostStage3SourceMd5 = "311f8d0ec2b55ef2a3fbe49d5f78732b";
const tranche40Anchor = "CREATE OR REPLACE FUNCTION public.list_teacher_collective_participants(";
const tranche40Start = draft.indexOf(tranche40Anchor);
assert.ok(tranche40Start >= 0, "Missing Tranche 40 teacher monitoring replacement");
const tranche40BodyStart = draft.indexOf("AS $function$", tranche40Start);
const tranche40BodyEnd = draft.indexOf("$function$;", tranche40BodyStart);
assert.ok(tranche40BodyStart >= 0 && tranche40BodyEnd > tranche40BodyStart,
  "Tranche 40 teacher monitor definition delimiters missing");
const tranche40Definition = draft.slice(tranche40Start, tranche40BodyEnd + "$function$;".length);
const tranche40Body = draft.slice(tranche40BodyStart + "AS $function$".length, tranche40BodyEnd);
assert.ok(draft.includes(tranche40PostStage3SourceMd5),
  "Tranche 40 post-Stage-3 preflight must pin the source produced by the preceding Stage 3 issuer guard");
assert.ok(tranche40Review.includes("`" + tranche40Signature + "`"),
  "Tranche 40 report must name the exact Production signature");
assert.ok(tranche40Review.includes(tranche40ProductionSourceMd5)
  && tranche40Review.includes(tranche40ProductionDefinitionMd5)
  && tranche40Review.includes(tranche40PostStage3SourceMd5),
  "Tranche 40 report must pin both original Production fingerprints and the post-Stage-3 source fingerprint");
const tranche40ReturnContract = tranche40Definition.slice(0,tranche40Definition.indexOf("LANGUAGE plpgsql"));
assert.match(tranche40ReturnContract, /RETURNS TABLE \([\s\S]*attempt_status text,[\s\S]*score numeric,[\s\S]*attempt_expires_at timestamp with time zone/i);
assert.ok(tranche40Definition.includes("LANGUAGE plpgsql"));
assert.ok(tranche40Definition.includes("SET search_path TO 'public', 'private'"),
  "Tranche 40 must preserve the Production search_path");
const tranche40IssuerAt = tranche40Body.indexOf("private.current_user_is_better_auth()");
const tranche40UidAt = tranche40Body.indexOf("auth.uid()");
assert.ok(tranche40IssuerAt >= 0 && tranche40UidAt > tranche40IssuerAt,
  "Tranche 40 must verify Better Auth issuer before resolving caller identity");
assert.match(tranche40Body, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(tranche40Body, /v_is_admin := private.current_user_is_admin()/);
assert.match(tranche40Body, /ur.role = 'teacher'::public.app_role[\s\S]*?ur.is_active = true/);
assert.match(tranche40Body, /TEACHER_ROLE_REQUIRED/);
assert.match(tranche40Body, /cp.managed_by_user_id = v_user_id/);
assert.match(tranche40Body, /cp.competition_id = p_competition_id/);
assert.match(tranche40Body, /a1.collective_participant_id = cp.id/);
assert.match(tranche40Body, /a1.is_preview = false/);
assert.match(tranche40Body, /ORDER BY a1.created_at DESC, a1.attempt_number DESC, a1.id DESC/);
assert.doesNotMatch(tranche40Definition.slice(0,tranche40Definition.indexOf("LANGUAGE plpgsql")),
  /password_hash/i, "Teacher monitoring must never return participant password hashes");
assert.doesNotMatch(tranche40Body, /RESULT_PUBLISHED|ARCHIVED/,
  "Private live monitoring keeps the existing live status/score payload independent of public result publication");
assert.match(draft, /stage7_post_stage3_user_rpc_before\) <> 14/,
  "Snapshot captures the 10 Stage 7 RPCs and four Stage 3-owned Tranche 37 ACLs");
assert.match(draft, /list_teacher_collective_participants\(uuid\)[\s\S]*?311f8d0ec2b55ef2a3fbe49d5f78732b[\s\S]*?search_path=public, private/);
assert.doesNotMatch(draft, /STAGE7_TRANCHE40_DEFINITION_FINGERPRINT_DRIFT/,
  "Stage 7 must not compare the post-Stage-3 function against its pre-Stage-3 Production definition fingerprint");
const tranche40Stage3Anchor = "CREATE OR REPLACE FUNCTION public.list_teacher_collective_participants(";
const tranche40Stage3Start = stage3UserRpcDraft.indexOf(tranche40Stage3Anchor);
assert.ok(tranche40Stage3Start >= 0, "The preceding Stage 3 draft must contain the teacher monitor issuer guard");
const tranche40Stage3End = stage3UserRpcDraft.indexOf("$function$;", tranche40Stage3Start);
const tranche40Stage3Definition = stage3UserRpcDraft.slice(tranche40Stage3Start, tranche40Stage3End);
assert.match(tranche40Stage3Definition, /private\.current_user_is_better_auth\(\)/);
assert.match(draft, /REVOKE ALL PRIVILEGES ON FUNCTION public\.list_teacher_collective_participants\(uuid\)/);
assert.match(draft, /GRANT EXECUTE ON FUNCTION public\.list_teacher_collective_participants\(uuid\) TO authenticated, service_role/);
assert.match(runtime, /'SELECT \* FROM public\.list_teacher_collective_participants\(NULL\)'/);
assert.match(runtime, /'TEACHER_ROLE_REQUIRED'/);
for (const marker of [
  "STAGE7_TRANCHE40_FIXTURE_COLLISION",
  "STAGE7_TRANCHE40_NON_TEACHER_NOT_DENIED",
  "STAGE7_TRANCHE40_TEACHER_A_CROSSED_OWNER_BOUNDARY",
  "STAGE7_TRANCHE40_TEACHER_A_LIVE_MONITOR_RESULT_FAILED",
  "STAGE7_TRANCHE40_TEACHER_B_CROSSED_OWNER_BOUNDARY",
]) {
  assert.ok(runtime.includes(marker), "Missing Tranche 40 runtime assertion: " + marker);
}
assert.match(runtime, /stage7_tranche40_teacher_monitor_runtime/);
assert.match(runtime, /'IN_PROGRESS'::public\.attempt_status,47\.25/);
assert.match(runtime, /'IN_PROGRESS'::public\.attempt_status,999,\s*true,v_teacher_a/);
assert.match(runtime, /ROLLBACK;/);
assert.match(tranche40Review, /Cumulative accepted count:\*\* remains \*\*163\/202/);
assert.match(tranche40Review, /live score\/status remains visible only inside the manager-scoped teacher workspace/i);

console.log("Stage 7 post-Stage-3 user RPC issuer guard contract passed: exact Production fingerprints, preserved RPC ACL/signatures, restricted trigger ACL, Tranche 40 teacher role/owner boundaries, and rollback-only Better Auth acceptance.");
