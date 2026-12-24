import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../../../.github/workflows/auth-cloudflare-production-provisioning-enable.yml", import.meta.url),
  "utf8",
);

test("Production provisioning activation is manual, owner-only, and exact-target gated", () => {
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /^\s+push:/m);
  assert.match(workflow, /github\.ref == 'refs\/heads\/security\/auth-poc-stage-1'/);
  assert.match(workflow, /github\.actor == 'taufx98'/);
  assert.match(workflow, /ENABLE-PRODUCTION-PROVISIONING-sykabelajar-auth-prod-DB2-IDENTITY-ROOT-SENDPULSE/);
  assert.match(workflow, /6d4dc7b5-8e71-4fdc-9cda-3230e49951c7/);
  assert.match(workflow, /mvdczyitbkxkldjughor/);
});

test("Production provisioning activation requires zero-start identity state and complete definer audit", () => {
  assert.doesNotMatch(workflow, /PRODUCTION_DB2_BACKUP_SHA256|backup checksum|backup attestation/i);
  assert.ok(workflow.includes('test "$LEGACY_TOMBSTONES" = "0"'));
  assert.ok(workflow.includes("AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
  assert.match(workflow, /inventorySignatures/);
  assert.ok(workflow.includes("production-definer-live.json"));
  assert.ok(workflow.includes("manifestBySignature"));
  assert.ok(workflow.includes("liveBySignature"));
  assert.match(workflow, /"public_event"/);
  assert.match(workflow, /"public_state_sync"/);
  assert.ok(workflow.includes("actual.source_md5,item.sourceMd5"));
  assert.ok(workflow.includes("actual.identity_arguments,item.identityArguments"));
  assert.ok(workflow.includes("actual.owner,item.owner"));
  assert.ok(workflow.includes("actual.anon_execute,item.anonExecute"));
  assert.ok(workflow.includes("actual.authenticated_execute,item.authenticatedExecute"));
  assert.ok(workflow.includes("actual.service_role_execute,item.serviceRoleExecute"));
  assert.ok(workflow.includes("manifest.functions.filter((item) => item?.anonExecute === true).length"));
  assert.ok(workflow.includes("item.config") && workflow.includes("item.acl"));
  assert.doesNotMatch(workflow,/assert\.deepEqual\(liveRows,expectedRows/);
  assert.ok(workflow.includes("production-provisioning-secret-names-before.json"));
  assert.ok(workflow.includes("production-provisioning-vars-before.sha256"));
  assert.ok(workflow.includes("production-provisioning-provider-before.json"));
  assert.ok(workflow.includes("production-provisioning-provider-after.json"));
  assert.ok(workflow.includes("Encrypted SendPulse credentials, routing/quota/delivery state changed"));
  assert.match(workflow, /\{64\}/);
  assert.match(workflow, /AUTH-STAGE-7-SECURITY-DEFINER-ALLOWLIST-2026-11-21\.json/);
  assert.match(workflow, /authenticatedSecurityDefinerCount !== 202/);
  assert.match(workflow, /manifestAnonCount/);
  assert.match(workflow, /manifestAuthenticatedCount !== 202/);
  assert.match(workflow, /manifest\.anonSecurityDefinerCount !== manifestAnonCount/);
  assert.doesNotMatch(workflow, /anonSecurityDefinerCount !== 46/);
  assert.match(workflow, /reviewedAuthenticatedFunctionCount !== 202/);
  assert.match(workflow, /functions\.length !== 202/);
});

test("Only the server-only Production provisioning binding is accepted", () => {
  assert.match(workflow, /SUPABASE_PROVISIONING_API_KEY/);
  assert.match(workflow, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(workflow, /DB2/);
  assert.match(workflow, /service_role/);
  assert.match(workflow, /AUTH_SIGNUP_DISABLED/);
  assert.match(workflow, /SUPABASE_PROVISIONING_ENABLED = "true"/);
  assert.match(workflow, /AUTH_SIGNUP_DISABLED = "true"/);
});

test("Stage 3 identity-root and 69-FK preconditions are read-only verified before deployment", () => {
  assert.match(workflow, /private\.app_users/);
  assert.match(workflow, /better_auth_provision_user/);
  assert.match(workflow, /better_auth_complete_email_verification/);
  assert.match(workflow, /APP_USERS_FKS.*69/);
  assert.match(workflow, /USER_TRIGGERS.*0/);
  assert.match(workflow, /INNER_FUNCTIONS_SECURE.*2/);
  assert.match(workflow, /service_role-only wrappers/);
  assert.match(workflow, /to_regprocedure/);
  assert.match(workflow, /auth\.users/);
  assert.match(workflow, /legacy_reference/);
  assert.ok(workflow.includes("array_position(w.proconfig, 'search_path=' || chr(34) || chr(34)) IS NOT NULL"));
  assert.ok(workflow.includes("array_position(p.proconfig, 'search_path=' || chr(34) || chr(34)) IS NOT NULL"));
  assert.ok(!workflow.includes("w.proconfig @> ARRAY['search_path=\"\"']::text[]"));
  assert.ok(!workflow.includes("p.proconfig @> ARRAY['search_path=\"\"']::text[]"));
});

test("SendPulse is the only active provider prerequisite and identity state stays empty", () => {
  assert.match(workflow, /provider='sendpulse'/);
  assert.match(workflow, /active_sendpulse/);
  assert.match(workflow, /email_verification_required/);
  assert.match(workflow, /id='production-sendpulse-primary'/);
  assert.match(workflow, /quota_hour_limit=50 AND quota_day_limit=400 AND quota_month_limit=12000/);
  assert.match(workflow, /auto_failover_enabled\)!==0/);
  assert.match(workflow, /active_sendpulse_free_quota/);
  assert.match(workflow, /production_email_bootstrap/);
  assert.match(workflow, /first_account_marker/);
  assert.match(workflow, /AS users/);
  assert.match(workflow, /AS accounts/);
  assert.match(workflow, /AS sessions/);
});

test("Production provisioning workflow can safely recover after a successful deploy with failed postflight", () => {
  assert.ok(workflow.includes('const provisioningState=getVar("SUPABASE_PROVISIONING_ENABLED");'));
  assert.ok(workflow.includes('!["false","true"].includes(provisioningState)'));
  assert.ok(workflow.includes("appendFileSync(process.env.GITHUB_ENV"));
  assert.ok(workflow.includes("SUPABASE_PROVISIONING_ACTIVATION_STATE"));
  assert.ok(workflow.includes('case "${SUPABASE_PROVISIONING_ACTIVATION_STATE:-}" in'));
  assert.ok(workflow.includes("skipping redeploy and running read-only recovery postflight"));

  const start = workflow.indexOf("      - name: Record and verify closed-signup state, deploy only the gated Production flag, then postflight");
  const end = workflow.indexOf("      - name: Remove temporary files and private DB connection material", start);
  assert.ok(start >= 0 && end > start, "postflight step must be present");
  const step = workflow.slice(start, end);
  const nodeStart = step.indexOf("node --input-type=module <<'NODE'");
  const nodeEnd = step.indexOf("          NODE", nodeStart);
  assert.ok(nodeStart >= 0 && nodeEnd > nodeStart, "Cloudflare postflight Node block must be present");
  const script = step.slice(nodeStart, nodeEnd);
  assert.ok(script.includes("const sha256Hex=(value)=>"), "postflight must define its own SHA-256 helper");
  assert.ok(script.includes("sha256Hex(JSON.stringify(varEntries(prodSettings)))"), "postflight must hash the variables it just read");
});

test("Deployment changes only the Production provisioning flag and preserves staging", () => {
  assert.match(workflow, /SUPABASE_PROVISIONING_ENABLED = "false"/);
  assert.match(workflow, /SUPABASE_PROVISIONING_ENABLED = "true"/);
  assert.match(workflow, /replace\('SUPABASE_PROVISIONING_ENABLED = "true"',match\)!==original/);
  assert.match(workflow, /deploy --dry-run/);
  assert.match(workflow, /AUTH_SIGNUP_DISABLED.*true/);
  assert.match(workflow, /auth\.sykabelajar\.my\.id/);
  assert.match(workflow, /7a4f9008-a1c6-42b6-8a04-abde12699248/);
  assert.match(workflow, /signup\.status,400/);
  assert.ok(workflow.includes('assert.equal(signupPayload.code,"EMAIL_PASSWORD_SIGN_UP_DISABLED"'));
  assert.match(workflow, /no Better Auth identity\/session state or SendPulse provider configuration was altered/);
});
