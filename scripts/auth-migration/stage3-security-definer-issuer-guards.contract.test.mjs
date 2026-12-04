import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const draft = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql"),
  "utf8",
);
const issuerRestrictionDraft = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-3-ISSUER-RESTRICTION-DRAFT.sql"),
  "utf8",
);
const regression = readFileSync(
  path.join(here, "./stage3-issuer-guard-regression.sql"),
  "utf8",
);
const userRpcDraft = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql"),
  "utf8",
);
const issuer = "https://auth-prod.sykabelajar.my.id/api/auth";

assert.doesNotMatch(regression, /legacy_reference/,
  "zero-start issuer fixtures must not create legacy identity tombstones");
assert.ok(regression.includes("('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'better_auth')"),
  "synthetic identity-root data must be fresh Better Auth only");
assert.ok(regression.includes(String.raw`'{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}'`),
  "the negative issuer case must use the UUID of a real synthetic Better Auth admin");
assert.match(regression, /is_active_admin\('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid\)/,
  "the same subject must fail Admin authorization under the legacy issuer");
assert.match(regression, /get_profile_connections\('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'following'\)/,
  "the same subject must fail private-profile owner access under the legacy issuer");

assert.match(draft, /CREATE OR REPLACE FUNCTION private\.current_user_is_better_auth\(\)/);
assert.match(draft, /auth\.jwt\(\)\s*->>\s*'iss'/);
assert.ok(draft.includes(issuer), "all identity guards must pin the exact Production issuer");
assert.match(draft, /au\.identity_origin = 'better_auth'/);
assert.match(draft, /REVOKE ALL ON FUNCTION private\.current_user_is_better_auth\(\) FROM PUBLIC, anon/);
assert.match(draft, /GRANT EXECUTE ON FUNCTION private\.current_user_is_better_auth\(\) TO authenticated/);

for (const name of [
  "private.current_user_has_role",
  "private.current_user_is_active_organizer_member",
  "private.current_user_organizer_role",
  "private.collective_realtime_can_read",
  "private.collective_realtime_bind",
  "public.is_active_admin",
  "public.admin_adjust_user_currency",
  "public.admin_bulk_adjust_currency",
  "public.admin_set_certificate_status",
  "public.admin_set_collective_certificate_price",
  "public.admin_transition_certificate",
  "public.admin_transition_order",
  "public.auto_grade_essay_item",
  "public.create_collective_participants",
  "public.generate_awards_for_competition",
  "public.is_public_profile_admin",
  "public.issue_certificate_for_award",
  "public.list_teacher_achievement_report",
  "public.list_teacher_collective_certificates",
  "public.save_organizer_competition_config",
  "public.save_question_with_options",
]) {
  assert.match(
    draft,
    new RegExp("CREATE OR REPLACE FUNCTION " + name.replaceAll(".", "\\."), "i"),
    "missing guarded SECURITY DEFINER function: " + name,
  );
}

const adminFunctions = [
  "public.admin_adjust_user_currency",
  "public.admin_bulk_adjust_currency",
  "public.admin_set_certificate_status",
  "public.admin_set_collective_certificate_price",
  "public.admin_transition_certificate",
  "public.admin_transition_order",
];
for (const name of adminFunctions) {
  const escaped = name.replaceAll(".", "\\.");
  const definition = draft.match(new RegExp("CREATE OR REPLACE FUNCTION " + escaped + "[\\s\\S]*?\\$function\\$;", "i"))?.[0] ?? "";
  assert.ok(definition, "missing complete function body: " + name);
  assert.match(definition, /private\.current_user_is_admin\(\)/,
    "Admin RPC must use the issuer-gated shared helper: " + name);
  assert.doesNotMatch(definition, /FROM\s+(?:public\.)?user_roles\b/i,
    "Admin RPC must not independently authorize a legacy user_roles row: " + name);
}

for (const name of [
  "public.auto_grade_essay_item",
  "public.generate_awards_for_competition",
  "public.issue_certificate_for_award",
  "public.save_organizer_competition_config",
  "public.save_question_with_options",
]) {
  const escaped = name.replaceAll(".", "\\.");
  const definition = draft.match(new RegExp("CREATE OR REPLACE FUNCTION " + escaped + "[\\s\\S]*?\\$function\\$;", "i"))?.[0] ?? "";
  assert.ok(definition, "missing complete function body: " + name);
  if (name === "public.save_organizer_competition_config") {
    assert.match(definition,
      /SELECT c\.organizer_id[\s\S]*?private\.current_user_is_active_organizer_member\(c\.organizer_id\)/i,
      "organizer config lookup must scope the initial row read to the issuer-gated membership helper");
  } else if (name === "public.save_question_with_options") {
    assert.match(definition,
      /SELECT qb\.organizer_id[\s\S]*?private\.current_user_is_active_organizer_member\(qb\.organizer_id\)/i,
      "question bank lookup must scope the initial row read to the issuer-gated membership helper");
  } else {
    assert.match(definition, /private\.current_user_is_active_organizer_member\(v_org\)/,
      "organizer operations must use the issuer-gated membership helper: " + name);
  }
  assert.match(definition, /private\.current_user_is_admin\(\)/,
    "organizer operation Admin bypass must use issuer-gated helper: " + name);
}

const publicAdminProfile = draft.match(/CREATE OR REPLACE FUNCTION public\.is_public_profile_admin[\s\S]*?\$function\$;/i)?.[0] ?? "";
assert.match(publicAdminProfile, /JOIN private\.app_users as app_user/i);
assert.match(publicAdminProfile, /app_user\.identity_origin = 'better_auth'/);

const collectiveOptions = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_collective_registration_options\(p_competition_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";

const participantDetail = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_competition_participant_detail\(\s*p_slug text,\s*p_participant_id uuid\s*\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(participantDetail, "missing public competition participant detail replacement");
assert.match(participantDetail, /private\.current_user_is_better_auth\(\)/);
assert.match(participantDetail, /auth\.uid\(\)\) IS NOT DISTINCT FROM p\.id/);
assert.match(participantDetail, /coalesce\(p\.is_public, false\)/);
assert.match(participantDetail, /coalesce\(settings\.show_badge_collection, true\)/);

assert.match(regression, /STAGE3_ANON_PRIVATE_RESULT_BADGES_ALLOWED/);
assert.match(regression, /STAGE3_LEGACY_PRIVATE_RESULT_BADGES_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_RESULT_BADGES_ALLOWED/);
assert.match(regression, /STAGE3_BETTER_AUTH_PRIVATE_RESULT_BADGE_OWNER_FAILED/);
assert.match(regression, /public\.get_competition_participant_detail\([\s\S]*?55555555-5555-4555-8555-555555555551/);
assert.match(regression, /public\.get_competition_participant_detail\([\s\S]*?55555555-5555-4555-8555-555555555552/);
assert.ok(collectiveOptions, "missing collective registration options issuer guard");
assert.match(collectiveOptions, /private\.current_user_is_organizer_for\(v_comp\.organizer_id\)/);
assert.match(collectiveOptions, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(collectiveOptions, /visibility IS DISTINCT FROM 'PUBLIC'/);
assert.match(collectiveOptions, /private\.current_user_is_admin\(\)/);
assert.match(collectiveOptions, /private\.current_user_is_organizer_for\(v_comp\.organizer_id\)/);

const competitionStatusSync = draft.match(
  /CREATE OR REPLACE FUNCTION public\.sync_competition_registration_status\(p_competition_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(competitionStatusSync, "missing guarded public competition state-sync RPC");

const competitionStatusSyncPreflight = draft.match(
  /DO \$stage3_competition_status_sync_fingerprint_preflight\$[\s\S]*?\$stage3_competition_status_sync_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(competitionStatusSyncPreflight,
  "missing exact Production fingerprint/metadata/ACL preflight for competition state sync");
for (const marker of [
  "75cff1a0e5dc243fa6442d58ea153d35",
  "425e612136698af95a8d069646e857ef",
  'search_path=""',
  "anon=EXECUTE/postgres,authenticated=EXECUTE/postgres,postgres=EXECUTE/postgres,service_role=EXECUTE/postgres",
  "STAGE3_COMPETITION_STATUS_SYNC_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(competitionStatusSyncPreflight.includes(marker),
  "competition sync preflight must pin exact Production metadata: " + marker);
assert.ok(
  draft.indexOf("$stage3_competition_status_sync_fingerprint_preflight$;") <
    draft.indexOf("CREATE OR REPLACE FUNCTION public.sync_competition_registration_status("),
  "Production preflight must run before the competition state-sync replacement",
);
assert.match(regression,
  /sync_competition_registration_status\('11111111-1111-4111-8111-111111111111'::uuid\)[\s\S]*?STAGE3_ANON_PUBLIC_COMPETITION_STATUS_SYNC_FAILED/);
assert.match(regression,
  /sync_competition_registration_status\('22222222-2222-4222-8222-222222222222'::uuid\)[\s\S]*?STAGE3_ANON_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED/);

assert.match(competitionStatusSync, /visibility IS DISTINCT FROM 'PUBLIC'/);
assert.match(competitionStatusSync, /private\.current_user_is_better_auth\(\)/);
assert.match(competitionStatusSync, /private\.current_user_is_admin\(\)/);
assert.match(competitionStatusSync, /private\.current_user_is_organizer_for\(v_competition\.organizer_id\)/);
assert.match(draft, /REVOKE EXECUTE ON FUNCTION public\.get_collective_registration_options\(uuid\)\s+FROM PUBLIC, anon;/);
assert.match(draft, /COLLECTIVE_OPTIONS_ANON_EXECUTE_REMAINS/);
assert.match(draft, /COLLECTIVE_OPTIONS_TRUSTED_EXECUTE_MISSING/);

const listTeacherCertificates = draft.match(/CREATE OR REPLACE FUNCTION public\.list_teacher_collective_certificates[\s\S]*?\$function\$;/i)?.[0] ?? "";
assert.match(listTeacherCertificates, /private\.current_user_is_better_auth\(\)/);

const individualExamAccess = draft.match(
  /CREATE OR REPLACE FUNCTION private\.assert_individual_linear_exam_access\(p_attempt_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(individualExamAccess, "missing shared individual-exam authorization helper");
assert.match(individualExamAccess, /SET search_path TO ''/);
assert.match(individualExamAccess, /private\.current_user_is_better_auth\(\)/);
assert.match(individualExamAccess, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(individualExamAccess, /preview_owner_id IS DISTINCT FROM v_uid/);
assert.match(individualExamAccess, /participant_id IS DISTINCT FROM v_uid/);

const examStartPreflight = draft.match(
  /DO \$stage7_exam_start_fingerprint_preflight\$[\s\S]*?\$stage7_exam_start_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(examStartPreflight, "missing exact Production fingerprint preflight for individual exam start");
assert.match(examStartPreflight, /04edc4504123d2afddd186c1d3fa750e/);
assert.match(examStartPreflight, /p\.prosecdef/);
assert.match(examStartPreflight, /search_path=""/);
assert.match(examStartPreflight, /has_function_privilege\('anon'/);
assert.match(examStartPreflight, /has_function_privilege\('authenticated'/);
assert.match(examStartPreflight, /has_function_privilege\('service_role'/);

const activeAttemptFixtureStart = regression.indexOf(
  "DO $stage3_exam_start_active_attempt_fixture_preflight$",
);
const activeAttemptFixtureEnd = regression.indexOf(
  "$stage3_exam_start_active_attempt_fixture_preflight$;",
  activeAttemptFixtureStart,
);
const activeAttemptFixture = activeAttemptFixtureStart >= 0 && activeAttemptFixtureEnd > activeAttemptFixtureStart
  ? regression.slice(activeAttemptFixtureStart, activeAttemptFixtureEnd)
  : "";
assert.ok(activeAttemptFixture, "missing privileged active individual-exam fixture preflight");
for (const marker of [
  "77777777-7777-4777-8777-777777777775",
  "33333333-3333-4333-8333-333333333334",
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  "'IN_PROGRESS'::public.attempt_status",
  "STAGE3_EXAM_START_ACTIVE_ATTEMPT_FIXTURE_MISSING",
]) assert.ok(activeAttemptFixture.includes(marker), "privileged active-attempt fixture preflight is incomplete: " + marker);
const legacyIssuerComment = regression.indexOf("-- Supabase Auth is not a trusted application login after this cutover.");
const legacyIssuerRoleSwitch = regression.indexOf("SET LOCAL ROLE authenticated;", legacyIssuerComment);
assert.ok(activeAttemptFixtureStart >= 0 && legacyIssuerComment > activeAttemptFixtureEnd &&
  legacyIssuerRoleSwitch > activeAttemptFixtureEnd,
  "active-attempt fixture must be verified before switching to the legacy authenticated JWT");
const legacyIssuerBlockStart = regression.indexOf("DO $all_user_rpc_legacy_issuer$");
const legacyIssuerBlockEnd = regression.indexOf("$all_user_rpc_legacy_issuer$;", legacyIssuerBlockStart);
const legacyIssuerBlock = legacyIssuerBlockStart >= 0 && legacyIssuerBlockEnd > legacyIssuerBlockStart
  ? regression.slice(legacyIssuerBlockStart, legacyIssuerBlockEnd)
  : "";
assert.ok(legacyIssuerBlock && !legacyIssuerBlock.includes("STAGE3_EXAM_START_ACTIVE_ATTEMPT_FIXTURE_MISSING"),
  "legacy JWT tests must not assert fixture visibility through the restrictive issuer RLS policy");

const examStart = draft.match(
  /CREATE OR REPLACE FUNCTION public\.start_linear_exam_attempt\(p_competition_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(examStart, "missing individual exam start replacement");
const examStartIssuerAt = examStart.indexOf("private.current_user_is_better_auth()");
const examStartFirstProtectedRead = examStart.indexOf("FROM public.attempts");
assert.ok(examStartIssuerAt >= 0 && examStartFirstProtectedRead > examStartIssuerAt,
  "individual exam start must validate Better Auth before its first existing-attempt lookup");
assert.match(examStart, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(examStart, /private\.prepare_linear_exam_runtime/);
assert.match(draft, /DO \$stage7_exam_start_metadata_postflight\$/);

for (const marker of [
  "STAGE3_EXAM_START_ACTIVE_ATTEMPT_FIXTURE_MISSING",
  "STAGE3_LEGACY_START_LINEAR_EXAM_ACTIVE_ATTEMPT_NOT_DENIED",
  "77777777-7777-4777-8777-777777777775",
]) assert.ok(regression.includes(marker), "missing individual exam start regression marker: " + marker);
const realtimeBind = draft.match(/CREATE OR REPLACE FUNCTION private\.collective_realtime_bind[\s\S]*?\$function\$;/i)?.[0] ?? "";
assert.match(realtimeBind, /private\.current_user_is_better_auth\(\)/);


assert.match(regression, /has_schema_privilege\(current_user, 'private', 'USAGE'\)/);
assert.doesNotMatch(
  regression,
  /private\.current_user_(?:is_admin|organizer_role|is_active_organizer_member)\(/i,
  "authenticated must not call private helpers directly; verify them through public SECURITY DEFINER entrypoints",
);
assert.match(regression, /STAGE3_LEGACY_ISSUER_IS_ACTIVE_ADMIN_ALLOWED/);
assert.match(regression, /STAGE3_BETTER_AUTH_IS_ACTIVE_ADMIN_DENIED/);

for (const marker of [
  "STAGE3_ANON_PRIVATE_PROFILE_CONNECTIONS_ALLOWED",
  "STAGE3_ANON_PUBLIC_FOLLOWING_LIST_FAILED",
  "STAGE3_ANON_HIDDEN_FOLLOWERS_LIST_ALLOWED",
  "STAGE3_ANON_SOCIAL_SUMMARY_GRANT_REMAINS",
  "STAGE3_ANON_ADMIN_DIAGNOSE_EXECUTE_REMAINS",
  "STAGE3_ANON_ADMIN_EVALUATE_BADGES_EXECUTE_REMAINS",
  "STAGE3_ANON_ADMIN_UPDATE_SYSTEM_ERROR_EXECUTE_REMAINS",
  "STAGE3_ANON_REOPEN_SYSTEM_ERROR_EXECUTE_REMAINS",
  "STAGE3_ANON_GET_FOLLOW_STATUS_EXECUTE_REMAINS",
  "STAGE3_LEGACY_PRIVATE_PROFILE_OWNER_BYPASS",
  "STAGE3_LEGACY_SOCIAL_SUMMARY_ALLOWED",
  "STAGE3_LEGACY_GET_FOLLOW_STATUS_ALLOWED",
  "STAGE3_LEGACY_ADMIN_DIAGNOSE_ALLOWED",
  "STAGE3_LEGACY_ADMIN_EVALUATE_BADGES_ALLOWED",
  "STAGE3_LEGACY_ADMIN_UPDATE_SYSTEM_ERROR_ALLOWED",
  "STAGE3_LEGACY_REOPEN_SYSTEM_ERROR_ALLOWED",
  "STAGE3_LEGACY_INDIVIDUAL_EXAM_RPC_ALLOWED",
  "STAGE3_BETTER_AUTH_INDIVIDUAL_EXAM_ISSUER_GATE_FAILED",
  "STAGE3_LEGACY_COLLECTIVE_OPTIONS_ALLOWED",
  "STAGE3_BETTER_AUTH_COLLECTIVE_OPTIONS_ISSUER_GATE_FAILED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_COLLECTIVE_OPTIONS_FAILED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_COLLECTIVE_OPTIONS_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PUBLIC_COLLECTIVE_OPTIONS_FAILED",
  "STAGE3_ANON_COLLECTIVE_OPTIONS_EXECUTE_REMAINS",
  "STAGE3_ANON_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED",
  "STAGE3_ANON_PUBLIC_COMPETITION_STATUS_SYNC_FAILED",
  "STAGE3_LEGACY_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_STATUS_SYNC_FAILED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PUBLIC_STATUS_SYNC_FAILED",
  "STAGE3_BETTER_AUTH_PRIVATE_OWNER_CONNECTIONS_FAILED",
  "STAGE3_BETTER_AUTH_PRIVATE_OWNER_FOLLOWERS_FAILED",
  "STAGE3_BETTER_AUTH_PRIVATE_OWNER_SOCIAL_FAILED",
  "STAGE3_BETTER_AUTH_PUBLIC_SOCIAL_FAILED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_CONNECTIONS_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_SOCIAL_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PUBLIC_SOCIAL_FAILED",
]) {
  assert.ok(regression.includes(marker), "missing disposable profile privacy assertion: " + marker);
}
assert.match(regression, /SET LOCAL ROLE anon[\s\S]*?public\.get_profile_connections/);
assert.match(regression, /public\.get_public_profile_social[\s\S]*?BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(regression, /public\.get_follow_status[\s\S]*?BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(regression, /STAGE3_ANON_GET_MY_VERIFIED_REFERRALS_EXECUTE_REMAINS/);
assert.match(regression, /STAGE3_ANON_GET_MY_VERIFIED_REFERRALS_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_FOLLOW_STATUS_IDOR_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_PARTICIPANT_DETAIL_ALLOWED/);
assert.match(regression, /public\.admin_diagnose_organizer_voucher_delete[\s\S]*?ADMIN_REQUIRED/);
assert.match(regression, /public\.admin_evaluate_badges\(\)[\s\S]*?ACCESS_DENIED/);
assert.match(regression, /public\.admin_update_system_error_status[\s\S]*?ADMIN_REQUIRED/);
assert.match(regression, /public\.reopen_system_error_incident[\s\S]*?ADMIN_REQUIRED/);
assert.match(regression, /public\.get_linear_exam_state[\s\S]*?BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(regression, /ATTEMPT_NOT_FOUND'[\s\S]*?STAGE3_BETTER_AUTH_INDIVIDUAL_EXAM_ISSUER_GATE_FAILED/);
assert.match(regression, /public\.get_collective_registration_options[\s\S]*?BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(regression, /COMPETITION_NOT_FOUND'[\s\S]*?STAGE3_BETTER_AUTH_COLLECTIVE_OPTIONS_ISSUER_GATE_FAILED/);
assert.match(regression, /public\.get_collective_registration_options\('22222222-2222-4222-8222-222222222222'::uuid\)[\s\S]*?STAGE3_BETTER_AUTH_ADMIN_PRIVATE_COLLECTIVE_OPTIONS_FAILED/);
assert.match(regression, /public\.sync_competition_registration_status\('11111111-1111-4111-8111-111111111111'::uuid\)[\s\S]*?STAGE3_ANON_PUBLIC_COMPETITION_STATUS_SYNC_FAILED/);
assert.match(regression, /public\.sync_competition_registration_status\('22222222-2222-4222-8222-222222222222'::uuid\)[\s\S]*?STAGE3_ANON_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED/);
assert.match(regression, /STAGE3_LEGACY_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED/);
assert.match(regression, /STAGE3_BETTER_AUTH_ADMIN_PRIVATE_STATUS_SYNC_FAILED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PUBLIC_STATUS_SYNC_FAILED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_COLLECTIVE_OPTIONS_ALLOWED/);
assert.match(regression, /STAGE3_OTHER_BETTER_AUTH_PUBLIC_COLLECTIVE_OPTIONS_FAILED/);
assert.match(regression, /has_function_privilege\('anon',[\s\S]*?STAGE3_ANON_ADMIN_DIAGNOSE_EXECUTE_REMAINS/);
assert.match(regression, /public\.admin_diagnose_organizer_voucher_delete[\s\S]*?STAGE3_BETTER_AUTH_ADMIN_DIAGNOSE_RPC_FAILED/);
assert.match(regression, /public\.admin_evaluate_badges\(\)/);
assert.match(regression, /public\.get_follow_status[\s\S]*?STAGE3_BETTER_AUTH_GET_FOLLOW_STATUS_FAILED/);

const getFollowStatusReplacement = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_follow_status\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(getFollowStatusReplacement, "missing get_follow_status Better Auth replacement");
const getFollowBegin = getFollowStatusReplacement.search(/\bBEGIN\b/i);
assert.ok(getFollowBegin >= 0, "get_follow_status replacement must have an executable block");
const getFollowDeclaration = getFollowStatusReplacement.slice(0, getFollowBegin);
assert.match(getFollowDeclaration, /v_uid uuid;/i);
assert.doesNotMatch(getFollowDeclaration, /auth\.uid\s*\(/i,
  "get_follow_status must not resolve auth.uid() in DECLARE before the Better Auth issuer check");
const getFollowIssuerPosition = getFollowStatusReplacement.indexOf("private.current_user_is_better_auth()");
const getFollowIdentityPosition = getFollowStatusReplacement.toLowerCase().indexOf("v_uid := auth.uid()");
assert.ok(getFollowIssuerPosition >= 0 && getFollowIdentityPosition > getFollowIssuerPosition,
  "get_follow_status must resolve caller identity only after Better Auth issuer validation");
const getFollowPreflight = draft.match(
  /DO \$get_follow_status_production_preflight\$[\s\S]*?\$get_follow_status_production_preflight\$;/i,
)?.[0] ?? "";
assert.ok(getFollowPreflight, "missing exact get_follow_status Production metadata preflight");
assert.match(getFollowPreflight, /25e2d0beb48a56189c76476fa8dc5846/);
assert.match(getFollowPreflight, /search_path=public/);
assert.match(getFollowPreflight, /PUBLIC=EXECUTE\/postgres/);
assert.match(getFollowPreflight, /anon=EXECUTE\/postgres/);
assert.match(getFollowPreflight, /STAGE3_GET_FOLLOW_STATUS_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT/);

assert.match(regression, /RESET ROLE;\s*SET LOCAL ROLE authenticated/);
assert.doesNotMatch(draft, /^(?:ALTER TABLE|DROP POLICY|INSERT INTO|UPDATE\s+[a-z_]+\s+SET|DELETE FROM)\b/im,
  "draft must not mutate application data or replace RLS policy state");



const profilePrivacyPreflight = draft.match(
  /DO \$stage7_profile_privacy_fingerprint_preflight\$[\s\S]*?\$stage7_profile_privacy_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(profilePrivacyPreflight, "missing exact Production profile RPC fingerprint/ACL preflight");
assert.ok(
  draft.indexOf("DO $stage7_profile_privacy_fingerprint_preflight$") <
    draft.indexOf("CREATE OR REPLACE FUNCTION public.get_profile_connections("),
  "profile source/metadata preflight must run before any profile function replacement",
);
for (const hash of [
  "85c419635f365e1af49ba0dddda9701c",
  "5ab5851b52904c7e0a8f0d1575eaad9c",
  "f2fb6078710677182c07096c20a36cdf",
  "b737fddaa31055b691adf65aa2d0f032",
  "11b6f840dab3e234aa82d57993b96ed8",
]) assert.ok(profilePrivacyPreflight.includes(hash), "missing exact Production profile source fingerprint " + hash);
assert.match(profilePrivacyPreflight, /pg_catalog\.aclexplode/);
assert.match(profilePrivacyPreflight, /a\.is_grantable/);
assert.match(profilePrivacyPreflight, /string_agg/);
assert.match(profilePrivacyPreflight, /pg_get_function_result/);
assert.match(profilePrivacyPreflight, /p\.prosecdef/);
assert.match(profilePrivacyPreflight, /v_acl IS DISTINCT FROM v_expected\.acl/);
assert.match(profilePrivacyPreflight, /has_function_privilege\('anon'/);
assert.match(profilePrivacyPreflight, /has_function_privilege\('authenticated'/);
assert.match(profilePrivacyPreflight, /has_function_privilege\('service_role'/);


const profileConnections = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_profile_connections\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(profileConnections, "missing profile-connections RPC replacement");
assert.match(profileConnections, /COALESCE\(profile\.is_public, false\)/);
assert.match(profileConnections, /private\.app_users[\s\S]*identity_origin = 'better_auth'/);
assert.match(profileConnections, /NOT v_profile_is_public[\s\S]*NOT COALESCE\(v_is_better_auth_owner, false\)/);

const profileBadgeVisibility = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_public_profile_badge_visibility\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(profileBadgeVisibility, /private\.current_user_is_better_auth\(\)\s+AND\s+private\.current_user_is_admin\(\)/);

const profileBadges = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_public_profile_badges\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(profileBadges, /private\.current_user_is_better_auth\(\)\s+AND\s+private\.current_user_is_admin\(\)/);

const profileUiSettings = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_public_profile_ui_settings\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.equal(
  [...profileUiSettings.matchAll(/private\.current_user_is_better_auth\(\)\s+AND\s+private\.current_user_is_admin\(\)/g)].length,
  3,
  "every private-profile UI Admin bypass must require Better Auth",
);

const profileSocial = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_public_profile_social\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(profileSocial, /v_is_better_auth_admin :=[\s\S]*private\.current_user_is_better_auth\(\)[\s\S]*private\.current_user_is_admin\(\)/);
assert.match(profileSocial, /IF NOT v_is_public[\s\S]*NOT v_is_better_auth_owner[\s\S]*NOT v_is_better_auth_admin/);

for (const marker of [
  "STAGE3_ANON_PUBLIC_BADGE_VISIBILITY_FAILED",
  "STAGE3_ANON_PUBLIC_BADGE_VISIBILITY_VALUES_FAILED",
  "STAGE3_ANON_PUBLIC_BADGES_FAILED",
  "STAGE3_ANON_HIDDEN_PUBLIC_BADGE_COLLECTION_ALLOWED",
  "STAGE3_ANON_PUBLIC_UI_SETTINGS_FAILED",
  "STAGE3_ANON_PUBLIC_UI_SETTINGS_VALUES_FAILED",
  "STAGE3_ANON_PRIVATE_BADGE_VISIBILITY_ALLOWED",
  "STAGE3_ANON_PRIVATE_BADGES_ALLOWED",
  "STAGE3_ANON_PRIVATE_UI_SETTINGS_ALLOWED",
  "STAGE3_LEGACY_ADMIN_PRIVATE_BADGE_VISIBILITY_ALLOWED",
  "STAGE3_LEGACY_ADMIN_PRIVATE_BADGES_ALLOWED",
  "STAGE3_LEGACY_ADMIN_PRIVATE_UI_SETTINGS_ALLOWED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_BADGE_VISIBILITY_FAILED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_BADGES_FAILED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_UI_SETTINGS_FAILED",
  "STAGE3_BETTER_AUTH_ADMIN_PRIVATE_SOCIAL_FAILED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_BADGE_VISIBILITY_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_BADGES_ALLOWED",
  "STAGE3_OTHER_BETTER_AUTH_PRIVATE_UI_SETTINGS_ALLOWED",
  "STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGE_VISIBILITY_FAILED",
  "STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGE_VISIBILITY_VALUES_FAILED",
  "STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGES_FAILED",
  "STAGE3_BETTER_AUTH_OWNER_PRIVATE_UI_SETTINGS_FAILED",
  "STAGE3_BETTER_AUTH_OWNER_PRIVATE_UI_SETTINGS_VALUES_FAILED",
]) {
  assert.ok(regression.includes(marker), "missing public/private profile visibility regression: " + marker);
}


const adminRpcLegacyBlock = regression.match(
  /DO \$legacy_user_rpc_issuer_gate\$[\s\S]*?\$legacy_user_rpc_issuer_gate\$;/i,
)?.[0] ?? "";
const adminRpcBetterAuthBlock = regression.match(
  /DO \$better_auth_issuer\$[\s\S]*?\$better_auth_issuer\$;/i,
)?.[0] ?? "";
assert.ok(adminRpcLegacyBlock, "missing legacy issuer Admin RPC regression block");
assert.ok(adminRpcBetterAuthBlock, "missing Better Auth Admin RPC regression block");

const reviewedAdminRpcCases = [
  "admin_adjust_user_currency",
  "admin_bulk_adjust_currency",
  "admin_assign_organizer_plan",
  "admin_change_username",
  "admin_create_organizer",
  "admin_create_organizer_payment_method",
];
for (const name of reviewedAdminRpcCases) {
  assert.ok(
    adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name,
  );
  assert.ok(
    adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth positive issuer assertion: " + name,
  );
}

const currentUserHasRole = draft.match(
  /CREATE OR REPLACE FUNCTION private\.current_user_has_role\(p_role public\.app_role\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(currentUserHasRole, "missing Stage 3 current_user_has_role replacement");
assert.match(currentUserHasRole, /private\.current_user_is_better_auth\(\)/);
assert.match(currentUserHasRole, /ur\.user_id = \(SELECT auth\.uid\(\)\)/);
assert.match(currentUserHasRole, /ur\.is_active = TRUE/);


const reviewedAdminMutationCases = [
  "admin_delete_competition",
  "admin_force_delete_competition",
  "admin_force_complete_pending_order",
  "admin_review_manual_order",
  "admin_set_user_role",
  "admin_set_user_status",
  "admin_issue_shop_voucher",
  "admin_save_shop_voucher_definition",
  "admin_set_comment_moderation",
  "admin_update_referral_program_settings",
];
for (const name of reviewedAdminMutationCases) {
  assert.ok(
    adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name,
  );
  assert.ok(
    adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth no-write business-boundary assertion: " + name,
  );
}
assert.match(adminRpcBetterAuthBlock, /admin_set_user_role[\s\S]*?foreign_key_violation/);
assert.match(adminRpcBetterAuthBlock, /admin_force_complete_pending_order[\s\S]*?ORDER_NOT_FOUND/);
assert.match(adminRpcBetterAuthBlock, /admin_review_manual_order[\s\S]*?ORDER_NOT_FOUND/);


const issuerFirstFunctionNames = [
  "auto_grade_essay_item",
  "generate_awards_for_competition",
  "issue_certificate_for_award",
  "create_collective_certificate_order",
  "assign_organizer_serial",
  "create_certificate_asset",
];
const firstProtectedReadPatterns = {
  auto_grade_essay_item: /SELECT\s+\*\s+INTO\s+v_attempt/i,
  generate_awards_for_competition: /SELECT\s+organizer_id\s+INTO\s+v_org/i,
  issue_certificate_for_award: /SELECT\s+\*\s+INTO\s+v_award/i,
  create_collective_certificate_order: /v_price\s*:=\s*public\.get_collective_certificate_price\(\)/i,
  assign_organizer_serial: /SELECT\s+s\.\*\s+INTO\s+v_serial/i,
  create_certificate_asset: /SELECT\s+c\.\*\s+INTO\s+v_cert/i,
};
for (const name of issuerFirstFunctionNames) {
  const definition = draft.match(
    new RegExp("CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;", "i"),
  )?.[0] ?? "";
  assert.ok(definition, "missing guarded function definition: " + name);
  const issuerCheck = definition.search(/private\.current_user_is_better_auth\(\)/i);
  const firstProtectedRead = definition.search(firstProtectedReadPatterns[name]);
  assert.ok(issuerCheck >= 0, "missing explicit Better Auth issuer check: " + name);
  assert.ok(firstProtectedRead >= 0 && issuerCheck < firstProtectedRead,
    "issuer check must precede first protected row/config read: " + name);
}

const trancheFourCases = [
  ["auto_grade_essay_item", "STAGE3_LEGACY_USER_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:"],
  ["generate_awards_for_competition", "STAGE3_LEGACY_USER_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:"],
  ["issue_certificate_for_award", "STAGE3_LEGACY_USER_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:"],
  ["admin_set_certificate_status", "STAGE3_LEGACY_ADMIN_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:"],
  ["admin_transition_certificate", "STAGE3_LEGACY_ADMIN_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:"],
  ["admin_transition_order", "STAGE3_LEGACY_ADMIN_RPC_ALLOWED:", "STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:"],
];
for (const [name, legacyPrefix, betterAuthPrefix] of trancheFourCases) {
  assert.ok(adminRpcLegacyBlock.includes(legacyPrefix + name),
    "missing legacy-issuer denial assertion: " + name);
  assert.ok(adminRpcBetterAuthBlock.includes(betterAuthPrefix + name),
    "missing Better Auth positive-path assertion: " + name);
}


const trancheFiveAdminCases = [
  "admin_delete_organizer_payment_method",
  "admin_delete_post",
  "admin_delete_product",
  "admin_delete_shop_promo_banner",
  "admin_get_attempt_investigation",
  "admin_get_competition_delete_blockers",
  "admin_get_monitoring_dashboard",
  "admin_list_issued_shop_vouchers",
  "admin_list_shop_promo_banners",
  "admin_list_shop_voucher_definitions",
];
const stage7MorePositive = regression.match(
  /DO \$stage7_more_admin_positive\$[\s\S]*?\$stage7_more_admin_positive\$;/i,
)?.[0] ?? "";
assert.ok(stage7MorePositive, "missing tranche 05 Better Auth positive Admin block");
for (const name of trancheFiveAdminCases) {
  assert.ok(adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name);
  assert.ok(stage7MorePositive.includes("admin_" + name.replace(/^admin_/, "")) || stage7MorePositive.includes("public." + name),
    "missing Better Auth Admin positive call: " + name);
  assert.ok(stage7MorePositive.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth Admin positive assertion: " + name);
}


const trancheSixAdminCases = [
  "admin_delete_organizer_voucher",
  "admin_generate_organizer_vouchers",
  "admin_save_organizer_payment_fields",
  "admin_save_plan_bundle",
  "admin_upsert_organizer_voucher",
  "admin_update_referral_program_settings_v2",
  "admin_save_competition",
  "admin_save_post",
  "admin_save_product",
  "admin_save_shop_promo_banner",
];
const stage7AdminValidationPositive = regression.match(
  /DO \$stage7_admin_mutation_validation_positive\$[\s\S]*?\$stage7_admin_mutation_validation_positive\$;/i,
)?.[0] ?? "";
assert.ok(stage7AdminValidationPositive, "missing tranche 06 Better Auth validation block");
for (const name of trancheSixAdminCases) {
  assert.ok(adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name);
  assert.ok(stage7AdminValidationPositive.includes("public." + name + "("),
    "missing Better Auth validation call: " + name);
  assert.ok(stage7AdminValidationPositive.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth validation assertion: " + name);
}


const trancheSevenAdminCases = [
  "admin_save_organizer_payment_config",
  "admin_set_collective_certificate_price",
];
for (const name of trancheSevenAdminCases) {
  assert.ok(adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name);
  assert.ok(adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth positive/boundary assertion: " + name);
}
assert.match(adminRpcBetterAuthBlock,
  /admin_save_organizer_payment_config[\s\S]*?STAGE3_ADMIN_PAYMENT_CONFIG_ROLLBACK_SENTINEL/);
assert.match(adminRpcBetterAuthBlock,
  /admin_set_collective_certificate_price\(NULL::numeric\)[\s\S]*?INVALID_AMOUNT/);
assert.match(draft,
  /CREATE OR REPLACE FUNCTION public\.admin_set_collective_certificate_price[\s\S]*?private\.current_user_is_admin\(\)/);
assert.doesNotMatch(
  draft.match(/CREATE OR REPLACE FUNCTION public\.admin_set_collective_certificate_price[\s\S]*?\$function\$;/)?.[0] ?? "",
  /FROM\s+(?:public\.)?user_roles\b/i,
  "collective certificate price must not authorize from a legacy role row",
);


const trancheEightFunctionNames = [
  "create_collective_certificate_order",
  "assign_organizer_serial",
  "create_certificate_asset",
];
for (const name of trancheEightFunctionNames) {
  assert.ok(
    adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name,
  );
  assert.ok(
    adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth boundary assertion: " + name,
  );
}
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.create_collective_certificate_order[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /private\.current_user_is_better_auth\(\)[\s\S]*?v_price := public\.get_collective_certificate_price\(\)/,
  "collective certificate pricing must be read only after Better Auth issuer validation",
);
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.create_collective_certificate_order[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /cp\.managed_by_user_id = v_uid[\s\S]*?private\.current_user_is_admin\(\)/,
  "collective certificate order must scope lookup to participant owner or Admin",
);
assert.doesNotMatch(
  draft.match(/CREATE OR REPLACE FUNCTION public\.create_collective_certificate_order[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /FROM\s+(?:public\.)?user_roles\b/i,
  "collective certificate orders must not authorize from legacy user_roles",
);

const assignOrganizerSerial = draft.match(
  /CREATE OR REPLACE FUNCTION public\.assign_organizer_serial[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(assignOrganizerSerial,
  /FROM public\.organizer_serials s[\s\S]*?private\.current_user_can_manage_organizer\(s\.organizer_id\)/i,
  "serial lookup must be scoped to its owner organizer or Admin");
assert.match(assignOrganizerSerial,
  /JOIN public\.competitions comp[\s\S]*?comp\.organizer_id = v_serial\.organizer_id[\s\S]*?private\.current_user_can_manage_organizer\(comp\.organizer_id\)/i,
  "certificate lookup must be scoped to the serial's organizer or Admin");

const createCertificateAsset = draft.match(
  /CREATE OR REPLACE FUNCTION public\.create_certificate_asset[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(createCertificateAsset,
  /c\.user_id = v_uid[\s\S]*?private\.current_user_is_admin\(\)[\s\S]*?private\.current_user_is_organizer_for\(comp\.organizer_id\)/i,
  "certificate asset lookup must be scoped to owner, Admin, or authorized organizer");


const collectiveOrderDefinition = draft.match(
  /CREATE OR REPLACE FUNCTION public\.create_collective_certificate_order[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(collectiveOrderDefinition,
  /SELECT cc\.\*[\s\S]*?INTO v_cert[\s\S]*?FOR UPDATE OF cc[\s\S]*?SELECT cp\.\*[\s\S]*?INTO v_cp/i,
  "collective certificate and participant rows must be loaded with separate typed INTO targets");
assert.doesNotMatch(collectiveOrderDefinition,
  /SELECT\s+cc\s*,\s*cp\s+INTO\s+v_cert\s*,\s*v_cp/i,
  "PL/pgSQL cannot assign composite row variables in a multi-item INTO target list");


const trancheNineCases = [
  "create_collective_participants",
  "save_organizer_competition_config",
  "list_teacher_collective_certificates",
  "list_teacher_achievement_report",
];
const trancheNineExpectedReads = {
  create_collective_participants: /SELECT\s+c\.id,\s*c\.participant_mode,\s*c\.config/i,
  save_organizer_competition_config: /SELECT\s+c\.organizer_id/i,
};
for (const name of trancheNineCases) {
  assert.ok(adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy issuer boundary: " + name);
  assert.ok(adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth acceptance/boundary: " + name);
  const definition = draft.match(
    new RegExp("CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;", "i"),
  )?.[0] ?? "";
  assert.ok(definition, "missing Stage 3 draft function: " + name);
  assert.match(definition, /private\.current_user_is_better_auth\(\)/i,
    "function must require the Better Auth issuer: " + name);
  assert.doesNotMatch(definition, /FROM\s+(?:public\.)?user_roles\b/i,
    "function must not check legacy user_roles directly: " + name);
}
for (const name of ["create_collective_participants", "save_organizer_competition_config"]) {
  const definition = draft.match(
    new RegExp("CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;", "i"),
  )?.[0] ?? "";
  const issuerCheck = definition.search(/private\.current_user_is_better_auth\(\)/i);
  const firstProtectedRead = definition.search(trancheNineExpectedReads[name]);
  assert.ok(firstProtectedRead >= 0 && issuerCheck >= 0 && issuerCheck < firstProtectedRead,
    "issuer check must precede protected SELECT: " + name);
}
const teacherCertificateList = draft.match(
  /CREATE OR REPLACE FUNCTION public\.list_teacher_collective_certificates[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(teacherCertificateList,
  /private\.current_user_is_better_auth\(\)[\s\S]*?private\.current_user_has_role\('teacher'::public\.app_role\)[\s\S]*?cp\.managed_by_user_id/i);
const teacherReport = draft.match(
  /CREATE OR REPLACE FUNCTION public\.list_teacher_achievement_report[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(
  teacherReport.search(/private\.current_user_is_better_auth\(\)/i) <
  teacherReport.search(/RETURN QUERY/i),
  "teacher achievement report must validate issuer before returning rows",
);
assert.match(regression, /Stage 7 Existing Collective Participant/);
assert.match(regression, /STAGE7-T09-NEW-001/);
assert.match(regression, /STAGE7_TRANCHE09_PARTICIPANT_CODE_COLLISION/);


assert.match(adminRpcBetterAuthBlock,
  /create_collective_certificate_order[\s\S]*?GLOBAL_GATEWAY_NOT_ACTIVE/,
  "Better Auth collective certificate order must pass the issuer guard and stop at the disabled-gateway precondition before writing an order");


const trancheTenFunctionNames = [
  "create_product_order",
  "save_question_with_options",
];
for (const name of trancheTenFunctionNames) {
  assert.ok(
    adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy-issuer denial assertion: " + name,
  );
  const definition = draft.match(
    new RegExp("CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;", "i"),
  )?.[0] ?? "";
  assert.ok(definition, "missing Stage 3 function definition: " + name);
  assert.match(definition, /private\.current_user_is_better_auth\(\)/i,
    "function must require Better Auth issuer: " + name);
  assert.doesNotMatch(definition, /FROM\s+(?:public\.)?user_roles\b/i,
    "function must not authorize from direct legacy user_roles: " + name);
}
const productOrderDefinition = draft.match(
  /CREATE OR REPLACE FUNCTION public\.create_product_order[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(productOrderDefinition,
  /private\.current_user_is_better_auth\(\)[\s\S]*?SELECT p\.\*[\s\S]*?FROM public\.commerce_products p/i,
  "product order must verify issuer before reading product");
assert.match(productOrderDefinition,
  /private\.current_user_is_admin\(\)[\s\S]*?private\.current_user_has_role\('student'::public\.app_role\)[\s\S]*?private\.current_user_has_role\('teacher'::public\.app_role\)[\s\S]*?private\.current_user_has_role\('organizer_member'::public\.app_role\)/i,
  "product audience must be matched to the caller's issuer-gated business role");
const questionSaveDefinition = draft.match(
  /CREATE OR REPLACE FUNCTION public\.save_question_with_options[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.match(questionSaveDefinition,
  /private\.current_user_is_better_auth\(\)[\s\S]*?FROM public\.question_banks qb/i,
  "question save must verify issuer before reading the question bank");
assert.match(questionSaveDefinition,
  /private\.current_user_is_active_organizer_member\(qb\.organizer_id\)/i,
  "question bank lookup must be restricted to an active organizer member or Admin");
assert.match(questionSaveDefinition,
  /WHERE id = p_question_id\s+AND question_bank_id = p_question_bank_id/i,
  "question updates must remain within the authorized question bank");

assert.match(regression,
  /STAGE3_LEGACY_ADMIN_RPC_ALLOWED:create_product_order[\s\S]*?STAGE3_LEGACY_ADMIN_RPC_ALLOWED:save_question_with_options/);
assert.match(regression,
  /STAGE3_BETTER_AUTH_STUDENT_PRODUCT_ORDER_FAILED[\s\S]*?STAGE3_BETTER_AUTH_QUESTION_BANK_OWNERSHIP_FAILED/);
assert.match(regression,
  /STAGE3_BETTER_AUTH_QUESTION_CROSS_BANK_UPDATE_ALLOWED[\s\S]*?STAGE3_BETTER_AUTH_FOREIGN_QUESTION_OPTIONS_CHANGED/);
assert.match(regression, /STAGE7-ISSUER-PRODUCT/);
assert.match(regression, /Stage 7 Owned Question Bank/);
assert.match(regression, /STAGE7_TRANCHE10_FIXTURE_UUID_COLLISION/);

const saveQuestionDefinitionStart = draft.indexOf(
  "CREATE OR REPLACE FUNCTION public.save_question_with_options(",
);
const saveQuestionOpenDelimiter = draft.indexOf("$function$", saveQuestionDefinitionStart);
const saveQuestionCloseDelimiter = draft.indexOf("$function$", saveQuestionOpenDelimiter + "$function$".length);
assert.ok(saveQuestionDefinitionStart >= 0 && saveQuestionOpenDelimiter > saveQuestionDefinitionStart
  && saveQuestionCloseDelimiter > saveQuestionOpenDelimiter,
  "complete question save function definition must exist");
assert.equal(
  draft[saveQuestionCloseDelimiter + "$function$".length],
  ";",
  "save_question_with_options must terminate with a semicolon immediately after its closing dollar quote",
);




const trancheElevenFunctions = [
  "finalize_attempt_manual",
  "get_attempt_grading_limits",
  "publish_competition_results",
  "release_organizer_competition",
];
const trancheElevenFirstRead = {
  finalize_attempt_manual: /SELECT a\.\* INTO v_attempt[\s\S]*?FROM public\.attempts a[\s\S]*?JOIN public\.competitions c/i,
  get_attempt_grading_limits: /SELECT a\.\* INTO v_attempt[\s\S]*?FROM public\.attempts a[\s\S]*?JOIN public\.competitions c/i,
  publish_competition_results: /SELECT c\.\* INTO v_comp[\s\S]*?FROM public\.competitions c/i,
  release_organizer_competition: /select c\.\* into v_comp[\s\S]*?from public\.competitions c/i,
};
for (const name of trancheElevenFunctions) {
  assert.ok(
    adminRpcLegacyBlock.includes("STAGE3_LEGACY_ADMIN_RPC_ALLOWED:" + name),
    "missing legacy issuer denial: " + name,
  );
  assert.ok(
    adminRpcBetterAuthBlock.includes("STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:" + name),
    "missing Better Auth positive boundary: " + name,
  );
  const definition = draft.match(
    new RegExp("CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;", "i"),
  )?.[0] ?? "";
  assert.ok(definition, "missing Stage 3 function: " + name);
  const issuerCheck = definition.search(/private\.current_user_is_better_auth\(\)/i);
  const firstRead = definition.search(trancheElevenFirstRead[name]);
  assert.ok(issuerCheck >= 0 && firstRead >= 0 && issuerCheck < firstRead,
    "Better Auth issuer must be checked before the first protected read: " + name);
  assert.doesNotMatch(definition, /FROM\s+(?:public\.)?user_roles\b/i,
    "function must not authorize from direct legacy user_roles: " + name);
}
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.finalize_attempt_manual[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /private\.current_user_can_edit_competition\(c\.organizer_id\)/i,
  "manual finalization must scope the attempt's initial row read to an Admin or competition editor",
);
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.get_attempt_grading_limits[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /private\.current_user_is_organizer_for\(c\.organizer_id\)/i,
  "grading limits must scope the attempt's initial row read to Admin or its organizer",
);
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.publish_competition_results[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /private\.current_user_can_edit_competition\(c\.organizer_id\)[\s\S]*?FOR UPDATE OF c/i,
  "publishing must hold the row lock only after its scoped owner/Admin predicate");
assert.match(
  draft.match(/CREATE OR REPLACE FUNCTION public\.release_organizer_competition[\s\S]*?\$function\$;/i)?.[0] ?? "",
  /private\.current_user_is_organizer_for\(c\.organizer_id\)[\s\S]*?for update of c/i,
  "release must hold the row lock only after its scoped organizer/Admin predicate");


for (const name of trancheElevenFunctions) {
  const start = draft.indexOf("CREATE OR REPLACE FUNCTION public." + name + "(");
  const open = draft.indexOf("$function$", start);
  const close = draft.indexOf("$function$", open + "$function$".length);
  assert.ok(start >= 0 && open > start && close > open,
    "missing complete dollar-quoted function: " + name);
  assert.equal(draft[close + "$function$".length], ";",
    "function definition must be terminated before the next CREATE: " + name);
}

const trancheElevenOrganizerStart = regression.indexOf("DO $stage7_tranche11_organizer_positive$");
const trancheElevenOrganizerEnd = regression.indexOf(
  "$stage7_tranche11_organizer_positive$;",
  trancheElevenOrganizerStart,
);
assert.ok(trancheElevenOrganizerStart >= 0 && trancheElevenOrganizerEnd > trancheElevenOrganizerStart,
  "missing positive organizer-owner runtime coverage for tranche 11");
const trancheElevenOrganizerPositive = regression.slice(
  trancheElevenOrganizerStart,
  trancheElevenOrganizerEnd,
);
for (const name of trancheElevenFunctions) {
  assert.ok(trancheElevenOrganizerPositive.includes("public." + name + "("),
    "missing organizer-positive runtime call: " + name);
}
assert.ok(trancheElevenOrganizerPositive.includes("ATTEMPT_NOT_FINALIZABLE"),
  "manual grading must reach the safe non-finalizable status guard for an authorized organizer");
assert.ok(trancheElevenOrganizerPositive.includes("STAGE3_BETTER_AUTH_ORGANIZER_RPC_SCOPE_FAILED:finalize_attempt_manual"),
  "manual grading organizer-positive probe must assert the scoped safe business boundary");
assert.ok(trancheElevenOrganizerPositive.includes("already_published"),
  "organizer result publication test must stop at its no-op already-published boundary");
assert.ok(trancheElevenOrganizerPositive.includes("COMPETITION_NOT_DRAFT"),
  "organizer release test must reach the existing non-draft validation boundary");
const trancheElevenFixtureStart = regression.indexOf(
  "-- Tranche 11 owner-scope fixture: bind the organizer when the competition is",
);
const trancheElevenFixtureEnd = regression.indexOf(
  "SELECT set_config('request.jwt.claims', '{}', TRUE);",
  trancheElevenFixtureStart,
);
assert.ok(trancheElevenFixtureStart >= 0 && trancheElevenFixtureEnd > trancheElevenFixtureStart,
  "organizer-scoped competition/attempt fixtures must be inserted after the synthetic organizer exists");
const trancheElevenFixture = regression.slice(trancheElevenFixtureStart, trancheElevenFixtureEnd);
assert.ok(trancheElevenFixture.includes("'44444444-4444-4444-8444-444444444441'"));
assert.ok(trancheElevenFixture.includes("'77777777-7777-4777-8777-777777777791'::uuid"));
assert.ok(trancheElevenFixture.includes("'55555555-5555-4555-8555-555555555561'"));
assert.ok(trancheElevenFixture.includes("'55555555-5555-4555-8555-555555555562'"));
assert.ok(trancheElevenFixture.includes("'77777777-7777-4777-8777-777777777781'"));
assert.ok(trancheElevenFixture.includes("'77777777-7777-4777-8777-777777777782'"));
const manualGradingEntitlementStart = regression.indexOf(
  "-- The organizer-owned finalize probe must pass the real manual_grading",
);
const manualGradingEntitlementEnd = regression.indexOf(
  "INSERT INTO public.questions",
  manualGradingEntitlementStart,
);
assert.ok(manualGradingEntitlementStart >= 0 &&
  manualGradingEntitlementEnd > manualGradingEntitlementStart,
  "manual-grading entitlement fixture must be set before assigning the synthetic organizer plan");
const manualGradingEntitlementFixture = regression.slice(
  manualGradingEntitlementStart,
  manualGradingEntitlementEnd,
);
assert.ok(manualGradingEntitlementFixture.includes("'manual_grading'"));
assert.ok(manualGradingEntitlementFixture.includes("STAGE7_MANUAL_GRADING_ENTITLEMENT_FIXTURE_MISSING"),
  "organizer finalize probe must have a disposable manual-grading entitlement");
assert.ok(trancheElevenFixture.includes("'Stage 7 Organizer Finalized Attempt'"));
assert.ok(trancheElevenFixture.includes("'FINALIZED'::public.attempt_status"));
assert.ok(trancheElevenFixture.includes("FALSE"),
  "organizer finalize probe must use a valid official attempt identity, not a preview with official participant IDs");
assert.doesNotMatch(
  regression.slice(
    regression.indexOf("-- Stage 7 tranche 11 organizer-owner positive tests:"),
    regression.indexOf("DO $stage7_tranche11_organizer_positive$"),
  ),
  /UPDATE public\.competitions[\s\S]*?SET organizer_id/i,
  "tranche 11 must not change immutable organizer_id after competition insert",
);


const trancheElevenOutsiderStart = regression.indexOf("DO $stage7_tranche11_unrelated_user$");
const trancheElevenOutsiderEnd = regression.indexOf(
  "$stage7_tranche11_unrelated_user$;",
  trancheElevenOutsiderStart,
);
assert.ok(trancheElevenOutsiderStart >= 0 && trancheElevenOutsiderEnd > trancheElevenOutsiderStart,
  "missing unrelated Better Auth user IDOR-denial block");
const trancheElevenOutsider = regression.slice(trancheElevenOutsiderStart, trancheElevenOutsiderEnd);
for (const name of trancheElevenFunctions) {
  assert.ok(trancheElevenOutsider.includes("public." + name + "("),
    "missing unrelated-user scope test: " + name);
  assert.ok(trancheElevenOutsider.includes("STAGE3_BETTER_AUTH_OUTSIDER_RPC_SCOPE_FAILED:" + name),
    "missing unrelated-user denial assertion: " + name);
}
assert.ok(trancheElevenOutsider.includes("'ATTEMPT_NOT_FOUND'"));
assert.ok(trancheElevenOutsider.includes("'COMPETITION_NOT_FOUND'"));
const trancheElevenOutsiderClaimsStart = regression.lastIndexOf(
  "SELECT set_config(\n  'request.jwt.claims'",
  trancheElevenOutsiderStart,
);
const trancheElevenOutsiderClaims = regression.slice(
  trancheElevenOutsiderClaimsStart,
  trancheElevenOutsiderStart,
);
assert.ok(trancheElevenOutsiderClaims.includes('"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc"'),
  "IDOR test must set the distinct synthetic Better Auth student identity immediately before the outsider RPC block");

const crossBankUpdateStart = regression.indexOf("Attempt to move a question from another organizer");
const crossBankDeniedAt = regression.indexOf(
  "STAGE3_BETTER_AUTH_QUESTION_CROSS_BANK_UPDATE_ALLOWED",
  crossBankUpdateStart,
);
const crossBankAdminSwitchAt = regression.indexOf(
  "-- The unrelated/foreign bank must remain invisible to the organizer caller.",
  crossBankDeniedAt,
);
const crossBankUnchangedAt = regression.indexOf(
  "STAGE3_BETTER_AUTH_FOREIGN_QUESTION_BANK_CHANGED",
  crossBankDeniedAt,
);
assert.ok(crossBankUpdateStart >= 0 && crossBankDeniedAt > crossBankUpdateStart &&
  crossBankAdminSwitchAt > crossBankDeniedAt && crossBankUnchangedAt > crossBankAdminSwitchAt,
  "foreign question update must be attempted as organizer, then checked as Admin after denial");
const crossBankAdminSetup = regression.slice(crossBankAdminSwitchAt, crossBankUnchangedAt);
assert.ok(crossBankAdminSetup.includes('"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"'),
  "foreign question integrity check must use the existing synthetic Better Auth Admin");


const canonicalResult = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_canonical_competition_result\(p_participant_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(canonicalResult, "missing canonical direct result RPC replacement");
assert.match(canonicalResult, /SET search_path TO ''/);
assert.match(canonicalResult, /private\.current_user_is_better_auth\(\)/);
assert.match(canonicalResult, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.ok(
  canonicalResult.indexOf("private.current_user_is_better_auth()") <
    canonicalResult.indexOf("FROM public.participants"),
  "the canonical direct result RPC must validate the Better Auth issuer before its first participant read",
);
assert.match(canonicalResult, /private\.current_user_is_admin\(\)/);
assert.match(canonicalResult, /p\.user_id <> auth\.uid\(\)/);
assert.match(canonicalResult, /public\.collective_participants cp/);
assert.match(canonicalResult, /cp\.managed_by_user_id = auth\.uid\(\) OR cp\.user_id = auth\.uid\(\)/);
assert.match(canonicalResult, /RESULT_PUBLISHED.*ARCHIVED/);
assert.match(canonicalResult, /status = 'FINALIZED'[\s\S]*?is_preview = FALSE/i);
assert.match(canonicalResult, /private\.canonical_competition_rank\(p\.competition_id, p\.id\)/);

const canonicalResultPreflight = draft.match(
  /DO \$stage7_canonical_result_fingerprint_preflight\$[\s\S]*?\$stage7_canonical_result_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(canonicalResultPreflight, "missing exact canonical-result Production fingerprint preflight");
assert.match(canonicalResultPreflight, /e8523cc64cfa98e828ea8fc12902eaba/);
assert.match(canonicalResultPreflight, /e59a13014024e2878dcc5573bec0d5ef/);
assert.match(canonicalResultPreflight, /has_function_privilege\('anon'/);
assert.match(canonicalResultPreflight, /has_function_privilege\('authenticated'/);
assert.match(canonicalResultPreflight, /has_function_privilege\('service_role'/);

const myCanonicalResult = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_my_canonical_competition_result\(p_competition_id uuid\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(myCanonicalResult, "missing frontend my-result wrapper");
assert.ok(
  myCanonicalResult.indexOf("private.current_user_is_better_auth()") <
    myCanonicalResult.toLowerCase().indexOf("from public.participants"),
  "the frontend result wrapper must validate issuer before its participant lookup",
);
assert.match(myCanonicalResult, /return public\.get_canonical_competition_result\(v_pid\)/i);

for (const marker of [
  "STAGE7_TRANCHE12_LEGACY_DIRECT_RESULT_ALLOWED",
  "STAGE7_TRANCHE12_LEGACY_MY_RESULT_ALLOWED",
  "STAGE7_TRANCHE12_MY_PUBLISHED_RESULT_FAILED",
  "STAGE7_TRANCHE12_DIRECT_OWNER_RESULT_FAILED",
  "STAGE7_TRANCHE12_UNPUBLISHED_SCORE_LEAK",
  "STAGE7_TRANCHE12_CROSS_PARTICIPANT_RESULT_ALLOWED",
  "STAGE7_TRANCHE12_ADMIN_RESULT_FAILED",
  "STAGE7_TRANCHE12_COLLECTIVE_IDOR_ALLOWED",
  "STAGE7_TRANCHE12_COLLECTIVE_OWNER_RESULT_FAILED",
  "STAGE7_TRANCHE12_COLLECTIVE_CANONICAL_PARTICIPANT_MISSING",
]) {
  assert.ok(regression.includes(marker), "missing tranche 12 runtime assertion: " + marker);
}
assert.ok(regression.includes("'55555555-5555-4555-8555-555555555553'"));
assert.ok(regression.includes("'77777777-7777-4777-8777-777777777773'"));
assert.ok(regression.includes("'stage3-unpublished-result-probe'"));
assert.ok(regression.includes("'stage7-tranche12-collective-result-probe'"));
assert.ok(regression.includes("'STAGE7-T12-COL-001'"));
assert.ok(regression.includes("'66666666-6666-4666-8666-666666666682'"));
assert.ok(regression.includes("'77777777-7777-4777-8777-777777777774'"));
assert.ok(regression.includes("stage7.tranche12.canonical_participant_id"));
assert.ok(regression.includes("current_setting('stage7.tranche12.canonical_participant_id')::uuid"));


const tranche13Functions = [
  {
    name: "get_all_currency_logs",
    source: /CREATE OR REPLACE FUNCTION public\.get_all_currency_logs\(p_limit integer DEFAULT 100\)[\s\S]*?\$function\$;/i,
  },
  {
    name: "get_user_currency_logs",
    source: /CREATE OR REPLACE FUNCTION public\.get_user_currency_logs\([\s\S]*?\$function\$;/i,
  },
  {
    name: "get_active_organizer_entitlements",
    source: /CREATE OR REPLACE FUNCTION public\.get_active_organizer_entitlements\(p_organizer_id uuid\)[\s\S]*?\$function\$;/i,
  },
  {
    name: "get_organizer_effective_plan",
    source: /CREATE OR REPLACE FUNCTION public\.get_organizer_effective_plan\(p_organizer_id uuid\)[\s\S]*?\$function\$;/i,
  },
  {
    name: "get_organizer_competition_quota",
    source: /CREATE OR REPLACE FUNCTION public\.get_organizer_competition_quota\(p_organizer_id uuid\)[\s\S]*?\$function\$;/i,
  },
];
for (const item of tranche13Functions) {
  const fn = draft.match(item.source)?.[0] ?? "";
  assert.ok(fn, "missing tranche 13 replacement: " + item.name);
  assert.match(fn, /private\.current_user_is_better_auth\(\)/);
  if (item.name === "get_all_currency_logs") {
    assert.match(fn, /WHERE private\.current_user_is_better_auth\(\)[\s\S]*?private\.current_user_is_admin\(\)/i);
  } else if (item.name === "get_user_currency_logs") {
    assert.match(fn, /WHERE private\.current_user_is_better_auth\(\)[\s\S]*?l\.target_user_id = p_target_user_id[\s\S]*?p_target_user_id = \(SELECT auth\.uid\(\)\)/i);
  } else {
    const issuerIndex = fn.indexOf("private.current_user_is_better_auth()");
    const protectedReadIndex = item.name === "get_organizer_competition_quota"
      ? fn.indexOf("RETURN QUERY")
      : fn.indexOf("FROM private.get_effective_organizer_plan(");
    assert.ok(
      issuerIndex >= 0 && protectedReadIndex >= 0 && issuerIndex < protectedReadIndex,
      "tranche 13 issuer guard must precede protected entitlement/quota reads: " + item.name,
    );
  }
}

const tranche13Preflight = draft.match(
  /DO \$stage7_tranche13_fingerprint_preflight\$[\s\S]*?\$stage7_tranche13_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche13Preflight, "missing tranche 13 Production fingerprint/ACL preflight");
for (const hash of [
  "58989fc6a65d26a228f06769e444903a",
  "bf7a478554b65bffaddb761ecae34019",
  "347c3643c3860af5dca477b5a4f4f598",
  "a07ecfd264fc5401b954d1381f0fc8b5",
  "72d733e2b864c9f5171176d158f2d366",
]) assert.ok(tranche13Preflight.includes(hash), "missing tranche13 source hash " + hash);
assert.match(tranche13Preflight, /has_function_privilege\('anon'/);
assert.match(tranche13Preflight, /has_function_privilege\('authenticated'/);
assert.match(tranche13Preflight, /has_function_privilege\('service_role'/);

for (const marker of [
  "STAGE7_TRANCHE13_LEGACY_SELF_CURRENCY_LOGS_LEAKED",
  "STAGE7_TRANCHE13_LEGACY_ENTITLEMENTS_ALLOWED",
  "STAGE7_TRANCHE13_LEGACY_EFFECTIVE_PLAN_ALLOWED",
  "STAGE7_TRANCHE13_LEGACY_COMPETITION_QUOTA_ALLOWED",
  "STAGE7_TRANCHE13_ADMIN_ENTITLEMENTS_MISSING",
  "STAGE7_TRANCHE13_ORGANIZER_ENTITLEMENTS_MISSING",
  "STAGE7_TRANCHE13_FOREIGN_CURRENCY_LOGS_LEAKED",
  "STAGE7_TRANCHE13_FOREIGN_ENTITLEMENTS_ALLOWED",
  "STAGE7_TRANCHE13_FOREIGN_EFFECTIVE_PLAN_ALLOWED",
  "STAGE7_TRANCHE13_FOREIGN_COMPETITION_QUOTA_ALLOWED",
]) {
  assert.ok(regression.includes(marker), "missing tranche 13 runtime assertion: " + marker);
}
for (const functionName of [
  "get_all_currency_logs",
  "get_user_currency_logs",
  "get_active_organizer_entitlements",
  "get_organizer_effective_plan",
  "get_organizer_competition_quota",
]) {
  assert.ok(regression.includes("public." + functionName), "missing tranche 13 regression call: " + functionName);
}


const tranche14Functions = [
  { name: "get_linear_exam_activity", signature: "get_linear_exam_activity(uuid,integer,integer)" },
  { name: "grade_competition_attempt", signature: "grade_competition_attempt(uuid)" },
  { name: "grade_essay_similarity", signature: "grade_essay_similarity(uuid,uuid)" },
  { name: "save_manual_grading_item", signature: "save_manual_grading_item(uuid,numeric,text)" },
  { name: "start_organizer_exam_preview", signature: "start_organizer_exam_preview(uuid)" },
];
for (const item of tranche14Functions) {
  const fn = draft.match(new RegExp(
    "CREATE OR REPLACE FUNCTION public[.]" + item.name + "\\([\\s\\S]*?\\$function\\$;",
    "i",
  ))?.[0] ?? "";
  assert.ok(fn, "missing tranche 14 replacement: " + item.name);
  const issuerIndex = fn.indexOf("private.current_user_is_better_auth()");
  const firstReadIndex = fn.search(/\bSELECT\b/i);
  assert.ok(
    issuerIndex >= 0 && firstReadIndex >= 0 && issuerIndex < firstReadIndex,
    "tranche 14 issuer guard must precede the first protected read: " + item.name,
  );
  assert.match(fn, /BETTER_AUTH_ISSUER_REQUIRED/);
  if (item.name !== "get_linear_exam_activity") {
    const lockIndex = Math.min(
      ...["FOR UPDATE", "pg_advisory_xact_lock"].map((token) => {
        const index = fn.indexOf(token);
        return index < 0 ? Number.POSITIVE_INFINITY : index;
      }),
    );
    if (Number.isFinite(lockIndex)) {
      const scopeIndexes = [
        fn.indexOf("private.current_user_is_admin()"),
        fn.indexOf("private.current_user_is_organizer_for("),
        fn.indexOf("private.current_user_can_edit_competition("),
        fn.indexOf("private.current_user_organizer_role("),
      ].filter((index) => index >= 0);
      assert.ok(
        scopeIndexes.length > 0 && Math.min(...scopeIndexes) < lockIndex,
        "tranche 14 owner/Admin authorization must precede protected locks: " + item.name,
      );
    }
  }
  assert.ok(
    regression.includes("public." + item.signature),
    "missing tranche 14 runtime function reference: " + item.signature,
  );
}

const previewReportStart = userRpcDraft.indexOf(
  "CREATE OR REPLACE FUNCTION public.get_organizer_exam_preview_report(",
);
const previewReportEnd = userRpcDraft.indexOf("$function$;", previewReportStart);
const previewReport = previewReportStart >= 0 && previewReportEnd > previewReportStart
  ? userRpcDraft.slice(previewReportStart, previewReportEnd + "$function$;".length)
  : "";
assert.ok(previewReport, "missing Better Auth issuer-guarded organizer preview report replacement");
assert.ok(
  userRpcDraft.includes("'public.get_organizer_exam_preview_report(uuid)'"),
  "preview report must remain inside the exact user-scoped issuer-guard set",
);
const previewIssuerAt = previewReport.indexOf("private.current_user_is_better_auth()");
const previewAttemptReadAt = previewReport.indexOf("from public.attempts");
assert.ok(previewIssuerAt >= 0 && previewAttemptReadAt > previewIssuerAt,
  "preview report must verify Better Auth before reading the preview attempt");
assert.match(previewReport, /where id = p_attempt_id and is_preview = true and preview_owner_id = v_uid/i);
assert.ok(previewReport.includes("PREVIEW_NOT_FOUND"));
assert.ok(previewReport.includes("v_runtime.phase <> 'COMPLETED'"));
assert.ok(previewReport.includes("'answer_key', q.answer_key_snapshot"));

const securityDefinerTriage = JSON.parse(readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"),
  "utf8",
));
const previewReportAcl = securityDefinerTriage.functions.find((item) =>
  item.name === "get_organizer_exam_preview_report" && item.identityArguments === "p_attempt_id uuid"
);
assert.ok(previewReportAcl, "missing reviewed Production ACL snapshot for organizer preview report");
assert.equal(previewReportAcl.owner, "postgres");
assert.deepEqual(previewReportAcl.acl, [
  "postgres=X/postgres",
  "authenticated=X/postgres",
  "service_role=X/postgres",
]);
assert.deepEqual(previewReportAcl.execute, { anon: false, authenticated: true, serviceRole: true });
assert.deepEqual(previewReportAcl.searchPathConfig, ['search_path=""']);
for (const marker of [
  "STAGE7_TRANCHE14_OWNER_PREVIEW_REPORT_FAILED",
  "STAGE7_TRANCHE14_ADMIN_PREVIEW_REPORT_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_PREVIEW_REPORT_ALLOWED",
  "STAGE3_ANON_PARTICIPANT_DETAIL_QUESTION_SNAPSHOT_LEAKED",
]) assert.ok(regression.includes(marker), "missing owner-only preview/public snapshot runtime assertion: " + marker);

const tranche14Preflight = draft.match(
  /DO \$stage7_tranche14_fingerprint_preflight\$[\s\S]*?\$stage7_tranche14_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche14Preflight, "missing tranche 14 Production fingerprint/ACL preflight");
for (const hash of [
  "a9d641b464ace5b963f91c9d6a3d096d",
  "a04c581242d9180a7ab7bfd8dfe643d4",
  "92be45614ce3fab0a2e9aa441ca9636f",
  "65a5b9937cdd159a29dad736d996b2fc",
  "643f1d4554a7dc62a8037c2eb6d0bd08",
]) assert.ok(tranche14Preflight.includes(hash), "missing tranche 14 source fingerprint " + hash);
assert.match(tranche14Preflight, /acl\.grantee = 0/);
assert.match(tranche14Preflight, /has_function_privilege\('anon'/);
assert.match(tranche14Preflight, /has_function_privilege\('authenticated'/);
assert.match(tranche14Preflight, /has_function_privilege\('service_role'/);

for (const marker of [
  "STAGE7_TRANCHE14_LEGACY_ISSUER_ALLOWED",
  "STAGE7_TRANCHE14_OWNER_ACTIVITY_FAILED",
  "STAGE7_TRANCHE14_OWNER_GRADE_ATTEMPT_FAILED",
  "STAGE7_TRANCHE14_OWNER_AI_GRADE_SCOPE_FAILED",
  "STAGE7_TRANCHE14_OWNER_MANUAL_GRADE_SCOPE_FAILED",
  "STAGE7_TRANCHE14_OWNER_PREVIEW_SCOPE_FAILED",
  "STAGE7_TRANCHE14_ADMIN_ACTIVITY_FAILED",
  "STAGE7_TRANCHE14_ADMIN_GRADE_ATTEMPT_FAILED",
  "STAGE7_TRANCHE14_ADMIN_AI_GRADE_FAILED",
  "STAGE7_TRANCHE14_ADMIN_MANUAL_GRADE_FAILED",
  "STAGE7_TRANCHE14_ADMIN_PREVIEW_FAILED",
  "STAGE7_TRANCHE14_FOREIGN_ACTIVITY_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_GRADE_ATTEMPT_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_AI_GRADE_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_MANUAL_GRADE_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_PREVIEW_ALLOWED",
  "STAGE7_TRANCHE14_OWNER_PREVIEW_REPORT_FAILED",
  "STAGE7_TRANCHE14_ADMIN_PREVIEW_REPORT_ALLOWED",
  "STAGE7_TRANCHE14_FOREIGN_PREVIEW_REPORT_ALLOWED",
  "STAGE7_TRANCHE14_ADMIN_INVESTIGATION_READ_FAILED",
  "STAGE7_TRANCHE14_ADMIN_INVESTIGATION_PREVIEW_NOT_EXCLUDED",
  "STAGE7_TRANCHE14_ADMIN_MONITORING_PREVIEW_LEAKED",
  "STAGE7_TRANCHE14_NON_ADMIN_INVESTIGATION_ALLOWED",
  "STAGE7_TRANCHE14_NON_ADMIN_MONITORING_ALLOWED",
]) assert.ok(regression.includes(marker), "missing tranche 14 runtime assertion: " + marker);

assert.match(regression, /INSERT INTO public\.grading_items[\s\S]*?Stage 7 tranche 14 rollback-only authorization fixture/);
assert.match(regression, /88888888-8888-4888-8888-888888888893/);


const tranche15Preflight = draft.match(
  /DO \$stage7_tranche15_fingerprint_preflight\$[\s\S]*?\$stage7_tranche15_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche15Preflight, "missing tranche 15 Production fingerprint/ACL preflight");
for (const hash of [
  "aa8f5302840e39728b006496ad817275",
  "ee68f31dacc8cee624c80e7a42867c56",
  "1f6215cccdc383120bbb6787e96c0f2b",
  "f2303a11f19903297554639acbd87f06",
  "860b70d16e5d204cebad55924ab8c66d",
  "79bb70032b67655f0e84d60a853fe548",
]) assert.ok(tranche15Preflight.includes(hash), "missing tranche 15 source/helper fingerprint " + hash);
assert.match(tranche15Preflight, /acl\.grantee = 0/);
assert.match(tranche15Preflight, /has_function_privilege\('anon'/);
assert.match(tranche15Preflight, /has_function_privilege\('authenticated'/);
assert.match(tranche15Preflight, /has_function_privilege\('service_role'/);

const roleHelperPreflight = issuerRestrictionDraft.match(
  /DO \$stage7_tranche15_role_helper_fingerprint_preflight\$[\s\S]*?\$stage7_tranche15_role_helper_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(roleHelperPreflight, "missing pre-replacement Production current_user_has_role fingerprint");
assert.ok(roleHelperPreflight.includes("c994079fbd7e5a56913ca1fdb8dc9666"));
assert.match(roleHelperPreflight, /'postgres'/);
assert.match(roleHelperPreflight, /search_path=public, private/);

const betterAuthRoleHelper = draft.match(
  /CREATE OR REPLACE FUNCTION private\.current_user_has_role\(p_role public\.app_role\)[\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(betterAuthRoleHelper, "missing Stage 3 issuer-gated Admin role helper");
assert.ok(
  betterAuthRoleHelper.indexOf("private.current_user_is_better_auth()") <
    betterAuthRoleHelper.indexOf("FROM public.user_roles"),
  "Admin role helper must prove Better Auth identity before reading user_roles",
);
assert.match(betterAuthRoleHelper, /ur\.identity_origin|private\.current_user_is_better_auth/);

for (const item of [
  {name:"admin_adjust_user_currency", signature:"admin_adjust_user_currency(uuid,text,bigint,text)"},
  {name:"admin_bulk_adjust_currency", signature:"admin_bulk_adjust_currency(uuid[],text,bigint,text)"},
]) {
  const fn = draft.match(new RegExp(
    "CREATE OR REPLACE FUNCTION public[.]" + item.name + "\\([\\s\\S]*?\\$function\\$;",
    "i",
  ))?.[0] ?? "";
  assert.ok(fn, "missing Stage 3 Admin currency replacement: " + item.name);
  const guardIndex = fn.indexOf("private.current_user_is_admin()");
  const protectedReadIndex = fn.indexOf("EXECUTE format(");
  assert.ok(guardIndex >= 0 && protectedReadIndex > guardIndex,
    "Admin currency authorization must precede protected dynamic SQL: " + item.name);
  assert.doesNotMatch(fn, /FROM\s+user_roles/i,
    "Admin currency RPC must not authorize directly from legacy user_roles: " + item.name);
  assert.ok(regression.includes("public." + item.name + "("),
    "missing tranche 15 runtime call: " + item.name);
}
for (const name of [
  "admin_assign_organizer_plan",
  "admin_change_username",
  "admin_create_organizer",
]) assert.ok(regression.includes("public." + name + "("), "missing tranche 15 runtime call: " + name);

const tranche15FixturePreflight = regression.match(
  /DO \$stage7_tranche15_fixture_preflight\$[\s\S]*?\$stage7_tranche15_fixture_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche15FixturePreflight, "missing Tranche 15 disposable fixture preflight");
assert.match(
  tranche15FixturePreflight,
  /owner_user_id = 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid/,
  "Tranche 15 organizer owner must be rejected if it already owns an organizer",
);

const tranche15Positive = regression.match(
  /DO \$stage7_tranche15_admin_positive\$[\s\S]*?\$stage7_tranche15_admin_positive\$;/i,
)?.[0] ?? "";
assert.ok(tranche15Positive, "missing Tranche 15 positive Admin runtime block");
assert.match(
  tranche15Positive,
  /public\.admin_create_organizer\([\s\S]*?'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid/,
  "Tranche 15 positive organizer creation must use the unclaimed synthetic owner",
);
assert.match(tranche15Positive, /STAGE7_TRANCHE15_ADMIN_OWNER_MEMBERSHIP_FAILED/);
assert.match(tranche15Positive, /member_role = 'owner'/);
assert.match(regression, /extensions\.crypt\(v_access_code, v_code_hash\)/,
  "hash verification must resolve pgcrypto through the trusted extensions schema");

for (const marker of [
  "STAGE7_TRANCHE15_LEGACY_CURRENCY_ADJUST_ALLOWED",
  "STAGE7_TRANCHE15_LEGACY_BULK_CURRENCY_ALLOWED",
  "STAGE7_TRANCHE15_LEGACY_PLAN_ASSIGN_ALLOWED",
  "STAGE7_TRANCHE15_LEGACY_USERNAME_CHANGE_ALLOWED",
  "STAGE7_TRANCHE15_LEGACY_ORGANIZER_CREATE_ALLOWED",
  "STAGE7_TRANCHE15_FOREIGN_CURRENCY_ADJUST_ALLOWED",
  "STAGE7_TRANCHE15_FOREIGN_BULK_CURRENCY_ALLOWED",
  "STAGE7_TRANCHE15_FOREIGN_PLAN_ASSIGN_ALLOWED",
  "STAGE7_TRANCHE15_FOREIGN_USERNAME_CHANGE_ALLOWED",
  "STAGE7_TRANCHE15_FOREIGN_ORGANIZER_CREATE_ALLOWED",
  "STAGE7_TRANCHE15_ADMIN_CURRENCY_ADJUST_FAILED",
  "STAGE7_TRANCHE15_ADMIN_BULK_CURRENCY_FAILED",
  "STAGE7_TRANCHE15_ADMIN_USERNAME_CHANGE_FAILED",
  "STAGE7_TRANCHE15_ADMIN_ORGANIZER_CREATE_FAILED",
  "STAGE7_TRANCHE15_ADMIN_PLAN_ASSIGN_FAILED",
  "STAGE7_TRANCHE15_ACCESS_CODE_NOT_HASH_ONLY",
]) assert.ok(regression.includes(marker), "missing tranche 15 regression assertion: " + marker);


const tranche16Preflight = draft.match(
  /DO \$stage7_tranche16_fingerprint_preflight\$[\s\S]*?\$stage7_tranche16_fingerprint_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche16Preflight, "missing Tranche 16 Production fingerprint/ACL preflight");
for (const hash of [
  "5ddce4c8479e0ef29315a289680c823b",
  "cb9939c070a2ae7512a72dfd2a2c4539",
  "7cc4b51d7604d7a591a6b7feccb1084a",
  "b7513a253a348990382f06cbbbf8d382",
  "248f15764ae7b4c89888407ba0031851",
]) assert.ok(tranche16Preflight.includes(hash), "missing Tranche 16 Production source fingerprint " + hash);
assert.match(tranche16Preflight, /'postgres'/);
assert.match(tranche16Preflight, /p\.prosecdef/);
assert.match(tranche16Preflight, /p\.proacl::text/);
assert.match(tranche16Preflight, /has_function_privilege\('anon'/);
assert.match(tranche16Preflight, /has_function_privilege\('authenticated'/);
assert.match(tranche16Preflight, /has_function_privilege\('service_role'/);
for (const marker of [
  "STAGE7_TRANCHE16_SOURCE_FINGERPRINT_DRIFT",
  "STAGE7_TRANCHE16_OWNER_DRIFT",
  "STAGE7_TRANCHE16_SECURITY_DEFINER_DRIFT",
  "STAGE7_TRANCHE16_SEARCH_PATH_DRIFT",
  "STAGE7_TRANCHE16_ACL_DRIFT",
  "STAGE7_TRANCHE16_RETURN_TYPE_DRIFT",
  "STAGE7_TRANCHE16_LANGUAGE_DRIFT",
  "STAGE7_TRANCHE16_EFFECTIVE_EXECUTE_DRIFT",
]) assert.ok(tranche16Preflight.includes(marker), "missing fail-closed Tranche 16 metadata diagnostic: " + marker);

const tranche16MetadataPostflight = draft.match(
  /DO \$stage7_tranche16_metadata_postflight\$[\s\S]*?\$stage7_tranche16_metadata_postflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche16MetadataPostflight, "missing Tranche 16 metadata postflight");
assert.match(tranche16MetadataPostflight, /AS expected\(signature, return_type, settings, language\)/);
assert.match(tranche16MetadataPostflight, /v_language IS DISTINCT FROM v_expected\.language/);
assert.doesNotMatch(tranche16MetadataPostflight, /v_expected\.lang\b/,
  "Tranche 16 language postflight must read the exact VALUES alias, not the earlier tranche's lang field");

const tranche16Overview = draft.match(
  /CREATE OR REPLACE FUNCTION public\.get_organizer_competition_result_overview\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(tranche16Overview, "missing Tranche 16 organizer results overview replacement");
assert.ok(
  tranche16Overview.indexOf("private.current_user_is_better_auth()") >= 0 &&
  tranche16Overview.indexOf("private.current_user_is_better_auth()") < tranche16Overview.indexOf("FROM public.competitions"),
  "organizer result overview must validate Better Auth before its first competition read",
);
assert.match(tranche16Overview, /WHERE c\.id = p_competition_id[\s\S]*?private\.current_user_is_admin\(\)[\s\S]*?private\.current_user_can_edit_competition\(c\.organizer_id\)/i);
assert.match(tranche16Overview, /RAISE EXCEPTION 'COMPETITION_NOT_FOUND'/);

const tranche16List = draft.match(
  /CREATE OR REPLACE FUNCTION public\.list_organizer_registrations\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(tranche16List, "missing Tranche 16 organizer registration-list replacement");
assert.match(tranche16List, /WHERE \(SELECT private\.current_user_is_better_auth\(\)\)/);
assert.match(tranche16List, /private\.current_user_is_admin\(\)/);
assert.match(tranche16List, /private\.current_user_is_organizer_for\(p_organizer_id\)/);

const tranche16ChoosePlan = draft.match(
  /CREATE OR REPLACE FUNCTION public\.choose_organizer_plan\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(tranche16ChoosePlan, "missing Tranche 16 choose-organizer-plan replacement");
assert.ok(
  tranche16ChoosePlan.indexOf("private.current_user_is_better_auth()") >= 0 &&
  tranche16ChoosePlan.indexOf("private.current_user_is_better_auth()") < tranche16ChoosePlan.indexOf("FROM public.plan_catalog"),
  "plan selection must validate the issuer before catalog/assignment reads",
);

const tranche16Request = draft.match(
  /CREATE OR REPLACE FUNCTION public\.request_custom_organizer_plan\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(tranche16Request, "missing Tranche 16 custom-plan request replacement");
assert.ok(
  tranche16Request.indexOf("private.current_user_is_better_auth()") >= 0 &&
  tranche16Request.indexOf("private.current_user_is_better_auth()") < tranche16Request.indexOf("INSERT INTO public.organizer_custom_plan_requests"),
  "custom plan request must validate the issuer before writes",
);

const tranche16FixtureStart = regression.indexOf("-- Tranche 16 organizer registration fixture.");
const tranche16FixtureEnd = regression.indexOf(
  "SELECT set_config('request.jwt.claims', '{}', TRUE);",
  tranche16FixtureStart,
);
const tranche16RegistrationFixture = tranche16FixtureStart >= 0 && tranche16FixtureEnd > tranche16FixtureStart
  ? regression.slice(tranche16FixtureStart, tranche16FixtureEnd)
  : "";
assert.ok(tranche16RegistrationFixture, "missing Tranche 16 rollback-only registration fixture");
const fixtureTriggerDisable = tranche16RegistrationFixture.indexOf(
  "ALTER TABLE public.registrations DISABLE TRIGGER trg_validate_registration_insert;",
);
const fixtureInsert = tranche16RegistrationFixture.indexOf("INSERT INTO public.registrations (");
const fixtureTriggerEnable = tranche16RegistrationFixture.indexOf(
  "ALTER TABLE public.registrations ENABLE TRIGGER trg_validate_registration_insert;",
);
assert.ok(fixtureTriggerDisable >= 0 && fixtureTriggerDisable < fixtureInsert && fixtureTriggerEnable > fixtureInsert,
  "only the normal registration-validation trigger may be disabled around the privileged rollback fixture insert");
assert.equal(
  tranche16RegistrationFixture.split("ALTER TABLE public.registrations DISABLE TRIGGER").length - 1,
  1,
  "the fixture must not disable additional registrations triggers",
);
assert.equal(
  tranche16RegistrationFixture.split("ALTER TABLE public.registrations ENABLE TRIGGER").length - 1,
  1,
  "the fixture must restore the normal registration-validation trigger before issuer tests continue",
);

const tranche16Review = draft.match(
  /CREATE OR REPLACE FUNCTION public\.review_registration\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
assert.ok(tranche16Review, "missing Tranche 16 registration-review replacement");
assert.match(tranche16Review, /SELECT reg\.\* INTO r[\s\S]*?JOIN public\.competitions comp ON comp\.id = reg\.competition_id/,
  "pre-lock organizer/Admin scope check must select only the registration row into its typed row variable");
assert.doesNotMatch(tranche16Review, /SELECT reg,\s*comp INTO r,\s*c/,
  "PL/pgSQL row variables must not be used in a multi-target INTO list");
const tranche16IssuerAt = tranche16Review.indexOf("private.current_user_is_better_auth()");
const tranche16PreflightReadAt = tranche16Review.indexOf("FROM public.registrations reg");
const tranche16LockAt = tranche16Review.indexOf("FOR UPDATE");
const tranche16ScopeRecheckAt = tranche16Review.indexOf("private.current_user_is_organizer_for(c.organizer_id)", tranche16LockAt);
assert.ok(
  tranche16IssuerAt >= 0 && tranche16PreflightReadAt > tranche16IssuerAt &&
  tranche16LockAt > tranche16PreflightReadAt && tranche16ScopeRecheckAt > tranche16LockAt,
  "registration review must enforce issuer, pre-lock scope, then post-lock scope recheck",
);
assert.match(tranche16Review, /BETTER_AUTH_ISSUER_REQUIRED/);
assert.match(tranche16Review, /REGISTRATION_NOT_FOUND/);

for (const marker of [
  "STAGE7_TRANCHE16_LEGACY_OVERVIEW_ALLOWED",
  "STAGE7_TRANCHE16_LEGACY_REGISTRATIONS_LEAKED",
  "STAGE7_TRANCHE16_LEGACY_REVIEW_ALLOWED",
  "STAGE7_TRANCHE16_LEGACY_PLAN_ALLOWED",
  "STAGE7_TRANCHE16_LEGACY_CUSTOM_PLAN_ALLOWED",
  "STAGE7_TRANCHE16_FOREIGN_OVERVIEW_DISCLOSED",
  "STAGE7_TRANCHE16_FOREIGN_REGISTRATIONS_LEAKED",
  "STAGE7_TRANCHE16_FOREIGN_REVIEW_DISCLOSED",
  "STAGE7_TRANCHE16_FOREIGN_PLAN_ALLOWED",
  "STAGE7_TRANCHE16_FOREIGN_CUSTOM_PLAN_ALLOWED",
  "STAGE7_TRANCHE16_OWNER_OVERVIEW_FAILED",
  "STAGE7_TRANCHE16_OWNER_REGISTRATIONS_FAILED",
  "STAGE7_TRANCHE16_OWNER_REVIEW_FAILED",
  "STAGE7_TRANCHE16_OWNER_PLAN_FAILED",
  "STAGE7_TRANCHE16_OWNER_CUSTOM_PLAN_FAILED",
  "STAGE7_TRANCHE16_ADMIN_OVERVIEW_FAILED",
  "STAGE7_TRANCHE16_ADMIN_REGISTRATIONS_FAILED",
  "STAGE7_TRANCHE16_ADMIN_REVIEW_FAILED",
  "STAGE7_TRANCHE16_ADMIN_PLAN_FAILED",
  "STAGE7_TRANCHE16_ADMIN_CUSTOM_PLAN_FAILED",
]) assert.ok(regression.includes(marker), "missing Tranche 16 runtime assertion: " + marker);

assert.ok(regression.includes("'66666666-6666-4666-8666-666666666691'"));
assert.ok(regression.includes("'Stage 7 Tranche 16 owner custom plan probe'"));
assert.match(regression, /RESET ROLE;\s*ROLLBACK;\s*$/i);

for (const marker of [
  "STAGE3_ANON_PUBLIC_RESULTS_READ_FAILED",
  "STAGE3_ANON_PUBLIC_RESULTS_PRIVATE_FIELDS_LEAKED",
  "STAGE3_ANON_UNPUBLISHED_COMPETITION_RESULTS_ALLOWED",
  "STAGE3_ANON_PRIVATE_COMPETITION_RESULTS_ALLOWED",
]) assert.ok(regression.includes(marker), "missing public competition result caller assertion: " + marker);
assert.ok(regression.includes("public.get_public_competition_results('stage3-public-result-probe', 100, 0)"));
assert.ok(regression.includes("public.get_public_competition_results('stage3-unpublished-result-probe', 100, 0)"));
assert.ok(regression.includes("public.get_public_competition_results('stage7-tranche12-collective-result-probe', 100, 0)"));

for (const marker of [
  "STAGE7_TRANSITION_COMPETITION_OWNER_FAILED",
  "STAGE7_TRANSITION_COMPETITION_OUTSIDER_NOT_DENIED",
  "STAGE7_TRANSITION_COMPETITION_LEGACY_ISSUER_NOT_DENIED",
  "STAGE7_TRANSITION_COMPETITION_ADMIN_FAILED",
]) assert.ok(regression.includes(marker), "missing transition_competition authorization assertion: " + marker);
assert.ok(regression.includes("public.transition_competition("));
assert.ok(regression.includes("'44444444-4444-4444-8444-444444444441'::uuid"));

const tranche16AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-16-2026-11-27.md"),
  "utf8",
);
const tranche1AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-01-2026-11-23.md"),
  "utf8",
);
const tranche15RecheckReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-15-2026-11-25.md"),
  "utf8",
);
const tranche17AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-17-2026-11-27.md"),
  "utf8",
);
const securityDefinerGate = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md"),
  "utf8",
);
const tranche18AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-18-2026-11-27.md"),
  "utf8",
);
const tranche19AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-19-2026-11-28.md"),
  "utf8",
);
const tranche20AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-20-2026-11-28.md"),
  "utf8",
);
const tranche21AcceptedReport = readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-21-2026-11-28.md"),
  "utf8",
);
for (const marker of [
  "choose_organizer_plan(uuid,text)",
  "get_organizer_competition_result_overview(uuid,integer,integer)",
  "list_organizer_registrations(uuid)",
  "request_custom_organizer_plan(uuid,jsonb,text,text)",
  "review_registration(uuid,text,text)",
  "5ddce4c8479e0ef29315a289680c823b",
  "cb9939c070a2ae7512a72dfd2a2c4539",
  "7cc4b51d7604d7a591a6b7feccb1084a",
  "b7513a253a348990382f06cbbbf8d382",
  "248f15764ae7b4c89888407ba0031851",
  "46001136856",
  "78/78 steps",
  "78/202 exact signatures; 124 remain",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche16AcceptedReport.includes(marker), "Tranche 16 accepted-review report missing " + marker);
assert.ok(securityDefinerGate.includes("197/202 exact signatures individually reviewed (five remain)"));
assert.match(securityDefinerGate, /Cumulative accepted unique manual review: 106\/202 exact signatures; 96 remain/);
for (const marker of [
  "get_platform_stats()",
  "get_public_coin_leaderboard(integer)",
  "get_public_leaderboard(integer)",
  "get_public_leaderboard_enriched(text,integer)",
  "get_public_school_leaderboard(text,integer)",
  "89940ccab266fee4780fbe2999d8e000",
  "c340deca8807f29674602e920f452837",
  "56a97da61639d334dcdc5298f14c2faa",
  "442f3995f43dec475d5ed8c79fdbfb8f",
  "efab75373f8f4db86e2f1e917ee8fe55",
  "46040774742",
  "78/78 steps",
  "46040774710",
  "23/23",
  "88/202 exact signatures; 114 remain",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche18AcceptedReport.includes(marker), "Tranche 18 accepted-review report missing " + marker);
assert.match(securityDefinerGate, /Tranche 18 report/);
assert.ok(securityDefinerGate.indexOf("Tranche 19 report") < securityDefinerGate.indexOf("Tranche 18 report"));
assert.ok(securityDefinerGate.indexOf("Tranche 20 report") < securityDefinerGate.indexOf("Tranche 19 report"));
assert.ok(securityDefinerGate.indexOf("Tranche 21 report") < securityDefinerGate.indexOf("Tranche 20 report"));
for (const marker of [
  "get_collective_linear_exam_state(uuid,text)",
  "get_collective_participant_result(text)",
  "get_collective_participant_certificate(text)",
  "list_collective_portal_competitions(text)",
  "open_collective_competition_session(text,uuid,text)",
  "revoke_collective_portal_session(text)",
  "revoke_collective_access_session(text)",
  "verify_collective_portal_password(text)",
  "6e8de1b7cf650fe44ef470bc6a7cdb97",
  "7fd65c57b845f1dcfd1f826088df9d87",
  "4fd54feb51b0f9ec59610ab373934a5b",
  "3955d40cdb8e335e48ce4b5e39789b77",
  "372a5e3c97f6e5a967d0bb989631ae05",
  "4d68fc0bf6d9816bf83c4efd918668aa",
  "a8d5a67f43fe882687e8c0930287a3e1",
  "f5d01e7ab270b1ff332467f2cf80a2f8",
  "46134092233",
  "78/78",
  "46134092348",
  "23/23",
  "46134092242",
  "9/9",
  "46134092208",
  "10/10",
  "identity is SUSPENDED",
  "revoking a parent cascades to its child",
  "106/202 exact signatures; 96 remain",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche21AcceptedReport.includes(marker), "Tranche 21 accepted-review report missing " + marker);

for (const marker of [
  "get_competition_participant_detail(text,uuid)",
  "get_home_snapshot(integer)",
  "get_public_feed(integer,timestamp with time zone)",
  "is_public_profile_admin(uuid)",
  "get_public_collective_certificate(text)",
  "68183b7176c3f24ec95c018d13b973ef",
  "6c57e4102a8a51b39602625f6aeb2eaf",
  "1944c33d7a1d0404151de702e13e894f",
  "e94eb7f539ab889dc503ce9d04b36886",
  "7a47a902b83e1ea7e2915f69791f55b0",
  "Stage 7 public feed boundary probe",
  "46134092233",
  "78/78 steps",
  "46134092348",
  "23/23",
  "46134092242",
  "9/9",
  "46134092208",
  "10/10",
  "98/202 exact signatures; 104 remain",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche20AcceptedReport.includes(marker), "Tranche 20 accepted-review report missing " + marker);

for (const marker of [
  "get_public_competition_detail_summary(uuid)",
  "get_public_competition_participants(text,integer,integer)",
  "get_public_competition_question_count(uuid)",
  "get_public_competition_results(text,integer,integer)",
  "get_public_competitions(integer)",
  "911222960fda1b15c410c5407482f548",
  "695758d3c7df1347a79fe5189439f35e",
  "c1fd7dd6f06f405252d6e93b77498638",
  "223b202465fb18d721d7a5fe1b011237",
  "72fda47f09a2bfa2a868e2458a1a1631",
  "visibility='PUBLIC'",
  "46092190442",
  "78/78",
  "46092026732",
  "23/23",
  "46092026785",
  "28/28",
  "46092026818",
  "10/10",
  "46092190365",
  "9/9",
  "93/202 exact signatures; 109 remain",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche19AcceptedReport.includes(marker), "Tranche 19 accepted-review report missing " + marker);

assert.match(securityDefinerGate, /Tranche 17 report[\s\S]*Tranche 18 report/);
assert.match(tranche15RecheckReport, /Cumulative unique manual review remains 73\/202 exact signatures; 129 remain/);
assert.match(tranche15RecheckReport, /same five exact functions already accepted in Tranche 01/);
assert.ok(tranche15RecheckReport.includes("Tranche 15 rechecked signatures: **5**; new unique signatures added: **0**."));
for (const fingerprint of [
  "aa8f5302840e39728b006496ad817275",
  "1f6215cccdc383120bbb6787e96c0f2b",
  "ee68f31dacc8cee624c80e7a42867c56",
  "f2303a11f19903297554639acbd87f06",
  "860b70d16e5d204cebad55924ab8c66d",
]) {
  assert.ok(tranche1AcceptedReport.includes(fingerprint), "Tranche 01 missing original accepted fingerprint " + fingerprint);
  assert.ok(tranche15RecheckReport.includes(fingerprint), "Tranche 15 recheck must explicitly deduplicate fingerprint " + fingerprint);
}
for (const marker of [
  "83/202 exact signatures; 119 remain",
  "get_profile_connections(uuid,text)",
  "get_public_profile_badge_visibility(uuid)",
  "get_public_profile_badges(uuid)",
  "get_public_profile_ui_settings(uuid)",
  "get_public_profile_social(uuid)",
  "85c419635f365e1af49ba0dddda9701c",
  "5ab5851b52904c7e0a8f0d1575eaad9c",
  "f2fb6078710677182c07096c20a36cdf",
  "b737fddaa31055b691adf65aa2d0f032",
  "11b6f840dab3e234aa82d57993b96ed8",
]) assert.ok(tranche17AcceptedReport.includes(marker), "Tranche 17 accepted-review report missing " + marker);




const tranche22Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche22AcceptedReport = tranche22Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-22-2026-11-28.md");
const tranche22AuditGate = tranche22Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const tranche22Inventory = JSON.parse(tranche22Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const tranche22Stage3UserRpcDraft = userRpcDraft;
const tranche22PostStage3Draft = tranche22Read("docs/security/AUTH-STAGE-7-POST-STAGE3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const tranche22PostStage3Contract = tranche22Read("scripts/auth-migration/stage7-post-stage3-user-rpc-issuer-guards.contract.test.mjs");
const tranche22PostStage3Regression = tranche22Read("scripts/auth-migration/stage7-post-stage3-user-rpc-issuer-guards.regression.sql");

const tranche22Targets = [
  { signature: "create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)", productionMd5: "8efe8ac377bf4eb71698eee52c61d03c", postStage3Md5: "98b2dd967c7fdd822604067d5f6569f2" },
  { signature: "create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)", productionMd5: "55e3959c23dfc492155807f230ed16e4", postStage3Md5: "6bd26dfc3c2ea74a5aeda234723dbbc4" },
  { signature: "create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])", productionMd5: "ed717139d1d9ec7053e25064b928bdf8", postStage3Md5: "b6f489a29525d0c893aca3f047ca2795" },
  { signature: "create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])", productionMd5: "01148b79df5aaa2556c80cbb63a71c68", postStage3Md5: "65fc84c1ca725a2746a66dc67a6299e3" },
  { signature: "create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])", productionMd5: "b3ff32e6f6ba86b371221a987ec9015a", postStage3Md5: "ea2fdde9078f369313a6a7a6928223f5" },
  { signature: "list_my_shop_vouchers()", productionMd5: "99e46c89ba9adf33447f2ba4bfc75cd5", postStage3Md5: "44f8d1c2a5765720dd5c68c69b26ed36" },
  { signature: "list_shop_checkout_vouchers(uuid,integer,numeric,numeric)", productionMd5: "2486c9c78abd60ada2c21fecec57fa81", postStage3Md5: "9b9fa2aafc79cde0ea5e16b81cebce62" },
  { signature: "mark_my_shop_vouchers_seen()", productionMd5: "0761d56bbfee9ad3932ed5ba06e90dba", postStage3Md5: "c315de321fcd77bf43474254aa9509ee" },
];

const tranche22PreviousReports = [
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
].map((path) => tranche22Read(path));

assert.equal(tranche22Targets.length, 8);
assert.equal(tranche22Inventory.functions.length, 202);
for (const target of tranche22Targets) {
  const name = target.signature.slice(0, target.signature.indexOf("("));
  const inventoryEntry = tranche22Inventory.functions.find((entry) => entry.signature === target.signature);
  assert.ok(inventoryEntry, "Tranche 22 signature missing from immutable inventory: " + target.signature);
  assert.equal(inventoryEntry.source_md5, target.productionMd5, "Production fingerprint differs from immutable inventory: " + target.signature);
  assert.equal(inventoryEntry.owner, "postgres");
  // The immutable inventory contains only SECURITY DEFINER functions; pin its recorded role ACL instead of expecting a non-existent boolean field.
  assert.ok(inventoryEntry.acl.includes("postgres=X/postgres"));
  assert.ok(inventoryEntry.acl.includes("authenticated=X/postgres"));
  assert.ok(inventoryEntry.acl.includes("service_role=X/postgres"));
  assert.equal(inventoryEntry.anon_execute, false);
  assert.equal(inventoryEntry.authenticated_execute, true);
  assert.equal(inventoryEntry.service_role_execute, true);
  assert.ok(inventoryEntry.config.some((value) => value.includes("search_path=")));

  assert.ok(tranche22AcceptedReport.includes(target.signature), "Tranche 22 report missing exact signature: " + target.signature);
  assert.ok(tranche22AcceptedReport.includes(target.productionMd5), "Tranche 22 report missing Production source hash: " + target.signature);
  assert.ok(tranche22AcceptedReport.includes(target.postStage3Md5), "Tranche 22 report missing post-Stage-3 hash: " + target.signature);
  assert.ok(tranche22PostStage3Draft.includes(target.signature), "Disposable preflight missing exact signature: " + target.signature);
  assert.ok(tranche22PostStage3Draft.includes(target.postStage3Md5), "Disposable preflight missing post-Stage-3 hash: " + target.signature);
  assert.ok(tranche22PostStage3Contract.includes('signature: "' + target.signature + '"'), "Static contract missing exact signature: " + target.signature);
  assert.ok(tranche22PostStage3Contract.includes('productionMd5: "' + target.productionMd5 + '"'), "Static contract missing original Production hash: " + target.signature);
  assert.ok(tranche22PostStage3Contract.includes('postStage3Md5: "' + target.postStage3Md5 + '"'), "Static contract missing post-Stage-3 hash: " + target.signature);
  assert.ok(tranche22PostStage3Regression.includes("public." + name), "Rollback-only runtime regression missing RPC call: " + target.signature);
  assert.ok(tranche22Stage3UserRpcDraft.includes("CREATE OR REPLACE FUNCTION public." + name + "("), "Stage 3 issuer draft missing replacement body: " + target.signature);
  assert.ok(tranche22Stage3UserRpcDraft.includes("private.current_user_is_better_auth()"), "Stage 3 issuer helper is missing from draft");
  for (const previousReport of tranche22PreviousReports) {
    assert.ok(!previousReport.includes(target.signature), "Duplicate prior tranche acceptance: " + target.signature);
  }
}

for (const marker of [
  "STAGE7_POST_STAGE3_LEGACY_ISSUER_NOT_DENIED",
  "STAGE7_POST_STAGE3_BETTER_AUTH_SCOPE_FAILED",
  "STAGE7_VOUCHER_OWNER_A_CANNOT_READ_OWN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_A_READ_FOREIGN_VOUCHER",
  "STAGE7_VOUCHER_OWNER_A_MARK_SEEN_CROSSED_BOUNDARY",
  "STAGE7_AD_BANNER_OWNER_A_FOREIGN_REQUEST_NOT_DENIED",
  "STAGE7_AD_BANNER_OWNER_A_OWN_REQUEST_SCOPE_FAILED",
  "STAGE7_VOUCHER_TRIGGER_PAID_CROSS_OWNER_BOUNDARY",
  "STAGE7_VOUCHER_TRIGGER_CANCEL_CROSS_OWNER_BOUNDARY",
  "ROLLBACK;",
]) {
  assert.ok(tranche22PostStage3Regression.includes(marker), "Tranche 22 rollback-only regression missing: " + marker);
}

for (const marker of [
  "114/202 exact signatures; 88 remain",
  "56.4%",
  "46134092233",
  "05b2ff5d33534b2e9f3bd5061c5523a103edadd7",
  "78/78 steps",
  "step 45",
  "step 46",
  "Production DB2 remains **NO-GO**",
]) {
  assert.ok(tranche22AcceptedReport.includes(marker), "Tranche 22 report missing acceptance evidence: " + marker);
}
assert.ok(tranche22AuditGate.includes("114/202 exact authenticated-executable SECURITY DEFINER signatures (56.4%); 88 remain"));
assert.ok(tranche22AuditGate.includes("Production DB2 remains **NO-GO**"));


const tranche23Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche23AcceptedReport = tranche23Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-23-2026-11-29.md");
const tranche23AuditGate = tranche23Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const tranche23Triage = JSON.parse(tranche23Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const tranche23OwnerDraft = tranche23Read("docs/security/AUTH-STAGE-7-OWNER-SCOPED-PAYMENT-ISSUER-GUARDS-DRAFT.sql");
const tranche23OwnerContract = tranche23Read("scripts/auth-migration/stage7-owner-scoped-payment-issuer-guards.contract.test.mjs");
const tranche23Regression = tranche23Read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const tranche23BaselineWorkflow = tranche23Read(".github/workflows/auth-schema-baseline.yml");

const tranche23Targets = [
  {
    signature: "create_collective_certificate_order_with_proof(uuid,text,text,text,integer,integer,text,text,text)",
    sourceMd5: "fa5e3bb6726bdf8d8b6768871c71ef97",
    definitionMd5: "9df9477002d765212ef46fd8b776d32f",
  },
  {
    signature: "create_organizer_plan_order(uuid,text,text,text,text,text,text,jsonb,uuid,text,text,integer,integer,text,text,text)",
    sourceMd5: "7fae7e641d7bed2a24bacaf3724139e7",
    definitionMd5: "7f52a924d6cf345558c6b18899f892d2",
  },
];

const tranche23PreviousReports = [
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
].map((p) => tranche23Read(p));

assert.equal(tranche23Triage.functions.length, 202);
for (const target of tranche23Targets) {
  const entry = tranche23Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 23 signature missing from immutable triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.searchPathConfig[0], "search_path=public, private");
  assert.equal(entry.execute.anon, false);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);

  assert.ok(tranche23AcceptedReport.includes(target.signature));
  assert.ok(tranche23AcceptedReport.includes(target.sourceMd5));
  assert.ok(tranche23AcceptedReport.includes(target.definitionMd5));
  assert.ok(tranche23OwnerDraft.includes(target.signature));
  assert.ok(tranche23OwnerDraft.includes(target.sourceMd5));
  assert.ok(tranche23OwnerContract.includes('signature: "' + target.signature + '"'));
  assert.ok(tranche23OwnerContract.includes('md5: "' + target.sourceMd5 + '"'));
  for (const oldReport of tranche23PreviousReports) {
    assert.ok(!oldReport.includes(target.signature),
      "Duplicate prior manual acceptance: " + target.signature);
  }
}

for (const marker of [
  "STAGE7_CERTIFICATE_OWNER_POSITIVE_FAILED",
  "STAGE7_CERTIFICATE_FOREIGN_OWNER_NOT_DENIED",
  "STAGE7_CERTIFICATE_LEGACY_ISSUER_NOT_DENIED",
  "STAGE7_ORGANIZER_OWNER_SCOPE_FAILED",
  "STAGE7_ORGANIZER_FOREIGN_MEMBER_NOT_DENIED",
  "STAGE7_ORGANIZER_LEGACY_ISSUER_NOT_DENIED",
  "STAGE7_ORGANIZER_ADMIN_OVERRIDE_FAILED",
  "ROLLBACK;",
]) assert.ok(tranche23Regression.includes(marker), "Missing Tranche 23 rollback regression: " + marker);

for (const marker of [
  "v_price numeric := public.get_collective_certificate_price();",
  "STAGE7_CERTIFICATE_ORDER_OWNER_NULL_SAFE_POSTCONDITION_FAILED",
  "STAGE7_CERTIFICATE_GATEWAY_OWNER_NULL_SAFE_POSTCONDITION_FAILED",
  "STAGE7_ORGANIZER_PLAN_PATCH_POSTCONDITION_FAILED",
  "coalesce(v_cp.managed_by_user_id=v_uid,false)",
  "coalesce(v_cp.user_id=v_uid,false)",
]) assert.ok(tranche23OwnerDraft.includes(marker), "Missing fail-closed owner-scope guard: " + marker);

for (const marker of [
  "Apply Stage 7 owner-scoped payment issuer guards to disposable restore only",
  "Run Stage 3 trusted-issuer RLS acceptance on disposable restore",
  "stage3-issuer-guard-regression.sql",
]) assert.ok(tranche23BaselineWorkflow.includes(marker));

for (const marker of [
  "116/202 exact signatures; 86 remain (57.4%)",
  "46169186922",
  "7c364d37dab400ec47771a29af1d7974dd06da70",
  "78/78 steps",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche23AcceptedReport.includes(marker));
assert.ok(tranche23AuditGate.includes("116/202 exact authenticated-executable SECURITY DEFINER signatures (57.4%); 86 remain"));
assert.ok(tranche23AuditGate.includes("Production DB2 remains **NO-GO**"));



const tranche24Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche24AcceptedReport = tranche24Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-24-2026-11-29.md");
const tranche24AuditGate = tranche24Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const tranche24Triage = JSON.parse(tranche24Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const tranche24UserDraft = tranche24Read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const tranche24SecurityDefinerDraft = tranche24Read("docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql");
const tranche24Regression = tranche24Read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const tranche24UserRpcContract = tranche24Read("scripts/auth-migration/stage3-user-rpc-issuer-guards.contract.test.mjs");
const tranche24BaselineWorkflow = tranche24Read(".github/workflows/auth-schema-baseline.yml");

const tranche24Targets = [
  { signature: "archive_my_order_history(uuid)", sourceMd5: "5476d964c60cecf700a25ade17158cc0", definitionMd5: "449dfadde9385c04f9816c8a17ce24b9", draft: "user", searchPath: "search_path=public, pg_catalog" },
  { signature: "cancel_my_pending_order(uuid)", sourceMd5: "5e46d4e3b50543ec7d53f2e63d343378", definitionMd5: "079316e1beb27f2392b37d74daafea8b", draft: "user", searchPath: "search_path=public, private, pg_catalog" },
  { signature: "claim_organizer_voucher(uuid)", sourceMd5: "ca3f107db31da781f696f8fa1be99c06", definitionMd5: "19d4cfa7c2a4e300b1f76d1ce7129422", draft: "user", searchPath: "search_path=public, private" },
  { signature: "get_collective_registration(uuid)", sourceMd5: "045a0b905485fa3e1de7846a68e99480", definitionMd5: "e0cb25693dd7f194ca2dc80b067ce80f", draft: "user", searchPath: 'search_path=""' },
  { signature: "get_collective_registration_options(uuid)", sourceMd5: "a565f37f69d868e1fed8aead4c63658f", definitionMd5: "3317ff9524628fa4d59af1ca3b706311", draft: "user", searchPath: 'search_path=""' },
  { signature: "is_active_admin(uuid)", sourceMd5: "7958e69b9911b3cc774cc66cffb85910", definitionMd5: "db24f3770a2c800a1463ef4d60e11755", draft: "secdef", searchPath: "search_path=public, private" },
];

const tranche24PreviousReports = [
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
].map((p) => tranche24Read(p));

function tranche24ExtractFunction(source, name) {
  const expression = new RegExp(
    "CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  );
  return source.match(expression)?.[0] ?? "";
}

assert.equal(tranche24Triage.functions.length, 202);
assert.equal(tranche24Targets.length, 6);
for (const target of tranche24Targets) {
  const entry = tranche24Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 24 signature missing from immutable triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5, "Production fingerprint differs from immutable triage: " + target.signature);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.searchPathConfig[0], target.searchPath);
  assert.equal(entry.execute.anon, false);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);

  assert.ok(tranche24AcceptedReport.includes(target.signature));
  assert.ok(tranche24AcceptedReport.includes(target.sourceMd5));
  assert.ok(tranche24AcceptedReport.includes(target.definitionMd5));

  const name = target.signature.slice(0, target.signature.indexOf("("));
  const sourceDraft = target.draft === "user" ? tranche24UserDraft : tranche24SecurityDefinerDraft;
  const definition = tranche24ExtractFunction(sourceDraft, name);
  assert.ok(definition, "Stage 3 draft is missing replacement: " + target.signature);
  const guardPosition = definition.indexOf("private.current_user_is_better_auth()");
  const protectedReadPositions = [
    "FROM PUBLIC.",
    "JOIN PUBLIC.",
    "UPDATE PUBLIC.",
    "INSERT INTO PUBLIC.",
    "FROM PRIVATE.",
  ].map((token) => definition.toUpperCase().indexOf(token)).filter((pos) => pos >= 0);
  assert.ok(guardPosition >= 0, "Replacement is missing Better Auth issuer guard: " + target.signature);
  assert.ok(protectedReadPositions.length > 0, "Replacement has no protected operation: " + target.signature);
  assert.ok(guardPosition < Math.min(...protectedReadPositions),
    "Better Auth issuer guard must precede protected reads/writes: " + target.signature);

  for (const previousReport of tranche24PreviousReports) {
    assert.ok(!previousReport.includes(target.signature),
      "Tranche 24 would duplicate an earlier accepted signature: " + target.signature);
  }
}

const tranche24Archive = tranche24ExtractFunction(tranche24UserDraft, "archive_my_order_history");
assert.match(tranche24Archive, /WHERE id = p_order_id AND user_id = v_uid/i);
assert.match(tranche24Archive, /INSERT INTO public\.user_order_history_archives\(user_id, order_id\)/i);
assert.match(tranche24Archive, /'PAID', 'COMPLETED', 'CANCELLED', 'CANCELED', 'REFUNDED'/);

const tranche24Cancel = tranche24ExtractFunction(tranche24UserDraft, "cancel_my_pending_order");
assert.match(tranche24Cancel, /WHERE id = p_order_id AND user_id = v_uid\s+FOR UPDATE/i);
assert.match(tranche24Cancel, /v_order\.status <> 'PENDING_PAYMENT'/);
assert.match(tranche24Cancel, /PAYMENT_PROOF_SUBMITTED/);
assert.match(tranche24Cancel, /PAYMENT_SESSION_ACTIVE/);
assert.match(tranche24Cancel, /USER_ORDER_CANCELLED/);

const tranche24Claim = tranche24ExtractFunction(tranche24UserDraft, "claim_organizer_voucher");
assert.match(tranche24Claim, /o\.owner_user_id=auth\.uid\(\)/i);
assert.match(tranche24Claim, /m\.user_id=auth\.uid\(\) and m\.is_active=true/i);
assert.match(tranche24Claim, /from public\.organizer_vouchers where id=p_voucher_id for update/i);
assert.match(tranche24Claim, /VOUCHER_ALREADY_CLAIMED/);
assert.match(tranche24Claim, /claimed_by\) values\(v\.id,v_org,auth\.uid\(\)\)/i);

const tranche24GetRegistration = tranche24ExtractFunction(tranche24UserDraft, "get_collective_registration");
assert.match(tranche24GetRegistration, /cr\.id=p_registration_id and cr\.teacher_user_id=\(select auth\.uid\(\)\)/i);

const tranche24CollectiveOptions = tranche24ExtractFunction(tranche24UserDraft, "get_collective_registration_options");
assert.match(tranche24CollectiveOptions, /visibility IS DISTINCT FROM 'PUBLIC'/);
assert.match(tranche24CollectiveOptions, /private\.current_user_is_admin\(\)/);
assert.match(tranche24CollectiveOptions, /private\.current_user_is_organizer_for\(v_comp\.organizer_id\)/);
assert.match(tranche24CollectiveOptions, /RAISE EXCEPTION 'COMPETITION_NOT_FOUND'/);

const tranche24IsActiveAdmin = tranche24ExtractFunction(tranche24SecurityDefinerDraft, "is_active_admin");
assert.match(tranche24IsActiveAdmin, /private\.current_user_is_better_auth\(\)/);
assert.match(tranche24IsActiveAdmin, /JOIN private\.app_users au ON au\.id = ur\.user_id/i);
assert.match(tranche24IsActiveAdmin, /au\.identity_origin = 'better_auth'/);
assert.match(tranche24IsActiveAdmin, /private\.current_user_is_admin\(\)/);

for (const target of tranche24Targets.filter((x) => x.draft === "user")) {
  assert.ok(tranche24Regression.includes("'public." + target.signature + "'"),
    "Legacy issuer regression list missing exact RPC: " + target.signature);
  assert.ok(tranche24Regression.includes("public." + target.signature.split("(")[0]),
    "Better Auth regression path missing RPC: " + target.signature);
}
assert.match(tranche24Regression, /v_count <> 68/);
assert.match(tranche24Regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(tranche24Regression, /STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED/);
assert.match(tranche24Regression, /STAGE3_OTHER_BETTER_AUTH_PRIVATE_COLLECTIVE_OPTIONS_ALLOWED/);
assert.match(tranche24Regression, /STAGE3_OTHER_BETTER_AUTH_PUBLIC_COLLECTIVE_OPTIONS_FAILED/);
assert.match(tranche24Regression, /STAGE3_BETTER_AUTH_ADMIN_PRIVATE_COLLECTIVE_OPTIONS_FAILED/);
assert.match(tranche24Regression, /STAGE3_LEGACY_ISSUER_IS_ACTIVE_ADMIN_ALLOWED/);
assert.match(tranche24Regression, /STAGE3_BETTER_AUTH_IS_ACTIVE_ADMIN_DENIED/);
assert.match(tranche24Regression, /ROLLBACK;/);
assert.match(tranche24UserRpcContract, /functions\.length, 68/);

for (const marker of [
  "Apply Stage 3 SECURITY DEFINER issuer guards to disposable restore only",
  "Apply remaining Better Auth user-bound SECURITY DEFINER RPC guards to disposable restore only",
  "Run Stage 3 trusted-issuer RLS acceptance on disposable restore",
]) assert.ok(tranche24BaselineWorkflow.includes(marker));

for (const marker of [
  "122/202 exact signatures; 80 remain (60.4%)",
  "46187505053",
  "b32138dd8b8fbd6f6f4d43d24ca1fa76a4f32ba3",
  "78/78 steps",


  "step 48",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche24AcceptedReport.includes(marker));
assert.ok(tranche24AuditGate.includes("122/202 exact authenticated-executable SECURITY DEFINER signatures (60.4%); 80 remain"));
assert.ok(tranche24AuditGate.includes("Production DB2 remains **NO-GO**"));



const tranche25Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche25AcceptedReport = tranche25Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-25-2026-11-29.md");
const tranche25AuditGate = tranche25Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const tranche25Triage = JSON.parse(tranche25Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const tranche25UserDraft = tranche25Read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const tranche25Regression = tranche25Read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const tranche25UserRpcContract = tranche25Read("scripts/auth-migration/stage3-user-rpc-issuer-guards.contract.test.mjs");
const tranche25IndividualExamMigration = tranche25Read("supabase/migrations/20261021140005_organizer_exam_simulation_same_tables.sql");
const tranche25BaselineWorkflow = tranche25Read(".github/workflows/auth-schema-baseline.yml");

const tranche25Targets = [
  { signature: "claim_and_complete_daily_task(uuid)", sourceMd5: "f38e665b4004845e947d689a0e49b00c", definitionMd5: "583f28492cc8d0018b31d5517cde522e", searchPath: "search_path=public, private" },
  { signature: "claim_daily_checkin(date,integer)", sourceMd5: "2f2f5558786187e21706d71b4c1de079", definitionMd5: "f5530d91feb9aae91f6567573d3b8820", searchPath: "search_path=public, private" },
  { signature: "claim_daily_task(uuid)", sourceMd5: "107d6b6c6de213dc67b8088c0009f4e5", definitionMd5: "602b7d3f84fd02974d88628f033b2089", searchPath: "search_path=public, private" },
  { signature: "complete_daily_task(uuid)", sourceMd5: "b454b6b462bf4781b603a58a3c3449ec", definitionMd5: "1a42e1996744bc3460e01866c6aded34", searchPath: "search_path=public, private" },
  { signature: "get_daily_checkin_streak_rewards(date)", sourceMd5: "bf3c493974897d5ff79c67c76c9cb787", definitionMd5: "6a1dc0ea3f79943d4a70850e37131ff2", searchPath: 'search_path=""' },
  { signature: "choose_linear_exam_timeout(uuid,text)", sourceMd5: "9e040e324f07b5f8965d36cf293c2bab", definitionMd5: "2031c90c1dd9d074e59fbcd0e95c7df2", searchPath: 'search_path=""' },
];

const tranche25PreviousReports = [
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
].map((p) => tranche25Read(p));

function tranche25ExtractFunction(source, name) {
  const expression = new RegExp(
    "CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  );
  return source.match(expression)?.[0] ?? "";
}

assert.equal(tranche25Triage.functions.length, 202);
assert.equal(tranche25Targets.length, 6);

for (const target of tranche25Targets) {
  const entry = tranche25Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 25 signature missing from immutable triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5, "Production fingerprint differs from immutable triage: " + target.signature);
  assert.equal(entry.reviewStatus, "not_reviewed", "Tranche 25 signature was already triaged as reviewed: " + target.signature);
  assert.equal(entry.suggestedClassification, "better_auth_user");
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.searchPathConfig[0], target.searchPath);
  assert.equal(entry.execute.anon, false);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);

  assert.ok(tranche25AcceptedReport.includes(target.signature));
  assert.ok(tranche25AcceptedReport.includes(target.sourceMd5));
  assert.ok(tranche25AcceptedReport.includes(target.definitionMd5));

  const name = target.signature.slice(0, target.signature.indexOf("("));
  const definition = tranche25ExtractFunction(tranche25UserDraft, name);
  assert.ok(definition, "Stage 3 user-RPC issuer draft missing replacement: " + target.signature);
  const issuerGuard = definition.indexOf("private.current_user_is_better_auth()");
  assert.ok(issuerGuard >= 0, "Missing Better Auth issuer check: " + target.signature);
  const lower = definition.toLowerCase();
  const protectedOperations = [
    "from public.", "update public.", "insert into public.",
    "from private.", "perform private.", "public.resolve_daily_checkin_reward(",
  ].map((token) => lower.indexOf(token)).filter((pos) => pos >= 0);
  assert.ok(protectedOperations.length > 0, "No protected operation found: " + target.signature);
  assert.ok(issuerGuard < Math.min(...protectedOperations),
    "Issuer guard must precede protected operation: " + target.signature);

  for (const previousReport of tranche25PreviousReports) {
    assert.ok(!previousReport.includes(target.signature),
      "Duplicate manual acceptance from an earlier tranche: " + target.signature);
  }

  assert.ok(tranche25Regression.includes("'public." + target.signature + "'"),
    "Legacy issuer regression missing exact signature: " + target.signature);
  assert.ok(tranche25Regression.includes("public." + name),
    "Better Auth issuer regression call missing: " + target.signature);
}

const tranche25ClaimAndComplete = tranche25ExtractFunction(tranche25UserDraft, "claim_and_complete_daily_task");
assert.match(tranche25ClaimAndComplete, /u uuid;/i);
assert.ok(
  tranche25ClaimAndComplete.indexOf("private.current_user_is_better_auth()") <
    tranche25ClaimAndComplete.indexOf("u := auth.uid()"),
  "claim_and_complete_daily_task must resolve caller identity only after the Better Auth issuer guard",
);
assert.match(tranche25ClaimAndComplete, /private\.is_daily_task_eligible\(u, p_task_id, v_claim_date\)/i);
assert.match(tranche25ClaimAndComplete, /WHERE task_id = p_task_id\s+AND user_id = u\s+AND claim_date = v_claim_date/i);
assert.match(tranche25ClaimAndComplete, /INSERT INTO public\.daily_task_claims\(task_id, user_id, claim_date, status\)\s+VALUES \(p_task_id, u,/i);
assert.match(tranche25ClaimAndComplete, /VALUES \(u, 'DAILY_TASK_COMPLETED'/i);

const tranche25Checkin = tranche25ExtractFunction(tranche25UserDraft, "claim_daily_checkin");
assert.match(tranche25Checkin, /u uuid;/i);
assert.ok(
  tranche25Checkin.indexOf("private.current_user_is_better_auth()") <
    tranche25Checkin.indexOf("u := auth.uid()"),
  "claim_daily_checkin must resolve caller identity only after the Better Auth issuer guard",
);
assert.match(tranche25Checkin, /p_date IS DISTINCT FROM v_today/i);
assert.match(tranche25Checkin, /WHERE user_id = u AND checkin_date = p_date/i);
assert.match(tranche25Checkin, /VALUES \(\s*u,\s*p_date,/i);
assert.match(tranche25Checkin, /VALUES \(u, 'DAILY_CHECKIN'/i);

const tranche25ClaimTask = tranche25ExtractFunction(tranche25UserDraft, "claim_daily_task");
assert.match(tranche25ClaimTask, /u uuid;/i);
assert.ok(
  tranche25ClaimTask.indexOf("private.current_user_is_better_auth()") <
    tranche25ClaimTask.indexOf("u := auth.uid()"),
  "claim_daily_task must resolve caller identity only after the Better Auth issuer guard",
);
assert.match(tranche25ClaimTask, /private\.is_daily_task_eligible\(u, p_task_id, v_claim_date\)/i);
assert.match(tranche25ClaimTask, /WHERE task_id = p_task_id AND user_id = u/i);
assert.match(tranche25ClaimTask, /VALUES \(p_task_id, u, v_claim_date, 'CLAIMED'\)/i);

const tranche25CompleteTask = tranche25ExtractFunction(tranche25UserDraft, "complete_daily_task");
assert.match(tranche25CompleteTask, /u uuid;/i);
assert.ok(
  tranche25CompleteTask.indexOf("private.current_user_is_better_auth()") <
    tranche25CompleteTask.indexOf("u := auth.uid()"),
  "complete_daily_task must resolve caller identity only after the Better Auth issuer guard",
);
assert.match(tranche25CompleteTask, /WHERE task_id = p_task_id\s+AND user_id = u\s+AND claim_date = v_claim_date\s+FOR UPDATE/i);
assert.match(tranche25CompleteTask, /VALUES \(u, 'DAILY_TASK_COMPLETED'/i);
assert.match(tranche25CompleteTask, /already', true/i);

const tranche25CheckinRewards = tranche25ExtractFunction(tranche25UserDraft, "get_daily_checkin_streak_rewards");
assert.ok(tranche25CheckinRewards.indexOf("private.current_user_is_better_auth()") <
  tranche25CheckinRewards.indexOf("public.resolve_daily_checkin_reward("));
assert.match(tranche25CheckinRewards, /auth\.uid\(\) IS NULL/i);
assert.match(tranche25CheckinRewards, /p_date IS DISTINCT FROM v_today/i);

const tranche25ChooseTimeout = tranche25ExtractFunction(tranche25UserDraft, "choose_linear_exam_timeout");
assert.ok(tranche25ChooseTimeout.indexOf("private.current_user_is_better_auth()") <
  tranche25ChooseTimeout.indexOf("private.assert_individual_linear_exam_access(p_attempt_id)"));
assert.match(tranche25ChooseTimeout, /private\.resolve_linear_exam_timeouts\(p_attempt_id/);
assert.match(tranche25ChooseTimeout, /FROM public\.attempts WHERE id = p_attempt_id FOR UPDATE/i);
assert.match(tranche25IndividualExamMigration, /create or replace function private\.assert_individual_linear_exam_access\(p_attempt_id uuid\)/i);
assert.match(tranche25IndividualExamMigration, /preview_owner_id is distinct from v_uid/i);
assert.match(tranche25IndividualExamMigration, /participant_id is distinct from v_uid/i);

for (const marker of [
  "STAGE3_LEGACY_USER_RPC_NOT_DENIED",
  "STAGE3_BETTER_AUTH_USER_RPC_REJECTED",
  "v_count <> 68",
  "ROLLBACK;",
]) assert.ok(tranche25Regression.includes(marker), "Missing existing 68-RPC issuer acceptance marker: " + marker);

assert.match(tranche25UserRpcContract, /functions\.length,\s*68/);
assert.ok(tranche25BaselineWorkflow.includes("Apply Stage 3 SECURITY DEFINER issuer guards to disposable restore only"));
assert.ok(tranche25BaselineWorkflow.includes("Apply remaining Better Auth user-bound SECURITY DEFINER RPC guards to disposable restore only"));
assert.ok(tranche25BaselineWorkflow.includes("Run Stage 3 trusted-issuer RLS acceptance on disposable restore"));

for (const marker of [
  "128/202 exact signatures; 74 remain (63.4%)",
  "46188696132",
  "267f56d16c67c5935bf37a1fdf24c87c5848c385",
  "78/78 steps",
  "steps 41–43",
  "step 48",
  "Production DB2 remains **NO-GO**",
]) assert.ok(tranche25AcceptedReport.includes(marker));
assert.ok(tranche25AuditGate.includes("128/202 exact authenticated-executable SECURITY DEFINER signatures (63.4%); 74 remain"));
assert.ok(tranche25AuditGate.includes("Production DB2 remains **NO-GO**"));



const tranche26Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche26Triage = JSON.parse(tranche26Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const tranche26AclDraft = tranche26Read("docs/security/AUTH-STAGE-7-DAILY-REWARD-HELPER-ACL-DRAFT.sql");
const tranche26AclRegression = tranche26Read("scripts/auth-migration/stage7-daily-reward-helper-acl.regression.sql");
const tranche26IssuerRegression = tranche26Read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const tranche26BaselineWorkflow = tranche26Read(".github/workflows/auth-schema-baseline.yml");
const tranche26PreviousReport = tranche26Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-25-2026-11-29.md");
const tranche26Entry = tranche26Triage.functions.find((fn) =>
  fn.signature === "resolve_daily_checkin_reward(date,integer)"
);
assert.ok(tranche26Entry, "Internal daily reward helper must exist in immutable triage.");
assert.equal(tranche26Entry.sourceMd5, "e590061cb9b4e2e76a4727707296d752");
assert.equal(tranche26Entry.owner, "postgres");
assert.deepEqual(tranche26Entry.searchPathConfig, ["search_path=public, private"]);
assert.equal(tranche26Entry.execute.anon, false);
assert.equal(tranche26Entry.execute.authenticated, true);
assert.equal(tranche26Entry.execute.serviceRole, true);
assert.ok(tranche26PreviousReport.includes("It remains unreviewed pending a dedicated caller/role-classification and disposable ACL test"));
assert.ok(tranche26PreviousReport.includes("caller/role-classification"));

for (const marker of [
  "e590061cb9b4e2e76a4727707296d752",
  "686248cc5c5567eae783e88966a7136d",
  "REVOKE ALL PRIVILEGES ON FUNCTION public.resolve_daily_checkin_reward(date,integer) FROM PUBLIC, anon, authenticated, service_role",
  "GRANT EXECUTE ON FUNCTION public.resolve_daily_checkin_reward(date,integer) TO service_role",
  "REVOKE EXECUTE ON FUNCTION public.resolve_daily_checkin_reward(date,integer) FROM authenticated",
  "STAGE7_DAILY_REWARD_HELPER_POSTPATCH_ACL_FAILED",
  "STAGE7_DAILY_REWARD_HELPER_FUNCTION_METADATA_CHANGED",
  "v_acl_entries IS DISTINCT FROM 2",
]) assert.ok(tranche26AclDraft.includes(marker), "Missing fail-closed helper ACL reconstruction assertion: " + marker);
assert.doesNotMatch(tranche26AclDraft, /GRANT EXECUTE[^;]* TO (?:PUBLIC|anon|authenticated)\b/i);
assert.doesNotMatch(tranche26AclDraft, /ALTER FUNCTION/i);
assert.doesNotMatch(tranche26AclDraft, /CREATE OR REPLACE FUNCTION/i);
assert.match(tranche26AclDraft, /v_source_md5 IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'/);
assert.match(tranche26AclDraft, /v_definition_md5 IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'/);

for (const marker of [
  "STAGE7_DAILY_REWARD_HELPER_AUTHENTICATED_EXECUTE_STILL_GRANTED",
  "STAGE7_DAILY_REWARD_HELPER_AUTHENTICATED_DIRECT_CALL_ALLOWED",
  "STAGE7_DAILY_REWARD_HELPER_SERVICE_ROLE_EXECUTE_MISSING",
  "STAGE7_DAILY_REWARD_HELPER_SERVICE_ROLE_CALL_FAILED",
  "SET LOCAL ROLE authenticated",
  "SET LOCAL ROLE service_role",
  "ROLLBACK;",
]) assert.ok(tranche26AclRegression.includes(marker), "Missing helper ACL regression: " + marker);

assert.match(tranche26IssuerRegression,
  /v_result := public\.get_daily_checkin_streak_rewards\([\s\S]*?jsonb_array_length\(v_result\) <> 7[\s\S]*?STAGE7_DAILY_REWARD_HELPER_WRAPPER_CALL_FAILED/);
assert.ok(tranche26BaselineWorkflow.includes("Apply Stage 7 daily reward helper ACL hardening to disposable restore only"));
assert.ok(tranche26BaselineWorkflow.includes("Verify Stage 7 daily reward helper ACL boundary on disposable restore only"));
assert.ok(tranche26BaselineWorkflow.includes("stage7-daily-reward-helper-acl.sql"));
assert.ok(tranche26BaselineWorkflow.includes("stage7-daily-reward-helper-acl.regression.sql"));

const tranche27Read = (relativePath) => readFileSync(path.join(here, "../../", relativePath), "utf8");
const tranche27Triage = JSON.parse(tranche27Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"));
const tranche27Report21 = tranche27Read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-21-2026-11-28.md");
const tranche27MigrationPrimary = tranche27Read("supabase/migrations/20261021121831_linear_server_authoritative_exam_phase1.sql");
const tranche27MigrationSkip = tranche27Read("supabase/migrations/20261021164256_linear_exam_skip_and_speed_bonus.sql");
const tranche27ParentSessionMigration = tranche27Read("supabase/migrations/20261123010000_stage7_harden_collective_portal_parent_sessions.sql");
const tranche27InvalidTokenRegression = tranche27Read("scripts/auth-migration/stage7-collective-portal-token-regression.sql");
const tranche27ValidTokenRegression = tranche27Read("scripts/auth-migration/stage7-collective-portal-valid-token-regression.sql");
const tranche27ParentBoundaryContract = tranche27Read("scripts/auth-migration/stage7-collective-portal-parent-session-boundary.contract.test.mjs");
const tranche27PortalContract = tranche27Read("scripts/auth-migration/stage7-collective-portal-token.contract.test.mjs");
const tranche27ValidPortalContract = tranche27Read("scripts/auth-migration/stage7-collective-portal-valid-token.contract.test.mjs");
const tranche27BaselineWorkflow = tranche27Read(".github/workflows/auth-schema-baseline.yml");

const tranche27Targets = [
  { signature: "answer_collective_linear_exam_question(uuid,text,uuid,jsonb,boolean)", sourceMd5: "127d65f07194685cc631e2a934a762b1", definitionMd5: "43d3b67295d64a1eb02c765a2d891484" },
  { signature: "choose_collective_linear_exam_timeout(uuid,text,text)", sourceMd5: "f0fbd6c869fdef4264dcacf4647de9c1", definitionMd5: "d4a7bf44ea58ec008c1e684f1d823b78" },
  { signature: "save_collective_linear_exam_draft(uuid,text,uuid,jsonb)", sourceMd5: "c00ff9db0800c4ebad0197ce8f49f90a", definitionMd5: "754e055e5ca0f37ba32b215a74576903" },
  { signature: "skip_collective_linear_exam_question(uuid,text)", sourceMd5: "9db307e948270835d17b305d5609d6d4", definitionMd5: "7d13018b775dc37a2b93ccd5d862f6c6" },
  { signature: "start_collective_linear_exam_attempt(uuid,text)", sourceMd5: "e0cb760153c8d32cfc3a4dd7a094bf3f", definitionMd5: "f01300e4165bf8147046559fc90df8b4" },
  { signature: "resolve_collective_linear_exam_timeout(uuid,text)", sourceMd5: "5bd3a26adec70278ed45b14f0c0cc00f", definitionMd5: "78a8aa95d3e42f405c4af2b26071bf43" },
];

assert.equal(tranche27Triage.functions.length, 202);
for (const target of tranche27Targets) {
  const entry = tranche27Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 27 signature missing from immutable Production triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5);
  assert.equal(entry.suggestedClassification, "participant_portal_token");
  assert.equal(entry.owner, "postgres");
  assert.deepEqual(entry.searchPathConfig, ['search_path=""']);
  assert.equal(entry.execute.anon, true);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);
  assert.ok(!tranche27Report21.includes(target.signature),
    "Tranche 27 signature must not duplicate the eight accepted Tranche 21 functions: " + target.signature);
}

const tranche27Migration = tranche27MigrationPrimary + "\n" + tranche27MigrationSkip;
function tranche27ExtractFunction(source, name) {
  const re = new RegExp(
    "create\\s+or\\s+replace\\s+function\\s+public\\." + name + "\\s*\\([\\s\\S]*?\\$\\$;",
    "i",
  );
  return source.match(re)?.[0] ?? "";
}
for (const target of tranche27Targets) {
  const name = target.signature.slice(0, target.signature.indexOf("("));
  const definition = tranche27ExtractFunction(tranche27Migration, name);
  assert.ok(definition, "Missing historical Production definition in source migration: " + target.signature);
  assert.match(definition, /SECURITY DEFINER/i);
  assert.match(definition, /SET search_path = ''/i);
  if (name === "start_collective_linear_exam_attempt") {
    assert.match(definition, /private\.collective_session_participant\(p_access_token\)/);
  } else {
    assert.match(definition, /private\.assert_collective_linear_exam_access\(p_attempt_id,?\s*p_access_token\)/i);
  }
}

const tranche27AssertCollectiveAccess = tranche27MigrationSkip.includes("private.assert_collective_linear_exam_access")
  ? tranche27MigrationSkip
  : tranche27MigrationPrimary;
assert.match(tranche27Migration, /create or replace function private\.assert_collective_linear_exam_access\(p_attempt_id uuid, p_access_token text\)/i);
assert.match(tranche27Migration, /where a\.id = p_attempt_id and a\.collective_participant_id = v_cp/i);
assert.match(tranche27ParentSessionMigration, /JOIN public\.collective_portal_sessions AS ps/);
assert.match(tranche27ParentSessionMigration, /JOIN public\.collective_portal_identities AS pi/);
assert.match(tranche27ParentSessionMigration, /JOIN public\.collective_portal_credentials AS pc/);
assert.match(tranche27ParentSessionMigration, /ps\.revoked_at IS NULL/);
assert.match(tranche27ParentSessionMigration, /ps\.expires_at>pg_catalog\.now\(\)/);
assert.match(tranche27ParentSessionMigration, /pc\.password_version=ps\.credential_version/);
assert.match(tranche27ParentSessionMigration, /cp\.collective_participant_id|cp\.id=s\.collective_participant_id/);

for (const marker of [
  "public.answer_collective_linear_exam_question(uuid,text,uuid,jsonb,boolean)",
  "public.choose_collective_linear_exam_timeout(uuid,text,text)",
  "public.save_collective_linear_exam_draft(uuid,text,uuid,jsonb)",
  "public.skip_collective_linear_exam_question(uuid,text)",
  "public.start_collective_linear_exam_attempt(uuid,text)",
  "public.resolve_collective_linear_exam_timeout(uuid,text)",
]) {
  assert.ok(tranche27InvalidTokenRegression.includes(marker),
    "Invalid-token regression missing exact participant RPC: " + marker);
}
for (const marker of [
  "STAGE7_PORTAL_INVALID_TOKEN_START_EXAM_NOT_DENIED",
  "STAGE7_PORTAL_INVALID_TOKEN_ANSWER_NOT_DENIED",
  "STAGE7_PORTAL_INVALID_TOKEN_CHOOSE_TIMEOUT_NOT_DENIED",
  "STAGE7_PORTAL_INVALID_TOKEN_RESOLVE_TIMEOUT_NOT_DENIED",
  "STAGE7_PORTAL_INVALID_TOKEN_SAVE_DRAFT_NOT_DENIED",
  "STAGE7_PORTAL_INVALID_TOKEN_SKIP_QUESTION_NOT_DENIED",
]) assert.ok(tranche27InvalidTokenRegression.includes(marker));

for (const marker of [
  "STAGE7_VALID_ACCESS_TOKEN_COULD_NOT_START_LINEAR_EXAM",
  "STAGE7_VALID_ACCESS_TOKEN_DRAFT_AUTOSAVE_FAILED",
  "STAGE7_VALID_ACCESS_TOKEN_LINEAR_ANSWER_ADVANCE_FAILED",
  "STAGE7_VALID_ACCESS_TOKEN_LINEAR_SKIP_COMPLETION_FAILED",
  "STAGE7_VALID_ACCESS_TOKEN_COULD_NOT_RESOLVE_ACTIVE_TIMEOUT",
  "STAGE7_CROSS_PARTICIPANT_DRAFT_WRITE",
  "STAGE7_CROSS_PARTICIPANT_ANSWER_WRITE",
  "STAGE7_CROSS_PARTICIPANT_SKIP_WRITE",
  "STAGE7_CROSS_PARTICIPANT_CHOOSE_TIMEOUT",
  "STAGE7_CROSS_PARTICIPANT_RESOLVE_TIMEOUT",
  "STAGE7_OTHER_TOKEN_SKIP_FOREIGN_ATTEMPT",
  "STAGE7_OTHER_TOKEN_CHOOSE_TIMEOUT_FOREIGN_ATTEMPT",
  "STAGE7_OTHER_TOKEN_RESOLVE_TIMEOUT_FOREIGN_ATTEMPT",
  "ROLLBACK;",
]) assert.ok(tranche27ValidTokenRegression.includes(marker));

assert.match(tranche27ParentBoundaryContract, /collective_portal_sessions/);
assert.match(tranche27ParentBoundaryContract, /credential_version/);
assert.match(tranche27ParentBoundaryContract, /parent.*revoke/i);
assert.match(tranche27PortalContract, /expected.length, 14/);
assert.match(tranche27PortalContract, /ROLLBACK;/);
assert.match(tranche27ValidPortalContract, /valid participant portal token contract passed/);

for (const marker of [
  "Test Stage 7 collective portal token boundary contract",
  "Test Stage 7 valid collective portal token contract",
  "Test Stage 7 collective portal parent-session boundary contract",
  "Verify all 14 collective portal RPCs reject invalid anon tokens on disposable restore",
  "Verify valid collective portal password, listing, opening and revocation on disposable restore only",
]) assert.ok(tranche27BaselineWorkflow.includes(marker));

const displayNamePreflightStart = draft.indexOf(
  "DO $stage7_can_change_display_name_fingerprint_preflight$",
);
const displayNamePreflightEnd = draft.indexOf(
  "$stage7_can_change_display_name_fingerprint_preflight$;",
  displayNamePreflightStart,
);
const displayNamePreflight = displayNamePreflightStart >= 0 && displayNamePreflightEnd > displayNamePreflightStart
  ? draft.slice(displayNamePreflightStart, displayNamePreflightEnd)
  : "";
assert.ok(displayNamePreflight, "missing can_change_display_name Production fingerprint preflight");
for (const aclEntry of [
  "authenticated=EXECUTE/postgres",
  "postgres=EXECUTE/postgres",
  "service_role=EXECUTE/postgres",
]) {
  assert.ok(displayNamePreflight.includes(aclEntry),
    "aclexplode privilege names must use EXECUTE in the pinned ACL: " + aclEntry);
}
for (const compactAclEntry of [
  "authenticated=X/postgres",
  "postgres=X/postgres",
  "service_role=X/postgres",
]) {
  assert.ok(!displayNamePreflight.includes(compactAclEntry),
    "aclexplode returns EXECUTE, not the compact pg_proc ACL letter X");
}


const tranche42Triage = JSON.parse(readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"),
  "utf8",
));
const tranche42Targets = [
  {
    signature: "prepare_collective_certificate(uuid)",
    sourceMd5: "11f192433b9b4b2564b7c2f45af3cbad",
    definitionMd5: "4f5cf926f1e2e45a75348b2764dd62ce",
    returns: "collective_certificates",
    language: "plpgsql",
    config: ['search_path=public, private, pg_catalog'],
  },
  {
    signature: "quote_collective_registration(uuid,uuid[],text)",
    sourceMd5: "addbcaaaffa11ad330d5ba09645704f7",
    definitionMd5: "e778723970c2e96c50fafebd1a666f50",
    returns: "jsonb",
    language: "plpgsql",
    config: ['search_path=""'],
  },
  {
    signature: "save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)",
    sourceMd5: "f6d0123a8e48e8e48bdcecdcccbd6660",
    definitionMd5: "83aa3589737ad9df382ad8c313c24806",
    returns: "competitions",
    language: "plpgsql",
    config: ["search_path=public, private"],
  },
  {
    signature: "set_profile_verification(uuid,text)",
    sourceMd5: "156b7bb7b991d0977c7e35352b3c6a37",
    definitionMd5: "4c356d30f34f4259e8a7c872e24a0744",
    returns: "profiles",
    language: "plpgsql",
    config: ["search_path=public, private"],
  },
];
const tranche42Definitions = new Map();
for (const target of tranche42Targets) {
  const entry = tranche42Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 42 signature missing from immutable Production triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5,
    "Tranche 42 Production source fingerprint drift: " + target.signature);
  assert.ok(draft.includes(target.sourceMd5),
    "Tranche 42 exact Production source hash missing from disposable preflight: " + target.signature);
  assert.ok(draft.includes(target.definitionMd5),
    "Tranche 42 exact Production definition hash missing from disposable preflight: " + target.signature);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.returns, target.returns);
  assert.equal(entry.language, target.language);
  assert.deepEqual(entry.searchPathConfig, target.config);
  assert.deepEqual(entry.acl, [
    "postgres=X/postgres",
    "authenticated=X/postgres",
    "service_role=X/postgres",
  ]);
  assert.equal(entry.execute.anon, false);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);

  const name = target.signature.slice(0, target.signature.indexOf("("));
  const definition = draft.match(new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + name + "\\([\\s\\S]*?\\$function\\$;",
    "i",
  ))?.[0] ?? "";
  assert.ok(definition, "Stage 3 SECURITY DEFINER draft missing Tranche 42 replacement: " + target.signature);
  assert.match(definition, /private\.current_user_is_better_auth\(\)/,
    "Tranche 42 replacement missing Better Auth issuer check: " + target.signature);
  const beginIndex = definition.search(/\bBEGIN\b/i);
  assert.ok(beginIndex >= 0, "Tranche 42 replacement missing executable block: " + target.signature);
  const declaration = definition.slice(0, beginIndex);
  assert.doesNotMatch(declaration, /auth\.uid\s*\(/i,
    "Tranche 42 must not resolve auth.uid() in DECLARE: " + target.signature);
  const issuerIndex = definition.indexOf("private.current_user_is_better_auth()");
  const uidIndex = definition.toLowerCase().indexOf("auth.uid()");
  assert.ok(issuerIndex >= 0 && uidIndex > issuerIndex,
    "Tranche 42 issuer guard must precede identity resolution: " + target.signature);
  assert.ok(regression.includes(target.signature.slice(0, target.signature.indexOf("("))),
    "Tranche 42 runtime regression must call the exact RPC name: " + target.signature);
  tranche42Definitions.set(name, definition);
}

const tranche42Quote = tranche42Definitions.get("quote_collective_registration");
assert.match(tranche42Quote, /v_uid uuid;/i);
assert.match(tranche42Quote, /private\.current_user_is_better_auth\(\)[\s\S]*?v_uid := auth\.uid\(\)/i);
const tranche42Save = tranche42Definitions.get("save_organizer_competition");
assert.match(tranche42Save, /v_uid uuid;/i);
assert.match(tranche42Save, /private\.current_user_is_better_auth\(\)[\s\S]*?v_uid := auth\.uid\(\)/i);
const tranche42Profile = tranche42Definitions.get("set_profile_verification");
assert.match(tranche42Profile, /private\.current_user_is_better_auth\(\)[\s\S]*?auth\.uid\(\)[\s\S]*?private\.current_user_is_admin\(\)/i);
const tranche42Prepare = tranche42Definitions.get("prepare_collective_certificate");
assert.match(tranche42Prepare, /private\.current_user_is_better_auth\(\)[\s\S]*?SELECT \* INTO cp/i);

for (const marker of [
  "STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:prepare_collective_certificate",
  "STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:quote_collective_registration",
  "STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:save_organizer_competition",
  "STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:set_profile_verification",
  "STAGE7_TRANCHE42_BETTER_AUTH_ADMIN_PROFILE_UPDATE_FAILED",
]) {
  assert.ok(regression.includes(marker), "Tranche 42 rollback regression missing marker: " + marker);
}
const tranche42Workflow = readFileSync(
  path.join(here, "../../.github/workflows/auth-schema-baseline.yml"),
  "utf8",
);
assert.ok(tranche42Workflow.includes("Apply Stage 3 SECURITY DEFINER issuer guards to disposable restore only"));
assert.ok(tranche42Workflow.includes("Run Stage 3 trusted-issuer RLS acceptance on disposable restore"));
assert.ok(tranche42Workflow.includes("stage3-issuer-guard-regression.sql"));
assert.ok(draft.includes("$stage7_tranche42_production_preflight$"));

const tranche42Preflight = draft.match(
  /DO \$stage7_tranche42_production_preflight\$[\s\S]*?\$stage7_tranche42_production_preflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche42Preflight, "missing Tranche 42 exact Production preflight");
for (const marker of [
  "v_acl_entries <> 3 + v_acl_public_entries + v_acl_anon_entries",
  "v_acl_public_entries NOT IN (0,1)",
  "v_acl_anon_entries NOT IN (0,1)",
  "v_acl_postgres_entries <> 1",
  "v_acl_authenticated_entries <> 1",
  "v_acl_service_role_entries <> 1",
  "STAGE7_TRANCHE42_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(tranche42Preflight.includes(marker),
  "Tranche 42 preflight must fail closed on unexpected ACLs: " + marker);
for (const signature of [
  "prepare_collective_certificate(uuid)",
  "quote_collective_registration(uuid,uuid[],text)",
  "save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)",
  "set_profile_verification(uuid,text)",
]) {
  assert.ok(draft.includes("REVOKE ALL PRIVILEGES ON FUNCTION public." + signature + " FROM PUBLIC;"),
    "missing disposable PUBLIC restore-ACL cleanup: " + signature);
  assert.ok(draft.includes("REVOKE ALL PRIVILEGES ON FUNCTION public." + signature + " FROM anon;"),
    "missing disposable anon restore-ACL cleanup: " + signature);
}
const tranche42Postflight = draft.match(
  /DO \$stage7_tranche42_postflight\$[\s\S]*?\$stage7_tranche42_postflight\$;/i,
)?.[0] ?? "";
assert.ok(tranche42Postflight, "missing Tranche 42 exact ACL postflight");
assert.ok(tranche42Postflight.includes(
  "authenticated=EXECUTE/postgres,postgres=EXECUTE/postgres,service_role=EXECUTE/postgres",
), "postflight must restore exactly the three Production grantees");
assert.ok(!tranche42Postflight.includes("anon=EXECUTE") && !tranche42Postflight.includes("PUBLIC=EXECUTE"),
  "postflight must reject both restore-only principals");

assert.match(draft, /md5\(pg_catalog\.pg_get_functiondef\(p\.oid\)\)/);
assert.ok(draft.includes("$stage7_tranche42_postflight$"));

const tranche43Triage = JSON.parse(readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"),
  "utf8",
));
const tranche43Targets = [
  {
    signature: "bump_rpc_backend_runtime(text)",
    sourceMd5: "dc48773e7a9d27a98e17b57cc09d4865",
    classification: "admin_organizer",
    searchPath: ["search_path=public, private"],
    anon: false,
  },
  {
    signature: "get_collective_certificate_price()",
    sourceMd5: "825fd2e359c6f67aa9f0e909a9c8a2a7",
    classification: "public_read",
    searchPath: ["search_path=public"],
    anon: false,
  },
  {
    signature: "list_organizer_payment_field_settings()",
    sourceMd5: "d3e75a17a11116217f2dfc654be25128",
    classification: "admin_organizer",
    searchPath: ["search_path=public, private"],
    anon: false,
  },
  {
    signature: "list_organizer_payment_methods()",
    sourceMd5: "92833e057f06a59d1fa3570c567ca5ff",
    classification: "admin_organizer",
    searchPath: ["search_path=public, private"],
    anon: false,
  },
  {
    signature: "get_certificate_verification(text)",
    sourceMd5: "84c0d4d474efa4077b1cdebd7f8503fb",
    classification: "public_read",
    searchPath: ["search_path=public, private"],
    anon: true,
  },
  {
    signature: "sync_competition_registration_status(uuid)",
    sourceMd5: "75cff1a0e5dc243fa6442d58ea153d35",
    classification: "public_state_sync",
    searchPath: ['search_path=""'],
    anon: true,
  },
  {
    signature: "verify_collective_participant_access(text,text)",
    sourceMd5: "1b6a510072eb6e036fc97e2c359ff6e9",
    classification: "deprecated_unused",
    searchPath: ["search_path=public, private"],
    anon: true,
  },
];
assert.equal(tranche43Triage.functions.length, 202);
for (const target of tranche43Targets) {
  const entry = tranche43Triage.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "Tranche 43 signature missing from immutable Production triage: " + target.signature);
  assert.equal(entry.sourceMd5, target.sourceMd5,
    "Tranche 43 Production source fingerprint drift: " + target.signature);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.suggestedClassification, target.classification);
  assert.deepEqual(entry.searchPathConfig, target.searchPath);
  assert.equal(entry.execute.anon, target.anon);
  assert.equal(entry.execute.authenticated, true);
  assert.equal(entry.execute.serviceRole, true);
  assert.ok(entry.acl.includes("postgres=X/postgres"));
}
const tranche43Bump = tranche43Triage.functions.find((fn) =>
  fn.signature === "bump_rpc_backend_runtime(text)"
);
assert.match(tranche43Bump.sourceExcerpt, /private\.current_user_is_admin\(\)/);
const tranche43Price = tranche43Triage.functions.find((fn) =>
  fn.signature === "get_collective_certificate_price()"
);
assert.match(tranche43Price.sourceExcerpt, /platform_settings/);
assert.match(tranche43Price.sourceExcerpt, /collective_certificate_price/);
const tranche43PaymentFields = tranche43Triage.functions.find((fn) =>
  fn.signature === "list_organizer_payment_field_settings()"
);
assert.match(tranche43PaymentFields.sourceExcerpt, /is_enabled = true or private\.current_user_is_admin\(\)/i);
const tranche43PaymentMethods = tranche43Triage.functions.find((fn) =>
  fn.signature === "list_organizer_payment_methods()"
);
assert.match(tranche43PaymentMethods.sourceExcerpt, /is_active = true or private\.current_user_is_admin\(\)/i);

const tranche43CertificateRetirement = readFileSync(
  path.join(here, "../../supabase/migrations/20261123030000_stage7_revoke_legacy_certificate_verification_rpc.sql"),
  "utf8",
);
const tranche43CertificateContract = readFileSync(
  path.join(here, "./stage7-public-certificate-verification-rpc.contract.test.mjs"),
  "utf8",
);
assert.match(tranche43CertificateRetirement, /84c0d4d474efa4077b1cdebd7f8503fb/);
assert.match(tranche43CertificateRetirement,
  /REVOKE EXECUTE ON FUNCTION public\.get_certificate_verification\(text\)\s+FROM PUBLIC, anon, authenticated/i);
assert.match(tranche43CertificateContract, /certificate_verifications_public/);
assert.match(tranche43CertificateContract, /no in-repository frontend\/Edge Function callers should remain/);

const tranche43LegacyCollective = tranche43Triage.functions.find((fn) =>
  fn.signature === "verify_collective_participant_access(text,text)"
);
assert.match(tranche43LegacyCollective.sourceExcerpt, /LEGACY_FLOW_DISABLED/);
assert.equal(tranche43LegacyCollective.suggestedClassification, "deprecated_unused");

assert.match(regression,
  /public\.sync_competition_registration_status\('11111111-1111-4111-8111-111111111111'::uuid\)[\s\S]*?STAGE3_ANON_PUBLIC_COMPETITION_STATUS_SYNC_FAILED/);
assert.match(regression,
  /public\.sync_competition_registration_status\('22222222-2222-4222-8222-222222222222'::uuid\)[\s\S]*?STAGE3_ANON_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED/);




const tranche44Triage = JSON.parse(readFileSync(
  path.join(here, "../../docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json"),
  "utf8",
));
const tranche44OrganizerEntry = tranche44Triage.functions.find(
  (fn) => fn.signature === "create_organizer(text,text)",
);
assert.ok(tranche44OrganizerEntry, "create_organizer signature missing from immutable Production triage");
assert.equal(tranche44OrganizerEntry.sourceMd5, "c9a87e60225fb902882bbc19db568eda");
assert.equal(tranche44OrganizerEntry.owner, "postgres");
assert.equal(tranche44OrganizerEntry.suggestedClassification, "admin_organizer");
assert.deepEqual(tranche44OrganizerEntry.searchPathConfig, ["search_path=public, private"]);
assert.equal(tranche44OrganizerEntry.execute.anon, false);
assert.equal(tranche44OrganizerEntry.execute.authenticated, true);
assert.equal(tranche44OrganizerEntry.execute.serviceRole, true);
assert.ok(tranche44OrganizerEntry.acl.includes("authenticated=X/postgres"));
assert.ok(tranche44OrganizerEntry.acl.includes("service_role=X/postgres"));

const tranche44OrganizerStart = draft.indexOf("CREATE OR REPLACE FUNCTION public.create_organizer(");
const tranche44OrganizerEnd = draft.indexOf("$function$;", tranche44OrganizerStart);
assert.ok(tranche44OrganizerStart >= 0 && tranche44OrganizerEnd > tranche44OrganizerStart,
  "missing Better Auth create_organizer replacement");
const tranche44OrganizerDefinition = draft.slice(
  tranche44OrganizerStart,
  tranche44OrganizerEnd + "$function$;".length,
);
const tranche44OrganizerBegin = tranche44OrganizerDefinition.toLowerCase().indexOf("begin");
assert.ok(tranche44OrganizerBegin > 0, "create_organizer executable body missing");
const tranche44OrganizerDeclaration = tranche44OrganizerDefinition.slice(0,tranche44OrganizerBegin);
assert.equal(tranche44OrganizerDeclaration.toLowerCase().includes("auth.uid()"), false,
  "create_organizer must not resolve caller UID during DECLARE");
const tranche44OrganizerIssuer = tranche44OrganizerDefinition.toLowerCase().indexOf("private.current_user_is_better_auth()");
const tranche44OrganizerUid = tranche44OrganizerDefinition.toLowerCase().indexOf("v_uid := auth.uid()");
assert.ok(tranche44OrganizerIssuer > 0 && tranche44OrganizerUid > tranche44OrganizerIssuer,
  "create_organizer must validate the Better Auth issuer before resolving the caller UUID");
for (const marker of [
  "private.current_user_has_role('organizer_member'::public.app_role)",
  "FROM private.app_users AS au",
  "v_user.identity_origin IS DISTINCT FROM 'better_auth'",
  "v_user.email_verified_at IS NULL",
  "v_user.phone_verification_provider IS DISTINCT FROM 'telegram'",
  "v_user.phone_verification_subject !~ '^[0-9]{1,32}$'",
  "v_user.verified_phone_identity_hash !~ '^[a-f0-9]{64}$'",
  "private.organizer_free_identity_claims",
  "extensions.crypt(v_code, extensions.gen_salt('bf', 10))",
]) assert.ok(tranche44OrganizerDefinition.includes(marker),
  "create_organizer missing Better Auth identity/verification check: " + marker);
assert.equal(tranche44OrganizerDefinition.toLowerCase().includes("from auth.users"), false);
assert.equal(tranche44OrganizerDefinition.toLowerCase().includes("v_user auth.users"), false);
assert.ok(tranche44OrganizerDefinition.includes("RETURN QUERY"));
assert.ok(
  tranche44OrganizerDefinition.includes("INSERT INTO public.organizers AS inserted_organizer") &&
  tranche44OrganizerDefinition.includes("RETURNING inserted_organizer.id INTO v_id"),
  "create_organizer must return its inserted organizer via the explicit target alias",
);

// The rollback-only runtime SQL must contain a complete, anchored access-code
// shape check; an unterminated regex literal makes PostgreSQL fail to parse the DO block.
assert.ok(
  regression.includes("v_access_code !~ '^[a-f0-9]{10}


const tranche44IdentityRootDraft = readFileSync(path.join(here, "../../docs/security/AUTH-STAGE-3-IDENTITY-ROOT-DRAFT.sql"), "utf8");
const tranche44OrganizerPreflightStart = draft.indexOf("DO $stage7_tranche44_create_organizer_post_identity_preflight$");
const tranche44OrganizerPreflightEnd = draft.indexOf(
  "$stage7_tranche44_create_organizer_post_identity_preflight$;",
  tranche44OrganizerPreflightStart,
);
assert.ok(tranche44OrganizerPreflightStart >= 0 && tranche44OrganizerPreflightEnd > tranche44OrganizerPreflightStart,
  "missing exact post-identity-root create_organizer preflight");
const tranche44OrganizerPreflight = draft.slice(
  tranche44OrganizerPreflightStart,
  tranche44OrganizerPreflightEnd + "$stage7_tranche44_create_organizer_post_identity_preflight$;".length,
);
for (const marker of [
  "0899d3b1e82956f67c2cdfb0f5a6e5e9",
  "bdcda01eebf56e2e3251f6691a02c1f1",
  "TABLE(id uuid, name text, slug text, access_code text)",
  'search_path=""',
  "authenticated=EXECUTE/postgres",
  "postgres=EXECUTE/postgres",
  "service_role=EXECUTE/postgres",
  "STAGE7_TRANCHE44_CREATE_ORGANIZER_POST_IDENTITY_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(tranche44OrganizerPreflight.includes(marker),
  "create_organizer post-identity-root preflight missing " + marker);


const tranche44AmbiguityMigration = readFileSync(
  path.join(here, "../../supabase/migrations/20261107000100_fix_create_organizer_plpgsql_output_parameter_ambiguity.sql"),
  "utf8",
);
const tranche44OriginalProductionPreflightStart = tranche44AmbiguityMigration.indexOf(
  "DO $stage3_tranche44_create_organizer_production_preflight$",
);
const tranche44OriginalProductionPreflightEnd = tranche44AmbiguityMigration.indexOf(
  "$stage3_tranche44_create_organizer_production_preflight$;",
  tranche44OriginalProductionPreflightStart,
);
const tranche44AmbiguityReplacement = tranche44AmbiguityMigration.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  tranche44OriginalProductionPreflightStart >= 0 &&
  tranche44OriginalProductionPreflightEnd > tranche44OriginalProductionPreflightStart &&
  tranche44OriginalProductionPreflightStart < tranche44AmbiguityReplacement,
  "original Production fingerprint must be checked before the ambiguity-fix replacement",
);
for (const marker of [
  "c9a87e60225fb902882bbc19db568eda",
  "9a66b8c115b6e490a0d3d8486101ba7f",
  "STAGE3_TRANCHE44_CREATE_ORGANIZER_ORIGINAL_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(tranche44AmbiguityMigration.includes(marker),
  "ambiguity-fix migration missing original Production evidence: " + marker);

const tranche44PostAmbiguityPreflightStart = tranche44IdentityRootDraft.indexOf(
  "DO $stage3_tranche44_create_organizer_post_ambiguity_preflight$",
);
const tranche44PostAmbiguityPreflightEnd = tranche44IdentityRootDraft.indexOf(
  "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;",
  tranche44PostAmbiguityPreflightStart,
);
const tranche44IdentityRootReplacement = tranche44IdentityRootDraft.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  tranche44PostAmbiguityPreflightStart >= 0 &&
  tranche44PostAmbiguityPreflightEnd > tranche44PostAmbiguityPreflightStart &&
  tranche44PostAmbiguityPreflightStart < tranche44IdentityRootReplacement,
  "post-ambiguity-fix function fingerprint must be checked before identity-root replacement",
);
const tranche44PostAmbiguityPreflight = tranche44IdentityRootDraft.slice(
  tranche44PostAmbiguityPreflightStart,
  tranche44PostAmbiguityPreflightEnd + "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;".length,
);
assert.ok(tranche44PostAmbiguityPreflight.includes("f64e8a3c50c53304529fe6a6c1357a16"));
assert.ok(tranche44PostAmbiguityPreflight.includes("1c66130fa43ce4f9014016ae910c0da9"));
assert.equal(tranche44IdentityRootDraft.includes("c9a87e60225fb902882bbc19db568eda"), false,
  "identity-root preflight must not compare the already-corrected function to the original Production body");

const tranche44OrganizerPostflightStart = draft.indexOf("DO $stage7_tranche44_create_organizer_postflight$");
const tranche44OrganizerPostflightEnd = draft.indexOf(
  "$stage7_tranche44_create_organizer_postflight$;",
  tranche44OrganizerPostflightStart,
);
assert.ok(tranche44OrganizerPostflightStart >= 0 && tranche44OrganizerPostflightEnd > tranche44OrganizerPostflightStart,
  "missing create_organizer issuer/order/ACL postflight");
const tranche44OrganizerPostflight = draft.slice(
  tranche44OrganizerPostflightStart,
  tranche44OrganizerPostflightEnd + "$stage7_tranche44_create_organizer_postflight$;".length,
);
assert.ok(tranche44OrganizerPostflight.includes("v_uid := auth.uid()"));
assert.ok(tranche44OrganizerPostflight.includes("STAGE7_TRANCHE44_CREATE_ORGANIZER_POSTFLIGHT_ISSUER_OR_METADATA_OR_ACL_DRIFT"));

for (const marker of [
  "public.better_auth_complete_phone_verification",
  "STAGE7_TRANCHE44_LEGACY_ISSUER_CREATED_ORGANIZER",
  "STAGE7_TRANCHE44_BETTER_AUTH_ORGANIZER_RESULT_INVALID",
  "STAGE7_TRANCHE44_DUPLICATE_FREE_IDENTITY_NOT_DENIED",
  "STAGE7_TRANCHE44_UNVERIFIED_PHONE_NOT_DENIED",
  "STAGE7_TRANCHE44_UNVERIFIED_EMAIL_NOT_DENIED",
  "STAGE7_TRANCHE44_ACCESS_CODE_NOT_HASHED",
  "STAGE7_TRANCHE44_GLOBAL_PHONE_IDENTITY_CLAIM_MISSING",
  "SET LOCAL ROLE service_role",
  "SET LOCAL ROLE authenticated",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "Tranche 44 organizer regression missing " + marker);

const tranche44TelegramWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/telegram-phone-verification.mjs"),
  "utf8",
);
const tranche44AuthWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/worker.ts"),
  "utf8",
);
const tranche44ProvisioningWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/supabase-provisioning.mjs"),
  "utf8",
);
assert.ok(tranche44TelegramWorker.includes('algorithms: ["RS256"]'));
assert.ok(tranche44TelegramWorker.includes("phone_number_verified !== true"));
assert.ok(tranche44TelegramWorker.includes("nonce"));
assert.ok(tranche44AuthWorker.includes("isTelegramPhoneVerificationConfigured(env)"));
assert.ok(tranche44ProvisioningWorker.includes("better_auth_complete_phone_verification"));
assert.ok(tranche44ProvisioningWorker.includes("p_phone_hash: phoneHash"));
assert.ok(tranche44ProvisioningWorker.includes('p_provider: "telegram"'));
assert.ok(tranche44AuthWorker.includes('url.pathname === "/phone-verification/telegram/callback"'));

console.log("Stage 3 SECURITY DEFINER issuer-guard contract passed: Admin, organizer owner, unrelated user and legacy issuer paths are covered in disposable runtime tests.");
"),
  "Tranche 44 runtime regression must validate the complete ten-hex-character access code",
);



const tranche44IdentityRootDraft = readFileSync(path.join(here, "../../docs/security/AUTH-STAGE-3-IDENTITY-ROOT-DRAFT.sql"), "utf8");
const tranche44OrganizerPreflightStart = draft.indexOf("DO $stage7_tranche44_create_organizer_post_identity_preflight$");
const tranche44OrganizerPreflightEnd = draft.indexOf(
  "$stage7_tranche44_create_organizer_post_identity_preflight$;",
  tranche44OrganizerPreflightStart,
);
assert.ok(tranche44OrganizerPreflightStart >= 0 && tranche44OrganizerPreflightEnd > tranche44OrganizerPreflightStart,
  "missing exact post-identity-root create_organizer preflight");
const tranche44OrganizerPreflight = draft.slice(
  tranche44OrganizerPreflightStart,
  tranche44OrganizerPreflightEnd + "$stage7_tranche44_create_organizer_post_identity_preflight$;".length,
);
for (const marker of [
  "0899d3b1e82956f67c2cdfb0f5a6e5e9",
  "bdcda01eebf56e2e3251f6691a02c1f1",
  "TABLE(id uuid, name text, slug text, access_code text)",
  'search_path=""',
  "authenticated=EXECUTE/postgres",
  "postgres=EXECUTE/postgres",
  "service_role=EXECUTE/postgres",
  "STAGE7_TRANCHE44_CREATE_ORGANIZER_POST_IDENTITY_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(tranche44OrganizerPreflight.includes(marker),
  "create_organizer post-identity-root preflight missing " + marker);


const tranche44AmbiguityMigration = readFileSync(
  path.join(here, "../../supabase/migrations/20261107000100_fix_create_organizer_plpgsql_output_parameter_ambiguity.sql"),
  "utf8",
);
const tranche44OriginalProductionPreflightStart = tranche44AmbiguityMigration.indexOf(
  "DO $stage3_tranche44_create_organizer_production_preflight$",
);
const tranche44OriginalProductionPreflightEnd = tranche44AmbiguityMigration.indexOf(
  "$stage3_tranche44_create_organizer_production_preflight$;",
  tranche44OriginalProductionPreflightStart,
);
const tranche44AmbiguityReplacement = tranche44AmbiguityMigration.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  tranche44OriginalProductionPreflightStart >= 0 &&
  tranche44OriginalProductionPreflightEnd > tranche44OriginalProductionPreflightStart &&
  tranche44OriginalProductionPreflightStart < tranche44AmbiguityReplacement,
  "original Production fingerprint must be checked before the ambiguity-fix replacement",
);
for (const marker of [
  "c9a87e60225fb902882bbc19db568eda",
  "9a66b8c115b6e490a0d3d8486101ba7f",
  "STAGE3_TRANCHE44_CREATE_ORGANIZER_ORIGINAL_PRODUCTION_FINGERPRINT_METADATA_OR_ACL_DRIFT",
]) assert.ok(tranche44AmbiguityMigration.includes(marker),
  "ambiguity-fix migration missing original Production evidence: " + marker);

const tranche44PostAmbiguityPreflightStart = tranche44IdentityRootDraft.indexOf(
  "DO $stage3_tranche44_create_organizer_post_ambiguity_preflight$",
);
const tranche44PostAmbiguityPreflightEnd = tranche44IdentityRootDraft.indexOf(
  "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;",
  tranche44PostAmbiguityPreflightStart,
);
const tranche44IdentityRootReplacement = tranche44IdentityRootDraft.indexOf(
  "CREATE OR REPLACE FUNCTION public.create_organizer(",
);
assert.ok(
  tranche44PostAmbiguityPreflightStart >= 0 &&
  tranche44PostAmbiguityPreflightEnd > tranche44PostAmbiguityPreflightStart &&
  tranche44PostAmbiguityPreflightStart < tranche44IdentityRootReplacement,
  "post-ambiguity-fix function fingerprint must be checked before identity-root replacement",
);
const tranche44PostAmbiguityPreflight = tranche44IdentityRootDraft.slice(
  tranche44PostAmbiguityPreflightStart,
  tranche44PostAmbiguityPreflightEnd + "$stage3_tranche44_create_organizer_post_ambiguity_preflight$;".length,
);
assert.ok(tranche44PostAmbiguityPreflight.includes("f64e8a3c50c53304529fe6a6c1357a16"));
assert.ok(tranche44PostAmbiguityPreflight.includes("1c66130fa43ce4f9014016ae910c0da9"));
assert.equal(tranche44IdentityRootDraft.includes("c9a87e60225fb902882bbc19db568eda"), false,
  "identity-root preflight must not compare the already-corrected function to the original Production body");

const tranche44OrganizerPostflightStart = draft.indexOf("DO $stage7_tranche44_create_organizer_postflight$");
const tranche44OrganizerPostflightEnd = draft.indexOf(
  "$stage7_tranche44_create_organizer_postflight$;",
  tranche44OrganizerPostflightStart,
);
assert.ok(tranche44OrganizerPostflightStart >= 0 && tranche44OrganizerPostflightEnd > tranche44OrganizerPostflightStart,
  "missing create_organizer issuer/order/ACL postflight");
const tranche44OrganizerPostflight = draft.slice(
  tranche44OrganizerPostflightStart,
  tranche44OrganizerPostflightEnd + "$stage7_tranche44_create_organizer_postflight$;".length,
);
assert.ok(tranche44OrganizerPostflight.includes("v_uid := auth.uid()"));
assert.ok(tranche44OrganizerPostflight.includes("STAGE7_TRANCHE44_CREATE_ORGANIZER_POSTFLIGHT_ISSUER_OR_METADATA_OR_ACL_DRIFT"));

for (const marker of [
  "public.better_auth_complete_phone_verification",
  "STAGE7_TRANCHE44_LEGACY_ISSUER_CREATED_ORGANIZER",
  "STAGE7_TRANCHE44_BETTER_AUTH_ORGANIZER_RESULT_INVALID",
  "STAGE7_TRANCHE44_DUPLICATE_FREE_IDENTITY_NOT_DENIED",
  "STAGE7_TRANCHE44_UNVERIFIED_PHONE_NOT_DENIED",
  "STAGE7_TRANCHE44_UNVERIFIED_EMAIL_NOT_DENIED",
  "STAGE7_TRANCHE44_ACCESS_CODE_NOT_HASHED",
  "STAGE7_TRANCHE44_GLOBAL_PHONE_IDENTITY_CLAIM_MISSING",
  "SET LOCAL ROLE service_role",
  "SET LOCAL ROLE authenticated",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "Tranche 44 organizer regression missing " + marker);

const tranche44TelegramWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/telegram-phone-verification.mjs"),
  "utf8",
);
const tranche44AuthWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/worker.ts"),
  "utf8",
);
const tranche44ProvisioningWorker = readFileSync(
  path.join(here, "../../services/auth-worker/src/supabase-provisioning.mjs"),
  "utf8",
);
assert.ok(tranche44TelegramWorker.includes('algorithms: ["RS256"]'));
assert.ok(tranche44TelegramWorker.includes("phone_number_verified !== true"));
assert.ok(tranche44TelegramWorker.includes("nonce"));
assert.ok(tranche44AuthWorker.includes("isTelegramPhoneVerificationConfigured(env)"));
assert.ok(tranche44ProvisioningWorker.includes("better_auth_complete_phone_verification"));
assert.ok(tranche44ProvisioningWorker.includes("p_phone_hash: phoneHash"));
assert.ok(tranche44ProvisioningWorker.includes('p_provider: "telegram"'));
assert.ok(tranche44AuthWorker.includes('url.pathname === "/phone-verification/telegram/callback"'));

console.log("Stage 3 SECURITY DEFINER issuer-guard contract passed: Admin, organizer owner, unrelated user and legacy issuer paths are covered in disposable runtime tests.");
