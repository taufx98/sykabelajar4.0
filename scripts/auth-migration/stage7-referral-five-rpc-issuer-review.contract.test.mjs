import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const userRpcDraft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const genericContract = read("scripts/auth-migration/stage3-user-rpc-issuer-guards.contract.test.mjs");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-34-2026-11-29.md");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");

const targets = [
  {
    signature: "get_my_referrals()",
    name: "get_my_referrals",
    source: "7684e1013a9b09c8ff10c86f7f863bb7",
    definition: "ac0b67db5104af70633e310c4f439d5a",
    language: "sql",
    returns: "TABLE(referred_user_id uuid, full_name text, username text, joined_at timestamp with time zone, last_login_at timestamp with time zone, status text, verified_at timestamp with time zone, verified_activity text)",
  },
  {
    signature: "get_my_referrals_v2()",
    name: "get_my_referrals_v2",
    source: "9195e22e63b6ba3a609148c370cf8b92",
    definition: "e0d2919bf75ca087b82e2f872c2b49cd",
    language: "sql",
    returns: "TABLE(referred_user_id uuid, full_name text, username text, joined_at timestamp with time zone, last_login_at timestamp with time zone, status text, verified_at timestamp with time zone, verified_activity text, reward_amount numeric)",
  },
  {
    signature: "get_my_referral_tier_awards()",
    name: "get_my_referral_tier_awards",
    source: "abf2c91bfa3e3ad91e38d3c65ce65fc8",
    definition: "93b42ea9137e5d28d8df642715236e79",
    language: "plpgsql",
    returns: "TABLE(milestone_target integer, bonus_amount numeric, referred_count integer, created_at timestamp with time zone)",
  },
  {
    signature: "get_referral_program_settings()",
    name: "get_referral_program_settings",
    source: "c88865880ced8c12530535bb9c06c276",
    definition: "1b7831dbea296595e64d6ed488e1e855",
    language: "plpgsql",
    returns: "TABLE(is_active boolean, reward_amount integer, base_reward_amount integer, event_reward_amount integer, event_name text, event_description text, starts_at timestamp with time zone, ends_at timestamp with time zone, is_event_active boolean, is_available boolean)",
  },
  {
    signature: "get_referral_program_settings_v2()",
    name: "get_referral_program_settings_v2",
    source: "44056ae36f72740e513eca22fcf3897f",
    definition: "723642c879df797789c608c0c8c8732d",
    language: "plpgsql",
    returns: "TABLE(is_active boolean, reward_amount integer, base_reward_amount integer, event_reward_amount integer, event_name text, event_description text, starts_at timestamp with time zone, ends_at timestamp with time zone, is_event_active boolean, is_available boolean, milestone_tiers jsonb, promo_is_enabled boolean, promo_title text, promo_description text, promo_badge text, promo_cta text)",
  },
];

assert.equal(inventory.functions.length, 202);
assert.equal(targets.length, 5);
for (const target of targets) {
  const entry = inventory.functions.find(fn => fn.signature === target.signature);
  assert.ok(entry, "immutable inventory missing " + target.signature);
  assert.equal(entry.source_md5, target.source);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.language, target.language);
  assert.equal(entry.returns, target.returns);
  assert.deepEqual(entry.config, ['search_path=""']);
  assert.equal(entry.anon_execute, false);
  assert.equal(entry.authenticated_execute, true);
  assert.equal(entry.service_role_execute, true);
  assert.deepEqual(
    [...entry.acl].sort(),
    ["postgres=X/postgres","authenticated=X/postgres","service_role=X/postgres"].sort(),
  );
  assert.ok(report.includes(target.signature), "Tranche34 report missing " + target.signature);
  assert.ok(report.includes(target.source), "Tranche34 report missing Production source hash " + target.signature);
  assert.ok(report.includes(target.definition), "Tranche34 report missing function-definition hash " + target.signature);
}

function extractFunction(source, name) {
  const pattern = new RegExp(
    "CREATE OR REPLACE FUNCTION public\\." + name + "\\s*\\([\\s\\S]*?\\$function\\$;",
    "i",
  );
  return source.match(pattern)?.[0] ?? "";
}

