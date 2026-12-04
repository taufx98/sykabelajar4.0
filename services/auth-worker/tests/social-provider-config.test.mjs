import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const authPath = new URL("../src/auth.ts", import.meta.url);
const envPath = new URL("../src/env.ts", import.meta.url);
const auth = readFileSync(authPath, "utf8");
const env = readFileSync(envPath, "utf8");
const settings = readFileSync(new URL("../src/social-provider-settings.ts", import.meta.url), "utf8");
const frontendClient = readFileSync(new URL("../../../src/services/betterAuthApi.client.ts", import.meta.url), "utf8");
const frontendAuthService = readFileSync(new URL("../../../src/services/auth.service.ts", import.meta.url), "utf8");

test("only Google/Gmail and GitHub credentials are supported and validated as pairs", () => {
  for (const provider of ["GOOGLE", "GITHUB"]) {
    assert.match(auth, new RegExp(provider + "_CLIENT_ID"));
    assert.match(auth, new RegExp(provider + "_CLIENT_SECRET"));
    assert.match(env, new RegExp(provider + "_CLIENT_ID\\?: string"));
    assert.match(env, new RegExp(provider + "_CLIENT_SECRET\\?: string"));
  }
  for (const provider of ["FACEBOOK", "TWITTER"]) {
    assert.doesNotMatch(auth, new RegExp(provider + "_CLIENT_ID"));
    assert.doesNotMatch(env, new RegExp(provider + "_CLIENT_ID"));
  }
  assert.match(settings, /SOCIAL_LOGIN_PROVIDERS = \["google", "github"\]/);
  assert.match(frontendClient, /BetterAuthSocialProvider = 'google' \\| 'github'/);
  assert.match(frontendAuthService, /provider: 'google' \\| 'github'/);
  assert.match(auth, /Boolean\(clientId\) !== Boolean\(clientSecret\)/);
  assert.ok(auth.includes('throw new Error(provider + "_OAUTH_REQUIRES_BOTH_CLIENT_ID_AND_CLIENT_SECRET")'));
  assert.match(auth, /Object\.keys\(configuredSocialProviders\)\.length > 0/);
});

test("managed OAuth configuration falls back only when migration 0007 is absent", () => {
  assert.ok(settings.includes('if (/no such table:\\s*auth_social_provider_meta/i.test(reason)) return null;'));
  assert.ok(settings.includes('throw new Error("SOCIAL_PROVIDER_CONFIGURATION_UNAVAILABLE")'));
  assert.match(settings, /if \(!meta\) throw new Error\("SOCIAL_PROVIDER_CONFIGURATION_UNAVAILABLE"\)/);
  assert.match(settings, /managedMode: true, revision: meta\.revision, providers/);
  assert.match(settings, /AUTH_PROVIDER_ENCRYPTION_KEY/);
});

test("Google and GitHub login do not implicitly create accounts; social signup is explicit", () => {
  for (const provider of ["google", "github"]) {
    const start = auth.indexOf(provider + ": {");
    const next = auth.indexOf("\n          },", start);
    const providerBlock = auth.slice(start, next);
    assert.match(providerBlock, /disableImplicitSignUp:\s*true/);
    assert.match(providerBlock, /disableSignUp:\s*signupDisabled/);
  }
});

