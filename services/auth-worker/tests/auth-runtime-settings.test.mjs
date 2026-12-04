import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../migrations/0009_auth_runtime_settings.sql");
const runtime = read("../src/auth-runtime-settings.ts");
const worker = read("../src/worker.ts");
const auth = read("../src/auth.ts");
const social = read("../src/social-provider-settings.ts");
const client = read("../../../src/services/betterAuthApi.client.ts");
const panel = read("../../../src/components/admin/AuthVerificationSettingsPanel.tsx");
const emailAdmin = read("../src/email-admin.ts");
const register = read("../../../src/pages/RegisterPage.tsx");
const login = read("../../../src/pages/LoginPage.tsx");
const policyWorkflow = read("../../../.github/workflows/auth-runtime-settings-d1-staging.yml");
const firstAdminBootstrap = read("../../../docs/security/AUTH-STAGING-FIRST-ADMIN-BOOTSTRAP-UNVERIFIED.sql");

test("email verification runtime policy is additive and defaults to required", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS auth_runtime_settings/);
  assert.match(migration, /email_verification_required INTEGER NOT NULL DEFAULT 1/);
  assert.match(migration, /CHECK \(email_verification_required IN \(0, 1\)\)/);
  assert.match(migration, /INSERT OR IGNORE INTO auth_runtime_settings/);
  assert.match(runtime, /row\?\.email_verification_required\s*!==\s*0/,
    "missing table/row/query failures must fail safe to verification required");
});

