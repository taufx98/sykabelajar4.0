# Stage 7 — Production SECURITY DEFINER issuer audit gate

Status: **security-definer manual review complete; updated 4 December 2026; 202/202 exact signatures accepted (100%); Tranches 37–44 accepted on their protected baseline gates; Production activation remains BLOCKED pending owner-approved cutover and remaining identity/email provisioning prerequisites; Google/GitHub are the only social sign-in methods; Production DB2 remains NO-GO; no Production changes made.** Project: Production DB2 \`mvdczyitbkxkldjughor\` (PostgreSQL 17.6).


## Partial manual review — 23 November 2026

A separate dated report, [Tranche 01](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-01-2026-11-23.md), records **7/202** exact signatures source-reviewed and runtime-tested on the PostgreSQL 17.6 disposable restore: six Admin/organizer RPCs plus `admin_evaluate_badges()`. The seven live `md5(pg_proc.prosrc)` values matched the canonical 21 November triage snapshot. The first six were added by PR #250; the existing Stage 3 regression covers the badge evaluator's legacy-issuer denial, anon EXECUTE removal and Better Auth Admin path. **195 signatures remain.**

Keep the 21 November triage JSON as the immutable source snapshot; its `reviewStatus: not_reviewed` values describe the original triage file, not this later manual review record. The final activation manifest deliberately remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`: it is the all-functions, exact post-Stage-3/pre-issuer-guard fingerprint allowlist, not a partial-review counter. This tranche is not Production approval and does not change the global Stage 7 NO-GO.


## Additional manual review — 23 November 2026

[Tranche 02](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-02-2026-11-23.md) adds three more source-reviewed `anon`-executable Admin SECURITY DEFINER signatures: `admin_diagnose_organizer_voucher_delete(uuid)`, `admin_update_system_error_status(uuid,text,text)`, and `reopen_system_error_incident(uuid,text)`. Their exact live `md5(pg_proc.prosrc)` values match the 21 November inventory. The existing Stage 3 disposable regression verifies legacy-issuer denial, valid Better Auth Admin progression, and targeted removal of `anon` EXECUTE. **Cumulative manual review is 10/202; 192 signatures remain.**

This does not change the final activation manifest: it remains `status: blocked` and `reviewedAuthenticatedFunctionCount: 0` until all 202 exact post-Stage-3/pre-issuer-guard fingerprints and class-specific evidence are complete. The global Stage 7 Production gate remains NO-GO.
## Further manual review — 23 November 2026

Three additional dated records extend the source-reviewed and disposable-runtime-tested scope:

- [Tranche 03](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-03-2026-11-23.md) adds ten Admin mutation functions from PR #253: competition delete/force-delete, order completion/review, user role/status, shop voucher issue/definition, comment moderation, and referral settings.
- [Tranche 04](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-04-2026-11-23.md) adds six certificate/order signatures from PR #255. It also records an issuer-first fix for `auto_grade_essay_item`, `generate_awards_for_competition`, and `issue_certificate_for_award`: the exact Better Auth issuer is checked before the first protected row read.
- [Tranche 05](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-05-2026-11-23.md) adds ten Admin delete, diagnostic, dashboard and shop-listing signatures from PR #256.

