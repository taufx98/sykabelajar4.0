import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const draft = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-3-IDENTITY-ROOT-DRAFT.sql"),
  "utf8",
);
const regression = readFileSync(
  path.join(here, "stage3-issuer-guard-regression.sql"),
  "utf8",
);
const ambiguityFix = readFileSync(
  path.join(here, "../../supabase/migrations/20261107000100_fix_create_organizer_plpgsql_output_parameter_ambiguity.sql"),
  "utf8",
);

function escapeRegex(value) {
  return value.replaceAll(".", "\\.").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

// The reviewed SQL stays outside supabase/migrations until all Stage 3 gates pass.

assert.match(draft, /ALTER TABLE private\.app_users ENABLE ROW LEVEL SECURITY/i);
assert.match(draft, /REVOKE ALL ON TABLE private\.app_users FROM PUBLIC, anon, authenticated, service_role/i);
assert.doesNotMatch(draft, /GRANT ALL ON TABLE private\.app_users TO service_role/i,
  "the Worker must call public SECURITY DEFINER RPCs and have no direct private-schema access");

const functionNames = [...draft.matchAll(/CREATE OR REPLACE FUNCTION\s+([a-z_0-9]+\.[a-z_0-9]+)/gi)]
  .map((match) => match[1].toLowerCase());
const uniqueFunctionNames = new Set(functionNames);
assert.equal(functionNames.length, 17, "identity draft must contain the reviewed 17 function definitions including the server-only phone status RPC");
assert.equal(uniqueFunctionNames.size, functionNames.length, "identity draft must not duplicate function definitions");
assert.equal(
  (draft.split("$function$;").length - 1) + (draft.split("$$;").length - 1),
  functionNames.length,
  "every SQL function definition must be terminated before the next statement",
);

// Fresh-account-only guard: private.app_users is an identity root, not a copy
// of Supabase Auth account data. This zero-start identity root contains only
// fresh Better Auth identities; no legacy UUID tombstones are permitted.
const identityRootDdl = draft.match(/CREATE TABLE private\.app_users\s*\(([\s\S]*?)\n\);/i)?.[1] ?? "";
assert.ok(identityRootDdl, "private.app_users identity-root table definition must exist");
assert.doesNotMatch(
  identityRootDdl,
  /^\s*(?:email|password|encrypted_password|provider|refresh_token|access_token|raw_user_meta_data|role|last_sign_in_at)\s+/im,
  "the identity root must not store credentials, provider records, metadata or business roles",
);
assert.doesNotMatch(
  draft,
  /^\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?)\s+auth\.users\b/im,
  "the Stage 3 draft must never copy, mutate or delete legacy Auth accounts",
);

for (const name of [
  "private.apply_referral_qualification",
  "private.capture_signup_referral",
  "private.process_referral_email_confirmation",
  "public.create_organizer",
  "public.get_my_referrals",
  "public.get_my_referrals_v2",
  "public.get_my_verified_referrals",
  "public.register_for_competition",
  "public.verify_pending_referrals",
  "private.provision_better_auth_user",
  "private.complete_better_auth_email_verification",
  "private.complete_better_auth_phone_verification",
  "public.better_auth_provision_user",
  "public.better_auth_complete_email_verification",
  "public.better_auth_complete_phone_verification",
  "private.get_better_auth_phone_verification_status",
  "public.better_auth_get_phone_verification_status",
]) {
  assert.equal(functionNames.filter((entry) => entry === name).length, 1,
    "function must be defined exactly once: " + name);
}
// Existing accounts and application rows are deliberately not copied into the
// Better Auth identity root. The FK planner fails closed while any legacy value
// remains in one of the 69 child columns.
assert.doesNotMatch(
  draft,
  /^\s*(?:FROM\s+auth\.users|SELECT\b[\s\S]{0,120}FROM\s+auth\.users|INSERT\s+INTO\s+auth\.users)\b/im,
  "the SQL statements must not read from or insert old Supabase Auth accounts",
);
assert.doesNotMatch(draft, /CREATE OR REPLACE FUNCTION private\.sync_legacy_auth_user_identity_projection|CREATE TRIGGER a_sync_app_users_identity_/i);
assert.match(draft, /identity_origin text NOT NULL DEFAULT 'better_auth'/);
assert.match(draft, /identity_origin = 'better_auth'/);
assert.doesNotMatch(identityRootDdl, /legacy_reference/i);
assert.match(draft, /INSERT INTO private\.app_users \(id, email_verified_at, identity_origin\)[\s\S]{0,240}'better_auth'/i);
assert.match(draft, /v_identity_origin IS DISTINCT FROM 'better_auth'/i);
assert.match(draft, /LEGACY_REFERENCE_IDENTITY_CANNOT_AUTHENTICATE/);
assert.match(draft, /DROP TRIGGER IF EXISTS on_auth_user_created ON auth\.users/);
assert.match(draft, /DROP TRIGGER IF EXISTS trg_referral_signup_attribution ON auth\.users/);
assert.match(draft, /DROP TRIGGER IF EXISTS trg_referral_email_confirmed ON auth\.users/);
assert.match(draft, /REVOKE ALL ON FUNCTION public\.handle_new_auth_user\(\)[\s\S]{0,160}FROM PUBLIC, anon, authenticated, service_role/);
assert.match(draft, /REVOKE ALL ON FUNCTION private\.capture_signup_referral\(\)/);
assert.match(draft, /REVOKE ALL ON FUNCTION private\.process_referral_email_confirmation\(\)/);
const fkPlanner = readFileSync(
  path.join(here, "./generate-app-users-fk-plan.mjs"),
  "utf8",
);
assert.doesNotMatch(fkPlanner, /00-identity-tombstones|legacy_reference/i);
assert.match(fkPlanner, /ZERO_START_IDENTITY_ROOT_NOT_EMPTY/);
assert.match(fkPlanner, /ZERO_START_FK_COLUMN_NOT_EMPTY/);
assert.doesNotMatch(fkPlanner, /FROM auth\.users|INSERT\s+INTO\s+private\.app_users|legacy_reference/i);