test("only an authenticated active Better Auth admin can read or change the setting", () => {
  assert.match(runtime, /isAllowedOrigin\(origin/);
  assert.match(runtime, /isBetterAuthTokenForIssuer\(token,\s*env\.BETTER_AUTH_URL\)/);
  assert.match(runtime, /resolveBetterAuthAdminIdentity\(/);
  assert.match(runtime, /supabaseEnvironment:env\.SUPABASE_PROVISIONING_ENV\?\?"staging"/);
  assert.match(runtime, /BETTER_AUTH_ADMIN_REQUIRED/);
  assert.match(runtime, /request\.method\s*===\s*"GET"/);
  assert.match(runtime, /request\.method\s*!==\s*"PUT"/);
  assert.match(runtime, /typeof body\?\.emailVerificationRequired\s*!==\s*"boolean"/);
  assert.match(runtime, /updated_by=\?2/);
  assert.match(worker, /url\.pathname === "\/api\/admin\/auth-runtime-settings"/);
});

test("Worker rebuilds cached Better Auth when the Admin changes policy and gates signup only when required", () => {
  assert.match(worker, /const emailVerificationRequired = await readEmailVerificationPolicy\(env\)/);
  assert.match(worker, /existing\.emailVerificationRequired === emailVerificationRequired/);
  assert.match(worker, /createAuth\(env, config, emailVerificationRequired\)/);
  assert.match(worker, /!verificationRequired \|\| await isAuthEmailVerificationConfigured\(env\)/);
  assert.match(auth, /emailVerificationRequired = true/);
  assert.match(auth, /requireEmailVerification: emailVerificationRequired/);
  assert.match(auth, /sendOnSignUp: emailVerificationRequired/);
  assert.doesNotMatch(auth, /Verifikasi alamat email Anda melalui tautan berikut/);
  assert.match(auth, /emailVerificationRequired && user\.emailVerified !== true/);
});

test("social providers and public discovery use only the Google/GitHub runtime allowlist", () => {
  assert.match(social, /SOCIAL_LOGIN_PROVIDERS = \["google", "github"\]/);
  assert.match(social, /const providers = SOCIAL_LOGIN_PROVIDERS\.map\(\(provider\)/);
  assert.match(social, /const availableProviders = SOCIAL_LOGIN_PROVIDERS\.filter\(\(provider\)/);
  assert.match(social, /if \(!isProvider\(row\.provider\) \|\| row\.enabled !== 1\) continue/);
  assert.match(social, /emailVerificationRequired: await readEmailVerificationPolicy\(env\)/);
  assert.doesNotMatch(auth, /facebook:\s*\{/);
  assert.doesNotMatch(auth, /twitter:\s*\{/);
});

test("frontend signup, session, resource token and Supabase token honor the policy", () => {
  assert.match(client, /async function getEmailVerificationRequired\(\)/);
  assert.match(client, /verificationRequired && payload\.user\.emailVerified !== true/);
  assert.match(client, /verificationRequired && session\.user\.emailVerified !== true/);
  assert.match(client, /if \(\(await getEmailVerificationRequired\(\)\) && !\(await getEmailVerificationConfigured\(\)\)\)/);
  assert.match(client, /'\/api\/admin\/auth-runtime-settings', 'PUT'/);
});

test("staging Admin panel exposes verification settings only on the same-site staging host", () => {
  assert.doesNotMatch(panel, /security-auth-poc-stage-1\.sykabelajar4\.pages\.dev/);
  assert.match(panel, /staging\.sykabelajar\.my\.id/);
  assert.match(panel, /getStagingAdminAccessToken/);
  assert.doesNotMatch(panel, /getSupabaseResourceAccessToken/);
  assert.match(panel, /get-verification-policy/);
  assert.match(panel, /set-verification-policy/);
  assert.match(panel, /Aktifkan wajib verifikasi/);
  assert.match(panel, /Nonaktifkan sementara/);
  assert.match(panel, /window\.confirm/);
  assert.match(panel, /hanya mengubah Auth Worker.*D1 staging/);
});
test("email Admin API limits verification policy changes to active admins and the pinned staging D1", () => {
  assert.match(emailAdmin, /const authorization = await requireActiveAdmin\(request, env\)/);
  assert.match(emailAdmin, /emailVerificationPolicyAvailable: isPinnedStagingEmailPolicyTarget\(env\)/);
  assert.match(panel, /payload\.emailVerificationPolicyAvailable === true/);
  assert.match(emailAdmin, /action === "get-verification-policy"/);
  assert.match(emailAdmin, /action === "set-verification-policy"/);
  assert.match(emailAdmin, /SUPABASE_PROVISIONING_ENV !== "staging"/);
  assert.match(emailAdmin, /ydamszdfsxqisanazdkb\.supabase\.co/);
  assert.match(emailAdmin, /updated_by=\?2/);
});

test("registration and login screens follow the same public runtime policy", () => {
  assert.match(register, /client\.getEmailVerificationRequired\(\)/);
  assert.match(register, /betterAuthPreview && emailVerificationRequired && emailVerificationConfigured !== true/);
  assert.match(register, /window\.location\.replace\(redirectTo\)/);
  assert.doesNotMatch(register, /betterAuthPreview && emailVerificationConfigured !== true/);
  assert.match(login, /client\.getEmailVerificationRequired\(\)/);
  assert.match(login, /needsEmailVerification && emailVerificationRequired/);
});

test("resource-token exchange accepts unverified staging sessions only while the runtime policy is disabled", () => {
  assert.match(client, /const emailVerificationRequired = await getEmailVerificationRequired\(\)/);
  assert.match(client, /emailVerificationRequired && latestSession\.user\.emailVerified !== true/);
});

test("D1 policy toggle workflow is hard-pinned to staging and supports explicit re-enable", () => {
  assert.match(policyWorkflow, /branches: \[security\/auth-poc-stage-1\]/);
  assert.match(policyWorkflow, /database_name = "sykabelajar-auth-poc"/);
  assert.match(policyWorkflow, /database_id = "7a4f9008-a1c6-42b6-8a04-abde12699248"/);
  assert.match(policyWorkflow, /SET-TEMPORARY-EMAIL-BYPASS-ON-STAGING-ONLY/);
  assert.match(policyWorkflow, /REQUIRE-EMAIL-VERIFICATION-ON-STAGING-ONLY/);
  assert.ok(policyWorkflow.indexOf("elif [ -f ../../.github/auth-ops/SET-STAGING-EMAIL-VERIFICATION-REQUIRED-0001 ]") < policyWorkflow.indexOf("elif [ -f ../../.github/auth-ops/SET-STAGING-EMAIL-VERIFICATION-BYPASS-0001 ]"),
    "re-enable marker must take precedence over the retained bypass marker");
  assert.match(policyWorkflow, /email_verification_required=0/);
  assert.match(policyWorkflow, /email_verification_required=1/);
  assert.match(policyWorkflow, /DELETE FROM session WHERE userId IN \(SELECT id FROM user WHERE emailVerified=0\)/);
  assert.match(policyWorkflow, /active_unverified_sessions/);
  assert.ok(
    policyWorkflow.indexOf("Revoke active sessions for unverified staging accounts and require email verification") <
      policyWorkflow.indexOf("Verify hosted Worker reflects required email verification"),
    "revoke only unverified staging sessions before checking the required policy",
  );
});

test("policy toggle verifies the hosted Worker and keeps the Admin endpoint protected", () => {
  assert.match(policyWorkflow, /payload\.emailVerificationRequired, false/);
  assert.match(policyWorkflow, /payload\.emailVerificationRequired, true/);
  assert.match(policyWorkflow, /adminResponse\.status, 401/);
  assert.match(policyWorkflow, /hostile\.status, 403/);
});

test("unverified first-admin bootstrap never forges email verification or bypasses owner-only safeguards", () => {
  assert.match(firstAdminBootstrap, /current_user <> 'postgres'/);
  assert.match(firstAdminBootstrap, /identity_origin = 'better_auth'/);
  assert.match(firstAdminBootstrap, /email_verified_at IS NOT NULL/);
  assert.match(firstAdminBootstrap, /FALSE,/);
  assert.match(firstAdminBootstrap, /role = 'admin'/);
  assert.match(firstAdminBootstrap, /STAGING_FIRST_ADMIN_ALREADY_BOOTSTRAPPED/);
  assert.match(firstAdminBootstrap, /auth\.users/);
});

test("unverified first-admin bootstrap is owner-only, identity-pinned, and never verifies the email", () => {
  assert.match(firstAdminBootstrap, /current_user <> 'postgres'/);
  assert.match(firstAdminBootstrap, /identity_origin = 'better_auth'/);
  assert.match(firstAdminBootstrap, /FROM auth\.users WHERE id = v_user_id/);
  assert.match(firstAdminBootstrap, /email_verified_at IS NOT NULL/);
  assert.match(firstAdminBootstrap, /public\.better_auth_provision_user\([\s\S]*?FALSE/);
  assert.match(firstAdminBootstrap, /INSERT INTO public\.user_roles \(user_id, role, is_active\)/);
  assert.match(firstAdminBootstrap, /v_admin_rows <> 0/);
  assert.match(firstAdminBootstrap, /REPLACE_WITH_OWNER_CONFIRMED_BETTER_AUTH_UUID/);
  assert.doesNotMatch(firstAdminBootstrap, /UPDATE private\.app_users[\s\S]{0,200}email_verified_at\s*=/);
});
