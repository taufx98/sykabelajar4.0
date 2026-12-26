# Production SendPulse and first-admin bootstrap — verified state 26 December 2026

## Current superseding snapshot — 26 December 2026

- Dedicated Production Worker `sykabelajar-auth-prod` remains deployed on `auth-prod.sykabelajar.my.id`; do not redeploy it merely to repeat completed setup.
- Stage 3 identity-root/FK cutover and Production zero-start are complete. `private.app_users` exists with zero rows before the first Better Auth owner; 69/69 application FKs target it, 0 target `auth.users`, and all three legacy Auth triggers are retired.
- Production SendPulse SMTP Free is configured and verified. The owner-gated provisioning workflow preflight found exactly one active SendPulse provider; quotas are 50/hour, 400/day and 12,000/month; mandatory email verification is on; failover is disabled. The one-time email bootstrap marker is consumed and its temporary token is absent. **Do not call the SendPulse bootstrap endpoint again.**
- Production provisioning activation is complete. Owner-gated run [#51584137714](https://github.com/taufx98/sykabelajar4.0/actions/runs/51584137714) passed all 15 steps on commit `918a170f3db3217b370731851e85d0df582a4772`. Runtime is `SUPABASE_PROVISIONING_ENABLED=true` and `AUTH_SIGNUP_DISABLED=true`. The recovery path skipped deployment because the flag was already true and ran read-only postflight.
- Postflight confirmed required Production secret names, unchanged non-provisioning Worker variables, exact Production/staging Worker and D1 bindings, unchanged staging hostname, unchanged D1 identity/session/token counts, and unchanged encrypted SendPulse provider/routing/quota fingerprint. Public email/password signup was rejected with HTTP 400 and `EMAIL_PASSWORD_SIGN_UP_DISABLED`.
- There is still **no Production Better Auth user/account/session, no owner OTP, no owner allowlist or first-account bootstrap token, and no accepted real Production owner OIDC token**. No Admin role has been granted. Public signup remains closed.
- Post-merge Auth Worker CI [#51539397010](https://github.com/taufx98/sykabelajar4.0/actions/runs/51539397010) and read-only staging preflight [#51539397098](https://github.com/taufx98/sykabelajar4.0/actions/runs/51539397098) passed.
- Next is the single pinned owner account, verified OTP, matching UUID projection, and genuine Production OIDC/Data API acceptance. Only after that can issuer/security DDL and first Admin grant be considered with separate approval.

**Credential policy:** never create a shared or temporary `admin/admin` account. Use one owner-controlled email and a strong unique password kept in a password manager. The first owner receives Admin only after issuer guards and their regressions pass.

---

## Historical snapshot — 12 December 2026

- The PR #457 Free-only Production Worker source is already live. Guarded deployment [#48983076429](https://github.com/taufx98/sykabelajar4.0/actions/runs/48983076429) completed successfully; active Worker version is `32660129-11b2-4239-813c-415dca42ae0f`.
- Health, OIDC discovery, ES256 JWKS, PKCE S256, closed signup (HTTP 503), Production D1 binding, unchanged secret-name inventory, before/after D1 identity/provider equality, and staging Worker/D1/hostname isolation passed. Do not run another Worker deploy for PR #457.
- Production D1 remains at migrations 0000–0010. The source deployment did not configure a SendPulse credential/provider row, install temporary bootstrap tokens, send email, enable provisioning, or create an owner account.
- SendPulse Production sender bootstrap is the next distinct email operation. It is owner-only because it needs the verified sender/API key and a temporary secret entered through the secure Worker secret store/terminal. It checks SMTP Free and live remaining quota, writes the encrypted provider row and one-time marker, but deliberately does not send an email.
- Staging SendPulse, sender configuration and successful test email are already accepted. Do not repeat any staging setup or test.
- Production remains closed: `AUTH_SIGNUP_DISABLED=true`, `SUPABASE_PROVISIONING_ENABLED=false`, required email verification, and no public signup.
- Stage 3 DB2 identity root/FK/trigger DDL, zero-start cleanup, provisioning, first-owner OTP, issuer guards, Admin grant and Production frontend release remain separate NO-GO gates. No old account or application data may be migrated or restored.

---


## Current live Production safety boundary — 26 December 2026

- `AUTH_SIGNUP_DISABLED=true`; public email/password and social signup remain closed.
- `SUPABASE_PROVISIONING_ENABLED=true`; this enables only the server-side identity projection needed by the gated owner bootstrap. It does not open public signup.
- Production D1 migrations remain 0000–0010; mandatory email verification is enabled.
- Exactly one SendPulse SMTP Free provider is active with the approved quotas and no automatic failover. Its encrypted credential and provider state passed the before/after fingerprint check in run #51584137714.
- The Production DB2 identity root is empty and the 69-FK/trigger cutover is complete. No Better Auth owner identity, D1 account/session, OTP, Admin grant or real owner OIDC token exists yet.
- The temporary SendPulse bootstrap token and first-account token/email allowlist are absent. The permanent Production provisioning API-key binding remains installed.
- Staging is unchanged. Do not repeat staging SendPulse or social-login tests.

Two narrowly scoped internal endpoints are deployed:
- `POST /_internal/bootstrap-production-email` — completed once; do not invoke again.
- `POST /_internal/bootstrap-first-production-account` — next owner-operated operation; not yet invoked.

## 1. One-time SendPulse provider bootstrap — COMPLETED; DO NOT REPEAT

**Completed and verified by owner-gated run #51584137714.** The active Production SendPulse provider passed the SMTP Free-plan and remaining-quota gate, encrypted D1 provider-state check, fixed quota limits and no-failover condition. Its bootstrap marker is consumed. This section is retained as an audit record only; do not install another `AUTH_EMAIL_BOOTSTRAP_TOKEN`, call the endpoint again, or re-enter the API key.

Add a random 32-byte-or-stronger value as Production Worker secret AUTH_EMAIL_BOOTSTRAP_TOKEN. Do not put the value in Git, Actions logs, source files, SQL or chat.

The endpoint accepts one POST, with no Origin header and the bearer token. The JSON body contains only the verified sender address (expected info@sykabelajar.my.id), sender name SYKABELAJAR and SendPulse API key.

Before writing D1, the Worker calls SendPulse's read-only SMTP statistics endpoint. It does not send a message. It then encrypts the API key with the Production-only AUTH_EMAIL_ENCRYPTION_KEY (AES-256-GCM), writes the first SendPulse provider row and consumes a one-time D1 marker. It requires zero Better Auth identities, accounts, sessions, verification rows, OAuth tokens and provider rows. It never opens public signup or provisioning.

Run from a trusted local terminal after the endpoint is deployed and the token is installed:

    umask 077
    payload="$(jq -n \
      --arg senderAddress 'info@sykabelajar.my.id' \
      --arg senderName 'SYKABELAJAR' \
      --arg apiKey "$SENDPULSE_API_KEY" \
      '{senderAddress:$senderAddress,senderName:$senderName,credentials:{apiKey:$apiKey}}')"

    curl --fail-with-body --silent --show-error \
      --request POST \
      --header "Authorization: Bearer $AUTH_EMAIL_BOOTSTRAP_TOKEN" \
      --header 'Content-Type: application/json' \
      --data-binary "$payload" \
      'https://auth-prod.sykabelajar.my.id/_internal/bootstrap-production-email'

    unset payload SENDPULSE_API_KEY AUTH_EMAIL_BOOTSTRAP_TOKEN

Expected success confirms only that the API key passed the read-only check and the encrypted provider row was written. The response explicitly says verificationEmailSent=false, publicSignupStillDisabled=true and supabaseProvisioningStillDisabled=true. No OTP/test email is sent by this operation.

After success, remove AUTH_EMAIL_BOOTSTRAP_TOKEN from the Production Worker secret store. Keep the consumed D1 marker. On any ambiguous failure/conflict, do not retry blindly; inspect D1 with SELECT-only queries.

## 2. Enable Production provisioning — COMPLETED; DO NOT REPEAT

**Completed by owner-gated run #51584137714 on 24 December 2026.** The workflow verified the Stage 3 identity root, 69-FK state, retired triggers, eight provisioning/verification RPC permissions, exact Production Worker/D1 bindings, Production DB2 provisioning key, active SendPulse Free provider, quota and email-verification settings. It confirmed `SUPABASE_PROVISIONING_ENABLED=true` while `AUTH_SIGNUP_DISABLED=true`, skipped a repeat deployment, and completed read-only postflight. Do not rerun activation as a new operation or manually change either flag. Stage 3 DDL must not be reapplied.

Preconditions before provisioning can be enabled:
- Complete Section 1 first: configure the Production SendPulse SMTP Free provider row through the one-time email bootstrap, verify the returned Free-plan/quota result, then remove `AUTH_EMAIL_BOOTSTRAP_TOKEN`. This does not send an email or enable signup/provisioning.
- Install only the Production DB2 server-side provisioning API key as Worker secret `SUPABASE_PROVISIONING_API_KEY`. This key must never reach browser code, source control, build logs or chat. Do not copy a staging key and do not use the Supabase Management API PAT.
- Keep `AUTH_SIGNUP_DISABLED=true`. General Better Auth email signup, Google/GitHub social signup and the frontend must remain closed; only the one-time internal owner endpoint is allowed to create the pinned first account.
- Confirm the DB2 project URL, the dedicated Production Worker/D1/hostname and staging isolation. The Stage 3 identity root must still be empty, exactly 69 validated app FKs must target `private.app_users`, none may target `auth.users`, all three legacy Auth triggers must remain absent, and the eight provisioning/verification RPC ACLs must retain the verified service-role/private-helper boundary.

Then run the dedicated owner-gated GitHub Actions workflow:

`.github/workflows/auth-cloudflare-production-provisioning-enable.yml`

- Open [GitHub Actions workflow](https://github.com/taufx98/sykabelajar4.0/actions/workflows/auth-cloudflare-production-provisioning-enable.yml) in the repository and select **Run workflow** on branch `security/auth-poc-stage-1`.
- Enter the exact confirmation: `ENABLE-PRODUCTION-PROVISIONING-sykabelajar-auth-prod-DB2-IDENTITY-ROOT-SENDPULSE`.
- The workflow requires the owner-only Cloudflare account/token and Production DB URL bindings plus `SUPABASE_PROVISIONING_API_KEY`; it rechecks the identity root, 69 FK state, legacy triggers, RPC ACLs, active SendPulse Free provider/quota, consumed email-bootstrap marker, required email verification, exact Worker/D1/hostname, and staging isolation.
- It must change only `SUPABASE_PROVISIONING_ENABLED=true` while preserving `AUTH_SIGNUP_DISABLED=true`. Do not flip the flag manually and do not reuse the closed-Worker deploy workflow. If any gate fails, leave provisioning disabled and fix only the specific failed prerequisite.

After the workflow reports success, verify the Worker runtime variables and DB2/D1 postflight without exposing secret values. Only then proceed to Section 3 for the single pinned owner account. Do not apply issuer guards until the real owner OIDC resource token has been accepted, and do not create any other Production account.

**No account/application-data backup, checksum attestation, legacy-user preservation or data restore is required or permitted.** Do not copy old account UUIDs, `legacy_reference` tombstones, profiles, roles or user-linked rows. Do not copy staging provisioning credentials. Stop on any catalog drift, unexpected FK action, permission regression or partial provisioning workflow; never improvise a Production repair.

## 3. Create the one permitted owner account — public signup stays closed

The first-account route has a separate temporary owner token and exact email allowlist. It also requires the Production provisioning secret, the active SendPulse provider, required email verification and an entirely empty Better Auth D1 identity state.

This is the first Better Auth-only Production identity and therefore the documented point of no return. Before calling the endpoint, confirm that the approved zero-start cleanup, empty identity root, 69-FK cutover and provisioning gates all passed. Accept that recovery after this point is a Better Auth-compatible code/configuration rollback or forward fix—not restoration or re-import of legacy/demo accounts or application data. No external account-data backup checksum is required.

After Sections 1 and 2 pass, install these temporary Production Worker secrets:

- AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN: a random 32-byte-or-stronger value.
- AUTH_FIRST_ACCOUNT_EMAIL: the one exact owner email allowed to register. It must be an address the owner controls and can verify.

Do not put these values in Git, Actions logs, SQL or chat. Never set AUTH_SIGNUP_DISABLED=false. The normal HTTP Better Auth handler, social signups and application frontend remain signup-disabled. Only the internal handler creates a transient server-side Better Auth instance for one direct signUpEmail API call.

Run from a trusted local terminal. Keep all input values in a secure password manager/environment and do not echo them:

    umask 077
    payload="$(jq -n \
      --arg name "$OWNER_NAME" \
      --arg email "$AUTH_FIRST_ACCOUNT_EMAIL" \
      --arg password "$OWNER_ACCOUNT_PASSWORD" \
      '{name:$name,email:$email,password:$password}')"

    curl --fail-with-body --silent --show-error \
      --request POST \
      --header "Authorization: Bearer $AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN" \
      --header 'Content-Type: application/json' \
      --data-binary "$payload" \
      'https://auth-prod.sykabelajar.my.id/_internal/bootstrap-first-production-account'

    unset payload OWNER_ACCOUNT_PASSWORD AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN

The password must be 12–128 characters. The endpoint only accepts the email matching AUTH_FIRST_ACCOUNT_EMAIL. It consumes its D1 marker before calling Better Auth so that an ambiguous partial failure cannot be retried blindly. A 202 response means Better Auth accepted the signup and the verification request; it does not mean the account is already verified or has an active session.

If the endpoint reports FIRST_ACCOUNT_CREATE_OR_VERIFICATION_DELIVERY_UNCONFIRMED or another manualInspectionRequired error, **do not retry**. The marker may already be consumed and the account may have been partially created. Inspect D1 users/accounts/verifications/sessions and the marker with SELECT-only queries first.

### Complete the six-digit verification

The Better Auth Email OTP plugin sends the verification code through the configured SendPulse provider. The code is numeric, expires in five minutes and allows three attempts.

After receiving the code, verify it against the exact owner email through the Production Better Auth endpoint (from the trusted terminal):

    umask 077
    verify_payload="$(jq -n \
      --arg email "$AUTH_FIRST_ACCOUNT_EMAIL" \
      --arg otp "$OWNER_EMAIL_OTP" \
      '{email:$email,otp:$otp}')"

    verify_status="$(curl --silent --show-error \
      --output "$VERIFY_RESPONSE_FILE" \
      --write-out '%{http_code}' \
      --cookie-jar "$OWNER_COOKIE_JAR" \
      --request POST \
      --header 'Content-Type: application/json' \
      --data-binary "$verify_payload" \
      'https://auth-prod.sykabelajar.my.id/api/auth/email-otp/verify-email')"

    unset verify_payload OWNER_EMAIL_OTP
    test "$verify_status" = "200"

    curl --silent --show-error \
      --cookie "$OWNER_COOKIE_JAR" \
      'https://auth-prod.sykabelajar.my.id/api/auth/get-session' \
      --output "$SESSION_RESPONSE_FILE"

    jq -e '.user.emailVerified == true and (.user.id | type == "string")' \
      "$SESSION_RESPONSE_FILE" >/dev/null
    OWNER_BETTER_AUTH_UUID="$(jq -r '.user.id' "$SESSION_RESPONSE_FILE")"

Keep cookie jar and response files local with restrictive file permissions; never paste or publish their contents. The owner must confirm the session UUID and emailVerified=true. The email-verification callback then projects the same UUID into private.app_users and writes email_verified_at using the trusted server-side provisioning RPC. Verify that row with SELECT-only SQL. Never set emailVerified or email_verified_at manually.

### Verify the genuine Production token before issuer restrictions

From the same verified owner session, use the already-registered Production Custom OIDC and the approved PKCE/resource-token flow. Verify the token's exact issuer https://auth-prod.sykabelajar.my.id/api/auth, expected application audience, ES256 signature against the Production JWKS, and UUID sub matching Better Auth user.id, D1 projection and private.app_users.id. Use a safe authenticated read of only the owner's own DB2 profile to prove OIDC/Data API acceptance. Never fabricate a JWT or paste the token/cookie into chat.

Only after that real token succeeds, and after receiving a **separate explicit owner approval for the Production issuer/security DDL**, apply the reviewed guard sequence in the same order used by the schema-only baseline workflow. The workflow itself is disposable-only and does not authorize Production execution:

1. `docs/security/AUTH-STAGE-3-ISSUER-RESTRICTION-DRAFT.sql` — creates the 61 restrictive Better Auth issuer policies and updates the shared role gate.
2. `docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql` — hardens the Admin, organizer and collective Realtime SECURITY DEFINER paths.
3. `docs/security/AUTH-STAGE-7-ORGANIZER-SERIAL-ISSUER-GUARDS-DRAFT.sql` — the six organizer competition/serial issuer-bound RPC changes.
4. `docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql` — the additional 65 user-bound SECURITY DEFINER RPCs.
5. `docs/security/AUTH-STAGE-7-DAILY-REWARD-HELPER-ACL-DRAFT.sql` — tightens the direct helper EXECUTE boundary.
6. `docs/security/AUTH-STAGE-7-OWNER-SCOPED-PAYMENT-ISSUER-GUARDS-DRAFT.sql` — two owner-scoped checkout RPC guards.
7. `docs/security/AUTH-STAGE-7-POST-STAGE3-USER-RPC-ISSUER-GUARDS-DRAFT.sql` — ten post-Stage-3 payment/voucher/registration/teacher-monitor RPC guards.
8. Apply the separately reviewed `supabase/migrations/20261125103000_fix_admin_create_organizer_pgcrypto_search_path.sql` only after its exact source/metadata/ACL preflight. The disposable workflow places it after the post-Stage-3 user-RPC draft.

Run the matching regressions and postflight from `.github/workflows/auth-schema-baseline.yml` in its exact order, including `scripts/auth-migration/stage3-issuer-guard-regression.sql`, the Stage 7 post-Stage-3 user-RPC regression, the organizer/payment/profile/portal and daily-reward ACL checks, plus the full 61-policy and SECURITY DEFINER metadata/ACL comparisons. Confirm legacy/untrusted issuers are denied, the genuine Production Better Auth owner succeeds on the expected paths, all function owners/search_path/ACLs remain exact, and the protected app/portal paths still pass. The first-Admin grant must not run before every required regression passes. **Do not run any of these Production DDL drafts merely because the disposable baseline passed; the separate explicit issuer/security DDL approval is mandatory.**

After verification, remove temporary AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN and AUTH_FIRST_ACCOUNT_EMAIL secrets from the Production Worker. Keep the one-time D1 marker. Do not open general public signup.

## 4. Grant the first Admin role

Only after the owner session is verified, DB2 projection is confirmed, the real Production token passes the OIDC/Data API check, and both issuer-guard drafts plus the regression pass:

1. Open the verified Production DB2 SQL Editor for project mvdczyitbkxkldjughor as postgres.
2. Run docs/security/AUTH-PRODUCTION-FIRST-ADMIN-BOOTSTRAP-DRAFT.sql once, replacing only the UUID sentinel with OWNER_BETTER_AUTH_UUID from that same verified Production session.
3. The SQL refuses to run unless all 69 FKs target private.app_users, none target auth.users, all 61 restrictive issuer guards match, identity_origin='better_auth', email_verified_at is non-null and the matching profile exists.
4. It inserts one active admin role for that Better Auth UUID. It does not create an identity, write auth.users, forge email verification or inherit any legacy/demo admin assignment; only the fresh verified Better Auth owner receives the new Admin grant.
5. Verify the grant with SELECT-only SQL, sign out/in and confirm the Admin session and Admin Settings path. Send a test mail only to the signed-in Admin address after the owner confirms the sender configuration.

## 5. Remaining Production gates

- No pinned Production owner account has been created. The next operation is to install a fresh `AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN` and the exact owner-controlled `AUTH_FIRST_ACCOUNT_EMAIL`, then call `/_internal/bootstrap-first-production-account` once.
- No OTP has been sent or verified; no real owner Production session or OIDC resource token has been accepted.
- No issuer restriction, SECURITY DEFINER/user-RPC issuer guard or first Admin grant has been applied in Production. These require the genuine owner token first and separate explicit approval for Production issuer/security DDL.
- Temporary first-account bootstrap token and owner email allowlist must be removed after successful owner creation and verification.
- Production Google/GitHub OAuth credentials, explicit provider linking, frontend opt-in/Pages release, full Production smoke tests, monitoring and rollback observation remain pending.
- No account/application data backup, old account restoration or legacy data import is permitted or required. Do not change `AUTH_SIGNUP_DISABLED` to false merely to create the owner.

The first owner account is the Production identity point of no return. Do not create a shared `admin/admin` account or grant Admin early. Use the owner's own email and a strong unique password stored outside chat; grant Admin only after the issuer guards and regressions have passed.
