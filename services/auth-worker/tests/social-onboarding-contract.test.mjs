import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  needsInitialProfileCompletion,
  validateInitialProfile,
} from "../../../src/lib/profileOnboarding.mjs";
import { getSocialAuthErrorCategory } from "../../../src/services/betterAuthErrorCode.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../../../src/App.tsx");
const register = read("../../../src/pages/RegisterPage.tsx");
const login = read("../../../src/pages/LoginPage.tsx");
const page = read("../../../src/pages/AuthSocialOnboardingPage.tsx");
const service = read("../../../src/services/profileOnboarding.service.ts");
const migration = read("../../../supabase/migrations/20261116095715_better_auth_profile_onboarding.sql");
const auth = read("../src/auth.ts");
const authClient = read("../../../src/services/betterAuthApi.client.ts");
const authService = read("../../../src/services/auth.service.ts");
const accountConnections = read("../../../src/components/auth/SocialAccountConnections.tsx");
const settings = read("../../../src/pages/ProfileSettingsPage.tsx");

test("only profiles without a username are marked for initial onboarding", () => {
  assert.equal(needsInitialProfileCompletion({ username: "" }), true);
  assert.equal(needsInitialProfileCompletion({ username: null }), true);
  assert.equal(needsInitialProfileCompletion({ username: "pelajar_01" }), false);
  assert.equal(needsInitialProfileCompletion(null), false);
});

test("onboarding validation requires every initial student profile field", () => {
  const valid = {
    username: "pelajar.01",
    fullName: "Nama Pelajar",
    birthDate: "2009-04-12",
    institution: "SMP Contoh",
    grade: "smp",
    subjects: ["mtk", "ipa"],
  };
  assert.equal(validateInitialProfile(valid), null);
  assert.equal(validateInitialProfile({ ...valid, username: "bad name" }), "USERNAME_INVALID");
  assert.equal(validateInitialProfile({ ...valid, birthDate: "2099-01-01" }), "BIRTH_DATE_INVALID");
  assert.equal(validateInitialProfile({ ...valid, subjects: [] }), "FAVORITE_CATEGORIES_REQUIRED");
});

test("social signup returns to profile onboarding and protected app routes enforce the same gate", () => {
  assert.match(register, /signInWithSocial\(provider,'\/auth\/complete-profile\?redirect='/);
  assert.match(app, /InitialProfileCompletionGuard/);
  assert.match(app, /path="\/auth\/complete-profile"/);
  assert.match(page, /completeBetterAuthProfile/);
  assert.match(page, /Simpan & masuk ke Home/);
});

test("profile completion writes only through the narrow Better Auth RPC", () => {
  assert.match(service, /supabase\.rpc\('complete_better_auth_profile'/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /auth\.jwt\(\) ->> 'iss'/);
  assert.match(migration, /email_verified_at/);
  assert.match(migration, /identity_origin = 'better_auth'/);
  assert.match(migration, /USERNAME_ALREADY_TAKEN/);
  assert.match(migration, /username = v_username/);
  assert.doesNotMatch(migration, /account_type\s*=/i);
  assert.doesNotMatch(migration, /INSERT\s+INTO\s+public\.user_roles/i);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.complete_better_auth_profile/);
});


test("Google/GitHub registration explicitly requests signup", () => {
  assert.ok(register.includes("requestSignUp:true"));
  assert.ok(register.includes("errorCallbackURL:'/register?oauthError=1'"));
});

test("Google and GitHub require explicit signup and never implicitly link accounts", () => {
  for (const provider of ["google", "github"]) {
    const start = auth.indexOf(provider + ": {");
    assert.ok(start >= 0, provider + " provider config must exist");
    const end = auth.indexOf("\n          },", start);
    assert.ok(end > start, provider + " provider config block must be closed");
    const config = auth.slice(start, end);
    assert.ok(config.includes("disableSignUp: signupDisabled"));
    assert.ok(config.includes("disableImplicitSignUp: true"));
    assert.ok(config.includes("requireEmailVerification: emailVerificationRequired"));
  }

  const accountLinkingContract = [
    "accountLinking: {",
    "        enabled: true,",
    "        disableImplicitLinking: true,",
    "        allowDifferentEmails: false,",
    "        allowUnlinkingAll: false,",
  ].join("\n");
  assert.ok(
    auth.includes(accountLinkingContract),
    "account linking must remain explicit, same-email only, and must not allow unlinking every account",
  );

  const normalLoginStart = login.indexOf("const handleSocialLogin");
  const explicitSignupStart = login.indexOf("const handleContinueSocialSignup", normalLoginStart);
  const providerLabelsStart = login.indexOf("const providerLabel", explicitSignupStart);
  assert.ok(normalLoginStart >= 0 && explicitSignupStart > normalLoginStart);
  const normalLogin = login.slice(normalLoginStart, explicitSignupStart);
  const explicitSignup = login.slice(explicitSignupStart, providerLabelsStart);
  assert.ok(normalLogin.includes("signInWithSocial(provider, redirectTo, { errorCallbackURL }"));
  assert.ok(!normalLogin.includes("requestSignUp: true"));
  assert.ok(explicitSignup.includes("requestSignUp: true"));
});

test("social auth keeps blocked sign-up separate from an existing-account link conflict", () => {
  assert.equal(getSocialAuthErrorCategory("signup_disabled"), "signup_disabled");
  assert.equal(getSocialAuthErrorCategory("SIGNUP_DISABLED"), "signup_disabled");
  assert.equal(getSocialAuthErrorCategory("account_not_linked"), "account_not_linked");
  assert.equal(
    getSocialAuthErrorCategory("account_already_linked_to_different_user"),
    "account_not_linked",
  );
});

test("explicit social signup sends requestSignUp and reports a second-stage rejection accurately", () => {
  assert.match(authClient, /options\?\.requestSignUp === true \? \{ requestSignUp: true \}/);
  assert.match(login, /category === 'signup_disabled'/);
  assert.match(login, /intent !== 'signup'/);
  assert.match(login, /category === 'account_not_linked'/);
  assert.match(login, /AUTH_SIGNUP_DISABLED=false/);
  assert.match(register, /category==='signup_disabled'/);
});

test("authenticated users can explicitly link Google/GitHub without enabling implicit linking", () => {
  assert.match(authClient, /request<unknown>\('\/list-accounts'\)/);
  assert.match(authClient, /request<BetterAuthSocialSignInResult>\('\/link-social'/);
  assert.match(authService, /export async function linkSocialAccount/);
  assert.match(authService, /getStagingBetterAuthClient\(\)\.linkSocial\(provider, safeCallbackURL\)/);
  assert.match(accountConnections, /linkSocialAccount\(provider, callbackURL\)/);
  assert.match(accountConnections, /email harus sesuai/);
  assert.match(settings, /<SocialAccountConnections \/>/);
  assert.match(auth, /disableImplicitLinking: true/);
  assert.match(auth, /allowDifferentEmails: false/);
});

test("social login returns unlinked account errors to the main login page", () => {
  assert.ok(login.includes("oauthError=1"));
  assert.ok(login.includes("searchParams.get('oauthError') !== '1'"));
  assert.ok(login.includes("Belum ada akun SYKABELAJAR yang terhubung"));
  assert.ok(login.includes("nextParams.delete('error_description')"));
});
