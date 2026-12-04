# Better Auth login provider policy and Admin settings panel

**Status:** Updated 4 December 2026 — the owner's current product decision is **Google/Gmail and GitHub only** for social sign-in. Telegram is not a login provider. The phone-verification flow is separate from sign-in and does not add a Telegram login button.

## Current provider priority

| Provider | Product decision | Initial state | Implementation notes |
|---|---|---|---|
| Google (Gmail account) | Primary social sign-in | Default ON once credentials are configured | Better Auth built-in Google provider. Use only `openid email profile`; do not request Gmail mailbox scopes. Require Google's verified-email signal. |
| GitHub | Supported social sign-in | OFF until its OAuth credentials are configured | Better Auth built-in GitHub provider. Request `read:user` and `user:email`; require a usable, verified account email and the SYKABELAJAR email-verification gate. |

"Google/Gmail login" means Google OAuth/OpenID Connect using the user's Google account. It does not mean accessing the user's Gmail inbox or requesting Gmail API permissions.

Keep Better Auth email/password as the existing fallback. Google and GitHub are the only supported social providers. Facebook and X are not offered; any old D1 settings rows for them remain untouched and are ignored by the runtime. Telegram is not a social-login provider. Its optional OIDC phone-consent flow is a separate feature for verifying phone ownership after sign-in.

The existing organizer-creation RPC still requires `phone_verified_at` in the trusted `private.app_users` projection to preserve the unique FREE-organizer identity check. Therefore, if organizer creation is needed before Telegram phone verification is enabled, it requires a separately reviewed replacement phone-verification design; this does not affect Google/Gmail or GitHub sign-in.

References:
- Better Auth OAuth/social providers: https://better-auth.com/docs/concepts/oauth
- Better Auth GitHub provider: https://better-auth.com/docs/authentication/github
- Telegram phone verification is a separate account-verification workflow, not a Telegram SYKABELAJAR login option: https://core.telegram.org/bots/telegram-login

## Admin panel requirement

The "Metode Login" panel is under the existing Admin Core **Pengaturan** tab (`/admin/core?tab=settings`), adjacent to the Transactional Email settings panel. Do not add a separate unrelated Admin route unless the Admin navigation is redesigned later.

The panel must display these rows, in this order:
1. Google / Gmail — primary, first and visually emphasized using the existing design tokens.
2. GitHub — secondary supported method.

For configurable providers show:
- Enabled/disabled switch with clear accessible label and current status.
- Credential status (not configured / saved securely / configuration needs review).
- Client ID field and write-only Client Secret field. Never return or prefill the saved secret.
- Exact callback URL and copy action.
- Save/test action and safe error text (never echo OAuth response bodies or credentials).
- Confirmation before disabling a live provider, plus a guard that keeps at least one usable login method active.
- A clear message when an optional provider is unavailable or lacks a verified email claim.

Use the current SYKABELAJAR dark design system, Plus Jakarta Sans, existing `Card`, `Button`, Badge and Lucide icon conventions. Keep the panel responsive and compact. Do not create sample credentials or fake provider health states.

## Credential and server configuration requirements

- Provider client secrets are server-side secrets only. Never store them in frontend environment variables, browser state beyond the write-only form field, logs, source code, or plaintext D1 columns.
- Store provider credentials encrypted in D1 with a dedicated `AUTH_PROVIDER_ENCRYPTION_KEY`; do not reuse the email encryption key or mix email secrets with OAuth secrets.
- Return only safe metadata such as provider, enabled flag, client ID (masked where suitable), `secretConfigured`, callback URL, and status. The secret is never returned by GET.
- Enforce active-admin authorization on every read/write/test operation. Admin role comes from the trusted application role projection, not Better Auth user metadata or client-submitted role claims.
- Use the Better Auth session as the caller identity after Stage 4 session migration; do not keep the old Supabase Auth access-token dependency for this new panel.
- Provider toggles are stored server-side. Rebuild/invalidate the cached Better Auth instance when its provider config revision changes, so a saved switch takes effect without a stale in-memory auth configuration.
- A provider is enabled only when its credentials are configured and server-side configuration validation succeeds. Saving credentials follows the explicit enabled flag from the Admin operator.
- Keep the OIDC issuer and Supabase JWT contract unchanged: external social login authenticates the user into Better Auth; it does not become the Supabase JWT issuer and it never changes the PostgreSQL JWT `role: authenticated`.
- Do not provision Google or GitHub access tokens into `private.app_users`. They remain Better Auth accounts/tokens in D1, encrypted at rest by Better Auth's OAuth token encryption.

## Callback URLs

Use the custom auth host and the Better Auth callback path:
- Google/Gmail: `https://auth.sykabelajar.my.id/api/auth/callback/google`
- GitHub: `https://auth.sykabelajar.my.id/api/auth/callback/github`