for (const target of targets) {
  const definition = extractFunction(userRpcDraft, target.name);
  assert.ok(definition, "Stage 3 issuer replacement missing " + target.signature);
  const issuerAt = definition.indexOf("private.current_user_is_better_auth()");
  assert.ok(issuerAt >= 0, "Better Auth issuer check missing " + target.signature);
  assert.match(definition, /BETTER_AUTH_ISSUER_REQUIRED/);
  const protectedRead = target.name.startsWith("get_my_referrals")
    ? "from public.referral_events"
    : target.name === "get_my_referral_tier_awards"
      ? "from private.referral_tier_awards"
      : "from private.referral_program_settings";
  assert.ok(
    issuerAt < definition.toLowerCase().indexOf("auth.uid()") &&
    issuerAt < definition.toLowerCase().indexOf(protectedRead),
    "Issuer check must precede actor and protected referral/config reads: " + target.signature,
  );
  assert.match(definition, /SECURITY DEFINER/i);
  assert.match(definition, /SET search_path TO ''/i);
  assert.ok(regression.includes("'public." + target.signature + "'"),
    "Legacy/Better Auth regression arrays must include " + target.signature);
}

const oldReferral = extractFunction(userRpcDraft, "get_my_referrals");
const newReferral = extractFunction(userRpcDraft, "get_my_referrals_v2");
assert.match(oldReferral, /WHERE re\.referrer_user_id = auth\.uid\(\)/i);
assert.match(newReferral, /WHERE re\.referrer_user_id = \(SELECT auth\.uid\(\)\)/i);
for (const definition of [oldReferral, newReferral]) {
  assert.match(definition, /re\.status IN \('PENDING', 'VERIFIED', 'CREDITED'\)/i);
  assert.match(definition, /WHEN re\.status IN \('VERIFIED', 'CREDITED'\)[\s\S]*?THEN coalesce\(p\.full_name/i);
  assert.match(definition, /ELSE 'Pengguna menunggu verifikasi'/);
  assert.match(definition, /WHEN re\.status IN \('VERIFIED', 'CREDITED'\) THEN p\.username/);
  assert.match(definition, /WHEN re\.status IN \('VERIFIED', 'CREDITED'\) THEN au\.last_sign_in_at/);
}
assert.match(newReferral, /re\.reward_amount/);

const tierAwards = extractFunction(userRpcDraft, "get_my_referral_tier_awards");
assert.match(tierAwards, /FROM private\.referral_tier_awards awards/i);
assert.match(tierAwards, /WHERE awards\.referrer_user_id = \(SELECT auth\.uid\(\)\)/i);

for (const name of ["get_referral_program_settings","get_referral_program_settings_v2"]) {
  const definition = extractFunction(userRpcDraft, name);
  assert.match(definition, /FROM private\.referral_program_settings s/i);
  assert.match(definition, /WHERE s\.id = true/i);
}
const settingsV2 = extractFunction(userRpcDraft, "get_referral_program_settings_v2");
assert.match(settingsV2, /v_settings\.milestone_tiers/);
assert.match(settingsV2, /v_settings\.promo_is_enabled/);
assert.match(settingsV2, /v_settings\.promo_title/);

assert.match(genericContract, /functions\.length, 68/);
assert.match(regression, /STAGE3_LEGACY_USER_RPC_NOT_DENIED/);
assert.match(regression, /STAGE3_BETTER_AUTH_USER_RPC_REJECTED/);
assert.match(regression, /v_count <> 68/);
assert.match(regression, /ROLLBACK;/);
for (const target of targets) {
  const signatureMarker = "'public." + target.signature + "'";
  const signatureOccurrences = regression.split(signatureMarker).length - 1;
  assert.ok(signatureOccurrences >= 2,
    "Legacy-denial and Better Auth acceptance loops must both include " + target.signature);
}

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
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-32-2026-11-29.md",
  "docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-33-2026-11-29.md",
].map(read);
for (const previousReport of priorManualReports) {
  for (const target of targets) {
    assert.ok(!previousReport.includes(target.signature),
      "duplicate prior-tranche acceptance: " + target.signature);
  }
}

assert.ok(gate.includes("202/202 exact signatures accepted (100%)"),
  "Referral issuer review contract must track the completed Tranche 44 manual review.");
assert.match(prWorkflow, /stage7-referral-five-rpc-issuer-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /stage7-referral-five-rpc-issuer-review\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /Test Stage 7 five referral RPC issuer boundaries/);
console.log("Stage 7 Tranche 34 five referral RPC issuer review contract passed.");
