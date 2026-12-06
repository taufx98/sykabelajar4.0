# Current provider and Stage 7 instruction — 6 December 2026

## Superseding owner directive — 23 November 2026 (highest priority)

This directive overrides every older instruction in this runbook that asks to back up, retain, export, restore, re-home, or migrate existing account/application data:

- SYKABELAJAR starts from a clean zero-user/zero-test-data state. Do not migrate, import, merge, backfill, or attach any old Supabase Auth account, password, identity, session, profile, role, referral, wallet, order, registration, exam, participant, or other user-linked data to a fresh Better Auth identity.
- Do not create or require a new account/user/application-data backup, row export, or data restore for this cutover. The historical November 14 archive is not a prerequisite, migration source, or rollback requirement. Never restore it for this project start.
- Schema-only catalog export to a disposable local PostgreSQL instance is allowed for code/security acceptance, provided it contains no application rows, account rows, credential values, or other user data.
- Treat existing demo/test accounts and user-linked test records as disposable. Keep only reviewed application schema and explicitly required system/configuration records; do not assume business/test rows must be retained.
- Do not run a destructive Production reset, bulk TRUNCATE/DELETE, FK switch, or account cleanup until its table allowlist, dependencies, preservation exceptions, zero-state assertions, and execution order are reviewed in a separate plan. Production execution remains blocked until that exact operation is approved.
- New users must be provisioned with fresh Better Auth UUIDs and fresh application profiles/roles. Matching an old email must never inherit the old UUID, role, profile, wallet, referral, or activity.

The older backup and application-row-preservation sections below are historical records only wherever they conflict with this directive.

**SendPulse is the only currently configured and tested transactional-email provider.** The email-routing implementation remains configurable, but no additional provider may be activated or receive credentials without the owner's explicit instruction.