The read-only Production `md5(pg_proc.prosrc)` fingerprints for these 26 signatures were captured on 23 November and match the corresponding exact entries in the immutable 21 November triage inventory. Protected Auth Production Schema Baseline [#45213452403](https://github.com/taufx98/sykabelajar4.0/actions/runs/45213452403) passed **68/68 steps** on commit `298e2a15302a4d7d1e673c1191f9f780752dfe58`. It ran all tranche03–05 paired legacy-issuer-denial/Better Auth-positive fixtures on an isolated schema-only PostgreSQL 17.6 restore and rolled back the synthetic transaction. Supabase Local Auth Claims CI [#45213452285](https://github.com/taufx98/sykabelajar4.0/actions/runs/45213452285) also passed.

**Cumulative manual review: 36/202 exact signatures; 166 remain.** This count combines Tranches 01–05 (7 + 3 + 10 + 6 + 10). It is a partial source-review/runtime-evidence count only; it does not alter the final activation manifest.

The final activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`: it requires all 202 exact post-Stage-3/pre-issuer-guard fingerprints and class-specific evidence. The global Stage 7 Production gate remains NO-GO. No Production DDL/DML or account-data migration was performed.

## Additional manual review — 24 November 2026

[Tranche 11](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-11-2026-11-24.md) adds four issuer-first, caller-scoped grading/publication RPCs: `finalize_attempt_manual(uuid,numeric,text)`, `get_attempt_grading_limits(uuid)`, `publish_competition_results(uuid)`, and `release_organizer_competition(uuid)`.

The immutable 21 November triage source hashes were compared with a read-only Production DB2 catalog query on 24 November. All four exact `md5(pg_proc.prosrc)` values matched. Production owner, SECURITY DEFINER flag, empty `search_path`, ACL entries, and effective role execution flags also matched the inventory: owner `postgres`; `authenticated` and `service_role` EXECUTE; `anon` EXECUTE false. The Production query was SELECT-only.

The protected Auth Production Schema Baseline [#45374215915](https://github.com/taufx98/sykabelajar4.0/actions/runs/45374215915) passed **68/68 steps** on commit `07ccaddd2a2ab745243f71dcbe726d170f61d1a3`. Its schema-only PostgreSQL 17.6 disposable restore passed the legacy-issuer denial, Better Auth Admin, organizer-owner, unrelated Better Auth IDOR, Stage 3 rollback, 69-FK rehearsals, all 23 no-policy table ACL boundaries, all 14 portal invalid-token cases, valid portal lifecycle/password selector checks, and Stage 5 two-user Cloudinary/payment Edge integration. Supabase Local Auth Claims CI [#45374216128](https://github.com/taufx98/sykabelajar4.0/actions/runs/45374216128) passed on the same commit.

**Cumulative manual review: 61/202 exact signatures; 141 remain.** This adds four accepted signatures to the previous 57/202 count. This is partial per-function source/runtime evidence only; it does not change the global Production gate.

The final activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0` until all 202 signatures have exact post-Stage-3 fingerprints, classification, and class-specific tests. Production DB2 remains **NO-GO**. No Production DDL/DML, account-row change, role/grant/policy change, Worker deployment, DNS change, or secret change was made.

## Additional manual review — 25 November 2026

[Tranche 12](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-12-2026-11-25.md) adds two issuer-first canonical competition-result RPCs: `get_canonical_competition_result(uuid)` and `get_my_canonical_competition_result(uuid)`. The direct participant-ID RPC now validates the Better Auth issuer before its first participant read; the frontend wrapper validates issuer before its participant lookup and continues to scope by `auth.uid()`.

A read-only Production DB2 catalog query on 25 November confirmed both exact `md5(pg_proc.prosrc)` hashes still match the immutable 21 November inventory. Owner remains `postgres`, both remain SECURITY DEFINER, and their original search paths and ACLs are unchanged: `authenticated` and `service_role` EXECUTE; no `anon` or `PUBLIC` EXECUTE.

The rollback-only regression covers legacy-issuer denial for both RPCs, individual owner and Admin positive paths, cross-participant IDOR denial, score/rank withholding before publication, collective-manager positive access, and collective IDOR denial against an existing trigger-created canonical participant. PRs #274–#277 completed the code, ACL-restore, and collective fixture coverage.

Protected Auth Production Schema Baseline [#45459397254](https://github.com/taufx98/sykabelajar4.0/actions/runs/45459397254) passed **68/68 steps** on commit `56e04fef7f3658edcca0fd3ebc03a3d2e5571711`. Supabase Local Auth Claims CI [#45459397223](https://github.com/taufx98/sykabelajar4.0/actions/runs/45459397223) passed on the same commit.

**Cumulative manual review: 63/202 exact signatures; 139 remain.** This adds two accepted signatures to the previous 61/202 count. The canonical all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; Production DB2 remains **NO-GO**. No Production DDL/DML, account/data changes, role/grant/policy edits, Worker deployment, DNS change, or secret change was made.

## Additional manual review — 25 November 2026

[Tranche 13](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-13-2026-11-25.md) adds five issuer-guarded currency-log and organizer plan/quota RPCs: `get_all_currency_logs(integer)`, `get_user_currency_logs(uuid,integer)`, `get_active_organizer_entitlements(uuid)`, `get_organizer_effective_plan(uuid)` and `get_organizer_competition_quota(uuid)`.

A read-only Production DB2 query on 25 November confirmed all five exact `md5(pg_proc.prosrc)` values still match the immutable 21 November inventory. Each function remains owned by `postgres`, SECURITY DEFINER, and retains the inventoried search_path and grants: `authenticated` and `service_role` EXECUTE, with no `anon` or `PUBLIC` EXECUTE. PR #279 adds direct Better Auth issuer checks and self/organizer/Admin scope; PR #280 reconstructs the five exact Production ACLs on the disposable restore only.

The rollback-only regression covers legacy-issuer denial/empty currency-log projection, Better Auth Admin and organizer-owner positive plan/entitlement/quota paths, and unrelated-user IDOR denial. Currency-log rows are absent by design from the schema-only restore, so the runtime positive currency calls execute against an empty projection; no non-empty log read is claimed.

Protected Auth Production Schema Baseline [#45527720909](https://github.com/taufx98/sykabelajar4.0/actions/runs/45527720909) passed **68/68 steps** on commit `e7b0b20b853fc83682cabb8894499922428e2a6d`. Supabase Local Auth Claims [#45527720794](https://github.com/taufx98/sykabelajar4.0/actions/runs/45527720794) and Auth Worker CI [#45527720824](https://github.com/taufx98/sykabelajar4.0/actions/runs/45527720824) also passed on the same commit.

**Cumulative manual review: 68/202 exact signatures; 134 remain.** This adds five accepted signatures to the previous 63/202 count. The canonical all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; Production DB2 remains **NO-GO**. No Production DDL/DML, row/data changes, role/grant/policy edits, Worker deployment, DNS change or secret change was made.

## Accepted manual review — 25 November 2026 (Tranche 14)

[Tranche 14 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-14-2026-11-25.md) adds five exam-flow RPCs: \`get_linear_exam_activity(uuid,integer,integer)\`, \`grade_competition_attempt(uuid)\`, \`grade_essay_similarity(uuid,uuid)\`, \`save_manual_grading_item(uuid,numeric,text)\`, and \`start_organizer_exam_preview(uuid)\`. The read-only Production catalog fingerprints, owner, SECURITY DEFINER attributes, search_path and existing grants matched the immutable 21 November triage snapshot. Each retains \`authenticated\` and \`service_role\` EXECUTE and has no \`anon\` or \`PUBLIC\` EXECUTE.

PR [#282](https://github.com/taufx98/sykabelajar4.0/pull/282) added issuer-first checks before protected reads, Admin/organizer scope before row/advisory locks, post-lock scope rechecks, exact Production fingerprint/ACL preflight, and rollback-only issuer/owner/Admin/IDOR regression. The disposable ACL reconstruction was expanded from 43 to 48 function signatures; user-scoped issuer metadata grew from 19 to 24 entries.

Protected Auth Production Schema Baseline [#45578016932](https://github.com/taufx98/sykabelajar4.0/actions/runs/45578016932) passed **68/68 steps** on merge commit \`051d4d300edc40179cf7218115019d8faafc8609\`. Its Stage 3 trusted-issuer regression step executed the full rollback-only regression, including all five Tranche 14 functions. The run also confirmed zero imported Auth/profile rows, completed all prior Stage 7/Stage 5 disposable checks, and removed the disposable database/export artifacts. Supabase Local Auth Claims [#45578017158](https://github.com/taufx98/sykabelajar4.0/actions/runs/45578017158) passed on the same commit.

**Cumulative accepted manual review: 73/202 exact signatures; 129 remain.** The canonical activation manifest remains \`status: blocked\` with \`reviewedAuthenticatedFunctionCount: 0\`; Production DB2 remains **NO-GO**. No Production DDL/DML, account/data change, role/grant/policy edit, Worker deployment, DNS change or secret change was performed.

## Accepted manual review — 25 November 2026 (Tranche 15)

[Tranche 15 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-15-2026-11-25.md) re-checks five Admin-only currency, organizer-plan, username and organizer-creation RPCs already counted in Tranche 01: `admin_adjust_user_currency(uuid,text,bigint,text)`, `admin_assign_organizer_plan(uuid,text,timestamptz,timestamptz)`, `admin_bulk_adjust_currency(uuid[],text,bigint,text)`, `admin_change_username(uuid,text,text)`, and `admin_create_organizer(uuid,text,text)`.

A read-only Production DB2 catalog query on 25 November confirmed all five exact `md5(pg_proc.prosrc)` fingerprints match the immutable 21 November triage inventory. Each remains owned by `postgres`, SECURITY DEFINER, with its original `search_path=public, private` and ACL: `authenticated` and `service_role` EXECUTE; no `anon` or `PUBLIC` EXECUTE. The Stage 3 replacement routes all five through the shared issuer-gated Admin helper. The pre-replacement `current_user_has_role(app_role)` helper fingerprint is checked before that helper is replaced.

The rollback-only runtime regression proves legacy Supabase Auth issuer denial for all five RPCs, denial for an unrelated Better Auth non-Admin identity, and positive Better Auth Admin paths for single/bulk currency adjustment, username change, organizer creation and PRO plan assignment. It also confirms organizer creation produces one active owner membership and stores the access code hash-only: the public organizer row contains the `SECURED` sentinel and the private credential table contains a bcrypt hash verifiable via `extensions.crypt`. All test identities and data are synthetic; the regression ends in ROLLBACK.

PRs #283 and #285–#291 add the five reviewed replacements, hash-only test correction, fingerprint-preflight ordering, valid PRO fixture, pgcrypto search_path migration, atomic Stage 3 draft transaction, and unique organizer-owner fixture. PR #289's fail-closed migration changes only the `admin_create_organizer` search_path to `public, private, extensions`, preserving its body, owner, SECURITY DEFINER mode and ACL. It was applied **only to the disposable restore**. Production still has the old path and requires this migration during the separately approved zero-start cutover; it has not been applied to Production.

Protected Auth Production Schema Baseline [#45598325366](https://github.com/taufx98/sykabelajar4.0/actions/runs/45598325366) passed **68/68 steps** on merge commit `17118b4964484988f85f47842b68c72bec4d64eb`. It passed schema-only export/restore, zero imported Auth/profile rows, all 69 FK catalog checks and cutover/rollback simulations, Stage 3 trusted-issuer regression including Tranche 15, all 23 application RLS boundaries, all 14 collective portal invalid-token denials, valid portal lifecycle and 5,000 selector cases, and the two-user Cloudinary/payment Edge integration. The disposable Supabase stack and schema export were removed. Supabase Local Auth Claims CI [#45598325344](https://github.com/taufx98/sykabelajar4.0/actions/runs/45598325344) also passed on the same commit.

**Cumulative unique accepted manual review remains 73/202 exact signatures; 129 remain.** Tranche 15 revalidates five signatures already counted in Tranche 01 (matching the same exact Production MD5 values), so it adds zero new unique signatures. The canonical all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; it is the complete post-Stage-3/pre-issuer-guard allowlist and is not the partial manual-review counter. Production DB2 remains **NO-GO**. No Production DDL/DML, user-data export/backup/migration, row changes, role/grant/policy edits, Worker deployment, DNS change or secret change was performed.

## Accepted manual review — 27 November 2026 (Tranche 16)

[Tranche 16 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-16-2026-11-27.md) adds five organizer/registration SECURITY DEFINER RPCs: `choose_organizer_plan(uuid,text)`, `get_organizer_competition_result_overview(uuid,integer,integer)`, `list_organizer_registrations(uuid)`, `request_custom_organizer_plan(uuid,jsonb,text,text)`, and `review_registration(uuid,text,text)`.

The five exact `md5(pg_proc.prosrc)` values match the immutable 21 November triage snapshot and the read-only Production schema export used by the protected 27 November baseline. The preflight checks each exact signature, owner `postgres`, SECURITY DEFINER flag, original `search_path`, return type, language, ACL, and effective execution flags: `authenticated` and `service_role` EXECUTE, with no `anon` or `PUBLIC` EXECUTE. The original triage JSON remains immutable; this later acceptance is recorded separately.

The reviewed replacements enforce the Better Auth issuer before protected reads/writes, then apply Admin or organizer ownership/editor scope. `review_registration` performs a non-locking authorization preflight, locks the registration, and rechecks Admin/organizer scope after the lock before updating it. The rollback-only Stage 3 regression proves legacy Supabase issuer denial, unrelated Better Auth user denial, and successful authorized organizer/Admin paths for all five functions.

Protected Auth Production Schema Baseline [#46001136856](https://github.com/taufx98/sykabelajar4.0/actions/runs/46001136856) passed **78/78 steps** on commit `0e2a5a30ed60ed3c6075f8ac42e12c1ceda00176`. Its schema-only PostgreSQL 17.6 restore applied the Stage 3 SECURITY DEFINER issuer draft and passed the complete trusted-issuer regression containing Tranche 16, then passed the Stage 7 post-Stage-3/payment/voucher acceptance, all 23 direct table RLS boundaries, all 14 portal invalid-token checks, 69-FK and Stage 3 rollback, and two-user Cloudinary/payment Edge integration. The disposable database and schema export were removed. Supabase Local Auth Claims CI [#46001136934](https://github.com/taufx98/sykabelajar4.0/actions/runs/46001136934) passed **23/23**.

**Cumulative accepted manual review: 78/202 exact signatures; 124 remain.** This adds five new signatures to the previous 73/202 unique count. The canonical all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial review does not satisfy the complete 202-function gate. Production DB2 remains **NO-GO**. No Production DDL/DML, account/data change, role/grant/policy edit, Worker deployment, DNS change, or secret change was performed.

## Accepted manual review — 27 November 2026 (Tranche 17)

[Tranche 17 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-17-2026-11-27.md) adds five profile SECURITY DEFINER signatures: `get_profile_connections(uuid,text)`, `get_public_profile_badge_visibility(uuid)`, `get_public_profile_badges(uuid)`, `get_public_profile_ui_settings(uuid)`, and `get_public_profile_social(uuid)`.

The five exact Production source fingerprints, owners, SECURITY DEFINER flags, return types, languages, `search_path` settings and effective ACL grant sets match the immutable 21 November triage inventory. The preflight compares canonical `aclexplode` role/privilege/grantor entries, including grant-option state, so an equivalent ACL restore cannot fail only because PostgreSQL serialized array entries in a different order. The original inventory remains unchanged.

The reviewed profile functions preserve the intended public projection while preventing private-profile and preference leakage. Private owner access requires the exact Better Auth issuer and `private.app_users.identity_origin='better_auth'`; unrelated Better Auth users and legacy Supabase Auth issuers cannot use UUID equality as a substitute. The social summary is session-scoped and its disposable draft ACL is narrowed to authenticated-only; guest access is not retained merely because the old production ACL had a public grant.

Protected Auth Production Schema Baseline [#46037657998](https://github.com/taufx98/sykabelajar4.0/actions/runs/46037657998) passed **78/78 steps** on commit `4d8d7c16265572cfbb075743ee9f1330399841ba`. It completed the schema-only export and PostgreSQL 17.6 disposable restore, applied the Stage 3 SECURITY DEFINER draft, and passed the trusted-issuer/RLS regression. It also passed all 23 direct RLS table boundaries, all 14 collective portal invalid-token checks, the 69-FK and Stage 3 rollback rehearsals, and the two-user Cloudinary/payment Edge integration; cleanup removed the disposable stack and export. Supabase Local Auth Claims CI [#46037657928](https://github.com/taufx98/sykabelajar4.0/actions/runs/46037657928) passed **23/23**.

**Cumulative accepted manual review: 83/202 exact signatures; 119 remain.** This adds five new profile signatures to the previous 78/202 count. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; the partial manual-review count does not satisfy the complete 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, account/data change, grant, policy, Worker deployment, DNS change, or secret change was performed.


## Accepted manual review — 28 November 2026 (Tranche 21)

[Tranche 21 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-21-2026-11-28.md) adds eight unique anonymous collective participant-portal token RPC signatures: `get_collective_linear_exam_state(uuid,text)`, `get_collective_participant_result(text)`, `get_collective_participant_certificate(text)`, `list_collective_portal_competitions(text)`, `open_collective_competition_session(text,uuid,text)`, `revoke_collective_portal_session(text)`, `revoke_collective_access_session(text)`, and `verify_collective_portal_password(text)`.

The eight Production source fingerprints, owners, SECURITY DEFINER flags, return types, languages, original `search_path` values and canonical ACLs match the immutable 21 November inventory. All have individual anon/authenticated/service_role EXECUTE grants and no explicit PUBLIC grant. Stage 7 parent-session hardening binds child tokens to an active parent portal session, ACTIVE identity, enabled/current credential version, ACTIVE participant, and the same roster/owner/competition. Child tokens are 256-bit random values stored as hashes and cannot outlive the parent session. Parent revocation cascades to children; child revocation is isolated.

The public exam-state and participant-result RPCs consume the hardened token/attempt helpers. Cross-participant attempts are rejected; pre-publication responses omit score/rank/attempt identifiers; participant certificates are returned only when PUBLISHED and are bound to the competition of the child token. Password verification uses the indexed 64-bit selector plus bcrypt verification of the complete password, enforces lockout after five failures, and refuses non-ACTIVE identities.

Protected Auth Production Schema Baseline [#46134092233](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092233) passed **78/78**. It applied the parent-session and password-selector drafts on the PostgreSQL 17.6 disposable restore (steps 59–60), then passed the 14 invalid-token checks (step 64), valid two-participant portal/list/open/revoke lifecycle (step 65), and 5,000 selector collision checks (step 66). Its rollback-only positive-path regression also covered cross-participant IDOR, unpublished score/certificate denial, parent-to-child revocation, child expiry bounds, disabled/rotated credentials, SUSPENDED identity, and expired parent sessions. Local Auth Claims [#46134092348](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092348) passed **23/23**; Cloudflare preflight [#46134092242](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092242) passed **9/9** read-only; frontend [#46134092208](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092208) passed **10/10**.

**Cumulative accepted unique manual review: 106/202 exact signatures; 96 remain.** This adds eight new portal-token signatures to the previous 98/202 count; none of their fingerprints appeared in earlier tranche reports. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial count does not satisfy the full 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, or application data were changed. No Worker deployment, DNS change, or secret update occurred.

## Accepted manual review — 28 November 2026 (Tranche 20)

[Tranche 20 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-20-2026-11-28.md) adds five unique public competition-detail, home snapshot, feed, Admin-profile flag, and collective-certificate signatures: `get_competition_participant_detail(text,uuid)`, `get_home_snapshot(integer)`, `get_public_feed(integer,timestamp with time zone)`, `is_public_profile_admin(uuid)`, and `get_public_collective_certificate(text)`.

The five current Production source hashes, owners, SECURITY DEFINER flags, return types, language, original `search_path`, and canonical ACLs match the immutable 21 November triage inventory. Stage 3 keeps private participant-result detail restricted to a verified Better Auth owner/Admin or organizer editor, and the public Admin helper requires `private.app_users.identity_origin='better_auth'`. The home snapshot composes previously reviewed public endpoints. Public feed rows require `posts.status='PUBLISHED'` and align with the existing public-read posts policy. Collective certificate verification exposes only PUBLISHED/REVOKED certificates. The draft hardens `get_home_snapshot`, `get_public_feed`, and `get_public_collective_certificate` to empty function `search_path`, with schema-qualified references.

The rollback-only anon regression confirms PUBLISHED feed row visible, DRAFT feed row hidden, expected home snapshot shape and feed contents, public Admin boolean true, private Admin and public non-Admin boolean false, ELIGIBLE certificate hidden, and private/unpublished participant detail denied. Fixture writes are now seeded before the script switches to `anon`; the fixture setup order is contract-tested.

Protected Auth Production Schema Baseline [#46134092233](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092233) passed **78/78** on `05b2ff5d33534b2e9f3bd5061c5523a103edadd7`. Stage 3 trusted-issuer RLS acceptance (step 48) passed the new feed/home/Admin/certificate/detail assertions. The same run passed all 23 direct RLS table boundaries, all 14 invalid portal-token checks, valid portal acceptance, 5,000 selector collision cases, 69-FK rollback, full Stage 3 rollback, two-user Cloudinary/payment Edge integration, and cleanup. Local Auth Claims [#46134092348](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092348) passed **23/23**, Cloudflare staging preflight [#46134092242](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092242) passed **9/9**, and frontend [#46134092208](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092208) passed **10/10**. PR #358 static contracts [#46133878280](https://github.com/taufx98/sykabelajar4.0/actions/runs/46133878280) passed **29/29**.

**Cumulative accepted unique manual review: 98/202 exact signatures; 104 remain.** The five new fingerprints were checked against every previous tranche report and are not duplicates. The immutable triage inventory remains unchanged. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial count does not satisfy the full 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker deployment, DNS change, or secret update occurred.

## Accepted manual review — 28 November 2026 (Tranche 19)

[Tranche 19 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-19-2026-11-28.md) adds five unique public competition SECURITY DEFINER signatures: `get_public_competition_detail_summary(uuid)`, `get_public_competition_participants(text,integer,integer)`, `get_public_competition_question_count(uuid)`, `get_public_competition_results(text,integer,integer)`, and `get_public_competitions(integer)`.

Production source hashes, owners, SECURITY DEFINER flags, return types, languages, original `search_path` values and canonical ACLs match the immutable 21 November triage inventory. The four detail/participant/results/list functions already restrict reads to PUBLIC competitions or published/archived results. The count RPC was missing `competitions.visibility='PUBLIC'` and could disclose the number of published questions for a known private competition. Its Stage 3 disposable draft now returns zero for private competitions and preserves the existing count for eligible public competitions. The public list RPC's references are schema-qualified and its draft `search_path` is hardened to empty.

The rollback-only anon regression adds one published question to a PUBLIC result competition and one to a PRIVATE result competition. It asserts public competition list/detail/participant/question-count/results behavior and denies private list/detail/participants/results; the private question count is zero despite the private fixture containing a published question.

Protected Auth Production Schema Baseline [#46092190442](https://github.com/taufx98/sykabelajar4.0/actions/runs/46092190442) passed **78/78** on commit `1f83a5d88872904818824ea9f3ffd41e0e9433ff`. It completed schema-only Production export, PostgreSQL 17.6 disposable restore, Stage 3 fingerprint/ACL preflight and replacement, and Stage 3 trusted-issuer RLS acceptance (step 48, which executes the new private competition question-count regression). It also passed all 23 direct RLS boundaries, all 14 portal invalid-token checks, valid portal acceptance, 5,000 selector collision cases, 69-FK and Stage 3 rollback, two-user Cloudinary/payment Edge integration, and cleanup. Local Auth Claims [#46092026732](https://github.com/taufx98/sykabelajar4.0/actions/runs/46092026732) passed **23/23**; Stage 3–5 static contracts [#46092026785](https://github.com/taufx98/sykabelajar4.0/actions/runs/46092026785) passed **28/28**; frontend [#46092026818](https://github.com/taufx98/sykabelajar4.0/actions/runs/46092026818) passed **10/10**; Cloudflare staging preflight [#46092190365](https://github.com/taufx98/sykabelajar4.0/actions/runs/46092190365) passed **9/9** read-only.

**Cumulative accepted unique manual review: 93/202 exact signatures; 109 remain.** This adds five new signatures to the previous 88/202 count; these fingerprints do not appear in any prior tranche report. The immutable triage inventory remains unchanged. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial count does not satisfy the full 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, or application data were changed. No Worker deployment, DNS change, or secret update occurred.

## Accepted manual review — 27 November 2026 (Tranche 18)

[Tranche 18 report](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-18-2026-11-27.md) adds five public statistics/leaderboard SECURITY DEFINER signatures: `get_platform_stats()`, `get_public_coin_leaderboard(integer)`, `get_public_leaderboard(integer)`, `get_public_leaderboard_enriched(text,integer)`, and `get_public_school_leaderboard(text,integer)`.

The five Production source fingerprints, owners, SECURITY DEFINER flags, return types, languages, `search_path` values and canonical ACL grant sets match the immutable 21 November triage inventory. All are owned by `postgres` and remain executable by anon/authenticated/service_role; only the first three retain PUBLIC EXECUTE in their original catalog ACL. The aggregate statistics RPC returns counts only. Both legacy leaderboards, the enriched leaderboard, and the school leaderboard filter to active/public profiles and exclude active Admin identities; the enriched/school results derive from the same public-profile CTE and school top-student JSON is limited to five rows.

The rollback-only guest regression seeds two public students, private profiles with higher XP/coin totals, and a public Admin with the highest values. It confirms the public rows are visible to `anon`, while private profiles and the Admin do not appear in XP/coin/enriched leaderboards or school top-student JSON. The school fixture honors the existing institution-normalization trigger and asserts exactly two public students.

Protected Auth Production Schema Baseline [#46040774742](https://github.com/taufx98/sykabelajar4.0/actions/runs/46040774742) passed **78/78** on `53248fd3bf17d3bdfb55e34aec9c312511b2caa6`, including schema-only Production export, PostgreSQL 17.6 disposable restore, Stage 3 trusted-issuer RLS regression, all 23 direct RLS boundaries, all 14 invalid portal-token checks, 64-bit portal collision rehearsal, 69-FK and Stage 3 rollback, two-user Cloudinary/payment Edge integration, and cleanup. Local Auth Claims [#46040774710](https://github.com/taufx98/sykabelajar4.0/actions/runs/46040774710) passed **23/23**; Cloudflare staging preflight [#46040774630](https://github.com/taufx98/sykabelajar4.0/actions/runs/46040774630) passed **9/9** read-only.

**Cumulative accepted manual review: 88/202 exact signatures; 114 remain.** This adds five new public statistics/leaderboard signatures to the previous 83/202 count. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial manual-review count does not satisfy the complete 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policy, account/data changes, Worker deployment, DNS change, or secret change were performed.

## Accepted manual review — Tranches 06–10, 23–24 November 2026

[Tranches 06–10 acceptance record](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHES-06-10-2026-11-25.md) records 21 additional source-reviewed Admin, certificate/order, teacher/collective/organizer, product-order and question-bank functions. A read-only Production catalog query confirmed all 21 exact source hashes, owner, SECURITY DEFINER flag, search_path and ACL against the immutable 21 November triage snapshot. The rollback-only regression contains legacy-issuer denial and valid Better Auth/Admin/owner boundary tests for all 21 signatures.

The relevant code and fixture changes were merged in PRs #257 and #259–#264, with fixture corrections #266–#269. Protected Auth Production Schema Baseline [#45374215915](https://github.com/taufx98/sykabelajar4.0/actions/runs/45374215915) passed **68/68 steps** on commit `07ccaddd2a2ab745243f71dcbe726d170f61d1a3`, including the Stage 3 SECURITY DEFINER guard apply, remaining user-bound guard apply and trusted-issuer regression. Later baseline [#45459397254](https://github.com/taufx98/sykabelajar4.0/actions/runs/45459397254) also passed 68/68.

**Cumulative manual review after Tranches 06–10: 57/202 exact signatures; 145 remain.** This adds 21 accepted signatures to the previous 36/202 count. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; Production remains **NO-GO**.

## Read-only live snapshot — 21 November 2026

A fresh Supabase Security Advisor query at 2026-11-21T01:17:16Z reported the following external-facing findings:

| Finding | Count | Treatment |
|---|---:|---|
| SECURITY DEFINER functions executable by \`anon\` | 46 | Review one by one; public/tokenized endpoints may be intentional |
| SECURITY DEFINER functions executable by \`authenticated\` | 202 | Must classify for Better Auth issuer enforcement or explicit public/token allowlist |
| RLS-enabled application tables without policies | 23 | All 23 application tables are classified; direct browser-role ACL/RLS default-deny boundary passed on disposable restore #45100444988. Do not add permissive policies. The 26 platform-owned auth/storage tables remain out of scope. |
| Supabase Auth leaked-password protection disabled | 1 | Applies to legacy Supabase Auth; reassess after Better Auth cutover rather than silently changing the existing Auth configuration |

A separate read-only \`pg_proc\` definition scan produced these overlapping heuristics for the 202 \`authenticated\`-executable functions:

- 84 call \`private.current_user_is_admin()\` (the Stage 3 draft replaces the shared Admin-role path with a Better Auth issuer/identity check).
- 118 do **not** contain \`private.current_user_is_admin\`, \`private.current_user_has_role\`, \`private.current_user_is_better_auth\`, or an explicit \`auth.jwt()\` reference.
- Of those 118, 77 contain \`auth.uid()\`; 19 reference \`user_roles\` directly; 10 accept \`p_access_token\` or \`p_portal_token\`; 41 contain neither \`auth.uid()\` nor an obvious issuer/helper marker.

These groups overlap. They are **static indicators, not vulnerability verdicts**. A function may use a separate token, owner predicate, private helper, or public-data contract not detected by this coarse scan. The 46 \`anon\` functions overlap the 202 \`authenticated\` functions.

The 21 November direct catalog recheck separates Supabase's own internal Auth relations from application relations: 10 FKs in schema \`auth\` still point to \`auth.users\`; the application cutover remains 69 FKs total (65 in \`public\`, 4 in \`private\`). The complete catalog therefore has 79 FKs to \`auth.users\` if the 10 internal Auth FKs are included. The Stage 3 application FK plan must cover only the 69 \`public\`/\`private\` relations; never retarget Supabase's internal \`auth\` constraints.

The exact, read-only 21 November metadata inventory for all 202 signatures is saved in \`docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json\` (202 distinct signatures, source MD5, owner, ACL, execute flags, and per-function search_path). Its static markers show 77 with an empty search_path and 125 with a non-empty search_path; 130 mention auth.uid, 84 mention the current Admin helper, 24 mention user_roles, 13 mention access/portal token parameters, and 0 contain a direct auth.jwt marker. These are triage indicators only, not classifications or pass/fail verdicts. Every function still requires manual source/dependency review and per-class runtime tests. The provisioning activation workflow requires the live metadata to match this snapshot exactly and stops on any drift.

A full per-function source triage was added at `docs/security/AUTH-STAGE-7-SECURITY-DEFINER-TRIAGE-2026-11-21.json`. It contains all 202 exact signatures with owner, argument/result signature, language, search-path config, ACL, anon/authenticated/service-role flags, source MD5, static risk markers and a short source excerpt. Heuristic suggestion counts: 104 admin/organizer candidates, 55 Better Auth user candidates, 14 participant/portal token candidates, 11 public-read candidates, 4 worker-internal candidates, 2 scheduler/trigger candidates, and 12 unclassified. All 202 entries remain `reviewStatus: not_reviewed`; all three per-function test states remain `pending`. The category counts are navigation aids, not approvals or vulnerability verdicts. Production provisioning remains blocked until all 202 are individually reviewed, fingerprints are confirmed against the post-Stage-3 catalog, and class-specific legacy-issuer/IDOR/token/public tests pass.

The three custom \`auth.users\` triggers are still present: \`on_auth_user_created\`, \`trg_referral_email_confirmed\`, and \`trg_referral_signup_attribution\`. \`private.app_users\` is still absent. No Production DDL/DML was run.

The machine-readable review gate `docs/security/AUTH-STAGE-7-SECURITY-DEFINER-ALLOWLIST-2026-11-21.json` is intentionally `status: blocked` with 0/202 reviewed functions. The owner-only activation workflow and its tests were merged by PR #202; post-merge Auth Worker CI #44851590910 and read-only staging preflight #44851590980 passed. The workflow refuses to run unless the inventory is completely classified and every per-function legacy-issuer/token boundary test is marked passing. It also rejects any live catalog fingerprint drift, and is not dispatched. Do not change the manifest to complete merely to pass the workflow.

DB2 remains unchanged: 12 Auth users/identities, 46 sessions, 76 refresh tokens, 12 profiles, 17 business-role rows, 69 application FKs still reference \`auth.users\`, \`private.app_users\` is absent, and three legacy Auth lifecycle triggers remain.

## Application RLS gap inventory — 21 November 2026

The read-only catalog found 49 RLS-enabled tables without policies across the whole database: 23 application-owned tables (20 `public`, 3 `private`) and 26 platform-owned tables (16 `auth`, 10 `storage`). The platform-owned tables are outside this application's migration scope and must not be changed.

The exact application list and grants are stored in `docs/security/AUTH-STAGE-7-RLS-NO-POLICY-INVENTORY-2026-11-21.json`; the review matrix is `docs/security/AUTH-STAGE-7-RLS-POLICY-REVIEW-2026-11-22.json`. All 23 application-owned tables (20 `public`, 3 `private`) now have an explicit boundary classification. On 23 November, Auth Production Schema Baseline [#45100444988](https://github.com/taufx98/sykabelajar4.0/actions/runs/45100444988) passed the post-Stage-5 direct-table regression on a disposable PostgreSQL 17.6 restore: all 23 retain RLS with zero policies; `anon`/`authenticated` have no effective direct table privileges (including PostgreSQL 17 `MAINTAIN`); no explicit `PUBLIC` ACL remains; `service_role` CRUD remains on the 20 designated public backend tables and no direct service-role table grants exist on the three private tables. The matrix records this narrowly as `direct_table_acl_boundary_passed_disposable`. The 26 platform-owned `auth`/`storage` tables remain excluded and unchanged. This does not classify or accept the SECURITY DEFINER functions that are the supported access path; their caller/issuer/token authorization remains a separate blocking review.

### Three broad-grant tables — catalog review and canonical Stage 5 draft

A fresh read-only ACL/RLS query confirmed all three tables are owned by `postgres`, have RLS enabled with zero policies, and currently grant SELECT/INSERT/UPDATE/DELETE to `anon`, `authenticated`, and `service_role`. PostgreSQL 17.6 also reports effective `MAINTAIN` privilege for `anon`, `authenticated`, and `service_role`; the canonical draft verifies that browser-role access is removed while trusted-role `MAINTAIN` is retained. The source scan found these trusted PostgreSQL callers:

- `competition_status_history`: postgres-owned SECURITY DEFINER callers include `public.track_competition_status()`, `public.transition_competition(...)`, `public.get_public_competition_results(...)`, `public.admin_get_monitoring_dashboard(...)`, and `private.monthly_organizer_competition_quota(...)`.
- `supabase_system_logs`: `public.fetch_and_save_supabase_logs()` is a postgres-owned SECURITY DEFINER writer.
- `notification_deliveries`: no PostgreSQL function-body reference was found by the current `pg_proc` scan; retain trusted backend delivery writes via `service_role` and validate its caller on the disposable restore.

The single canonical least-privilege SQL draft is `docs/security/AUTH-STAGE-5-NO-POLICY-TABLE-ACL-DRAFT.sql`, already integrated into `.github/workflows/auth-schema-baseline.yml`. It is applied **only to the disposable PostgreSQL 17.6 restore**, not Production. Its preflight checks exact `postgres` ownership, RLS enabled, zero policies, the exact existing anon/authenticated CRUD and non-CRUD grants, absence of unexpected `PUBLIC` ACL entries, and trusted backend grants. It revokes only `PUBLIC`, `anon`, and `authenticated`; its postcondition confirms browser roles have no CRUD, `TRUNCATE`, `REFERENCES`, `TRIGGER`, or PostgreSQL 17 `MAINTAIN` privilege, no explicit `PUBLIC` ACL remains, and `service_role`/`postgres` retain all four CRUD plus `MAINTAIN` privileges. The contract tests are in `scripts/auth-migration/stage5-no-policy-table-acl-draft.contract.test.mjs` and `services/auth-worker/tests/stage7-rls-no-policy-hardening-contract.test.mjs`. There is one canonical SQL draft—no duplicate Stage 7 SQL file—so the disposable workflow applies the privilege change once.

The expanded Auth Production Schema Baseline [#45100444988](https://github.com/taufx98/sykabelajar4.0/actions/runs/45100444988) passed all 59 steps on commit `feeefcfa3077adfcb6a1151cf03bb8bff75a5321`. It includes the 23-table direct ACL/RLS boundary regression, invalid-token denial for all 14 collective portal RPCs, valid synthetic portal login/list/open/revoke, parent-session revocation/expiry/credential/identity checks, and the 69-FK/identity/issuer/rollback rehearsals. The 23-table matrix is no longer 0/23 for direct ACL boundaries; only that disposable direct-table scope is accepted. The complete per-function SECURITY DEFINER/caller audit remains 0/202 and is still a Production cutover blocker. No SQL was applied to Production.

The refreshed Auth Production Schema Baseline [#45129062716](https://github.com/taufx98/sykabelajar4.0/actions/runs/45129062716) passed **62/62 steps** on commit `9f2c6be187d4fd18b13e24c8b59c08d5fcdcf758`. In addition to the accepted 23-table direct ACL/RLS boundary and all 14 invalid-token denials, the disposable positive portal regression now proves: valid password login/list/open; wrong participant-code denial; 256-bit child token issuance; linear exam start/autosave/answer/skip and answer-key non-disclosure; direct child revocation without parent revocation; parent-session cascading revocation; credential disable/rotation, identity suspension and parent-expiry invalidation; result score/rank withheld before `RESULT_PUBLISHED` and returned afterward; certificate withheld before `PUBLISHED` and returned afterward. All fixtures run in a single rollback-only transaction against the schema-only PostgreSQL 17.6 restore. This is scoped portal runtime evidence, **not** approval of the complete 202-function manual audit, which remains 0/202 and blocks Production cutover. No Production DDL/DML, account import/backup, or user-data migration was performed.

The latest protected Auth Production Schema Baseline [#45160288425](https://github.com/taufx98/sykabelajar4.0/actions/runs/45160288425) passed **65/65 steps** on commit `f186d9daa0aefaa45c0302cfae90f68bd8f7b14a`; Supabase Local Auth Claims CI [#45160288445](https://github.com/taufx98/sykabelajar4.0/actions/runs/45160288445) passed **23/23**. The run re-confirmed the 37-function Stage 3 ACL restore, 13 user-scoped metadata entries, all 69 application FKs, all 23 direct-table RLS boundaries, the 14 invalid-token denials, valid portal lifecycle, reciprocal two-participant exam/timeout/revocation isolation, and the Stage 7 parent-session boundary. The 64-bit portal password selector migration then passed its source preflight and postflight while preserving the parent-session verifier's empty `search_path`; the rollback-only runtime test verified 5,000 unique selectors for synthetic passwords sharing the same legacy eight-character prefix, independent login for two same-prefix participants, and wrong-suffix lockout without affecting the other participant. The exact scope and results are recorded in `docs/security/AUTH-STAGE-7-PORTAL-TOKEN-ACCEPTANCE-2026-11-23.json`. This accepts the portal-token and password-selector **disposable runtime sub-scopes only**. The global 202-function SECURITY DEFINER review remains **0/202 individually accepted** and Production stays NO-GO. No Production DDL/DML, account import/backup or user-data migration was performed.

**Portal password selector finding — remediated in the merged zero-start migration; Production apply pending:** the legacy eight-character selector is replaced by SHA-256 of the first 18 trimmed password characters (64-bit selector) across all four credential writer/verifier paths. New temporary passwords are 24 characters (`SK` plus 22 hex); the final six remain bcrypt-verified. This preserves the five-attempt/15-minute lockout, Better Auth issuer guards and Stage 7 parent-session verifier with `search_path=""`. Baseline #45160288425 passed the migration and rollback-only regression for 5,000 generated same-legacy-prefix passwords, two independent same-prefix participants, wrong-suffix lockout and cross-account isolation. The migration preflight refuses to run if credential rows exist. It has **not** been applied to Production; apply it only within the separately authorized zero-start Production cutover after all remaining gates. No Production DDL/DML was performed for this fix.

### Anon-executable function review — additional source findings (21 November 2026)

A fresh source scan of the 46 anon-executable/authenticated-executable `SECURITY DEFINER` functions identified a concrete privacy-boundary defect in `public.get_profile_connections(uuid,text)`: when an anonymous request calls the function, `auth.uid() <> p_profile_id` evaluates to SQL NULL, and the PL/pgSQL `IF` does not enter the early-return branch. A profile with `show_following_popup=false` or `show_social_popup=false` could therefore have connection rows returned to anon. The Stage 3 guard draft now replaces this function with a NULL-safe check and allows the private-owner exception only when the JWT issuer is the exact Production Better Auth issuer and the UUID exists in `private.app_users` as `identity_origin='better_auth'`. Explicitly public profile settings still allow public reads.

The same draft also hardens `get_public_profile_badge_visibility`, `get_public_profile_badges`, and `get_public_profile_ui_settings`: self-access to a private profile now requires the Better Auth issuer/identity helper, while public profiles retain the existing public visibility path. `get_follow_status` and `get_public_profile_social` now require a valid Better Auth identity; their `PUBLIC`/`anon` EXECUTE grants are removed. Redundant `anon` EXECUTE is also removed from `admin_diagnose_organizer_voucher_delete`, `admin_evaluate_badges`, `admin_update_system_error_status`, and `reopen_system_error_incident`; authenticated/service-role/owner access is preserved and pre/post catalog assertions are included.

Static contract tests were added under `services/auth-worker/tests/stage7-*-contract.test.mjs`. These are draft/source checks, not runtime proof. The rewritten profile functions and ACL changes still require PostgreSQL 17.6 disposable restore tests: anonymous + private setting must return no rows; the verified Better Auth owner may read their own private connections/settings; a different Better Auth user and a legacy issuer must be denied; explicitly public profiles must remain public; authenticated Admin/organizer paths must continue to work. The 202-function classification remains 0/202 acceptance-reviewed until every function has its own reviewed boundary and class tests.

## Why this blocks Stage 3

The issuer restrictive RLS policies do not constrain a \`SECURITY DEFINER\` function while it runs with its owner's privileges. Therefore an old Supabase Auth JWT may still reach a definer RPC whose authorization relies only on \`auth.uid()\`, direct \`user_roles\` reads, or another legacy identity assumption. The presence of 61 issuer RLS guards and 21 specially rewritten functions is not proof that all exposed RPCs reject a legacy issuer.

Do **not** revoke \`EXECUTE\` from all 46/202 functions in bulk. Some intentionally support unauthenticated public data, competition portal tokens, participant access tokens, or other application contracts. Blanket revokes would break the unreleased application without proving the remaining functions safe.

## Required completion before Production DDL

1. Capture the complete current function inventory from \`pg_proc\`: exact schema/signature, \`prosecdef\`, owner, ACL for \`PUBLIC\`/\`anon\`/\`authenticated\`/\`service_role\`, source definition, and dependent tables/functions.
2. Assign every function to one reviewed class:
   - **Better Auth user RPC:** must require the exact Production issuer and \`private.app_users.identity_origin='better_auth'\`, directly or through an issuer-gated shared helper.
   - **Admin/organizer RPC:** must use only issuer-gated role/membership helpers; never authorize from a legacy \`user_roles\` row alone.
   - **Public read RPC:** must expose only intentionally public fields/rows and be explicitly allowlisted.
   - **Public event RPC:** may accept narrowly scoped unauthenticated interaction events (for example, active banner VIEW/CLICK). Validate the event type, object state, visitor-key entropy/format, idempotent replay and bounded side effects; do not treat it as a public read or use it to expose user data.
   - **Public state-sync RPC:** may be triggered by anon or authenticated clients only when it performs a bounded, idempotent, clock-driven public state transition (for example, opening/closing registration at the stored timestamps). Before any private-object state read or update, require the exact Better Auth issuer and the authorized Admin/organizer boundary. Test public success, early/no-op behavior, private denial for anon and legacy issuers, authorized private owner/Admin success, unrelated-user denial, and repeat-call idempotency.
   - **Participant/portal token RPC:** must validate a high-entropy, scoped, expiring, replay-safe token without relying on \`auth.uid()\`; keep the exact intended \`anon\`/authenticated grants.
   - **Worker/internal RPC:** revoke browser roles and grant only the server role required by the Worker.
   - **Scheduler/trigger RPC:** grant only the actual owner/scheduler/trigger role; prove it cannot be invoked as an arbitrary browser user.
   - **Deprecated/unused RPC:** remove browser EXECUTE grants only after proving there are no callers; do not drop the function in this pass.
3. For every Better Auth user RPC, update its definer body to call the shared Better Auth identity helper (or a helper that is proven to call it). For every token RPC, test wrong token, expired token, other participant, replay, and information-leak cases. Do not rely on the RLS policy when the function is SECURITY DEFINER.
4. Add a machine-readable allowlist/denylist contract covering **all** 202 functions, plus tests that fail when a new exposed SECURITY DEFINER function appears without classification.
5. On the disposable PostgreSQL 17.6 restore, test each class with a legacy Supabase Auth JWT, a valid Better Auth JWT, an unrelated Better Auth UUID, and anon access. Expected: legacy issuer rejected for every Better Auth-only route; only explicit public/token routes remain available to anon; Admin/organizer gates remain server-verified.
6. Re-run Supabase Security Advisor and record the intentionally remaining public/authenticated SECURITY DEFINER findings with their allowlist rationale. A remaining Advisor warning is not automatically an exploitable vulnerability, but an unexplained function is a release blocker.

## Existing draft coverage

\`docs/security/AUTH-STAGE-3-SECURITY-DEFINER-ISSUER-GUARDS-DRAFT.sql\` rewrites a limited set of high-impact Admin/organizer/teacher/realtime functions and the common helper layer. It does **not** yet provide a complete classification or rewrite for all 202 functions returned by the live advisor. Do not describe the current draft as complete coverage.

The disposable baseline [#44683755623](https://github.com/taufx98/sykabelajar4.0/actions/runs/44683755623) proves the reviewed 69-FK/identity-root/rollback/Stage 5 regression set, not this full 202-function catalog review. Production DB2 remains NO-GO until this gate is completed and re-rehearsed on the disposable restore.


## Tranche 22 status — 28 November 2026

The latest accepted partial manual-review count is **114/202 exact authenticated-executable SECURITY DEFINER signatures (56.4%); 88 remain**. Tranche 22 adds eight unique payment/voucher user RPCs after Tranche 21's 106/202 count. Their live Production source hashes match the immutable 21 November inventory. Exact signatures, fingerprints, source findings and the disposable regression evidence are recorded in docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-22-2026-11-28.md.

The eight reviewed call paths use the shared Better Auth issuer-and-identity predicate before protected reads or writes. Owner filters are retained for ad-banner requests and shop vouchers. The protected PostgreSQL 17.6 baseline run #46134092233 passed 78/78; the post-Stage-3 exact-source/ACL preflight and rollback-only issuer/owner-scope regression completed successfully in steps 45 and 46.

This advances the manual source-review counter only. It does **not** complete the all-202 machine-readable function classification, the remaining per-function audit for the four payment/voucher tables, or the activation manifest. The manifest remains blocked, and Production DB2 remains **NO-GO**. No Production DDL/DML, grant, policy, role, account, application-data, Worker, DNS or secret change was made.


## Tranche 23 status — 29 November 2026

The latest accepted partial manual-review count is **116/202 exact authenticated-executable SECURITY DEFINER signatures (57.4%); 86 remain**. Tranche 23 adds two unique payment/certificate/organizer RPCs:
- `create_collective_certificate_order_with_proof(uuid,text,text,text,integer,integer,text,text,text)`
- `create_organizer_plan_order(uuid,text,text,text,text,text,text,jsonb,uuid,text,text,integer,integer,text,text,text)`

Both current Production hashes match the immutable 21 November triage inventory. Their source findings, null-safe owner/issuer boundaries, rollback-only runtime cases and protected-baseline evidence are recorded in `docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-23-2026-11-29.md`.

Protected baseline #46169186922 passed **78/78** on merge commit `7c364d37dab400ec47771a29af1d7974dd06da70`. It passed the Stage 7 owner-scoped payment contract, applied that draft only to the disposable PostgreSQL restore, and ran the Stage 3 trusted-issuer regression after the draft was applied. All synthetic fixtures rolled back.

The previously reviewed `create_collective_certificate_order(uuid)` overload was not counted again. A service_role-only sibling payment RPC was also kept outside the authenticated-executable denominator. The all-202 activation manifest remains blocked; Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secret changes occurred.


## Tranche 24 status — 29 November 2026

The latest accepted partial manual-review count is **122/202 exact authenticated-executable SECURITY DEFINER signatures (60.4%); 80 remain**. Tranche 24 adds six unique signatures:
- `archive_my_order_history(uuid)`
- `cancel_my_pending_order(uuid)`
- `claim_organizer_voucher(uuid)`
- `get_collective_registration(uuid)`
- `get_collective_registration_options(uuid)`
- `is_active_admin(uuid)`

All six live Production source hashes match the immutable 21 November triage inventory. Their source findings, owner/member predicates, issuer-first replacements and existing rollback regression coverage are recorded in `docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-24-2026-11-29.md`.

Protected baseline #46187505053 passed **78/78** on merge commit `b32138dd8b8fbd6f6f4d43d24ca1fa76a4f32ba3`. It applied the Stage 3 SECURITY DEFINER and 68 user-bound RPC issuer drafts to the disposable PostgreSQL restore only (steps 42–43), then passed the trusted-issuer rollback regression (step 48). Production DB2 remains **NO-GO**. No Production DDL/DML, grant, policy, role, account, application-data, Worker, DNS or secret change was made.


## Tranche 25 status — 29 November 2026

The latest accepted partial manual-review count is **128/202 exact authenticated-executable SECURITY DEFINER signatures (63.4%); 74 remain**. Tranche 25 adds six unique Better Auth user RPCs:
- `claim_and_complete_daily_task(uuid)`
- `claim_daily_checkin(date,integer)`
- `claim_daily_task(uuid)`
- `complete_daily_task(uuid)`
- `get_daily_checkin_streak_rewards(date)`
- `choose_linear_exam_timeout(uuid,text)`

All six live Production hashes match the immutable 21 November triage inventory. Their issuer-first source replacements, user-owned claim/ledger predicates and individual-attempt helper boundary are documented in `docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-25-2026-11-29.md`. The existing 68-function rollback issuer regression includes all six signatures. It checks legacy-issuer rejection and that a valid Better Auth issuer passes the issuer gate; this tranche does not claim a separate new two-user state-mutation fixture for every daily-task path.

The related `resolve_daily_checkin_reward(date,integer)` helper remains unaccepted and requires a separate ACL/classification review because it is still authenticated-executable despite only internal wrapper references being found. Production DB2 remains **NO-GO**. Protected baseline #46188696132 passed 78/78 on merge commit `267f56d16c67c5935bf37a1fdf24c87c5848c385`; no Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secret changes occurred.


## Tranche 26 status — 29 November 2026

Tranche 26 accepts the internal helper `resolve_daily_checkin_reward(date,integer)` after correcting the disposable restore ACL and proving wrapper compatibility. Cumulative accepted unique manual review: **129/202 (63.9%); 73 remain**. The exact Production hashes are `e590061cb9b4e2e76a4727707296d752` and `686248cc5c5567eae783e88966a7136d`. Baseline #46191331301 passed **80/80** on commit `9588f5b990c6bd0b9a2af75040d76676bcda4403`; helper ACL apply/regression were successful at steps 44–45. Authenticated direct EXECUTE is denied on the disposable restore, postgres/service_role remain authorized, and the Better Auth seven-day reward wrapper still works. Production DB2 remains **NO-GO**; no Production grants or other changes occurred.

## Tranche 27 status — 29 November 2026

Tranche 27 accepts six distinct collective linear-exam participant-token RPCs:
- `answer_collective_linear_exam_question(uuid,text,uuid,jsonb,boolean)`
- `choose_collective_linear_exam_timeout(uuid,text,text)`
- `save_collective_linear_exam_draft(uuid,text,uuid,jsonb)`
- `skip_collective_linear_exam_question(uuid,text)`
- `start_collective_linear_exam_attempt(uuid,text)`
- `resolve_collective_linear_exam_timeout(uuid,text)`

These intentionally retain their anon/authenticated/service_role EXECUTE boundary; authorization is enforced by the bearer token's current parent-session/credential and participant-to-attempt binding, not a Better Auth issuer guard. Baseline #46191331301 passed **80/80** on commit `9588f5b990c6bd0b9a2af75040d76676bcda4403`, including invalid-token, valid-token, cross-participant IDOR, parent-session revoke/expiry and portal lifecycle tests (steps 55–57, 61, 67). All fixtures rolled back. Cumulative accepted unique manual review: **135/202 exact signatures (66.8%); 67 remain**. Production DB2 remains **NO-GO**. No Production DDL/DML, ACL, role, policy, account, application-data, Worker, DNS or secret change occurred.


## Tranche 28 verification — 29 November 2026

PR [#373](https://github.com/taufx98/sykabelajar4.0/pull/373) repaired the individual linear-exam private-helper owner-boundary contract after Stage 3 replacement; PR [#374](https://github.com/taufx98/sykabelajar4.0/pull/374) ensured changes to its regression and contract files trigger the protected baseline workflow. Protected Auth Production Schema Baseline [#46214037157](https://github.com/taufx98/sykabelajar4.0/actions/runs/46214037157) passed **80/80 steps** on commit `9517c8c0b53cb2d2a65abc3be128aac4f78cec55`, including the individual linear-exam owner-boundary acceptance on the disposable restore (step 51). This strengthens Stage 7 coverage but adds no new signature to the 202 authenticated-executable SECURITY DEFINER denominator.

## Tranche 29 status — 29 November 2026

Tranche 29 adds one unique authenticated Shop review RPC, `save_my_commerce_product_review(uuid,smallint,text)`. Its read-only Production source and function-definition fingerprints are `058ad19a173958ce742414f62ad9371c` and `37497dfb4282989e3cbbcee3852d92ae`; owner, SECURITY DEFINER flag, PL/pgSQL language, empty search_path and effective ACL match the immutable 21 November inventory. The source binds the purchase to `auth.uid()`, verifies PAID/COMPLETED order ownership and upserts only the actor's `(user_id, product_id)` review. The Stage 3 replacement inserts the Better Auth issuer guard before the protected purchase lookup and write. The exact signature is in the 68-function legacy-issuer regression.

The detailed source and ACL review is recorded in [Tranche 29](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-29-2026-11-29.md). Cumulative accepted unique manual review is **136/202 (67.3%); 66 remain**. This tranche does not claim a new dedicated two-buyer purchase fixture; its ownership/purchase proof is source-reviewed and the existing disposable regression verifies legacy-issuer rejection. Production DB2 remains **NO-GO**. No Production DDL/DML, grant, policy, role, account, application-data, Worker, DNS or secret change was made.


## Tranche 30 status — 29 November 2026

Tranche 30 adds one unique public Shop aggregate signature: `list_public_commerce_product_sales_counts()`. Its read-only Production fingerprints are `4f2e3209727507e0c8f892617e48061b` for `pg_proc.prosrc` and `4e64b0211308f92a4a8b11b3ce060112` for `pg_get_functiondef`. The live owner, SQL language, SECURITY DEFINER flag, empty `search_path`, return projection and exact ACL (anon/authenticated/service_role/postgres; no PUBLIC) match the immutable inventory.

The function is intentionally public: it returns only active `product_id` and total `sales_count` for matching product-type rows in PAID/COMPLETED orders. It never returns order IDs or buyer data. Its Shop client displays that public aggregate. Underlying `orders` and `order_items` remain RLS-protected from anon direct reads; the SECURITY DEFINER function's explicit filters are the public disclosure boundary. A new rollback-only disposable regression tests two buyers, paid/completed inclusion, pending/cancelled/inactive/type-mismatch exclusion, anon denial of raw order rows and authenticated owner-only raw reads while the aggregate intentionally combines both buyers.

The detailed review is recorded in [Tranche 30](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-30-2026-11-29.md). Cumulative accepted unique manual review is **137/202 (67.8%); 65 remain**. The immutable triage inventory is unchanged and the all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.


## Tranche 31 status — 29 November 2026

Tranche 31 adds two unique public Shop promo-banner SECURITY DEFINER signatures:
- `list_active_shop_promo_banners()` — Production source/definition MD5 `a22d15036d8655ed84cc23abb1a74e72` / `bbab5a1ac6e792fa0b31182d7a34f59f`.
- `record_shop_promo_banner_event(uuid,text,text)` — Production source/definition MD5 `fb7c8de14a63c25bcdcb101cf704a122` / `3e1f86e175b34125b5dfcbfa7cd21bee`.

Both remain postgres-owned, SECURITY DEFINER, empty-search-path functions with explicit anon/authenticated/service_role EXECUTE and no PUBLIC EXECUTE. The listing returns only active-banner display fields. The event route accepts only VIEW/CLICK, validates a caller-supplied 16–80 character visitor key, inserts only for an active banner, deduplicates on `(banner_id,event_type,visitor_key)`, and updates only view/click counters. The visitor key is not an authenticated identity and can be minted by clients, so the counters are advisory storefront analytics only.

The underlying banner and event tables have RLS enabled, no anon/authenticated table grants, and no direct policies. Existing rollback-only SQL acceptance [#46226225036](https://github.com/taufx98/sykabelajar4.0/actions/runs/46226225036) passed step 56 (contract) and step 57 (runtime acceptance) on the disposable restore. That run later failed on the separate Shop sales aggregate step 58; Tranche 31 does not misstate the overall workflow as green. Both exact signatures were checked against Tranches 01–30 and were not previously accepted.

The detailed review is recorded in [Tranche 31](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-31-2026-11-29.md). Cumulative accepted unique manual review is **139/202 (68.8%); 63 remain**. The immutable inventory is unchanged and the all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.


## Tranche 32 status — 29 November 2026

Tranche 32 formally accepts six unique Better Auth user-scoped individual linear-exam RPC signatures that were owner-boundary tested in Tranche 28 but intentionally not added to its manual-review count:
- `answer_linear_exam_question(uuid,uuid,jsonb,boolean)` — `4c51c354d8d5215a59f61199bc049966`
- `get_linear_exam_state(uuid)` — `1f223da47c6beffbf91f135ff337cd2d`
- `resolve_linear_exam_timeout(uuid)` — `f037f3c64c2c4299a23822eb76dabc97`
- `save_linear_exam_draft(uuid,uuid,jsonb)` — `4c1b2b538754dfc3bdc1d90e0334d7f3`
- `skip_linear_exam_question(uuid)` — `a616c554cc550c57dab2fb4517948b34`
- `start_linear_exam_attempt(uuid)` — `04edc4504123d2afddd186c1d3fa750e`

Read-only Production source and function-definition fingerprints were compared to the immutable 21 November inventory. All six remain postgres-owned PL/pgSQL SECURITY DEFINER functions, empty `search_path`, EXECUTE for authenticated/service_role/postgres only, and no anon/PUBLIC EXECUTE. The Stage 3 user-RPC replacements check the exact Better Auth issuer before the private attempt-owner helper or first protected attempt read. The Stage 3 helper binds normal attempts to `participant_id` and previews to `preview_owner_id`, returning indistinguishable not-found errors for foreign attempts.

Protected Auth Production Schema Baseline [#46227548458](https://github.com/taufx98/sykabelajar4.0/actions/runs/46227548458) passed **84/84 steps** on commit `8fa2930977184bd320cb5c33432023f934c6197f`; step 53 ran the individual linear-exam owner-boundary SQL acceptance on the disposable PostgreSQL 17.6 restore. The rollback-only fixture checks normal/preview cross-owner IDOR, owner-positive controls, foreign start/resume denial, and legacy Supabase issuer rejection. All synthetic identities and attempts are rolled back.

The detailed source and runtime review is recorded in [Tranche 32](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-32-2026-11-29.md). Cumulative accepted unique manual review is **145/202 (71.8%); 57 remain**. The immutable inventory is unchanged. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.


## Tranche 33 status — 29 November 2026

Tranche 33 accepts two new authenticated SECURITY DEFINER profile/identity helpers and rechecks one previously accepted helper:
- `can_change_display_name(uuid)` — source/definition MD5 `0722fcd97ab1c9ead048fa5fe15b37b9` / `4f278f6736515c7df8fad80c5426d7f9`.
- `is_active_admin(uuid)` — source/definition MD5 `7958e69b9911b3cc774cc66cffb85910` / `db24f3770a2c800a1463ef4d60e11755`.
- `get_my_learning_insights()` — source/definition MD5 `24779c6a5ee657296bde88530468e30a` / `c4c68545cf81a9057547f30f8b21f039`.

Read-only Production catalog evidence confirms postgres ownership, SECURITY DEFINER, exact search_path, and EXECUTE for authenticated/service_role/postgres only (no anon or PUBLIC). All three were absent from accepted Tranche01–32 manual reports.

The live Production `can_change_display_name` body relied on `auth.uid()` and Admin override without validating the Better Auth issuer. Its new Stage 3 replacement checks `private.current_user_is_better_auth()` as the first CASE branch and returns `false` for untrusted issuers, before evaluating `auth.uid()`, the Admin helper, or the profile cooldown. The original self/Admin and seven-day cooldown semantics are preserved. A source/owner/SECURITY DEFINER/search_path/return/language/ACL fingerprint preflight refuses catalog drift before the disposable replacement.

The other two functions already had Stage 3 issuer-first draft replacements and runtime coverage:
- `is_active_admin` rejects invalid issuers, requires the target identity to be present in `private.app_users` with `identity_origin='better_auth'`, then checks the active Admin role.
- `get_my_learning_insights` checks the Better Auth issuer before reading the caller's finalized attempts/participants; the generic 68 user-bound RPC regression includes its legacy-denial and Better Auth paths.

The rollback-only Stage 3 trusted-issuer regression now explicitly checks:
- legacy issuer cannot pass `can_change_display_name`;
- the valid Better Auth owner retains the existing positive cooldown result;
- existing legacy-denial/Better Auth-positive checks for `is_active_admin`;
- generic 68-function legacy-denial and Better Auth tests for `get_my_learning_insights`.

All synthetic fixture rows are in the disposable PostgreSQL 17.6 restore and end with ROLLBACK. No Production mutation is part of this change.

The detailed review is recorded in [Tranche 33](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-33-2026-11-29.md). Cumulative accepted unique manual review is **147/202 (72.8%); 55 remain**. The immutable inventory is unchanged; the all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.


### Tranche 33 deduplication correction

The Tranche 33 report rechecked `is_active_admin(uuid)`, but the exact signature was already accepted in Tranche 24. It is therefore excluded from the Tranche 33 increment. The two new signatures are `can_change_display_name(uuid)` and `get_my_learning_insights()`. Cumulative accepted review is **147/202 (72.8%); 55 remain**.


## Tranche 34 status — 29 November 2026

Tranche 34 adds five unique authenticated referral-program SECURITY DEFINER signatures:
- `get_my_referrals()` — source/definition MD5 `7684e1013a9b09c8ff10c86f7f863bb7` / `ac0b67db5104af70633e310c4f439d5a`.
- `get_my_referrals_v2()` — `9195e22e63b6ba3a609148c370cf8b92` / `e0d2919bf75ca087b82e2f872c2b49cd`.
- `get_my_referral_tier_awards()` — `abf2c91bfa3e3ad91e38d3c65ce65fc8` / `93b42ea9137e5d28d8df642715236e79`.
- `get_referral_program_settings()` — `c88865880ced8c12530535bb9c06c276` / `1b7831dbea296595e64d6ed488e1e855`.
- `get_referral_program_settings_v2()` — `44056ae36f72740e513eca22fcf3897f` / `723642c879df797789c608c0c8c8732d`.

All five remain postgres-owned SECURITY DEFINER functions with empty `search_path`, authenticated/service_role/postgres EXECUTE, and no anon/PUBLIC EXECUTE. Their Stage 3 replacements all perform `private.current_user_is_better_auth()` before `auth.uid()` and the relevant referral/config table reads. The referral-list functions constrain rows to the current referrer and mask fields for pending referrals; tier awards constrain to the current referrer; settings functions return the singleton program configuration only to authenticated Better Auth callers.

The backing `private.referral_tier_awards` and `private.referral_program_settings` tables have RLS enabled and no direct API SELECT grants; `public.referral_events` has RLS enabled with a self-read policy. The existing rollback-only generic 68-user-RPC regression contains all five exact signatures in both legacy-issuer denial and valid Better Auth acceptance loops.

Protected Auth Production Schema Baseline [#46231317792](https://github.com/taufx98/sykabelajar4.0/actions/runs/46231317792) passed **86/86 steps**. Step 54 ran the Stage 3 trusted-issuer RLS acceptance, including the unchanged 68-function referral RPC array, on the schema-only PostgreSQL 17.6 disposable restore. This is the last known passing baseline for these five unchanged user-RPC replacements. Tranche 34 adds a static per-signature review contract and preserves the existing rollback acceptance.

The detailed review is recorded in [Tranche 34](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-34-2026-11-29.md). Cumulative accepted unique manual review is **152/202 (75.2%); 50 remain**. The immutable inventory is unchanged; the all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.


## Tranche 35 status — 30 November 2026

Tranche 35 accepts five new authenticated-executable SECURITY DEFINER signatures after exact source/definition fingerprint, owner, language, result type, `search_path`, ACL and ownership-boundary review:

- `create_follow_request(uuid)`
- `remove_follow(uuid)`
- `respond_follow_request(uuid,boolean)`
- `ensure_referral_code()`
- `get_my_verified_referrals()`

The first four replacements now evaluate the trusted Better Auth issuer before `auth.uid()`; their owner-scoped operations preserve outgoing-follow and recipient-only response boundaries. `get_my_verified_referrals()` no longer keeps its legacy PUBLIC/anon grant in the disposable Stage 3 replacement and returns only the current Better Auth referrer's verified referrals.

The disposable rollback-only regression covers private/public follow creation, idempotency, recipient-only accept/reject, deletion of only the caller's outgoing edge, referral-code idempotency, and cross-referrer result isolation. The legacy last-login projection remains NULL.

PR #391 merged the issuer-first replacements and regression; PR #392 added fail-closed fingerprint diagnostics; PR #393 fixed exact disposable ACL restoration by including `ensure_referral_code()` in the metadata snapshot and 61-function ACL reconstruction; PR #394 corrected the disposable fixture and restored the profile-anon test counter.

Protected Auth Production Schema Baseline [#46245417226](https://github.com/taufx98/sykabelajar4.0/actions/runs/46245417226) passed **88/88 steps** on commit `79926fecbdd65198c25bb2d6558b979bcf4edb48`. Step 56, `Run Stage 3 trusted-issuer RLS acceptance on disposable restore`, passed together with Stage 3 apply steps 47–48 and all later Stage 7, RLS, portal, rollback and payment/Cloudinary checks.

**Cumulative accepted unique manual review: 157/202 exact signatures (77.7%); 45 remain.** The immutable inventory/triage snapshots remain unchanged. The all-202 activation/classification manifest remains blocked and Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.

## Tranche 36 status — 30 November 2026

Tranche 36 adds six unique organizer competition and serial SECURITY DEFINER signatures after exact Production source/definition fingerprint, owner, language, return type, `search_path`, and ACL review:

| Exact signature | Production source MD5 | Function-definition MD5 | `search_path` |
|---|---|---|---|
| `create_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text,text)` | `602772e251e3c627f544a4ef0fa01c01` | `5a51a37aae2f7598574e80fc0f6e43dc` | `public, private` |
| `save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)` | `f6d0123a8e48e8e48bdcecdcccbd6660` | `83aa3589737ad9df382ad8c313c24806` | `public, private` |
| `transition_competition(uuid,public.competition_status,text)` | `07906f81bc8e7877c9bc6dc122671504` | `3f965b121c645ebee613b4e6967d5135` | `public, private` |
| `generate_organizer_serials(uuid,integer)` | `dc3a028026f50cc15dae2031bd9f3e8b` | `0df4f741b787282adaeccd594b89f2b5` | `public, private` |
| `revoke_organizer_serial(uuid)` | `51e70f8049bf8e562925bcb1178df7fb` | `4ef44db3ee3af1b2e5ca0af217c1e1e3` | `public, private` |
| `rotate_organizer_access_code(uuid)` | `91187cc8afefb4ec656e93e464c0987a` | `d695f3e028223e5a399f1dad94595388` | empty (`""`) |

All six are owned by `postgres`, PL/pgSQL, and `SECURITY DEFINER`. The read-only Production catalog showed the exact ACL `{postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres}` for every signature; `anon` and `PUBLIC` have no EXECUTE. The six source and definition fingerprints match the immutable 21 November inventory. All six were checked against Tranches 01–35 and are new unique signatures.

## Issuer, ownership and mutation boundaries

- All six replacements validate the exact Better Auth issuer before evaluating caller identity or entering protected reads/writes. Legacy Supabase Auth callers are rejected first.
- Create/save/transition operations preserve organizer ownership and Admin access. The save and transition flows authorize before row locks and re-check the organizer scope after locking to close the TOCTOU window.
- Competition transition retains the existing state machine, publication quota/advisory-lock behavior, status-history write, and audit event.
- Serial generation remains owner/Admin scoped, enforces the 1–100 request bound, and preserves organizer entitlement/quota checks.
- Serial revoke resolves the serial's organizer and checks access before acquiring the row lock, then re-checks ownership after lock; an unrelated caller cannot lock another organizer's serial.
- Access-code rotation remains owner/Admin only. The raw code is returned once; only its bcrypt hash is stored in `private.organizer_access_codes`. The deprecated `public.organizers.access_code` column is not written. The rotation function retains an empty `search_path` and fully qualified object references.

The disposable rollback-only regression covers all six legacy-issuer denials, owner positive paths, unrelated-user denial, Admin positive paths against a different organizer, cross-organizer serial isolation, and the hash-only invite-code postflight. All identities and fixture rows are synthetic. The regression ends in exactly one outer `ROLLBACK;`; no fixture persists.

## Protected acceptance

The rollout-only SQL draft and ACL normalization were applied only to the schema-only PostgreSQL 17.6 disposable restore. Its preflight accepts only the exact Production ACL or one non-grantable restore-added default grant (PUBLIC or anon, never both), removes that extra grant from the six target functions, and requires the exact three-entry Production ACL in postflight.

Protected Auth Production Schema Baseline [#46475666288](https://github.com/taufx98/sykabelajar4.0/actions/runs/46475666288) passed **90/90 steps** on commit `c5218a82d3eb08029b82a060179a1c8fea58b11c`. In particular:
- Step 50 applied the organizer competition/serial issuer guards to the disposable restore.
- Step 58 passed the complete Stage 3 trusted-issuer RLS regression, including the Tranche 36 rollback-only fixtures.
- The 69-FK rehearsal and fail-closed/Stage 3 rollback simulations passed.
- The 23-table RLS, 14 collective portal invalid-token, portal lifecycle/selector, and two-user Cloudinary/payment Edge gates passed.
- The disposable Supabase stack and schema export were removed successfully.

Supabase Local Auth Claims CI [#46475666726](https://github.com/taufx98/sykabelajar4.0/actions/runs/46475666726) also passed on the same commit. All Production inspections for this tranche were SELECT-only. No Production DDL/DML, account/data operation, role/grant/policy edit, Worker deployment, DNS change, or secret change was performed.

Previous accepted unique manual review: **157/202**.  
New unique signatures accepted in this tranche: **6**.  
**Cumulative accepted unique manual review: 163/202 exact signatures (80.7%); 39 remain.**

The canonical all-202 activation/classification manifest remains `status: blocked` until every exact post-Stage-3 fingerprint and class-specific acceptance is complete. Production DB2 remains **NO-GO**.


## Tranche 38 candidate review — 1 December 2026 (pending acceptance)

Five additional user-bound SECURITY DEFINER signatures were reviewed against the immutable 21 November inventory and current read-only Production catalog:

- `register_for_competition(uuid,text,uuid,text,boolean,text,text,text)`
- `register_for_competition_with_integrity(uuid,text,uuid,text,boolean,text,text,text,boolean)`
- `register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)`
- `join_organizer(text,text)`
- `list_my_canonical_certificates()`

The exact Production source and `pg_get_functiondef` fingerprints, owner, language, return type, `search_path`, and three-role ACL are recorded in [Tranche 38](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-38-2026-12-01.md). A review found that the supplemental Stage 3 replacement for `register_for_competition()` reverted the verified-referrer check to legacy `auth.users.email_confirmed_at` even though the identity-root design stores trusted verification in `private.app_users.email_verified_at` and expressly forbids Better Auth shadow rows in `auth.users`. The draft now checks `identity_origin='better_auth'` and the projected verified-email timestamp. The disposable regression adds positive verified-referrer attribution, negative unverified-referrer behavior, and no-shadow-account assertions.

**This tranche is not yet accepted and does not change the cumulative count.** Keep the accepted count at **163/202** (39 remaining) until the updated branch is merged and the protected Auth Production Schema Baseline passes on that exact merge, including the updated Stage 3 registration/referral regression. Earlier 90/90 baseline #46475666288 predates this tranche and is not evidence for these changes. The canonical all-202 manifest remains blocked; Production DB2 remains **NO-GO**. All Production queries for Tranche 38 were SELECT-only.


## Tranche 39 personal-read review — 1 December 2026 (pending acceptance)

Three exact user-owned read RPCs have been reviewed against the immutable Production triage and read-only Production catalog: `list_my_competition_dashboard()`, `list_my_participant_core()`, and `list_my_claimed_collective_history()`. Fingerprints and the complete ownership/result-publication review are recorded in [Tranche 39](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-39-2026-12-01.md). The Stage 3 draft now checks the Better Auth issuer before resolving `auth.uid()` in the first two functions. Static contracts pin the three Production fingerprints, exact owner filters, preview-attempt exclusion, and publication-state score handling. The existing Stage 3 68-function issuer matrix includes all three exact signatures.

`list_teacher_collective_participants(uuid)` is deliberately held out: its manager filter is present, but it lacks the active teacher/Admin role gate and exposes the latest attempt score without excluding preview attempts or waiting for result publication. The live monitoring UI consumes those fields, so the intended monitoring policy must be resolved before any modification or acceptance.

**Tranche 39 is not accepted.** Keep the cumulative accepted count at **163/202** until the protected baseline passes on the exact merge commit. Tranche 38 is also pending that protected post-merge baseline. Production DB2 remains **NO-GO**.


## Tranche 37 registration, organizer and voucher RPC review — 1 December 2026 (pending acceptance)

Five exact Production signatures were reviewed: `check_registration_eligibility(uuid,text)`, `get_organizer_payment_config()`, `list_claimable_organizer_vouchers()`, and the two `validate_organizer_voucher` overloads. Details and catalog fingerprints are recorded in [Tranche 37](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-37-2026-12-01.md). Four functions are protected by the Stage 3 issuer draft; the eligibility function is the one Stage 7 post-Stage-3 replacement. The one-argument voucher validator is legacy/informational only; it has no current frontend caller and cannot bypass the complete server-side checks in `create_organizer_plan_order(...)`. The Admin payment-config writer whitelists only public display settings; it does not store a secret key in the returned configuration.

**Tranche 37 is not accepted yet.** PRs #403 and #404 are merged and their PR checks passed, but the protected baseline on an exact commit containing the later Stage 3 identity/referral changes has not been verified. Keep the cumulative accepted count at **163/202** until the protected baseline passes. Tranche 38 and Tranche 39 remain pending the same protected acceptance requirement; Production DB2 remains **NO-GO**.


## Tranche 40 teacher collective monitoring RPC — 1 December 2026 (pending acceptance)

The exact Production signature `list_teacher_collective_participants(uuid)` was inspected read-only. Fingerprints are `prosrc=297245260db7874235edbf619414276f` and `pg_get_functiondef=7bef3c6b500b98dab9db0f84cf3bbffa`; the function is postgres-owned SECURITY DEFINER with `search_path=public, private`, and its exact ACL denies anon/PUBLIC while allowing authenticated/service_role.

The original definition had a manager filter but no Better Auth issuer check or active teacher/Admin role gate, and did not exclude preview attempts. [Tranche 40](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-40-2026-12-01.md) documents the review. The Stage 7 post-Stage-3 draft now verifies Better Auth before resolving UID, requires active teacher/Admin authority, preserves the exact manager-owned row filter and private live-score/status behavior, and excludes preview attempts. The rollback-only regression checks a non-teacher denial and two-teacher IDOR isolation.

The post-Stage-3 SQL snapshot now has **14** functions (ten Stage 7 post-Stage-3 RPCs plus four Stage 3-owned Tranche 37 functions retained for ACL postflight); the separately replaced/ACL-restored set is ten. This also corrects a pre-existing count assertion of 9 that did not match the actual catalog snapshot.

**Tranche 40 is not accepted yet.** Keep cumulative accepted manual review at **163/202** until PR CI and the protected Auth Production Schema Baseline pass on the exact merged commit. Tranches 37–39 remain pending the same protected acceptance. Production DB2 remains **NO-GO**.


## Protected baseline ACL restore finding — 1 December 2026

The post-PR #405 baseline attempt [#46550939487](https://github.com/taufx98/sykabelajar4.0/actions/runs/46550939487) reached Stage 3 application step 51 and failed the Tranche 37 source/metadata preflight: all five source/metadata fields matched the live Production snapshot, but one of the four functions had one restore-added default PUBLIC EXECUTE ACL entry, giving `acl_count=4` and one unexpected grant. The Production catalog ACL itself remains the exact three-role set.

A follow-up correction in [Tranche 37](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-37-2026-12-01.md) now permits only the exact three Production role grants plus at most one non-grantable PUBLIC EXECUTE restore default, removes PUBLIC only inside the disposable restore, and verifies the exact post-normalization three-role ACL before applying the issuer replacements. It does not modify Production privileges. The current accepted count remains **163/202** until a new protected baseline on the corrected merge commit completes all gates.


## Tranche 37 ACL follow-up — identify the actual restore grantee before normalization

The baseline on PR #408 merge commit `e54e8023563cf2142d462eb20c1399b0d68762e6` (run [#46591453240](https://github.com/taufx98/sykabelajar4.0/actions/runs/46591453240)) again failed at Stage 3 user RPC step 51. The diagnostic values now show: source/definition hashes match Production; owner=`postgres`; SECURITY DEFINER=true; `search_path=public, private`; ACL count=4; one bad ACL entry; PUBLIC entry count=0; postgres/authenticated/service_role entries each 1. The additional ACL is therefore **not PUBLIC**. Do not infer or allow anon/another role until the raw ACL identifies the exact grantee.

A diagnostic-only follow-up will emit `proacl::text` and a structured list of grantee/grantor names and OIDs, privilege, and grantable flag. The current count remains **163/202**; Tranches 37–40 are pending a later protected baseline that reaches and passes steps 51, 55, and 56. No Production grants or data are changed.


## Exact Tranche 37 ACL restore artifact — 1 December 2026

Protected baseline run [#46592615321](https://github.com/taufx98/sykabelajar4.0/actions/runs/46592615321) exposed the exact disposable ACL:
`{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}`.
It contains the three intended Production grants plus one direct `anon EXECUTE` grant by postgres (non-grantable). PUBLIC count is zero. This is why the earlier PUBLIC-only normalization did not fix step 51.

The follow-up draft now validates exactly the three Production roles plus at most one restore-only direct anon and/or PUBLIC entry, rejects every other grantee/privilege/grantor/grantable state, revokes anon and PUBLIC only in the disposable restore, and postflights cardinality=3 with anon denied. Production remains unchanged. Accepted manual-review count stays **163/202** until protected steps 51, 55, and 56 all pass on a corrected merge commit; Tranches 37–40 remain pending.


## Tranche 40 post-Stage-3 fingerprint sequencing — 1 December 2026

The ACL cleanup now passes protected baseline step 51. In run [#46608689853](https://github.com/taufx98/sykabelajar4.0/actions/runs/46608689853), steps 36–54 succeeded, including the full Production schema-only export/restore, 69-FK identity cutover, Stage 3 behavior/RLS and Stage 7 issuer-guard applications. Step 55 found the next sequencing issue: the Stage 3 issuer guard had already changed `list_teacher_collective_participants(uuid)` from its original Production `prosrc` MD5 `297245260db7874235edbf619414276f` to post-Stage-3 MD5 `311f8d0ec2b55ef2a3fbe49d5f78732b`. Owner, SECURITY DEFINER and `search_path` still matched. The Stage 7 post-Stage-3 draft now checks the observed `311f8d...` hash and removes the redundant pre-Stage-3 definition-hash recheck; the Stage 3 preflight already pins the original Production body/definition before its first issuer guard.

The run stopped before Step 56, so the teacher live-monitor runtime regression is still pending. Stage 7 accepted count remains **163/202** (80.7%); Tranches 37–40 are not accepted until a new protected baseline passes 51, 55 and 56. Production remains **NO-GO**.


## Post-Stage-3 issuer-before-identity ordering correction — 1 December 2026

Protected baseline [#46614052464](https://github.com/taufx98/sykabelajar4.0/actions/runs/46614052464) passed the schema-only export/restore, 69-FK cutover rehearsal, and Stage 3/Stage 7 application gates through step 54. Step 55 stopped on the generic issuer-order postflight for `validate_organizer_voucher(text,text,text)`: the check compared the issuer helper to the literal `AUTH_REQUIRED`, which this valid function does not raise. That comparison was not a reliable identity-order invariant.

Review of the exact Stage 3 replacements also found two RPCs initialized `v_uid := auth.uid()` in their PL/pgSQL declaration section before the issuer guard in the executable body. The Stage 3 draft now declares the UID without resolving it, checks `private.current_user_is_better_auth()`, and only then assigns `v_uid := auth.uid()` for `create_ad_banner_payment_order(...)` and `create_collective_registration_order(...)`. Their Production source fingerprints remain unchanged; the post-Stage-3 body hashes are updated in the isolated restore preflight and pinned by the static contract.

The generic Stage 7 postflight now requires the issuer helper to occur before `auth.uid()` for each of the 14 user-bound functions, independent of the exact error message used by a function. The contract rejects declaration-time identity resolution in those two RPCs. This correction is still pending the exact-merge protected baseline, including steps 55 and 56. Accepted manual review remains **163/202**; Tranches 37–40 remain pending. Production DB2 remains **NO-GO**. No Production writes or account/data operations were performed.


## Stage 3 issuer-before-identity ordering hardening — 1 December 2026

A full scan of the 65-function Stage 3 user-RPC draft found 23 PL/pgSQL replacements that initialized a caller UUID from `auth.uid()` in the DECLARE section before the executable Better Auth issuer check. The check in the function body therefore did not precede identity resolution. The draft now declares those variables without an initializer and assigns `auth.uid()` immediately after `private.current_user_is_better_auth()` succeeds.

Affected signatures: `archive_my_order_history(uuid)`, `bulk_import_roster_students(uuid,jsonb)`, `cancel_my_pending_order(uuid)`, `claim_and_complete_daily_task(uuid)`, `claim_collective_participant(text,text)`, `claim_daily_checkin(date,integer)`, `claim_daily_task(uuid)`, `complete_daily_task(uuid)`, `create_collective_certificate_order(uuid)`, `get_my_canonical_competition_result(uuid)`, `get_my_learning_insights()`, `get_organizer_exam_preview_report(uuid)`, `join_organizer(text,text)`, `provision_collective_registration(uuid)`, `regenerate_collective_participant_password(uuid)`, `register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)`, `register_for_competition(uuid,text,uuid,text,boolean,text,text,text)`, `report_competition_comment(uuid,text)`, `report_system_error(text,text,text,text,jsonb,text,text)`, `save_my_commerce_product_review(uuid,smallint,text)`, `set_collective_participant_password(uuid,text)`, `start_linear_exam_attempt(uuid)`, and `sync_collective_registration_order_payment(uuid)`.

The original Production fingerprints/definitions are unchanged; these are changes to the isolated Stage 3 replacement draft and its static contract only. The new contract explicitly rejects any of these 23 RPCs resolving `auth.uid()` in DECLARE and requires the assignment to follow the issuer guard. The existing 65-function legacy-issuer/Better Auth regression inventory is retained. The accepted Stage 7 manual-review count remains **163/202** pending a successful protected baseline on the exact merged branch commit. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, user data, Worker, DNS, or secrets were changed.


## Protected baseline step 54 — owner-scoped payment snapshot hash correction — 1 December 2026

Protected baseline [#46681239294](https://github.com/taufx98/sykabelajar4.0/actions/runs/46681239294) completed the schema-only export/restore, zero-user-row check, exact 69-FK catalog comparison and all issuer/identity draft applications through step 53. Step 54 then failed its owner-scoped payment preflight with `STAGE7_PAYMENT_RPC_EXPECTED_SOURCE_FINGERPRINTS_MISSING`.

The failure was a stale second copy of the `create_collective_certificate_order(uuid)` post-Stage-3 body hash in the temporary pre-guard snapshot count. The first preflight entry already expected `8a58cf551741bd8e37ca7a0f0b099ea3`, matching the corrected Stage 3 draft, but the later temporary-snapshot count still compared against the prior `5c5843aca76cc5431565c848c6d35a7c`. The disposable preflight therefore rejected a valid exact fingerprint despite the earlier contract using the new hash.

The owner-scoped payment draft now uses the same `8a58cf...` fingerprint in both checks, and its static contract explicitly rejects the stale snapshot hash. This is a disposable-restore preflight correction only; original Production source fingerprints, function metadata and ACLs remain pinned and unchanged. Accepted manual review remains **163/202** until the next exact-merge protected baseline passes steps 54–56. Production DB2 remains **NO-GO**; no Production writes were made.


## Step 72 follow-up — keep collective portal RPCs issuer-first — 1 December 2026

Protected baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389) passed the schema-only export/restore, all 69 FK checks, Stage 3 identity/referral acceptance, Stage 3 issuer application, owner-scoped payment preflight, Stage 7 post-Stage-3 issuer/ACL verification and runtime acceptance (steps 54–56). It then failed at step 72 while applying `20261123020000_stage7_harden_collective_portal_password_lookup.sql`:

`STAGE7_PORTAL_LOOKUP_SOURCE_DEFINITION_DRIFT:public.provision_collective_registration(uuid):0707e4468a112a5b817d0105e2619ff7`.

The earlier Stage 3 issuer-before-UID correction changed the disposable source body for `provision_collective_registration(uuid)` from its immutable Production fingerprint `1ae119812cdf0497239c9564c5ca9c87` to post-Stage-3 fingerprint `0707e4468a112a5b817d0105e2619ff7`. The sibling `regenerate_collective_participant_password(uuid)` has post-Stage-3 fingerprint `c6a17167092fd6735a6f62d147eea3a7`. Both post-Stage-3 hashes were computed from the exact Stage 3 replacement bodies using read-only PostgreSQL `pg_catalog.md5`; the original Production fingerprints remain pinned in the immutable triage inventory and Stage 3 preflight.

The portal password migration also contained a regression: its replacement definitions initialized `v_uid := auth.uid()` in DECLARE before executing `private.current_user_is_better_auth()`. The migration now declares `v_uid` without an initializer and resolves it immediately after the issuer guard in both RPCs. The preflight now expects the exact post-Stage-3 source fingerprints, and the static contract compares those hashes to the Stage 3 draft and asserts no declaration-time UID resolution. No Production SQL is applied by this change; protected baseline will apply it only to the disposable restore.

The manual-review count stays at **163/202** until the corrected exact-merge protected baseline completes the full relevant gates. Production DB2 remains **NO-GO**.


Read-only Production catalog verification for this step-72 follow-up confirms the immutable original `prosrc` MD5s as `5f54d0513fb6e67d45844c3ea0a49038` for `provision_collective_registration(uuid)` and `a89af37ac040d26d84748b00ff8a9897` for `regenerate_collective_participant_password(uuid)`. These values match the 21 November triage. The previous portal migration preflight values `1ae119...` and `0f9a8...` were not the immutable Production fingerprints; the contract now separates these true Production values from the exact post-Stage-3 hashes `0707e4468a112a5b817d0105e2619ff7` and `c6a17167092fd6735a6f62d147eea3a7`.


## Protected acceptance — Tranches 37–40 — 1 December 2026

The exact-merge protected Auth Production Schema Baseline [#46683203389](https://github.com/taufx98/sykabelajar4.0/actions/runs/46683203389), commit `e8ab67d8bbf3f481b96aa678e9db89b228ed93c8`, passed the tranche-specific acceptance gates:

- Step 51 — applied the remaining Stage 3 Better Auth user-bound SECURITY DEFINER issuer guards on the disposable restore.
- Step 54 — applied the Stage 7 owner-scoped payment issuer guards on the disposable restore.
- Step 55 — verified the Stage 7 post-Stage-3 user RPC issuer guards and exact ACL restoration.
- Step 56 — ran the Stage 7 post-Stage-3 user RPC issuer acceptance regression.

All four steps completed successfully on that exact merge commit. Therefore Tranche 37 (5 signatures), Tranche 38 (5), Tranche 39 (3), and Tranche 40 (1) are accepted: **14 additional exact signatures**, raising cumulative accepted manual review from 163/202 to **177/202 (87.6%); 25 remain**.

The same baseline later failed at step 72 in the separate collective portal password-lookup migration because it expected a pre-Stage-3 source hash and its replacement RPCs reintroduced declaration-time UID resolution. That later failure does not undo the already-passed tranche-specific gates 51 and 54–56. The correction is PR #416, merged as commit `d6bcc2232c7b0a50815cc974935aef1702c88dac`; protected baseline [#46698104232](https://github.com/taufx98/sykabelajar4.0/actions/runs/46698104232) is rerunning against that commit.

The cumulative manual-review count is distinct from the all-202 final activation manifest. The manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0` until every signature is classified and the full activation evidence is complete. Production DB2 remains **NO-GO**; no Production DDL/DML, grants, policies, roles, accounts, or user data were changed.