// All Auth-dependent application reads must resolve through private.app_users.
for (const name of [
  "private.apply_referral_qualification",
  "private.capture_signup_referral",
  "public.create_organizer",
  "public.get_my_referrals",
  "public.get_my_referrals_v2",
  "public.get_my_verified_referrals",
  "public.register_for_competition",
  "public.verify_pending_referrals",
]) {
  assert.match(draft, new RegExp("CREATE OR REPLACE FUNCTION " + name.replaceAll(".", "\\.") , "i"),
    "missing migrated function " + name);
}
assert.match(draft, /FROM private\.app_users au/);
assert.doesNotMatch(draft.match(/CREATE OR REPLACE FUNCTION public\.create_organizer[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /auth\.users|email_confirmed_at|phone_confirmed_at|v_user/);
assert.match(draft, /NULL::timestamptz AS last_login_at/);
assert.doesNotMatch(draft, /au\.last_sign_in_at/);

for (const name of [
  "public.get_my_referrals()",
  "public.get_my_referrals_v2()",
  "public.get_my_verified_referrals()",
]) {
  const normalized = escapeRegex(name);
  const body = draft.match(new RegExp("CREATE OR REPLACE FUNCTION " + normalized + "[\\s\\S]*?\\$function\\$;", "i"))?.[0] ?? "";
  assert.ok(body, "missing referral read function body: " + name);
  assert.match(body, /SET search_path TO ''/i,
    "SECURITY DEFINER referral RPC must use an empty search_path: " + name);
  assert.match(draft, new RegExp("REVOKE ALL ON FUNCTION " + normalized + "[\\s\\S]{0,180}FROM PUBLIC, anon, authenticated, service_role", "i"),
    "referral read RPC must revoke default/public execution: " + name);
  assert.match(draft, new RegExp("GRANT EXECUTE ON FUNCTION " + normalized + "[\\s\\S]{0,100}TO authenticated", "i"),
    "referral read RPC must be executable by authenticated only: " + name);
}
assert.doesNotMatch(draft, /GRANT EXECUTE ON FUNCTION public\.get_my_(?:verified_)?referrals(?:_v2)?\(\)[\s\S]{0,100}TO (?:PUBLIC|anon|service_role)/i);

// Registration role mapping is limited to basic roles and retries do not
// add a second role or reactivate an existing disabled role.
assert.match(draft, /UNSUPPORTED_ACCOUNT_TYPE/);
assert.match(draft, /'teacher'::public\.app_role/);
assert.match(draft, /'organizer_member'::public\.app_role/);
assert.match(draft, /where not exists \([\s\S]{0,180}existing_role\.user_id = p_user_id[\s\S]{0,100}\)/i);
assert.match(draft, /SELECT au\.identity_origin[\s\S]*FROM private\.app_users au[\s\S]*FOR UPDATE;/i);
assert.match(draft, /APPLICATION_PROFILE_NOT_READY/);
assert.match(draft, /IF v_profile_rows > 0 THEN[\s\S]{0,260}existing_role\.user_id = p_user_id/i);
assert.doesNotMatch(draft, /ON CONFLICT \(user_id, role\) DO UPDATE SET is_active = true/i);

// User-facing SECURITY DEFINER RPCs must bind the caller to the Better Auth issuer.
// RLS issuer policies do not protect SECURITY DEFINER bodies because they execute
// with the function owner's privileges.
for (const name of [
  "public.get_my_referrals",
  "public.get_my_referrals_v2",
  "public.get_my_verified_referrals",
  "public.register_for_competition",
]) {
  const start = draft.indexOf("CREATE OR REPLACE FUNCTION " + name + "(");
  const end = draft.indexOf("$function$;", start);
  assert.ok(start >= 0 && end > start, "missing Better Auth caller RPC: " + name);
  const definition = draft.slice(start, end);
  assert.match(definition, /auth[.]jwt\(\)[\s\S]{0,220}https:\/\/auth-prod[.]sykabelajar[.]my[.]id\/api\/auth/,
    "SECURITY DEFINER caller RPC must require the exact Better Auth issuer: " + name);
}
assert.match(draft, /STAGE3_VERIFIED_REFERRALS_PRODUCTION_FINGERPRINT_OR_ACL_DRIFT/);
assert.match(draft, /source_md5|62edae46657affa808e469311f25d85f/);
assert.match(draft, /caller[.]identity_origin = 'better_auth'/);
assert.match(regression, /STAGE3_BETTER_AUTH_GET_MY_VERIFIED_REFERRALS_EMPTY_PROJECTION_FAILED/);
assert.match(draft, /REVOKE ALL ON FUNCTION public[.]get_my_verified_referrals\(\)[\s\S]{0,180}FROM PUBLIC, anon, authenticated, service_role;/i,
  "legacy anonymous EXECUTE must be removed from get_my_verified_referrals");
assert.match(draft, /GRANT EXECUTE ON FUNCTION public[.]get_my_verified_referrals\(\) TO authenticated;/i,
  "the signed-in referral API contract must remain available");
assert.doesNotMatch(draft, /GRANT EXECUTE ON FUNCTION public[.]get_my_verified_referrals\(\)[\s\S]{0,120}TO anon/i,
  "do not reintroduce anonymous EXECUTE on get_my_verified_referrals");

// Private SECURITY DEFINER helpers are never directly executable by the Worker.
for (const name of [
  "private.provision_better_auth_user",
  "private.complete_better_auth_email_verification",
  "private.complete_better_auth_phone_verification",
  "private.get_better_auth_phone_verification_status",
]) {
  assert.match(draft, new RegExp("REVOKE ALL ON FUNCTION " + name.replaceAll(".", "\\.") + "[\\s\\S]{0,200}FROM PUBLIC, anon, authenticated, service_role", "i"),
    "private helper must be inaccessible to service_role: " + name);
  assert.doesNotMatch(draft, new RegExp("GRANT EXECUTE ON FUNCTION " + name.replaceAll(".", "\\.")),
    "service_role must not execute private helper directly: " + name);
}
// Only public SECURITY DEFINER wrappers are the Worker RPC surface.
for (const name of [
  "public.better_auth_provision_user",
  "public.better_auth_complete_email_verification",
  "public.better_auth_complete_phone_verification",
  "public.better_auth_get_phone_verification_status",
]) {
  assert.match(draft, new RegExp("REVOKE ALL ON FUNCTION " + name.replaceAll(".", "\\."), "i"),
    "missing PUBLIC revoke for " + name);
  assert.match(draft, new RegExp("GRANT EXECUTE ON FUNCTION " + name.replaceAll(".", "\\.") + "[\\s\\S]{0,240}TO service_role", "i"),
    "missing public RPC service_role grant for " + name);
}

assert.match(draft, /69-FK plan/i);
assert.match(draft, /does not perform the FK cutover/i);

assert.ok(draft.includes("BEGIN;") && draft.includes("COMMIT;"),
  "identity-root draft must be wrapped in a SQL transaction");

const authTriggerPreflight = draft.indexOf("DO $stage3_auth_trigger_inventory_preflight$");
assert.ok(authTriggerPreflight > draft.indexOf("BEGIN;"),
  "legacy Auth trigger inventory must be checked inside the identity-root transaction");
assert.ok(authTriggerPreflight < draft.indexOf("CREATE TABLE private.app_users"),
  "trigger inventory drift must fail before any identity-root DDL");
assert.match(draft, /STAGE3_AUTH_TRIGGER_COUNT_DRIFT/);
assert.match(draft, /STAGE3_AUTH_TRIGGER_FINGERPRINT_DRIFT/);
for (const [trigger, schema, fn] of [
  ["on_auth_user_created", "public", "handle_new_auth_user"],
  ["trg_referral_signup_attribution", "private", "capture_signup_referral"],
  ["trg_referral_email_confirmed", "private", "process_referral_email_confirmation"],
]) {
  assert.ok(draft.includes("('" + trigger + "', '" + schema + "', '" + fn + "')"),
    "Stage 3 preflight must pin the live trigger/function pair " + trigger);
}
assert.match(draft, /t[.]tgenabled = 'O'/,
  "the expected legacy Auth triggers must be enabled in origin mode before retirement");
assert.match(draft, /t[.]tgtype = expected[.]trigger_type/,
  "Stage 3 must pin the exact Auth trigger timing/event semantics");
assert.match(draft, /t[.]tgattr::text = expected[.]trigger_attributes/,
  "Stage 3 must pin the exact Auth trigger update-column attributes");
assert.match(draft, /pg_catalog[.]md5\(t[.]tgqual::text\)/,
  "Stage 3 must pin the exact Auth trigger WHEN-clause fingerprint");
assert.ok(draft.includes("'on_auth_user_created', 'public', 'handle_new_auth_user', 5, '', NULL::text"));
assert.ok(draft.includes("'trg_referral_signup_attribution', 'private', 'capture_signup_referral', 5, '', NULL::text"));
assert.ok(draft.includes("'trg_referral_email_confirmed', 'private', 'process_referral_email_confirmation', 17, '7', '47b9c7fdde03246fdad9e4b9596b48d3"));


// The identity-root changes and legacy Auth trigger retirement must be one
// atomic transaction. Any failure in trigger cleanup must roll back Stage 3.
const commitMatches = draft.match(/COMMIT;/gi) ?? [];
assert.equal(commitMatches.length, 1, "Stage 3 draft must commit exactly once");
const finalCommitIndex = draft.lastIndexOf("COMMIT;");
const finalLegacyTriggerDrop = draft.lastIndexOf(
  "DROP TRIGGER IF EXISTS trg_referral_email_confirmed ON auth.users",
);
const finalLegacyFunctionRevoke = draft.lastIndexOf(
  "REVOKE ALL ON FUNCTION private.process_referral_email_confirmation()",
);
assert.ok(finalCommitIndex > finalLegacyTriggerDrop,
  "all three legacy Auth triggers must be retired before the transaction commits");
assert.ok(finalCommitIndex > finalLegacyFunctionRevoke,
  "legacy Auth function revokes must be covered by the same transaction");
assert.ok(draft.trimEnd().endsWith("COMMIT;"),
  "no Stage 3 SQL statement may run after the atomic commit");
const workflow = readFileSync(
  path.join(here, "../../.github/workflows/auth-schema-baseline.yml"),
  "utf8",
);
const orderedStages = [
  "Apply Better Auth Stage 3 identity-root draft to disposable restore only",
  "Simulate all 69 FK expansion, validation and atomic cutover on disposable restore only",
  "Run Better Auth provisioning, referral, email, phone and organizer acceptance on disposable restore",
  "Run rollback-only production-shaped Stage 3 behavior and RLS regression",
  "Apply Stage 3 issuer guard to disposable restore only",
  "Apply Stage 3 SECURITY DEFINER issuer guards to disposable restore only",
  "Run Stage 3 trusted-issuer RLS acceptance on disposable restore",
  "Simulate fail-closed 69-FK rollback on disposable restore only",
  "Simulate complete Stage 3 rollback on disposable restore only",
];
let previousIndex = -1;
for (const stage of orderedStages) {
  const currentIndex = workflow.indexOf("- name: " + stage);
  assert.ok(currentIndex > previousIndex, "baseline workflow stage order is incorrect: " + stage);
  previousIndex = currentIndex;
}
assert.match(workflow, /expected="69\\|0"/,
  "disposable forward cutover must prove 69 validated app_users FKs and zero auth.users FKs");
assert.match(workflow, /port = 55432/,
  "the disposable local Supabase database must use its isolated non-default port");
assert.match(workflow, /postgresql:\/\/postgres:postgres@127[.]0[.]0[.]1:55432\/postgres/,
  "identity-root and FK drafts must execute only against the disposable local database");
assert.match(workflow, /--file=\/baseline\/auth-stage3-identity-root-draft[.]sql/);
assert.match(workflow, /--file="\/plan\/\$phase"/);
assert.match(workflow, /ROLLBACK/);

console.log("Stage 3 identity-root contract passed: zero-start identity root, no legacy tombstones/backfill, Better Auth-only signup/verification lifecycle.");


const createOrganizerProductionPreflightStart = ambiguityFix.indexOf(
  "DO $stage3_tranche44_create_organizer_production_preflight$",
);
const createOrganizerProductionPreflightEnd = ambiguityFix.indexOf(
  "$stage3_tranche44_create_organizer_production_preflight$;",
  createOrganizerProductionPreflightStart,
);
const createOrganizerAmbiguityFixStart = ambiguityFix.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  createOrganizerProductionPreflightStart >= 0 &&
  createOrganizerProductionPreflightEnd > createOrganizerProductionPreflightStart &&
  createOrganizerProductionPreflightStart < createOrganizerAmbiguityFixStart,
  "original Production create_organizer preflight must run before the ambiguity-fix replacement",
);
const createOrganizerProductionPreflight = ambiguityFix.slice(
  createOrganizerProductionPreflightStart,
  createOrganizerProductionPreflightEnd + "$stage3_tranche44_create_organizer_production_preflight$;".length,
);
for (const marker of [
  "c9a87e60225fb902882bbc19db568eda",
  "9a66b8c115b6e490a0d3d8486101ba7f",
  "search_path=public, private",
  "TABLE(id uuid, name text, slug text, access_code text)",
  "authenticated=EXECUTE/postgres",
  "postgres=EXECUTE/postgres",
  "service_role=EXECUTE/postgres",
  "STAGE3_TRANCHE44_CREATE_ORGANIZER_ORIGINAL_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) {
  assert.ok(createOrganizerProductionPreflight.includes(marker),
    "ambiguity-fix migration original Production preflight missing " + marker);
}

const createOrganizerPostAmbiguityPreflightStart = draft.indexOf(
  "DO $stage3_tranche44_create_organizer_post_ambiguity_preflight$",
);
const createOrganizerPostAmbiguityPreflightEnd = draft.indexOf(
  "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;",
  createOrganizerPostAmbiguityPreflightStart,
);
const createOrganizerIdentityReplacementStart = draft.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  createOrganizerPostAmbiguityPreflightStart >= 0 &&
  createOrganizerPostAmbiguityPreflightEnd > createOrganizerPostAmbiguityPreflightStart &&
  createOrganizerPostAmbiguityPreflightStart < createOrganizerIdentityReplacementStart,
  "post-ambiguity-fix function preflight must run before identity-root replacement",
);
const createOrganizerPostAmbiguityPreflight = draft.slice(
  createOrganizerPostAmbiguityPreflightStart,
  createOrganizerPostAmbiguityPreflightEnd + "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;".length,
);
for (const marker of [
  "f64e8a3c50c53304529fe6a6c1357a16",
  "1c66130fa43ce4f9014016ae910c0da9",
  "search_path=public, private",
  "TABLE(id uuid, name text, slug text, access_code text)",
  "authenticated=EXECUTE/postgres",
  "postgres=EXECUTE/postgres",
  "service_role=EXECUTE/postgres",
  "STAGE3_TRANCHE44_CREATE_ORGANIZER_POST_AMBIGUITY_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) {
  assert.ok(createOrganizerPostAmbiguityPreflight.includes(marker),
    "identity-root post-ambiguity-fix preflight missing " + marker);
}

assert.ok(
  ambiguityFix.indexOf("-- Fail closed against the exact unmodified Production RPC") <
    createOrganizerProductionPreflightStart,
  "the migration must document and execute its immutable Production preflight before replacement",
);
const ambiguityStep = workflow.indexOf("- name: Apply reviewed create_organizer ambiguity fix to disposable restore only");
const identityRootStep = workflow.indexOf("- name: Apply Better Auth Stage 3 identity-root draft to disposable restore only");
assert.ok(ambiguityStep >= 0 && identityRootStep > ambiguityStep,
  "baseline must apply the fingerprint-pinned ambiguity fix before the identity-root draft");