**Latest isolated rehearsal — 22 November 2026:** PR [#210](https://github.com/taufx98/sykabelajar4.0/pull/210) merged as `440a75bbd77cc486a277661f336eb2464e08f285`. Auth Worker CI [#44968023698](https://github.com/taufx98/sykabelajar4.0/actions/runs/44968023698), Supabase Local Auth Claims CI [#44968023980](https://github.com/taufx98/sykabelajar4.0/actions/runs/44968023980), and read-only staging preflight [#44968023648](https://github.com/taufx98/sykabelajar4.0/actions/runs/44968023648) passed. Auth Production Schema Baseline [#44968023703](https://github.com/taufx98/sykabelajar4.0/actions/runs/44968023703) passed all 50 steps using a read-only Production schema export and a disposable PostgreSQL 17.6 restore. The Stage 5 ACL draft removed browser-role/PUBLIC privileges only inside the disposable restore, confirmed no CRUD/TRUNCATE/REFERENCES/TRIGGER access remained for anon/authenticated, and preserved service_role/postgres CRUD. This run did not execute any Production DB2 DDL/DML or alter staging resources. At the time (22 November 2026), the 23-table RLS and 202-function SECURITY DEFINER reviews were still pending; later acceptances are recorded in the dated Stage 7 sections below.

PR #197 and staging D1 migration 0014 remain accepted; the staging Worker version and its SendPulse account/identity state are preserved. Production OIDC is registered exactly once in DB2 by [#44349164162](https://github.com/taufx98/sykabelajar4.0/actions/runs/44349164162), attempt 2. The disposable 69-FK/identity-root/issuer/rollback and Stage 5 Edge rehearsal passed in [#44571272221](https://github.com/taufx98/sykabelajar4.0/actions/runs/44571272221), with the expanded 50-step baseline in [#44682199208](https://github.com/taufx98/sykabelajar4.0/actions/runs/44682199208). PR [#199](https://github.com/taufx98/sykabelajar4.0/pull/199) corrected Production bootstrap JSON type guards; Auth Worker CI [#44841123194](https://github.com/taufx98/sykabelajar4.0/actions/runs/44841123194) and post-merge CI [#44841281657](https://github.com/taufx98/sykabelajar4.0/actions/runs/44841281657) passed, as did read-only staging preflight [#44841281592](https://github.com/taufx98/sykabelajar4.0/actions/runs/44841281592). The owner-dispatched Production Worker update [#44833402559](https://github.com/taufx98/sykabelajar4.0/actions/runs/44833402559), attempt 2, deployed Worker version `b3bb0c0c-8a32-4e87-9027-06a4950cd306`. Hosted postflight confirmed runtime/JWKS/PKCE/CORS/closed signup and matching before/after D1, secret-name and staging snapshots. The attempt's red conclusion is isolated to final runner-temp cleanup; deploy and all postflight checks passed.

---

# Stage 7 — Better Auth Production Cutover Runbook

**Status as of 6 December 2026: Stage 7 manual SECURITY DEFINER review remains accepted at 202/202 (100%); owner-confirmed staging registration/login through Google/Gmail and GitHub remains accepted; the latest disposable Auth Production Schema Baseline passed 90/90 on commit `055f679b006cd1ef528dc371681b1edff5ae0d9b`; and Local Auth Claims CI passed. The tracked Stage 7 checklist remains 18/27 (66.7%). The owner has approved a fresh zero-start target and free-only infrastructure; exact row-level operation approval and Production GO-LIVE remain NO-GO.** PR #450 has merged the dormant Production frontend source support: exact app/Worker/DB2 allowlist, separate Production-only opt-in and staging-only Admin configuration panels. This is code readiness only; the Production flag remains absent/false, no Pages variables were changed and no Production frontend deployment or cutover occurred. Production OIDC is registered and the dedicated closed Production Worker is deployed, but neither owner bootstrap route has been invoked. No Production DB2 DDL/DML, sender credential/provider row, bootstrap token, owner account, provisioning enablement, OTP/email, Admin grant or frontend switch has been created. Production bootstrap and release remain separately gated.

This document follows the owner-approved one-time promotion recorded in [AUTH-PRODUCTION-PROMOTION-DECISION-2026-11-14.md](AUTH-PRODUCTION-PROMOTION-DECISION-2026-11-14.md). It defines the controlled release sequence for the agreed Better Auth-only, fresh-account authentication model. It is not a production migration, deployment, DNS change, secret operation, account reset, or cutover authorization. Production steps require all GO gates below plus explicit owner approval for the cutover window.

## Free-only infrastructure constraint — owner-approved 6 December 2026

The owner directed that no new recurring cost, paid tier, paid add-on, or usage overage be introduced for Better Auth. Use the existing Supabase `sykabelajar` organization on Free (verified through the connected Supabase organization record); keep the existing two projects only. The GitHub repository is public, so use only standard runners. Keep Cloudflare Workers/Pages/D1 on Free and stop/reject work at quota rather than upgrading. Cloudflare account billing tier could not be verified through the connected tools and must be checked in the owner dashboard before any release.

SendPulse SMTP Free is the only provider in the Production bootstrap scope. The published Free limits are 50/hour, 400/day and 12,000/month. The Production implementation in PR #457 now calls the official account-balance endpoint `GET /user/balance/detail` and requires `smtp.tariff_name=SMTP Free`, `email_qty=12000`, `qty_per_hour=50`, and a positive `email_qty_left` before bootstrap. The live account-level `email_qty_left` is rechecked before every Production email, so staging or other applications that share the same SendPulse account reduce the available Production allowance too; D1 additionally reserves per-Worker hourly, daily and monthly counters. Production bootstrap disables automatic failover, the Worker rejects any Production email mode other than `managed`, requires exactly one pinned SendPulse route, and both Admin save/configure operations reject alternate providers or relaxed/zero quotas. At quota exhaustion or when account-plan verification fails, delivery is rejected/deferred until quota resets; no paid failover is attempted. These are source changes only until PR #457 is merged and the closed Worker is separately owner-approved for deployment.

This free-tier choice does not alter the in-app `FREE/PREMIUM/PRO` catalog or authorize any payment/catalog edits. Existing domain renewal is an independent registrar cost. No Production billing-plan change or resource creation is authorized.

## 1. Live environment snapshot — reviewed 18 November 2026

### Supabase projects

| Environment | Project | Plan / PostgreSQL | Identity status |
|---|---|---|---|
| Production DB2 | mvdczyitbkxkldjughor | Free / 17.6 | Last documented read-only inventory (20 Nov 2026) showed legacy/demo Auth and user-linked rows; these are excluded from the fresh-start target; Stage 3 identity root and FK cutover not applied |
| Auth staging | ydamszdfsxqisanazdkb | Free / 17.11 | Isolated identity fixture; accepted staging users and roles remain intact |

The successful schema-only baseline is not a data backup. Per the 23 November owner directive, do not create, require, verify or restore an account/application-data archive for this cutover. Only schema/catalog metadata may be exported into the disposable PostgreSQL restore, which must contain zero Auth, profile, credential and user-linked rows.

### Cloudflare authentication resources

- **Staging remains the protected accepted environment:** Worker `sykabelajar-auth-poc`, D1 `sykabelajar-auth-poc` (UUID `7a4f9008-a1c6-42b6-8a04-abde12699248`) and hostname `auth.sykabelajar.my.id` stay paired. Do not promote or rebind this Worker.
- **Production D1:** `sykabelajar-auth-prod` (UUID `6d4dc7b5-8e71-4fdc-9cda-3230e49951c7`). Guarded schema workflow [#44341594485](https://github.com/taufx98/sykabelajar4.0/actions/runs/44341594485) completed successfully on 18 November. It confirmed migrations 0000–0010, 23 expected tables, email verification required, one default failover settings row, and zero Better Auth users/accounts/sessions/verifications/OAuth tokens/email-provider accounts. It did not deploy a Worker, set secrets, change DNS, enable provisioning, or switch the frontend.
- The one-time D1 migration authorization marker was committed on 18 November (`c073938e7f0564d9bb2422dec6d8ffc250a03045`); guarded run [#44341594485](https://github.com/taufx98/sykabelajar4.0/actions/runs/44341594485) completed successfully and confirmed `No migrations to apply` on the final verification pass. Production D1 is at exactly 0000–0010 with the expected empty identity/provider state. The migration did not deploy a Worker, change DNS, set secrets, alter Supabase DB2, or switch the app.
- **Dedicated Production Worker:** `sykabelajar-auth-prod` was initially created on `auth-prod.sykabelajar.my.id` by [#44347403101](https://github.com/taufx98/sykabelajar4.0/actions/runs/44347403101), with its own Production D1 and three Production-only secrets. Initial hosted checks passed in [#44348084987](https://github.com/taufx98/sykabelajar4.0/actions/runs/44348084987). The closed Worker source update was deployed by [#44833402559](https://github.com/taufx98/sykabelajar4.0/actions/runs/44833402559), attempt 2; current Worker version is `b3bb0c0c-8a32-4e87-9027-06a4950cd306`. Postflight confirmed health, discovery, ES256 JWKS, PKCE S256, exact CORS, required email verification and public signup HTTP 503. Production D1 migration history and identity/provider data, Production secret-name bindings and staging Worker/D1/domain were unchanged. Production Custom OIDC remains registered exactly once by [#44349164162](https://github.com/taufx98/sykabelajar4.0/actions/runs/44349164162). The Worker is live but remains disconnected from the Production frontend.
- The previous same-Worker promotion plan is retired. The old `auth-cloudflare-production-worker-promote.yml` job is disabled in the preparation branch because it would replace the staging Worker/D1 binding.

### Release availability

The website is still in progress and has not been publicly released. No scheduled public maintenance window is needed for this preparation/cutover. That does not mean a live route switch is risk-free: keep signup closed until the new Production issuer, sender, identity projection and app checks are accepted. Do not promise zero interruption after public release.

### Owner-operated staging acceptance

The owner reported 5/5 passed: session/Data API/profile/role isolation; PKCE resource-token re-issuance on the same session and UUID; private Storage ownership; private Realtime topic isolation; and shared ES256 verifier checks. The owner also confirmed the staging SendPulse test email reached the inbox after PR #192. These are staging-only proofs; do not rerun unless a concrete regression appears.

## 2. Production isolation plan — preserve the accepted staging environment

The previous plan to promote `sykabelajar-auth-poc` in place is **retired**. Both environments previously pointed at the same Worker resource and hostname; deploying the Production config there would disconnect the working staging D1 and change the issuer serving the accepted staging environment. Never run the old promotion job or rebind the staging Worker.

1. Keep staging unchanged: `sykabelajar-auth-poc` + D1 `sykabelajar-auth-poc` + `auth.sykabelajar.my.id`.
2. Read the live Production D1 ledger after the owner-authorized migration action. Require exactly migrations 0000–0010, 23 expected tables, email verification policy `email_verification_required=1`, one failover-enabled routing row, and zero user/account/session/verification/OAuth token/provider-account rows.
3. Create a **new** Worker `sykabelajar-auth-prod` with only Production D1, Production DB2 URL, closed public signup and disabled provisioning. Bind it to the new custom hostname `auth-prod.sykabelajar.my.id`; do not attach or reassign `auth.sykabelajar.my.id`.
4. Generate fresh Production-only Better Auth, provider-encryption and email-encryption secrets for the new Worker. Never copy staging secrets or delete staging Worker secret bindings.
5. Verify Production health, discovery, issuer, public ES256 JWKS, PKCE S256, exact CORS, closed signup, zero identities and D1 binding. Re-read staging Worker/D1/hostname metadata and require no change.
6. Register only `https://auth-prod.sykabelajar.my.id/api/auth` as the Production DB2 Custom OIDC issuer after the new Production Worker passes hosted checks. Keep the staging Supabase OIDC provider pinned to the staging issuer.
7. Apply Stage 3 Production DB2 identity/FK/issuer work only after OIDC and the real Production token checks pass. Enable provisioning only after wrapper/grant/issuer checks; then complete the one-time verified first-admin bootstrap.
8. Configure a Production-only sender and prove real numeric OTP verification and password-reset email delivery. Keep public signup closed until these proofs pass.
9. Update only the Production frontend auth endpoint to `https://auth-prod.sykabelajar.my.id` after all backend gates pass; verify login/session/token/RLS/Storage/Realtime/Edge smoke coverage and rollback readiness.

The isolated Production Worker creation workflow is `.github/workflows/auth-cloudflare-production-worker-create.yml`. Its one-time owner marker `.github/auth-ops/CREATE-PRODUCTION-AUTH-WORKER-0001` has been consumed; do not recreate or rerun it, as it would redeploy and rotate the Production secrets. The read-only verification workflow `.github/workflows/auth-cloudflare-production-worker-smoke.yml` and its marker `.github/auth-ops/VERIFY-PRODUCTION-WORKER-SMOKE-0001` confirmed the deployed state in [#44348084987](https://github.com/taufx98/sykabelajar4.0/actions/runs/44348084987). The follow-up inventory preflight [#44347784875](https://github.com/taufx98/sykabelajar4.0/actions/runs/44347784875) separately confirmed Cloudflare custom-domain pairing and Worker/D1 binding for both staging and Production.

## 3. Production authentication configuration

- The Production issuer is `https://auth-prod.sykabelajar.my.id/api/auth`; the staging issuer remains `https://auth.sykabelajar.my.id/api/auth`. Read the exact issuer and jwks_uri from the live dedicated Production Worker's discovery document before registering anything.
- Register the Production Custom OIDC issuer only in Production DB2 through Supabase Dashboard → Authentication → Sign In / Providers → Third-Party Auth → Custom OIDC (or the guarded Management API workflow). Never register the staging issuer in Production or the Production issuer in staging.
- **Production OIDC registration passed (19 November 2026):** guarded run [#44349164162](https://github.com/taufx98/sykabelajar4.0/actions/runs/44349164162), attempt 2, registered and read-back verified exactly one Custom OIDC integration in DB2 `mvdczyitbkxkldjughor` for issuer `https://auth-prod.sykabelajar.my.id/api/auth`. Integration ID: `def142a5-e811-446a-9e7d-db21c093ed2a`. The hosted issuer discovery, PKCE S256, and public ES256/P-256 JWKS guards passed; the workflow confirmed `staging_project_touched=false` and `application_data_touched=false`. This proves the DB2 integration exists; it does **not** yet prove a real Production user token can be exchanged/accepted. Complete that test only after the identity/provisioning and first-admin gates provide a genuine verified Production session.
- Verify HTTPS discovery, ES256 asymmetric signatures, key ID (kid), UUID sub, PostgreSQL role claim authenticated, exact issuer, expected audience and expiry. Test wrong issuer, wrong audience, invalid signature, expired token, unknown kid and missing subject.
- For JWKS/key rotation, publish overlapping public keys, allow Supabase up to 30 minutes to observe the change, and retain the old public key until old access tokens have expired plus the propagation window. Never export the private signing key from D1.
- Keep Production email verification required. SendPulse remains the approved and tested primary transactional-email provider. Its owner-only bootstrap handler is included in deployed Worker version `b3bb0c0c-8a32-4e87-9027-06a4950cd306` but has not been invoked. `AUTH_EMAIL_BOOTSTRAP_TOKEN` is absent, no Production SendPulse API key/provider row is configured, and no email has been sent. After separate sender setup, the endpoint verifies the SendPulse API key through a read-only statistics request and stores it encrypted; it does not send a message or open signup/provisioning. Do not paste credentials into chat/source control or forge `emailVerified`.
- The first-admin/email bootstrap loop remains split into two separately guarded steps. Both Production bootstrap handlers are in the deployed closed Worker source but remain uninvoked: the SendPulse sender token/API key is absent, and the first-account route remains unavailable while `SUPABASE_PROVISIONING_ENABLED=false` and no owner allowlist/token/DB2 provisioning key exists. The verified Production Admin grant SQL draft `docs/security/AUTH-PRODUCTION-FIRST-ADMIN-BOOTSTRAP-DRAFT.sql` has passing local contract coverage [#44681672972](https://github.com/taufx98/sykabelajar4.0/actions/runs/44681672972) and is included in the expanded disposable baseline. It grants `admin` only to an existing verified Better Auth identity in `private.app_users` after the 69-FK/issuer-guard cutover; it does not create the owner account.
- Supabase Auth remains a platform dependency where required by Supabase services; do not disable the service as part of this cutover. Legacy/demo Auth identities and user-linked data are not imported into Better Auth and are not part of the target zero-start state. Issuer guards must reject legacy Supabase Auth tokens on protected application surfaces.

Official Supabase references: [Custom OIDC](https://supabase.com/docs/guides/auth/third-party/custom-oidc) and [Third-party Auth overview](https://supabase.com/docs/guides/auth/third-party/overview).

## 3A. Staging social-provider callback registration — Google/Gmail + GitHub

The Better Auth social-provider callbacks are hosted on the authentication Worker, not on the staging website:

- Google Cloud OAuth Web client — Authorized redirect URI: `https://auth.sykabelajar.my.id/api/auth/callback/google`
- GitHub OAuth App — Authorization callback URL: `https://auth.sykabelajar.my.id/api/auth/callback/github`

These values are derived from the staging Better Auth base URL `https://auth.sykabelajar.my.id` and its `/api/auth` base path. Better Auth's default social callback route is `/api/auth/callback/{provider}`; do not point the Google or GitHub console callback at the website's `/auth/oidc/callback`.

The similarly named `OAUTH_CALLBACK_URL` / `OAUTH_STAGING_CALLBACK_URL` value `https://staging.sykabelajar.my.id/auth/oidc/callback` is a separate relying-party callback for the first-party Supabase resource-token OIDC client. It is not the Google/GitHub provider callback.

The hosted staging E2E gate verifies that provider discovery returns exactly Google and GitHub, the login page displays those two buttons, and initiating each social flow returns the correct provider authorization host, state parameter, exact Worker callback URI, and Secure/SameSite=Lax state cookie. Those automated checks stop before external consent. Separately, on 5 December 2026 the owner explicitly confirmed successful real staging registration and login through both Google/Gmail and GitHub. Treat the external consent, callback and social login path for both providers as owner-accepted; do not ask the owner to repeat these tests.

## 3B. Staging hosted OAuth browser acceptance — 5 December 2026

Post-merge Better Auth staging browser smoke [#47506447918](https://github.com/taufx98/sykabelajar4.0/actions/runs/47506447918) completed successfully on staging commit `d8607a275e02d8bd09805b4e7aea2639866f15c3`: **20/20 Playwright tests passed**.

The run confirmed:
- Live provider discovery returned exactly `google,github`.
- The deployed `/login` page displayed Google/Gmail and GitHub only; Telegram was not a sign-in option.
- Google OAuth initiation returned the provider authorization URL at `accounts.google.com`, with state, the exact `/api/auth/callback/google` redirect URI and a Secure/SameSite=Lax state cookie.
- GitHub OAuth initiation returned the provider authorization URL at `github.com`, with state, the exact `/api/auth/callback/github` redirect URI and a Secure/SameSite=Lax state cookie.
- Email/password, registration UI, verification readiness, social onboarding prompt, CORS and auth recovery browser checks also passed.

This is an actual hosted staging browser proof of OAuth initiation, provider callback URL selection and state-cookie handling. The browser tests deliberately stop before following the authorization URL to the third-party consent page; considered alone, they do **not** prove completion of external consent, provider callback exchange, social identity creation, email OTP verification or a logged-in session. The separate owner-run confirmation recorded below supplies the missing real-world evidence for Google/Gmail and GitHub registration/login.

The run created no Better Auth user, account, session or email challenge. No Worker deployment, D1 migration, Production DB2 operation, Production secret, DNS or frontend auth switch was performed by this test.


### Follow-up hosted browser regression — 5 December 2026

After PR [#441](https://github.com/taufx98/sykabelajar4.0/pull/441) merged as `b7815b4b3b74503df0ec102c2bf5621c7c15e447`, staging browser smoke [#47525469289](https://github.com/taufx98/sykabelajar4.0/actions/runs/47525469289) passed **21/21 Playwright tests** on the exact matching Cloudflare Pages staging deployment. Post-merge Auth Worker CI [#47525469288](https://github.com/taufx98/sykabelajar4.0/actions/runs/47525469288) also passed, including Worker security contracts, local D1/OAuth flow checks, staging/Production Worker bundle dry-runs, frontend lint, typecheck and build.

The follow-up run additionally verified that:
- The unlinked Google consent dialog appears only for the explicit `signup_disabled` result; cancelling does not send a signup request.
- The GitHub `Daftar baru` action sends `requestSignUp=true` and returns to profile completion.
- An `account_not_linked` result is treated as an existing-account conflict, displays the original-method/linking guidance, and does not offer duplicate signup.
- Both live Google and GitHub OAuth-start POSTs returned successful authorization URLs, correct provider hosts and callback URIs, state parameters and Secure/SameSite=Lax state cookies. The earlier 503 assertions did not recur.
- The bounded sign-in timeout test stalls only its intended credential POST; safe session/provider reads are stubbed.

The owner has explicitly confirmed successful real staging registration **and login** through both Google/Gmail and GitHub. This supersedes the earlier narrower note that mentioned only email/password and GitHub. The combined interactive social-provider acceptance is therefore complete and is checked in the Stage 7 checklist. This confirmation does not independently establish the separate authenticated existing-account link/unlink management flow; that remains governed by its own contract and UI checks.

The 21-test run created no persistent Better Auth user, account, session or email challenge. No Auth Worker deployment, D1 migration, Production DB2 operation, Production secret, DNS or frontend auth cutover was performed by the smoke test. The Pages deployment was the staging branch preview for the exact tested commit.

## 3C. Google/GitHub explicit signup and account-linking boundary — 5 December 2026

The Better Auth social identity boundary has a source-contract regression guard in `services/auth-worker/tests/social-onboarding-contract.test.mjs`, accepted by Auth Worker CI after PR [#438](https://github.com/taufx98/sykabelajar4.0/pull/438) merged as `5d4f6acd8ad5974199b800aa12b8d55a9d34aca9). Post-merge Auth Worker CI [#47508060342](https://github.com/taufx98/sykabelajar4.0/actions/runs/47508060342) and read-only Cloudflare staging preflight [#47508060352](https://github.com/taufx98/sykabelajar4.0/actions/runs/47508060352) passed.

The accepted contract pins these rules for both Google and GitHub:
- `disableImplicitSignUp=true`: the normal login request cannot create an identity implicitly.
- `requireEmailVerification` follows the mandatory Better Auth email-verification policy.
- `accountLinking.disableImplicitLinking=true` and `allowDifferentEmails=false`: an existing account is not silently merged through a different provider or email.
- A login attempt does not send `requestSignUp=true`. An unlinked social identity is returned to the login page for an explicit choice; only the user's `Daftar baru` action or the registration page sends `requestSignUp=true`.
- `allowUnlinkingAll=false`: the provider policy does not allow every login method to be removed from an account.

The existing hosted browser suite also verifies that canceling the unlinked Google prompt creates no social signup request, while the GitHub `Daftar baru` action sends an explicit signup request and returns to `/auth/complete-profile`. These are source/browser-flow tests and do not create persistent staging accounts in the smoke run. Separately, the owner confirmed real registration and login with both Google/Gmail and GitHub on staging on 5 December 2026; this closes the interactive social-provider acceptance item. The separate account-linking management flow is not being inferred from that confirmation.

## 3D. Production Google/GitHub provider configuration — separate from staging

The owner has already completed real staging registration and login with Google/Gmail and GitHub. Do not repeat those staging tests. Production OAuth has a separate issuer, callback URLs and Worker credentials.

The Production Better Auth callbacks are:
- Google: `https://auth-prod.sykabelajar.my.id/api/auth/callback/google`
- GitHub: `https://auth-prod.sykabelajar.my.id/api/auth/callback/github`

Do not use the staging callbacks (`auth.sykabelajar.my.id`) or the separate Supabase resource-token callback (`/auth/oidc/callback`).

After the Production owner account and Admin role exist, and before the Production frontend cutover:

1. In Google Cloud Console, open APIs & Services → Credentials, choose the existing Google OAuth Web application (or a dedicated Production client), and add the exact Production Google callback above under Authorized redirect URIs. Keep the staging URI; do not replace it. Google compares the requested redirect URI exactly.
2. In GitHub, open Settings → Developer settings → OAuth Apps → the SYKABELAJAR OAuth App. Add the exact Production GitHub callback above while retaining the staging callback. GitHub OAuth Apps now support up to 10 callback URLs and expose an Add callback URL control. Keep the required `user:email` scope enabled in the Better Auth integration.
3. Obtain the Production Client ID and Client Secret for each provider. Add these four bindings only to **Cloudflare Worker `sykabelajar-auth-prod`**, as Worker Secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET`. Never add them to Pages/frontend variables, Git, Actions logs or chat. Do not copy staging credentials unless the owner deliberately chooses one shared OAuth application; separate Production clients are preferred.
4. Add all four values in one controlled Worker Settings → Variables and Secrets change, then Deploy once. Cloudflare secret changes create a new Worker version. Verify staging Worker `sykabelajar-auth-poc`, its D1 and hostname remain unchanged.
5. Read `GET https://auth-prod.sykabelajar.my.id/api/auth/providers`. It must report exactly `google,github` and mandatory email verification. Stop if either provider is missing or any extra provider appears.

**Do not use the existing Admin "Metode Login" panel to configure Production.** `src/components/admin/LoginProvidersSettingsPanel.tsx` is explicitly staging-only and calls the staging client. Production currently runs the environment-secret configuration path: D1 migration 0007 initializes `managed_mode=0`, so Worker credentials are read from `GOOGLE_*` and `GITHUB_*` environment bindings. Do not switch Production to the D1-managed provider panel or apply migration 0011 as an improvised fix; the guarded Production Worker deployment currently requires the reviewed D1 migration set 0000–0010.

The frontend requires two independent opt-ins. The shared `VITE_BETTER_AUTH_FRONTEND_ENABLED=true` is not enough on Production: the live hostname `sykabelajar.my.id` also requires `VITE_BETTER_AUTH_PRODUCTION_ENABLED=true`, the exact Worker URL `https://auth-prod.sykabelajar.my.id`, and the exact DB2 project `https://mvdczyitbkxkldjughor.supabase.co`. Staging remains pinned to `staging.sykabelajar.my.id`, Worker `auth.sykabelajar.my.id` and project `ydamszdfsxqisanazdkb`. Unknown hosts, mismatched Worker/project pairs and generic Pages previews fail closed. The Better Auth acceptance, email-verification, login-provider and transactional-email Admin panels remain staging-only; Production provider credentials are configured through Worker Secrets and must never be placed in Pages variables. The source change adds only a dormant Production path and tests: keep the Production-only flag absent/false and do not change Pages variables or deploy until the zero-start, sender, identity, owner bootstrap, issuer-guard, Admin and release gates are explicitly approved and complete.

After the Production frontend is switched under that reviewed release, sign in first using the verified owner email/password. Link Google and GitHub from the authenticated account's explicit account-linking control; do not use social signup or allow implicit linking. Link only provider identities whose verified email matches the owner account. Then sign out and verify login through each linked provider. Public signup remains closed unless separately authorized.

## 4. Fresh-account identity consequences

The agreed design starts from zero user-linked identities and test/demo data. It does not import old Supabase Auth credentials, password hashes, identities, sessions, profiles, roles or business records. Legacy/demo rows are disposable and excluded from the Better Auth population; their removal is a separately reviewed zero-start operation, not an action performed by this preparation runbook.

**Owner directive — 23 November 2026:** the existing legacy accounts and user-linked records are disposable demo/test data. No account, password, identity, session, profile, role, referral, wallet, order, registration, exam or participant data may be migrated, imported, backfilled, merged or attached to a fresh Better Auth UUID. Keep only reviewed application schema and explicitly required system/configuration records. No old UUID, role or user-linked row may be preserved by matching email. Any Production row cleanup requires a separate table-scoped allowlist, dependency order, zero-state assertions and explicit execution approval; this runbook does not perform it.

The zero-start Stage 3 design uses `private.app_users` as the new identity root. The protected disposable baseline requires an empty identity root and empty source FK columns, then verifies all 69 FK replacements without importing legacy UUID tombstones. Do not seed tombstones from demo/test identities or user-linked application rows.

After Better Auth issuer guards are enabled, Supabase Auth JWTs are rejected on guarded application surfaces. A person registering with an email used by a legacy/demo account receives a fresh Better Auth UUID and a fresh application identity. No legacy profile, business role, referral, wallet, order, registration, exam, participant or activity row is inherited or linked.

The owner has already confirmed that the fresh-start behavior applies to the new Production population. The remaining zero-start allowlist and exact Production execution order still require review and explicit approval before any destructive operation.

## 5. Historical backup activity — superseded; not a cutover gate

The earlier November 14 full database archive/restore rehearsal is historical evidence only. Per the 23 November owner directive, it must not be used as a source for account or application-data migration, and its external checksum is not a release gate. Do not rerun the Production DB2 backup workflow, create a replacement account/data archive, or restore old rows.

The Stage 7 baseline workflow may continue to export schema and catalog metadata only for disposable acceptance. Its manifest must continue to prove that no table rows, Auth accounts, profiles, credentials, or application data are present in the export/restore fixture.

Rollback for the fresh-start release is code/configuration rollback and fail-closed routing recovery, not restoring legacy account/application rows. If a clean reset is later required, first review the exact table allowlist and dependency order; do not create an unapproved broad truncate/delete script.

## 6. Ordered Production cutover

### A. Preflight and freeze

- Confirm Production project ref, database version, migration head and current live catalog immediately before any Production DB2 DDL; no scheduled public maintenance window is needed while the site is unreleased.
- Run the read-only Auth Production Schema Baseline workflow. Require reviewed parity: 69 application FKs across 62 source tables, 109 auth.uid() policies, expected Auth/profile triggers and Auth-dependent function definitions. Stop on drift.
- Use only the schema-only disposable baseline for code/security acceptance. Do not create or require an account/application-data backup or restore; keep its fixture free of Auth, profile, credential and user-linked rows.
- Verify staging remains attached to its original Worker/D1/hostname. Separately verify the dedicated Production Worker name/hostname is unused and the exact Production D1 exists. Never read or print secret values.
- Because the site is unreleased, no public maintenance announcement is needed. Keep Production frontend routing disabled and signup closed during preparation. Legacy/demo rows remain untouched until a separately reviewed zero-start operation is approved; never import or reuse them.
- Freeze the accepted staging environment. Do not move its hostname or repeat the owner acceptance panel.

### B. Production D1, isolated Worker and OIDC — existing resources

- Production D1 sykabelajar-auth-prod (UUID 6d4dc7b5-8e71-4fdc-9cda-3230e49951c7) is already at migrations 0000–0010; guarded run #44341594485 verified the 23-table schema, mandatory email-verification row, failover defaults, canonical callback, and zero Better Auth identities/sessions/tokens/provider accounts. Do not recreate the D1 or apply staging migrations against it.
- The dedicated Production Worker sykabelajar-auth-prod was already created and deployed to auth-prod.sykabelajar.my.id. Creation run #44347403101 and hosted verification #44348084987 passed; the Worker is bound to Production D1. Do not rerun the create workflow or marker because it generates/rotates the initial Production secrets.
- Staging remains isolated on Worker sykabelajar-auth-poc, D1 sykabelajar-auth-poc and auth.sykabelajar.my.id. Never promote the staging Worker or change its route/binding/hostname.
- The closed Worker source update containing both owner-only bootstrap endpoints was deployed as version `b3bb0c0c-8a32-4e87-9027-06a4950cd306` by [#44833402559](https://github.com/taufx98/sykabelajar4.0/actions/runs/44833402559), attempt 2. The guarded workflow requires exact Production D1 migrations 0000–0010, exact Production and staging Worker/D1/hostname bindings, and before/after D1 identity/provider fingerprints. Its red conclusion is only the final runner-temp cleanup failure after postflight passed.
- The suffix 0011 in DEPLOY-PRODUCTION-AUTH-WORKER-0011 is an operations marker, not a D1 migration. After separate owner approval, run the Worker update workflow manually on security/auth-poc-stage-1 with confirmation DEPLOY-PRODUCTION-AUTH-WORKER-sykabelajar-auth-prod. It updates only the existing Production Worker; it does not create another Worker, alter D1 migrations, rotate/delete secret values, change DNS or switch the frontend. It verifies the existing secret-name inventory and staging invariants.
- Deployment keeps AUTH_SIGNUP_DISABLED=true and SUPABASE_PROVISIONING_ENABLED=false. It does not activate either route by itself. No bootstrap tokens, owner allowlist, Production SendPulse provider row or DB2 provisioning key are currently installed.
- The Production Custom OIDC integration is already registered and read-back verified exactly once by guarded run #44349164162 (attempt 2), integration id def142a5-e811-446a-9e7d-db21c093ed2a, for https://auth-prod.sykabelajar.my.id/api/auth. PKCE S256 and public ES256/P-256 JWKS checks passed. Do not rerun the registrar unless a controlled OIDC repair is specifically required. A real owner token has not yet been accepted by DB2.
- Keep the existing Production BETTER_AUTH_SECRET, AUTH_PROVIDER_ENCRYPTION_KEY and AUTH_EMAIL_ENCRYPTION_KEY. Never copy, rotate or delete staging secrets. The Production sender and DB2 provisioning secrets are separate later gates; install neither before its runbook step.

### C. Apply Stage 3 core identity foundation to Production DB2

- Immediately before any DB2 DDL, run the read-only Production schema baseline again and compare the complete live catalog with the reviewed snapshot. The 20 November read-only inventory is a checkpoint, not a substitute for this immediate preflight.
- Require a reviewed zero-start table allowlist, explicit system/configuration preservation exceptions, FK/delete dependency order, and pre/post zero-state assertions. No account/application-data backup, checksum attestation or row restore is a prerequisite.
- Generate the exact 69-FK plan from the live catalog with scripts/auth-migration/generate-app-users-fk-plan.mjs. Review all generated phases, source tables/columns, exact existing constraint names and ON DELETE/ON UPDATE/MATCH/validation/deferrability semantics. Stop on any catalog drift.
- Do not apply Production DDL until the separate zero-start cleanup plan is approved and its preflight proves that only explicitly retained system/configuration records remain. The schema-only disposable baseline must show zero rows in `private.app_users` and all 69 source FK columns; it then applies the three FK phases (NOT VALID, validation, atomic swap) without legacy tombstones. Never seed or preserve old demo/test UUIDs.
- The identity-root draft creates `private.app_users` and trusted service-role-only provisioning wrappers; it does not copy Auth credentials or business roles. It retires the three legacy `auth.users` signup/referral triggers in its own reviewed transaction. Do not migrate, retain, or attach legacy/demo Auth accounts or user-linked application rows; preserve only the explicit schema/system/configuration allowlist approved for the zero-start operation.
- Keep the two issuer-restriction drafts separate from this core step. Do not apply them until the first verified owner account has a genuine Production token and that token has passed the registered Supabase Custom OIDC/Data API acceptance check. The guarded order proven in the disposable workflow is AUTH-STAGE-3-ISSUER-RESTRICTION-DRAFT.sql followed by AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql, then the issuer regression.
- Do not switch the Production frontend or open public signup during this intermediate state. Stop on missing/orphan UUIDs, catalog drift, mismatched FK count, lock timeout, statement timeout or any regression. Do not improvise a partial migration.

### D. Enable the narrowly scoped owner provisioning path

- The SendPulse provider row must be configured first using the sender-only endpoint described in AUTH-PRODUCTION-EMAIL-AND-FIRST-ADMIN-BOOTSTRAP.md. Run it only after the guarded Production Worker code update, while SUPABASE_PROVISIONING_ENABLED=false and AUTH_SIGNUP_DISABLED=true. This operation checks the SendPulse API key and stores it encrypted in Production D1; it sends no email and does not enable signup or provisioning.
- After the Stage 3 core identity/FK cutover passes, install only the Production DB2 server-side provisioning credential in the existing Production Worker secret store. This is not SUPABASE_ACCESS_TOKEN and is not a publishable key; never expose it to the browser, Git, logs or chat.
- Verify the exact RPC signatures, PostgreSQL ownership, SECURITY DEFINER/search_path, service-role-only EXECUTE grants, Production project URL and D1-to-DB2 projection. The dedicated owner-only activation workflow is merged in PR [#202](https://github.com/taufx98/sykabelajar4.0/pull/202) at `.github/workflows/auth-cloudflare-production-provisioning-enable.yml`; its contract test is `services/auth-worker/tests/production-provisioning-enable-contract.test.mjs`. Post-merge Auth Worker CI [#44851590910](https://github.com/taufx98/sykabelajar4.0/actions/runs/44851590910) and read-only staging preflight [#44851590980](https://github.com/taufx98/sykabelajar4.0/actions/runs/44851590980) passed. The workflow file remains manual-only and is not dispatched. The 202/202 manual SECURITY DEFINER review was accepted on 4 December 2026, so that review is no longer a blocker. Remaining gates are the unapproved zero-start table allowlist/order, unapplied Stage 3 identity/FK foundation, missing Production SendPulse provider row, missing server-only `SUPABASE_PROVISIONING_API_KEY` binding and absence of a verified owner session/token. No backup checksum or user-data restore is required. It can deploy only a temporary Production config that changes `SUPABASE_PROVISIONING_ENABLED` from false to true, while preserving `AUTH_SIGNUP_DISABLED=true`; it checks the 69 application-FK cutover, retired auth.users triggers, service_role-only wrappers, exact staging/Production Worker/D1/domain bindings, D1 empty identity state and the pinned `production-sendpulse-primary` row with `SMTP Free` quotas exactly 50/hour, 400/day and 12,000/month. It also requires `auto_failover_enabled=0` so no secondary/paid route can receive mail. After deploy, it repeats postflight and proves no identity data or provider state was created. Never dispatch it until every precondition is genuinely satisfied and the owner has approved the exact activation. The workflow additionally compares the live 202-function SECURITY DEFINER source/ACL/owner/search_path metadata with the stored snapshot, and checks that all other Production Worker variables, secret names, and the encrypted SendPulse provider/routing/quota state are byte-for-byte unchanged after activation.

### D1. First Production Admin bootstrap — additional hard gate

- The existing AUTH-STAGING-FIRST-ADMIN-BOOTSTRAP.sql and AUTH-STAGING-FIRST-ADMIN-BOOTSTRAP-UNVERIFIED.sql files are staging-only. Never execute or adapt them in place on Production. The unverified staging exception must never be used in Production.
- The two internal routes are deployed in the closed Worker source but remain gated and uninvoked:
  - /_internal/bootstrap-production-email: installs only the pinned SendPulse provider after a one-time owner token is configured, the connection check passes, and the live SMTP Free plan/remaining allowance is confirmed through `GET /user/balance/detail`. It sets exact D1 free quotas and disables failover in the same one-time bootstrap. It never sends an email or enables signup/provisioning.
  - /_internal/bootstrap-first-production-account: creates only the exact owner email pinned by AUTH_FIRST_ACCOUNT_EMAIL via one server-side Better Auth signup call. It also requires its one-time token, an active SendPulse provider, mandatory email verification, the Production DB2 server provisioning credential and the separate provisioning-enable gate. That gate remains false, so this route is currently unavailable. Public signup/social signups remain disabled.
- Both modules passed Auth Worker CI #44683114356 (267/267 tests; SendPulse 9/9; first-account 7/7), and the corrected branch passed [#44841123194](https://github.com/taufx98/sykabelajar4.0/actions/runs/44841123194) plus post-merge CI [#44841281657](https://github.com/taufx98/sykabelajar4.0/actions/runs/44841281657). They are deployed as closed handlers, but no temporary token, SendPulse key, DB2 provisioning key, Production email or account was added.
- First configure SendPulse using the sender-only route while provisioning remains disabled. Remove AUTH_EMAIL_BOOTSTRAP_TOKEN immediately after its successful one-time call. Inspect only with SELECT if the response is ambiguous; do not retry blindly.
- After Stage 3 core and provisioning checks pass, install a fresh AUTH_FIRST_ACCOUNT_BOOTSTRAP_TOKEN and the exact AUTH_FIRST_ACCOUNT_EMAIL allowlist. Call the first-account route once. It consumes its D1 marker before account creation; any ambiguous failure is manual-inspection-only and must never be blindly replayed.
- Creating the first Better Auth-only Production account is the documented point of no return. Before invoking the endpoint, confirm that the separately approved zero-start operation is complete and accept that no legacy/demo account or user data will be restored or imported. After this point, recovery is a Better Auth-compatible code/configuration rollback or forward fix, not a return to Supabase-Auth-only identity.
- Complete the six-digit SendPulse email OTP. Use the same Production session to verify emailVerified=true, obtain the genuine Better Auth identity UUID, and confirm the same UUID is projected to private.app_users with identity_origin='better_auth' and non-null email_verified_at. Do not forge verification timestamps.
- From that verified owner session, acquire a real Production resource token using the existing OIDC/PKCE flow. Verify exact issuer, audience, ES256 algorithm, UUID sub/JWKS key and successful authenticated read against the owner's own safe DB2 profile. Do not fabricate a JWT or paste cookies/tokens into chat.
- Only after the real token is accepted, apply AUTH-STAGE-3-ISSUER-RESTRICTION-DRAFT.sql followed by AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql, exactly as the disposable baseline does. Confirm all 61 restrictive policies, the issuer-gated Admin/organizer/Realtime SECURITY DEFINER helpers and the rollback-only issuer regression. These guards must be active before any business Admin grant or Production frontend switch.
- The SQL grant draft docs/security/AUTH-PRODUCTION-FIRST-ADMIN-BOOTSTRAP-DRAFT.sql has a passing contract in Supabase Local Auth Claims CI #44681672972 and was included in the passing 50-step disposable baseline #44682199208. After the real token and issuer guards pass, run it once with only the UUID from that same verified Production session. It grants the Admin role only to the freshly created, already-verified `identity_origin='better_auth'` owner UUID; it must not inherit or attach any legacy/demo Admin identity or role.
- Before any Production use, repeat live project/issuer/catalog checks; test missing/invalid/replayed tokens, wrong pinned email/environment, non-empty D1, unverified policy, invalid SendPulse key, ambiguous failure/no replay, OTP receipt/verification, UUID/session projection and duplicate Admin refusal. Verify no legacy/demo user, profile, role, session or business row was imported or attached to the new owner. Stop on any mismatch.

### E0. Direct application table RLS/GRANT boundary acceptance before frontend cutover

- The 23 application-owned RLS-enabled tables (20 `public`, 3 `private`) are classified in `docs/security/AUTH-STAGE-7-RLS-POLICY-REVIEW-2026-11-22.json`. The 26 platform-owned `auth`/`storage` tables are excluded and must remain untouched.
- **Disposable direct-table boundary accepted:** Auth Production Schema Baseline [#45100444988](https://github.com/taufx98/sykabelajar4.0/actions/runs/45100444988), commit `feeefcfa3077adfcb6a1151cf03bb8bff75a5321`, passed the 23-table read-only regression on PostgreSQL 17.6 after the Stage 5 no-policy ACL draft and Stage 7 portal hardening. It verifies every table remains owned by `postgres`, RLS-enabled and policy-free; `anon` and `authenticated` have no effective direct SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN privileges; no explicit `PUBLIC` ACL remains; `service_role` CRUD is preserved on the 20 designated public backend tables and absent on the three private tables.
- Do not add a generic policy to these tables. Their no-policy RLS remains default-deny for browser roles, and their intended access paths remain narrow SECURITY DEFINER RPCs or server-side `service_role` callers. The three former broad-grant tables (`competition_status_history`, `notification_deliveries`, `supabase_system_logs`) lose browser-role table grants only in the disposable rehearsal; no Production grants were changed.
- This accepted gate is deliberately limited to **direct table ACL/RLS behavior on the disposable schema**. It does not establish that every owner/Admin/organizer/token business path has passed IDOR tests. The separate SECURITY DEFINER audit is now **202/202 manually reviewed and accepted** (Tranche 44, exact-merge protected baseline 90/90 on 4 December 2026). Production remains NO-GO for the independent zero-start, Stage 3, provisioning, owner-token, email and cutover gates.
- The latest Stage 7 portal/password-selector acceptance is recorded in [AUTH-STAGE-7-PORTAL-TOKEN-ACCEPTANCE-2026-11-23.json](AUTH-STAGE-7-PORTAL-TOKEN-ACCEPTANCE-2026-11-23.json). Auth Production Schema Baseline [#45160288425](https://github.com/taufx98/sykabelajar4.0/actions/runs/45160288425) passed **65/65** on commit `f186d9daa0aefaa45c0302cfae90f68bd8f7b14a`; Supabase Local Auth Claims CI [#45160288445](https://github.com/taufx98/sykabelajar4.0/actions/runs/45160288445) passed 23/23. The run verifies the 37-function ACL restore, 13 user-scoped metadata entries, all 69 FKs, 23 direct-table boundaries, 14 invalid-token RPC denials, valid portal lifecycle, reciprocal two-participant exam/timeout/revocation isolation, parent-session boundaries, and the 64-bit portal password selector migration. The password regression passed for 5,000 synthetic 24-character passwords sharing the legacy eight-character prefix, two independently authenticating same-prefix participants, wrong-suffix five-attempt lockout and isolation of the other account. The verifier retains the parent-session empty `search_path`; fixtures are synthetic and roll back on the schema-only PostgreSQL 17.6 restore. The 64-bit selector migration is merged but remains **Production-apply pending**; its preflight requires zero portal credential rows and it must only be applied as part of the separately authorized zero-start cutover. The Stage 7 SECURITY DEFINER review was subsequently completed and accepted at 202/202 (100%) in Tranche 44 on 4 December 2026; it no longer blocks Production. Production remains NO-GO for the independent zero-start, Stage 3, owner/email provisioning and cutover gates listed above.
- Keep Production schema/grants/policies untouched until the separately reviewed zero-start operation and all issuer/SECURITY DEFINER gates are approved. No Production cleanup or direct policy/grant change is authorized by this disposable acceptance.

### E. Switch the Production website

- Keep staging `auth.sykabelajar.my.id` attached to its staging Worker. Production uses the separate hostname `auth-prod.sykabelajar.my.id` attached to `sykabelajar-auth-prod`.
- After Sections B–D pass, deploy the Production frontend configuration with `VITE_AUTH_WORKER_URL=https://auth-prod.sykabelajar.my.id` and the Better Auth client/token bridge. Keep the Production Supabase URL and publishable key for application data access.
- Verify no production login, logout, session restore, resource-token or auth-guard path still depends on `supabase.auth` for user authentication.
- Run Production smoke tests: verified registration, real email verification, password reset, login, logout, reload/session restore, protected routes, resource-token refresh, Data API, private Storage/Realtime, Edge verifier, invalid-token denial, role denial and identity provisioning.
- Keep Production signup closed and the rollout paused until all smoke checks and monitoring are green. No scheduled maintenance window is needed while the site is unreleased. Supabase Auth remains a platform service; the application must no longer rely on it for its login flow.

## 7. Point of no return and rollback model

**Point of no return (PONR): the first Production Better Auth identity that has no corresponding auth.users account.** In the agreed fresh-account design, this occurs when the first Better Auth-only user is projected to private.app_users, typically the first new Production admin.

Before PONR, the full Stage 3 reverse-FK rollback draft may be considered only if every precondition is proven: all 69 FKs again reference auth.users; none references private.app_users; no Better Auth-only identity exists; and exact issuer guard/trigger counts match. The rollback contract intentionally rejects a rollback if a Better Auth-only identity exists.

After PONR:

- Never reverse the 69 FKs to auth.users, drop private.app_users, restore legacy Auth triggers, delete Better Auth D1 users/sessions or silently switch the application back to a Supabase-Auth-only bundle.
- A Better Auth-only user has no Supabase Auth password hash or session. There is no automatic fallback to Supabase Auth.
- Roll back only to a previously tested Better Auth-compatible frontend/Worker release while preserving Production D1, credentials, sessions, identity root, FK relationships, Custom OIDC and issuer guards.
- If Worker/D1/JWKS is unavailable, protected operations fail closed. The application may use an already-issued short-lived JWT until expiry; it must not send protected requests as anon, switch issuer or create shadow Supabase Auth users.
- Recover from an identity/schema failure after PONR with a Better Auth-compatible forward fix and fail-closed routing. Do not restore or re-import legacy/demo account or application rows. Any exceptional database recovery requires a separately reviewed owner-approved plan that preserves the zero-start identity boundary.

The existing docs/security/AUTH-STAGE-3-ROLLBACK-DRAFT.sql is a disposable-only rehearsal artifact, not an automatic Production rollback button.

## 8. Monitoring and stop thresholds

### Cloudflare Free usage

| Resource | Free allowance | Observe / Warning / Protect / Critical |
|---|---:|---|
| Worker requests | 100,000/day | 60k / 75k / 85k / 95k |
| D1 rows read | 5,000,000/day | 3.0m / 3.75m / 4.25m / 4.75m |
| D1 rows written | 100,000/day | 60k / 75k / 85k / 95k |
| D1 storage | 5 GB total | 60% / 75% / 85% / 95% |

Usage bands are internal warning thresholds, not Cloudflare guarantees. Review account-level usage and D1 metrics; do not assume separate databases provide separate quota pools. D1 read/write quota resets at 00:00 UTC (07:00 WIB). A D1 quota error or Worker 1027 is a critical outage; do not redirect to Supabase Auth.

### Auth and application signals

| Signal | Stop / alert condition | Response |
|---|---|---|
| Worker health, discovery or JWKS | 2 consecutive failed probes or any issuer/key mismatch | Stop rollout; fail closed; inspect Worker version and config fingerprints |
| Worker 5xx | More than 2% for 5 consecutive minutes with at least 20 requests | Pause rollout; revert only to a Better Auth-compatible release |
| Valid login or session restore | Any reproducible failure using a valid Production test account | Stop rollout; preserve D1 rows and sessions; inspect auth/session path |
| Supabase rejects a known-valid token | Any repeatable 401/403 or issuer/audience/sub/role mismatch | Stop rollout; inspect JWKS, claims and Custom OIDC. Never weaken verification |
| Provisioning | Any D1 user lacks its expected private.app_users/profile/role row or a new shadow auth.users row appears | Stop signup/provisioning; fail closed and reconcile by verified UUID |
| Quota / Error 1027 | Any occurrence | Critical alert; show temporary unavailability; respect Retry-After; no issuer fallback |
| Email | Production verification/reset delivery fails or unverified user obtains an authenticated session | Keep signup closed; fix sender/callback/verification flow |
| Latency | Auth p95 exceeds 2x the 30-minute pre-cutover baseline for 10 minutes | Pause rollout and inspect D1/Worker/Supabase latency |

At 60% usage inspect trends; at 75% investigate loops and inefficient scans; at 85% apply abuse rate controls and stop nonessential repeated work; at 95% treat new auth operations as at risk and prepare degraded-mode communication. A quota failure is an immediate stop condition.

### Incident response

1. Freeze further rollout and keep public signup closed.
2. Preserve Worker version, D1, keys, users, sessions, issuer and logs. Do not rotate/delete them during diagnosis.
3. Identify whether the failure is Worker availability, D1 quota/storage, Supabase issuer/JWKS, provisioning, email delivery or frontend bundle.
4. For an application-only regression, roll back to the last Better Auth-compatible frontend/Worker release.
5. For identity/schema failure after PONR, fail closed and use a forward fix; do not run the legacy reverse-FK SQL.
6. If a database incident requires data repair, stop and use a separately reviewed owner-approved forward-repair plan; do not restore legacy/demo accounts or user-linked application rows.
7. Resume signup only after login, verified email, JWT, role, RLS and provisioning smoke checks pass again.

References: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 quota enforcement](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/) and [D1 metrics](https://developers.cloudflare.com/d1/observability/metrics-analytics/).

## 9. Final GO / NO-GO checklist

- [x] Owner-run staging acceptance: 5/5; Stages 1, 2, 4, 5 and 6 are accepted for the agreed authentication-only scope.
- [x] Owner approved the Production cutover architecture and fresh-account model. Exact Production DB2 DDL still requires its immediate preflight and explicit operation approval.
- [x] Owner directive 23 November: no legacy account/application-data migration, no new account/data backup, and no restore/import of historical user data. Schema-only disposable acceptance remains allowed.
- [x] Stage 7 SECURITY DEFINER manual review: **202/202 accepted (100%)** after Tranche 44 and exact-merge protected baseline 90/90 on 4 December 2026.
- [x] Staging Better Auth Worker deployment on 5 December: Google/Gmail and GitHub are the exact active social providers; both OAuth credential bindings and mandatory email verification passed hosted checks. Worker version `fa7d041d-38a8-4704-b481-2bacb0f636d9`.
- [x] Staging hosted browser OAuth-start acceptance passed 20/20 in #47506447918: exact provider allowlist, login controls, Google/GitHub authorization host, state, callback URI and Secure/SameSite=Lax state cookies.
- [x] Google/GitHub no-implicit-signup and no-implicit-account-linking contract passed in PR #438 post-merge Auth Worker CI #47508060342; unlinked login requires explicit signup and email verification remains mandatory.
- [x] Owner-confirmed interactive staging registration and login through both Google/Gmail and GitHub on 5 December 2026; combined real consent/callback/social-login acceptance is complete (in addition to hosted OAuth browser verification).
- [ ] Finish and review the exact zero-start row manifest and child-first deletion/reseed plan in [AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md](AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md). The owner approved the fresh-start target and free-only infrastructure on 6 Dec; exact table/row actions, execution-window preflight and the destructive Production operation remain pending approval.
- [x] Production D1 migrations 0000–0010 and 23-table baseline verified in #44341594485; email verification is required, failover default exists, and user/account/session/verification/OAuth/provider rows were empty.
- [x] Dedicated Production Worker sykabelajar-auth-prod is deployed on auth-prod.sykabelajar.my.id with its own Production D1 and secrets; hosted health/discovery/JWKS/PKCE/CORS/closed-signup and staging non-regression passed in #44348084987.
- [x] Production DB2 Custom OIDC issuer https://auth-prod.sykabelajar.my.id/api/auth is registered and verified exactly once by guarded run #44349164162 (attempt 2); integration id def142a5-e811-446a-9e7d-db21c093ed2a. PKCE S256 and public ES256/P-256 JWKS checks passed. A real Production account token has not yet been accepted.
- [x] Latest disposable PostgreSQL 17.6 schema/identity/FK/rollback/Stage 5 rehearsal passed in #44571272221 (49 steps); the first-admin bootstrap contract and expanded 50-step baseline passed in #44681672972 and #44682199208. These runs did not execute Production DB2 DDL/DML.
- [x] Production-only SendPulse and first-owner Worker modules passed lint/typecheck/build and 267/267 Worker tests in #44683114356 (SendPulse 9/9; first-account 7/7), then shipped in closed Worker version `b3bb0c0c-8a32-4e87-9027-06a4950cd306`. Both endpoints remain gated and uninvoked.
- [x] Stage 7 direct table ACL/RLS boundary for all 23 application tables passed on the disposable restore in Auth Production Schema Baseline #45100444988; no Production grants or policies were changed.
- [x] Complete the per-function SECURITY DEFINER source/metadata/ACL audit: **202/202 accepted (100%)**. Production DDL, provisioning and frontend cutover remain independently gated.
- [x] Fresh read-only Production DB2 audit (6 December 2026) reconfirmed 12 `auth.users` rows, no `private.app_users`, 216 application FKs across 104 source tables (147 target `public`; 69 target `auth.users`), and 69/69 validated Auth FKs across 62 tables (65 `public`, 4 `private`; delete actions 42 CASCADE, 18 SET NULL, 8 NO ACTION, 1 RESTRICT). All three non-internal `auth.users` triggers remain enabled: `on_auth_user_created` → `public.handle_new_auth_user`, `trg_referral_signup_attribution` → `private.capture_signup_referral`, and `trg_referral_email_confirmed` → `private.process_referral_email_confirmation`. Storage metadata is 0 objects / 1 bucket. This is not zero-start approval; repeat full FK, trigger, row-count and Storage preflight immediately before any separately approved operation.
- [x] Deploy the closed-signup Production Worker code through the owner-dispatched workflow [#44833402559](https://github.com/taufx98/sykabelajar4.0/actions/runs/44833402559), attempt 2; version `b3bb0c0c-8a32-4e87-9027-06a4950cd306`. Runtime, closed-signup and D1/secret/staging-preservation postflight checks passed. The Actions red conclusion is only its cleanup command failure after deployment/postflight.
- [ ] Configure the Production SendPulse provider through the owner-only sender bootstrap; confirm connection only. No email is sent by that operation.
- [ ] Apply Stage 3 core identity-root/provisioning/FK and legacy-trigger DDL to Production DB2 only after the zero-start table allowlist, immediate catalog preflight and explicit DDL approval.
- [ ] Prepare and pass a dedicated owner-gated Production provisioning-enable workflow; verify Stage 3 core identity/FK/RPC state, active SendPulse provider and Production provisioning-key binding, then set only SUPABASE_PROVISIONING_ENABLED=true while AUTH_SIGNUP_DISABLED=true.
- [ ] Create the single pinned owner account, receive and complete the six-digit OTP, verify the same UUID in D1/private.app_users/profile, and confirm a genuine Production OIDC token against the DB2 Data API.
- [ ] Apply both issuer guard drafts in the tested order, verify all 61 restrictive policies and SECURITY DEFINER paths, then grant the first Admin with the owner UUID.
- [ ] Remove temporary bootstrap tokens/owner allowlist, retain only the required Production provisioning credential, and keep public signup closed until the frontend release gate passes.
- [x] Production frontend source support is ready: PR #450 merged the exact Production host/Worker/DB2 allowlist, separate `VITE_BETTER_AUTH_PRODUCTION_ENABLED` opt-in and staging-only Admin-panel boundary, while preserving the accepted staging path. This does not activate or deploy Production; its flag remains absent/false.
- [ ] Complete the Production frontend release/cutover only after all backend gates and explicit owner release approval pass. Then deliberately configure both frontend opt-ins and the exact Production Pages variables, configure Production Google/GitHub Worker credentials, explicitly link both providers to the verified owner account, deploy, and pass the full login/session/API/Storage/Realtime/Edge smoke suite. Until then, keep the Production-only flag absent/false and do not deploy or change Pages variables.
- [ ] Verify monitoring/alerts and the Better Auth-compatible rollback path; close Stage 7 only after the observation gate is green.

**Current decision: NO-GO for the Production app/auth cutover.** The 202/202 manual SECURITY DEFINER audit is complete, but the zero-start table allowlist/dependency order is not yet reviewed and approved; Stage 3 DB2 identity/FK/issuer work is not applied; no Production SendPulse provider row, bootstrap token, provisioning credential, owner account/OTP or Admin role exists; and no genuine Production owner session/token has passed DB2. Provisioning, first-Admin grant and frontend cutover remain pending. Legacy/demo user-linked rows have not been cleaned up or reused; they are excluded from the Better Auth target state until a separate exact zero-start plan is approved. The accepted staging environment remains isolated and intact. No account/application-data backup or restore is a release gate.

## 9A. Historical staging email-provider correction — updated 19 November 2026

- A historical staging email-provider migration remains recorded in D1 history. Do not edit or replay historical migration records; the active provider allowlist and runtime are governed by the accepted follow-up migration.
- PR [#197](https://github.com/taufx98/sykabelajar4.0/pull/197) is merged at commit 53f6fdb4177043884055bae013a34f14ba9fe293. It removed the retired provider from active Worker code, Admin API/panel, provider tests and experimental workflows.
- Post-merge Auth Worker CI and frontend checks passed in [#44424917347](https://github.com/taufx98/sykabelajar4.0/actions/runs/44424917347). Read-only staging and Production preflights passed in [#44424917376](https://github.com/taufx98/sykabelajar4.0/actions/runs/44424917376) and [#44424917342](https://github.com/taufx98/sykabelajar4.0/actions/runs/44424917342).
- Staging D1 migration 0014_finalize_email_provider_allowlist.sql was applied successfully in [#44428277116](https://github.com/taufx98/sykabelajar4.0/actions/runs/44428277116). It required existing migration 0013, found zero unsupported-provider rows, and preserved the single SendPulse provider row, encrypted credential and routing/quota/delivery metadata fingerprints, plus Better Auth identity/session counts.
- The staging Worker was redeployed successfully in [#44428434358](https://github.com/taufx98/sykabelajar4.0/actions/runs/44428434358), version 1d0e0506-9ed9-437b-aded-5432936d47a6. Hosted health, exact issuer, public ES256 JWKS, PKCE S256 and mandatory email-verification checks passed. Existing secrets were preserved.
- No extra provider credential was entered and no email was sent during this correction. SendPulse remains the tested primary provider. Production D1 remains at 0000–0010, and Production Worker/secrets/hostname/DB2/frontend routing remain unchanged.

## 10. Safety record

Production DB2 schema and identity projection remain unchanged: no Stage 3 DB2 DDL/DML, no Better Auth Production account/session/provider row, no provisioning activation and no frontend auth routing change. The guarded Production Custom OIDC registration in #44349164162 added only the single verified issuer integration. The fresh 6 December 2026 read-only DB2 audit reconfirmed 12 `auth.users` rows, no `private.app_users`, 216 application FKs across 104 source tables (147 target `public`; 69 target `auth.users`), and 69/69 validated Auth FKs across 62 tables (65 `public`, 4 `private`; delete actions 42 CASCADE, 18 SET NULL, 8 NO ACTION, 1 RESTRICT). The 69 Auth FK source columns contain non-NULL references in 37 columns (702 aggregate non-NULL FK cells; not unique users or rows). Three non-internal `auth.users` triggers remain enabled: `on_auth_user_created` → `public.handle_new_auth_user`, `trg_referral_signup_attribution` → `private.capture_signup_referral`, and `trg_referral_email_confirmed` → `private.process_referral_email_confirmation`. Storage metadata is 0 objects / 1 bucket. These legacy/demo identities and linked rows remain outside the Better Auth target state and must not be imported or attached. Recheck all triggers, FK metadata, row counts and Storage ownership immediately before any separately reviewed and explicitly approved zero-start operation.

The dedicated Production Worker now runs the closed source update containing the owner-only SendPulse and first-account handlers (version `b3bb0c0c-8a32-4e87-9027-06a4950cd306`). Postflight verified Production runtime and closed signup, unchanged Production D1 identity/session/provider data and secret-name bindings, and unchanged staging Worker/D1/hostname. No Production sender credential, temporary bootstrap token or provisioning key was added; no email or owner account was created. Staging D1 migration 0014 and the accepted staging Worker remain unchanged. The staging Better Auth Worker was separately deployed on 5 December 2026 with exact Google/Gmail and GitHub provider checks; hosted health, issuer, JWKS, PKCE and required email-verification checks passed. The owner subsequently confirmed successful real staging registration and login with both Google/Gmail and GitHub; this interactive staging acceptance is complete.