## Tranche 41 protected acceptance — 1 December 2026

Ten remaining user-bound SECURITY DEFINER signatures have completed source/ACL review against the immutable 21 November triage and read-only Production catalog:

| Exact signature | Production `md5(prosrc)` | Production EXECUTE boundary |
|---|---|---|
| `bulk_import_roster_students(uuid,jsonb)` | `e1bfc545f0d4265606a9d7d2aede57a6` | authenticated, service_role, postgres |
| `claim_collective_participant(text,text)` | `04794429468d642b13e2ddc83a38143e` | authenticated, service_role, postgres |
| `get_follow_status(uuid,uuid)` | `25e2d0beb48a56189c76476fa8dc5846` | PUBLIC, anon, authenticated, service_role, postgres |
| `get_my_canonical_participant(uuid)` | `af4934fc4959d6184694518e4cb8db75` | authenticated, service_role, postgres |
| `get_organizer_exam_preview_report(uuid)` | `95fbac78271a674184a5841130f00e6f` | authenticated, service_role, postgres |
| `provision_collective_registration(uuid)` | `5f54d0513fb6e67d45844c3ea0a49038` | authenticated, service_role, postgres |
| `regenerate_collective_participant_password(uuid)` | `a89af37ac040d26d84748b00ff8a9897` | authenticated, service_role, postgres |
| `report_competition_comment(uuid,text)` | `181335d352a41fa553c71d9741121bfc` | authenticated, service_role, postgres |
| `set_collective_participant_password(uuid,text)` | `2dc34dd68761a0266cb5dd1327ae3b4e` | authenticated, service_role, postgres |
| `sync_collective_registration_order_payment(uuid)` | `22863138fc486be751a5a58e85eabf0e` | authenticated, service_role, postgres |