Verify the exact callback against the current Better Auth version and each provider console before activation. Never use wildcard callback URLs.


## Transactional email provider configuration — 17 November 2026

This section supersedes the historical ZeptoMail/Brevo-only settings notes below.

- The five built-in senders remain available: SendPulse, Brevo, Mailjet, Mailtrap Email Sending and Resend.
- Admin can also add any compatible HTTPS JSON API through the Custom HTTP provider. It supports a custom POST endpoint, no auth/Bearer/API-key header/Basic Auth, additional headers, JSON payload templates, and the supported substitutions {{from.email}}, {{from.name}}, {{to}}, {{subject}}, {{text}}, and {{action}}.
- This generic adapter is intended for transactional-email services with an HTTPS JSON send API. It does not implement SMTP, SOAP or arbitrary multi-step provider SDKs.
- Provider credentials, custom headers and payload templates are encrypted in Cloudflare D1. The Admin GET response returns only safe metadata; credentials are write-only and are never returned to the browser.
- Admin can control sender, account order, enabled state, internal hourly/daily/monthly limits, provider cooldown and automatic failover. Limits are internal counters; they do not read the provider's external account quota.
- Automatic failover is permitted only after a definite credential or quota rejection (401/403/402/429). Network timeouts and HTTP 5xx are ambiguous and stop delivery to avoid duplicate verification/reset messages.
- Custom endpoints require HTTPS, a public hostname, the standard HTTPS port, no URL credentials/query/fragment, and no redirect. Sensitive or reserved auth headers are blocked.
- Test messages are sent only to the authenticated active Admin's email and are rate limited. Verify the sender domain with the chosen provider.
- Legacy ZeptoMail/Brevo D1 records and migrations are retained as historical data only. The new Better Auth runtime does not call ZeptoMail and does not fall back to legacy sender profiles. Email verification and password reset remain fail-closed until a supported provider has valid configuration.

The panel is mounted in Admin Core → Pengaturan and is named TransactionalEmailSettingsPanel. This email-provider work does not change Better Auth user identities, roles, OIDC/JWT claims or the seven-stage Production cutover order.

## UI implementation note: shadcn/ui Skills

The user provided https://ui.shadcn.com/docs/skills as the UI guidance source. Use it when building the provider panel and later admin UI. Its skill reads `components.json` to discover framework, Tailwind version, aliases, installed components, icon library and base component library; it helps the assistant use the project's actual APIs rather than inventing imports.

Current branch inspection (7 November 2026):
- No `components.json` exists in this repository.
- The project currently uses React 18, Tailwind CSS 3.4 and local UI primitives such as `src/components/ui/Button.tsx`, `Card.tsx`, `Badge.tsx`, plus `lucide-react`.
- Standard shadcn `switch`, `field`, and `tabs` components are not currently installed.

Do not claim that shadcn/ui Skills or the shadcn components are installed. Before Stage 4 UI implementation, inspect the actual branch and decide whether to install/configure shadcn in a small, scoped way. Avoid a framework/base-library migration or broad UI redesign. If retaining the current local primitives, follow shadcn's documented composition principles (semantic labels/descriptions/errors, accessible switch, field grouping, keyboard support and responsive layout) while using the existing project components and styles. If true shadcn components are installed, first inspect `components.json` and use the matching base API (Radix, Base UI or React Aria) instead of mixing APIs.

**Implementation checkpoint (8 November 2026):**
- `TransactionalEmailSettingsPanel` is already mounted in Admin Core `/admin/core?tab=settings`. It now defaults new email Agent drafts to ZeptoMail and keeps Brevo Free as the explicitly selectable fallback. No existing account or active sender is changed by this default.
- Google and GitHub are the only supported social login providers. They are configured using Worker environment credential pairs (`GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`) or the encrypted Admin settings API. There is no dynamic D1-backed provider settings API or Admin “Metode Login” panel yet.
- Building the provider panel requires a new additive D1 migration, a dedicated `AUTH_PROVIDER_ENCRYPTION_KEY` (separate from the email encryption key), a write-only encrypted client-secret store, active-admin read/write/test APIs, provider-config revision invalidation/rebuild of the cached Better Auth instance, and tests for disabled-by-default Facebook/X plus Google activation/last-usable-login guards. The new key and provider credentials must remain server-side; never add them to Pages env or committed files.
- Instagram remains visibly unavailable for ordinary consumer login; it must not be represented as an activatable provider. Telegram remains separate phone verification.

The official shadcn Skills installation command documented at the time of review is:
```bash
pnpm dlx skills add shadcn/ui
```
Installing this skill adds AI project context; it does not itself install all UI components. Components are added separately with the shadcn CLI and must match the project's selected base library.

## Stage boundaries

This is a **Stage 4 UI/auth-client requirement**. Stage 3 work may define backend schema/contract only after the production identity baseline is complete. Do not let the provider panel trigger a premature frontend cutover, merge PR #177, change production OAuth settings, or bypass the Stage 3 identity gates.