test("GitHub login requests the user email scope and uses verified-email enforcement", () => {
  assert.match(auth, /github:\s*\{/);
  assert.match(auth, /github:\s*\{[\s\S]*?scope:\s*\["read:user",\s*"user:email"\][\s\S]*?requireEmailVerification:\s*emailVerificationRequired/);
  assert.match(settings, /github:\s*"\/api\/auth\/callback\/github"/);
  assert.match(settings, /github:\s*\[env\.GITHUB_CLIENT_ID,\s*env\.GITHUB_CLIENT_SECRET\]/);
});

test("Facebook and X are not supported login providers", () => {
  const callbackMap = settings.slice(settings.indexOf("const CALLBACK_PATH"), settings.indexOf("function json"));
  const environmentMap = settings.slice(settings.indexOf("function environmentProviders"), settings.indexOf("async function readMeta"));
  const managedRuntime = settings.slice(settings.indexOf("async function buildRuntimeConfig"), settings.indexOf("export async function readSocialProviderConfiguration"));
  assert.doesNotMatch(auth, /facebook:\s*\{|twitter:\s*\{/);
  assert.doesNotMatch(callbackMap, /facebook|twitter/i);
  assert.doesNotMatch(environmentMap, /facebook|twitter/i);
  assert.match(settings, /SOCIAL_LOGIN_PROVIDERS = \["google", "github"\]/);
  assert.match(managedRuntime, /return \{ managedMode, revision, providers: \{ \.\.\.providers \} \}/);
  assert.match(settings, /if \(!isProvider\(row\.provider\) \|\| row\.enabled !== 1\) continue/);
  assert.match(settings, /isProvider\(row\.provider\) && row\.enabled === 1/);
});

test("email verification remains required by default but the runtime policy can temporarily disable the gate", () => {
  const hookStart = auth.indexOf("session: {");
  const hook = auth.slice(hookStart, auth.indexOf("account: {", hookStart));
  assert.match(auth, /emailVerificationRequired = true/);
  assert.match(hook, /emailVerificationRequired && user\.emailVerified !== true/);
  assert.match(hook, /EMAIL_VERIFICATION_REQUIRED/);
  assert.match(auth, /requireEmailVerification: emailVerificationRequired/);
  assert.match(auth, /sendOnSignUp: emailVerificationRequired/);
  assert.match(auth, /autoSignInAfterVerification: true/);
});




test("Telegram phone verification is not registered as a social login provider", () => {
  const socialBlock = auth.slice(auth.indexOf("const configuredSocialProviders"), auth.indexOf("return betterAuth"));
  assert.doesNotMatch(socialBlock, /telegram/i);
});

test("the Admin settings GET is authenticated and returns credential metadata only", () => {
  const start = settings.indexOf("async function listAdminSettings");
  const end = settings.indexOf("async function seedEnvironmentProviders", start);
  assert.ok(start >= 0 && end > start, "the admin settings projection must be present");
  const projection = settings.slice(start, end);

  assert.match(settings, /export async function handleLoginProviderAdminRequest/);
  const handlerStart = settings.indexOf("export async function handleLoginProviderAdminRequest");
  const handler = settings.slice(handlerStart);
  assert.match(handler, /const authorization = await requireBetterAuthAdmin\(request, env\)/);
  assert.ok(handler.indexOf("requireBetterAuthAdmin(request, env)") < handler.indexOf("if (request.method === \"GET\")"),
    "GET must pass the Better Auth admin check before returning settings");
  assert.match(settings, /AUTH_BEARER_MISSING/);
  assert.match(settings, /AUTH_BEARER_INVALID/);
  assert.match(settings, /AUTH_TOKEN_ISSUER_MISMATCH/);
  assert.match(settings, /AUTH_RESOURCE_TOKEN_INVALID/);
  assert.match(settings, /AUTH_USERINFO_INVALID/);

  for (const field of ["provider", "primary", "enabled", "clientId", "secretConfigured", "source", "callbackUrl", "status", "updatedAt"]) {
    assert.match(projection, new RegExp("\\b" + field + "\\b"));
  }
  assert.match(projection, /instagram:\s*\{\s*available:\s*false/);
  assert.doesNotMatch(projection, /clientSecret\s*:/,
    "GET must never return a plaintext clientSecret property");
  assert.doesNotMatch(projection, /client_secret_ciphertext\s*:/,
    "GET must never return a ciphertext property");
  assert.doesNotMatch(projection, /\.\.\.row|JSON\.stringify\(row\)/,
    "GET must not serialize a D1 credential row wholesale");
});

test("saving OAuth credentials encrypts the secret before the D1 write", () => {
  const start = settings.indexOf("async function saveProvider");
  const end = settings.indexOf("async function setProviderEnabled", start);
  assert.ok(start >= 0 && end > start);
  const save = settings.slice(start, end);
  assert.match(save, /let ciphertext = existing\?\.client_secret_ciphertext \?\? ""/);
  assert.match(save, /if \(suppliedSecret\)[\s\S]*?ciphertext = await encryptSocialProviderSecret\(key, suppliedSecret\)/);
  assert.match(save, /client_secret_ciphertext/);
  assert.match(save, /\.bind\(provider, clientId, ciphertext, enabled \? 1 : 0, user\.id\)/);
  assert.doesNotMatch(save, /\.bind\([^;]*suppliedSecret/);
  const encryption = save.indexOf("ciphertext = await encryptSocialProviderSecret(key, suppliedSecret)");
  const write = save.indexOf("env.DB.batch([", encryption);
  assert.ok(encryption >= 0 && write > encryption, "new secrets must be encrypted before D1 writes");
  assert.match(save, /SOCIAL_PROVIDER_CLIENT_SECRET_INVALID/);
});

test("provider toggles fail closed when encryption, verification or the last login method is unsafe", () => {
  const start = settings.indexOf("async function setProviderEnabled");
  const end = settings.indexOf("async function validateProvider", start);
  assert.ok(start >= 0 && end > start);
  const toggle = settings.slice(start, end);
  assert.match(toggle, /AUTH_PROVIDER_ENCRYPTION_KEY\.length < 32/);
  assert.doesNotMatch(toggle, /facebook|twitter/i);
  assert.match(toggle, /isProvider\(row\.provider\) && row\.enabled === 1/);
  assert.match(toggle, /decryptSocialProviderSecret\(/);
  assert.match(toggle, /usableRows\.length <= 1/);
  assert.match(toggle, /SOCIAL_PROVIDER_LAST_ENABLED_METHOD/);
});


test("Better Auth admin role checks use the caller JWT and staging publishable key, never service-role credentials", () => {
  const emailAdmin = readFileSync(new URL("../src/email-admin.ts", import.meta.url), "utf8");
  const adminVerifier = readFileSync(new URL("../src/email-admin-auth.mjs", import.meta.url), "utf8");
  assert.match(settings, /publishableKey: env\.SUPABASE_PROVISIONING_PUBLISHABLE_KEY/);
  assert.match(emailAdmin, /publishableKey: env\.SUPABASE_PROVISIONING_PUBLISHABLE_KEY/);
  assert.match(adminVerifier, /apikey: publishableKey/);
  assert.match(adminVerifier, /Authorization: "Bearer " \+ accessToken/);
  assert.doesNotMatch(settings + emailAdmin, /serviceRoleKey: env\.SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(adminVerifier, /serviceRoleKey|SUPABASE_SERVICE_ROLE_KEY/);
});

test("public and Admin provider discovery project only the supported Google/GitHub allowlist", () => {
  const adminProjection = settings.slice(
    settings.indexOf("async function listAdminSettings"),
    settings.indexOf("async function seedEnvironmentProviders"),
  );
  const publicProjection = settings.slice(
    settings.indexOf("export async function getPublicSocialLoginProviders"),
    settings.indexOf("export async function handleLoginProviderAdminRequest"),
  );
  assert.match(adminProjection, /SOCIAL_LOGIN_PROVIDERS.map/);
  assert.match(publicProjection, /SOCIAL_LOGIN_PROVIDERS.filter/);
  assert.match(settings, /function isProvider\(value: unknown\): value is SocialLoginProvider/);
  assert.match(settings, /SOCIAL_LOGIN_PROVIDERS = \["google", "github"\]/);
});

test("public provider discovery exposes email verification readiness without provider credentials", () => {
  const start = settings.indexOf("export async function getPublicSocialLoginProviders");
  const end = settings.indexOf("export async function handleLoginProviderAdminRequest", start);
  assert.ok(start >= 0 && end > start, "public provider discovery must be present");
  const handler = settings.slice(start, end);
  assert.match(handler, /isAuthEmailVerificationConfigured\(env\)/);
  assert.match(handler, /emailVerificationConfigured/);
  assert.match(handler, /emailVerificationRequired/);
  assert.match(handler, /Promise\.all/);
  assert.doesNotMatch(handler, /sender_address|send_mail_token_ciphertext|client_secret/);
});