All ten are owned by `postgres` and are `SECURITY DEFINER`. The nine non-public functions have a Better Auth issuer-first replacement in the Stage 3 user-RPC draft and are already covered by the 68-signature legacy-issuer/Better Auth regression. `get_follow_status(uuid,uuid)` is covered by the Stage 3 SECURITY DEFINER draft and its legacy-issuer, positive Better Auth, IDOR, and anon EXECUTE regressions. A newly added preflight now pins its exact original Production source hash, owner, SECDEF attribute, `search_path=public`, return type, language, and full five-entry Production ACL before replacement. Its replacement no longer resolves `auth.uid()` in DECLARE: it validates the Better Auth issuer first, then assigns the caller UID. The existing draft revokes PUBLIC/anon EXECUTE only on the disposable restore.

Protected Auth Production Schema Baseline [#46705006160](https://github.com/taufx98/sykabelajar4.0/actions/runs/46705006160) passed **90/90 steps** on exact merge commit `17d081b707a97a57018f8049b1d126cc23a449e5`. The Stage 3 SECURITY DEFINER issuer draft and exact `get_follow_status(uuid,uuid)` Production source/metadata/ACL preflight passed at step 49; the Stage 3 trusted-issuer RLS/runtime regression passed at step 58. All remaining issuer, ACL, RLS, rollback, portal, payment-edge, and disposable-cleanup gates passed. Tranche 41 contributes ten additional accepted signatures, raising cumulative manual review to **187/202 (92.6%); 15 remain**. Production DB2 remains **NO-GO**.

The ten-signature [Tranche 41](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-41-2026-12-01.md) review is accepted after protected baseline #46705006160 passed 90/90 on exact merge commit `17d081b7`.


## Tranche 42 — four Admin/organizer RPCs — 2 December 2026 (accepted 3 December 2026)

Four remaining authenticated Admin/organizer SECURITY DEFINER functions were inspected against the immutable triage and current read-only Production catalog: `prepare_collective_certificate(uuid)`, `quote_collective_registration(uuid,uuid[],text)`, `save_organizer_competition(...)`, and `set_profile_verification(uuid,text)`. Exact Production source and `pg_get_functiondef` fingerprints, return types, language, owner, `search_path`, and three-role ACL are documented in [Tranche 42](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-42-2026-12-02.md).

The Stage 3 SECURITY DEFINER draft now pins all four original Production definitions/metadata/ACLs before replacing them, adds Better Auth issuer-first checks, and verifies the exact metadata/ACL postflight. In particular, the two caller-owned functions that initialized `v_uid := auth.uid()` in DECLARE now defer identity resolution until after issuer validation. The rollback-only Stage 3 regression tests legacy-issuer rejection for all four and preserves the Better Auth Admin positive path.

Tranche 42 is **accepted**: protected Auth Production Schema Baseline #47006166997 passed **90/90** on exact merge commit `5d90f0203126ae0fca3d6076f042610d4fbb1734`. It adds three new unique signatures and raises cumulative accepted manual review to **190/202 (93.6%); 12 remain**. `save_organizer_competition(...)` is a re-review of the exact signature already accepted in Tranche 36 and is not counted twice. Production DB2 remains **NO-GO**; all SQL execution remained confined to the protected schema-only disposable restore.


### Tranche 42 protected-baseline finding — 3 December 2026

Protected baseline [#46915321388](https://github.com/taufx98/sykabelajar4.0/actions/runs/46915321388) failed at Stage 3 SECURITY DEFINER application step 49 because the schema-only restore added one direct non-grantable `anon EXECUTE` entry to `prepare_collective_certificate(uuid)`; all four Production source/definition fingerprints, owner, SECURITY DEFINER, search_path, return type and language matched. Production's reviewed ACL remains exactly postgres/authenticated/service_role. The follow-up applies the accepted Tranche 37 normalization pattern: only one optional anon and one optional PUBLIC restore entry are tolerated, and both are revoked only in the disposable restore; exact three-role ACL postflight remains mandatory. Tranche 42 stays pending; accepted manual review remains **187/202 (92.6%); 15 remain**. Production DB2 remains **NO-GO**.


### Tranche 42 downstream preflight sequencing — 3 December 2026

After Tranche42's Stage 3 issuer replacement passes at step49, the later organizer/serial step50 must compare `save_organizer_competition(...)` against its exact post-Stage-3 hashes (`cb54294642b431237d14a987b89bc643` / `dc7028b1f99b6b1a2b185822b159d849`), not the original Production hashes checked at step49. The step50 draft and static contract have been aligned accordingly; original Production hashes remain pinned in immutable triage, Tranche36 report and Stage3 preflight. Tranche42's `save_organizer_competition(...)` is a re-review of the already accepted Tranche36 signature and will not increment unique acceptance. If Tranche42 passes, its three new signatures raise the accepted count from **187/202 to 190/202 (93.6%); 12 remain**. Tranche42 remains pending until the next exact-merge baseline passes 90/90. Production remains **NO-GO**.


### Tranche42 final acceptance — 3 December 2026

Protected Auth Production Schema Baseline [#47006166997](https://github.com/taufx98/sykabelajar4.0/actions/runs/47006166997) passed **90/90** on merge commit `5d90f0203126ae0fca3d6076f042610d4fbb1734`. Steps49 and 50 both passed after the restore-only ACL normalization and post-Stage-3 fingerprint correction; steps51, 54–56, 58, 73–74, all RLS/portal gates, rollback and final disposable integration/cleanup passed. Tranche42 adds three unique signatures (prepare, quote, set profile); `save_organizer_competition(...)` was already accepted in Tranche36. The accepted cumulative count is now **190/202 (93.6%); 12 remain**. The global Stage7 activation manifest remains blocked until all 202 exact signatures have final accepted classification/evidence. Production DB2 remains **NO-GO**.


## Tranche 43 — public/Admin/legacy boundaries — 3 December 2026 (pending)

Seven remaining signatures have been reviewed against the immutable triage and read-only Production catalog: `bump_rpc_backend_runtime(text)`, `get_collective_certificate_price()`, `list_organizer_payment_field_settings()`, `list_organizer_payment_methods()`, `get_certificate_verification(text)`, `sync_competition_registration_status(uuid)`, and `verify_collective_participant_access(text,text)`. Caller/ACL classification and exact source/definition fingerprints are documented in [Tranche 43](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-43-2026-12-03.md).

The existing Stage 3 contract preserves the public time-driven state sync for PUBLIC competitions and requires the Better Auth issuer plus owner/Admin for private competitions. A new exact Production metadata/ACL preflight is now placed before that replacement. The legacy certificate SECURITY DEFINER RPC is already retired and regression-tested in the approved public projection migration; the collective credential verification endpoint is an inert no-op with no in-repository callers. Tranche 43 is **accepted** after exact-merge protected Auth Production Schema Baseline #47008461147 passed **90/90** on commit `13caeb87e403db9b9093914d0e823d59b3bfdbb5`. The seven unique signatures raise accepted manual review to **197/202 (97.5%); five remain**. Production DB2 remains **NO-GO**.


### Tranche43 final acceptance — 3 December 2026

Protected Auth Production Schema Baseline [#47008461147](https://github.com/taufx98/sykabelajar4.0/actions/runs/47008461147) passed **90/90** on exact merge commit `13caeb87e403db9b9093914d0e823d59b3bfdbb5`. The Stage3 public/private state-sync fingerprint/ACL preflight and runtime regression passed, as did certificate legacy RPC retirement/projection (steps73–74), 23 RLS table gates, portal token/session acceptance, 69-FK rollback, final disposable integration and cleanup. Tranche43 adds seven new unique signatures; cumulative accepted manual review is now **197/202 (97.5%); five remain**. The overall Stage7 activation manifest remains **blocked** until those final five exact signatures have completed manual classification and post-Stage-3 evidence. Production DB2 remains **NO-GO**.


## Tranche 44 — five final signatures reviewed; protected acceptance pending — 3 December 2026

The final five signatures in the immutable 202-function inventory are recorded in [Tranche 44](AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-44-2026-12-03.md). Read-only Production catalog queries pinned exact source/definition fingerprints, owner, SECURITY DEFINER, language, return type, search_path and the three-role EXECUTE ACL for all five. The Stage 3 draft now replaces `create_organizer(text,text)` with Better Auth issuer-first identity/role/email/Telegram-phone checks against `private.app_users`; its rollback-only regression exercises legacy issuer denial, verified/unverified/duplicate-phone outcomes, one-time hashed access code and FREE workspace ownership. The four frontend-invoked RPC-health diagnostics already have Better Auth issuer-first definitions and are explicitly classified as user-session calls.

**Tranche 44 is pending** its PR CI and exact-merge protected 90/90 baseline. Accepted manual review remains **197/202 (97.5%); five remain** until those gates pass.

### Explicit global RPC-health authorization blocker

The four diagnostic RPCs can mutate global backend state even when called by an otherwise valid Better Auth user. `report_rpc_failure(text,text,text)` can block a caller-selected RPC circuit, `mark_rpc_healthy(text)` can clear a global PROBING state without a server-owned probe lease, and `report_system_error(...)` can mutate deduplicated global error groups by a caller-supplied fingerprint. Issuer validation alone is not sufficient authorization for these global effects. Their current callers are frontend/session code; Tranche 44 does not restrict them to service_role or make an untested UI change. This risk remains a **Production release/activation blocker** until a tested trusted-server or equivalent authorization design is implemented.

### Remediation draft — 4 December 2026

The separate branch `fix/stage7-tranche44-health-rpc-admin-boundary` now contains a proposed mitigation, pending independent CI and disposable-runtime verification:

- Three global circuit-breaker mutations are Admin-only after the Better Auth issuer check.
- Non-Admin browser clients retain local-only probing/recovery when the Admin guard returns `ADMIN_REQUIRED`; they do not mutate the shared `global_settings` row. Non-Admin failures that cannot be persisted globally move to local `RECOVERY_PENDING`, and runtime-version reads occur only after the Admin check.
- User error telemetry remains supported but is keyed to the caller UUID, cannot escalate severity to `critical`, and is capped at 20 new groups per user per 10 minutes.
- Rollback-only tests cover Admin success, student denial/no global mutation, isolated fingerprints, severity capping, and rate limiting.

Do not clear this blocker or increase the 197/202 manual-review count until the mitigation's exact PR head passes Auth Schema PR Contracts, Auth Worker CI, Supabase Local Auth Claims CI, and an exact-merge protected 90/90 schema-only disposable baseline. No Production DDL/DML, deployment, DNS or secrets are part of this draft.

Telegram phone verification remains a separate, disabled phone-proof feature; it is not a social sign-in method or a prerequisite for Google/Gmail and GitHub login. The existing `create_organizer(text,text)` function still requires the trusted verified-phone projection, so organizer creation needs a separate approved phone-proof method. No Worker secret/configuration or route activation was changed by Tranche 44. Production DB2 remains **NO-GO**.


### Tranche 44 protected-baseline preflight sequencing correction — 3 December 2026

Protected baseline [#47144615497](https://github.com/taufx98/sykabelajar4.0/actions/runs/47144615497) completed with a failure at step 49 while applying the Stage 3 SECURITY DEFINER draft to the disposable restore. The identity-root draft had already replaced `create_organizer(text,text)` at step 48; step 49 incorrectly compared that intermediate function to the original Production hash. The observed intermediate metadata was `prosrc=0899d3b1e82956f67c2cdfb0f5a6e5e9`, `pg_get_functiondef=bdcda01eebf56e2e3251f6691a02c1f1`, `search_path=""`, owner postgres, SECURITY DEFINER, exact three-role ACL.

The correction moves the immutable Production source/definition/metadata/ACL preflight (`c9a87e60225fb902882bbc19db568eda` / `9a66b8c115b6e490a0d3d8486101ba7f`) into the identity-root draft **before** that draft replaces the function. The later issuer-guard draft now has a separate post-identity-root preflight pinned to the exact intermediate hashes and metadata observed in the disposable restore. The final Better Auth issuer-first replacement/postflight remains unchanged. PR #423 covers this sequencing correction and its static contract assertions; a new exact-merge protected baseline is required. Tranche 44 stays pending; accepted review remains **197/202 (97.5%); five remain**. Production DB2 remains **NO-GO**; no Production DDL/DML or grants were applied.


## Final acceptance — Tranche 44 and exact 202-signature review — 4 December 2026

Tranche 44 is **accepted**. The final five exact signatures—`create_organizer(text,text)`, `claim_rpc_recovery(text)`, `mark_rpc_healthy(text)`, `report_rpc_failure(text,text,text)`, and `report_system_error(text,text,text,text,jsonb,text,text)`—have completed the source/metadata/ACL review and the required disposable-runtime verification. Cumulative unique manual review is now **202/202 exact signatures (100%)**.

Acceptance evidence:

- PRs [#424](https://github.com/taufx98/sykabelajar4.0/pull/424)–[#429](https://github.com/taufx98/sykabelajar4.0/pull/429) merged the Tranche 44 fingerprint/preflight sequencing corrections, organizer regression fixes, Admin-only global RPC-health protections, RLS-safe telemetry rate-limit assertion, and Worker dependency audit fix.
- The protected Auth Production Schema Baseline [#47341150315](https://github.com/taufx98/sykabelajar4.0/actions/runs/47341150315) passed **90/90 steps** on exact merge commit `db8eced219601ffcbd8f5137a64cd8cd65f9fd37`. This includes schema-only export, isolated PostgreSQL 17.6 restore, zero imported Auth/profile rows, exact 69-FK catalog parity, Stage 3 identity-root and issuer-guard application, Tranche 44 `create_organizer` preflight/postflight, all 68 user-bound issuer checks, post-Stage-3 RPC runtime acceptance, 23 RLS boundaries, 14 portal invalid-token checks, rollback simulations, local Edge integration and cleanup.
- Supabase Local Auth Claims CI [#47341150493](https://github.com/taufx98/sykabelajar4.0/actions/runs/47341150493) passed **23/23** on the same commit. The Auth Worker CI [#47340856672](https://github.com/taufx98/sykabelajar4.0/actions/runs/47340856672) passed Worker audit/tests, D1 migration checks, OIDC/JWKS smoke test, Worker dry-run, dependency audit and frontend lint/typecheck/build. Cloudflare staging preflight [#47340856807](https://github.com/taufx98/sykabelajar4.0/actions/runs/47340856807) completed read-only without deployment or secret disclosure.

The four RPC-health functions' residual global-state authorization risk is **resolved at the reviewed code/test level**: global circuit claim/healthy/failure mutations now require Better Auth issuer plus Admin; non-Admin browser recovery is local-only; user telemetry is caller-scoped, severity-capped and rate-limited. The rollback-only regression covers Admin success, student denial without global mutation, own-row/fingerprint isolation, severity cap, and the 20-per-10-minute limit. The RLS-safe temporary counter helper reads only the tested user's rows and does not change application grants or policies.

**This completes the 202-signature manual security review; it does not authorize Production activation.** The all-functions activation manifest remains blocked and its `reviewedAuthenticatedFunctionCount: 0` is intentionally unchanged until the separately approved production cutover procedure is executed. Google/Gmail and GitHub are the only social sign-in methods; Telegram is not a login provider. Telegram OIDC remains a separate phone-verification flow and is not a sign-in prerequisite. The current `create_organizer(text,text)` security contract still requires `phone_verified_at`, so organizer creation remains separately dependent on an approved phone-proof method. Production DB2 remains **NO-GO**; no Production DDL/DML, grants, policies, roles, accounts or application rows were changed, and no Worker deployment, DNS or secret update was performed.