## Admin role authorization hardening — 9 November 2026

This later checkpoint supersedes the 8 November note above that said the dynamic provider panel/API had not yet been built.

- The managed Google/GitHub configuration API and the Admin “Metode Login” panel source are now present in the migration branch. Provider credentials remain unconfigured; this is implementation readiness, not a completed social-login acceptance.
- Both the provider-settings Admin API and the Better Auth path of the transactional-email Admin API use the same Better Auth resource-token verifier: ES256 signature/JWKS, exact issuer and audience, UUID subject, five-minute maximum lifetime, and matching verified-email UserInfo.
- The final application-admin check is now caller-scoped. The Worker calls only `GET /rest/v1/user_roles` with the caller's Better Auth bearer token and the isolated staging project's public publishable key. It does not send the Supabase service-role key for an Admin role read.
- The isolated staging fixture migration `20261109000002_admin_role_self_read.sql` has been applied to `sykabelajar-auth-staging` as migration `20261109152013_auth_admin_role_self_read`. Its SELECT policy requires both `user_id = auth.uid()` and issuer `https://auth.sykabelajar.my.id/api/auth`. Authenticated users have SELECT only; INSERT, UPDATE and DELETE are revoked. The Worker still filters for `role=admin` and `is_active=true`.
- Read-only database inspection confirmed that exact policy, RLS enabled, SELECT allowed, writes denied, and enum USAGE allowed in staging. The local Supabase SQL test also checks that one Better Auth user sees only its own admin role, not a second user's role.
- The production `public.user_roles` table was inspected read-only. It already has a SELECT policy containing the own-row predicate `auth.uid() = user_id`; its table RLS is enabled and authenticated SELECT is granted. No production policy or grant was changed.
- The Worker source now pins the staging publishable key in `wrangler.toml` as a public key. The key is not a secret and is only the `apikey`; the caller's JWT remains the `Authorization` credential and RLS identity.
- The independent Supabase service-role key remains necessary only if/when the separate Better Auth identity-provisioning path is explicitly enabled. `SUPABASE_PROVISIONING_ENABLED=false` remains unchanged; do not turn it on until the staging identity provisioning secret and its two-user lifecycle tests are ready.
- The current source passed [Auth Worker CI #763](https://github.com/taufx98/sykabelajar4.0/actions/runs/42644262948) and [Supabase Local Auth Claims CI #523](https://github.com/taufx98/sykabelajar4.0/actions/runs/42644262701). A guarded Worker staging redeploy is still required to make this latest caller-scoped Admin verifier active on the hosted Worker.
- No first staging admin identity or Google/GitHub credentials were created. Positive authenticated Admin, Storage, Realtime, Edge Function, and two-user IDOR acceptance still requires a real verified Better Auth staging session. No email was sent and no production configuration/data/schema was changed.


## First staging Admin dependency — 9 November 2026

The provider settings panel is protected by both a verified Better Auth resource token and an active `user_roles.admin` row. Public signup cannot select admin. The owner-operated one-time staging bootstrap is documented in [AUTH-STAGING-FIRST-ADMIN-BOOTSTRAP.md](AUTH-STAGING-FIRST-ADMIN-BOOTSTRAP.md) and its SQL template. It requires a real, verified Better Auth session and the Supabase staging database owner; no public endpoint or privileged frontend action is created.

The live staging identity fixture now has a guarded `identity_origin` field. Provisioning rejects `legacy_reference` tombstones; direct private helper execution is revoked. Local pgTAP and static bootstrap contracts passed in [Supabase Local Auth Claims CI #561](https://github.com/taufx98/sykabelajar4.0/actions/runs/42663635674) and [Auth Worker CI #812](https://github.com/taufx98/sykabelajar4.0/actions/runs/42663635818). The rollback-only staging SQL smoke verified the first-admin RPC/role path and legacy rejection, then left all staging identity tables empty.

No first admin, Google OAuth credentials or real verified session exists yet. Once the owner installs the Google credential pair as Cloudflare Worker secrets for the isolated staging Worker, the runbook can be completed and Admin Metode Login used to save managed provider credentials. This does not require enabling the separate Supabase identity-provisioning service-role path.


## Owner decision — 4 December 2026: Google/Gmail and GitHub only

The owner has confirmed that sign-in must use Google/Gmail and GitHub only. Do not add Telegram as a login provider. Current Worker/API/UI allowlist contains only `google` and `github`; Facebook and X are rejected by the Admin API and ignored in existing D1 rows. No D1 cleanup or secret deletion is required.

Telegram OIDC is only an optional phone-verification flow for an already authenticated user. It is not part of Google/GitHub sign-in. The current organizer-creation security contract still requires trusted phone verification, so this separate organizer phone-proof dependency remains until the owner chooses to enable that flow or approve another verification design.
