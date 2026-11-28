# Stage 7 SECURITY DEFINER manual review — Tranche 21

Date: 28 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: eight anonymous collective participant-portal token RPCs  
Decision: **accepted for partial unique-signature review count only; Production remains NO-GO**

## Exact signatures and read-only Production catalog evidence

The eight current Production definitions were inspected using SELECT-only catalog queries on 28 November. Their `md5(pg_proc.prosrc)` values match the immutable 21 November triage inventory. All eight are owned by `postgres`, are SECURITY DEFINER, and have effective EXECUTE for `anon`, `authenticated`, and `service_role`. No function has an explicit PUBLIC EXECUTE entry; the three API roles have individual grants from `postgres`.

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | Original `search_path` | Return type |
|---|---|---|---|---|
| `get_collective_linear_exam_state(uuid,text)` | `6e8de1b7cf650fe44ef470bc6a7cdb97` | `b2f899ffa77aeca528e79c51f52ce87a` | empty | `jsonb` |
| `get_collective_participant_result(text)` | `7fd65c57b845f1dcfd1f826088df9d87` | `02bae25f70a3a249eb77d21bd4b0f593` | empty | `jsonb` |
| `get_collective_participant_certificate(text)` | `4fd54feb51b0f9ec59610ab373934a5b` | `3506d3a79a516bdf826de1a7c8862c38` | `public, private` | `jsonb` |
| `list_collective_portal_competitions(text)` | `3955d40cdb8e335e48ce4b5e39789b77` | `ea78645f37913438f2f0e300b1bdcdf9` | `public, private` | `TABLE(participant_id uuid, competition_id uuid, competition_title text, competition_status text, starts_at timestamptz, ends_at timestamptz, participant_code text, participant_status text)` |
| `open_collective_competition_session(text,uuid,text)` | `372a5e3c97f6e5a967d0bb989631ae05` | `2a2d96513dd151a95d3aa031e3e21cd3` | `public, private, extensions` | `jsonb` |
| `revoke_collective_portal_session(text)` | `4d68fc0bf6d9816bf83c4efd918668aa` | `7f3e98402ff75d0b91c3638a340f7097` | `public, private` | `boolean` |
| `revoke_collective_access_session(text)` | `a8d5a67f43fe882687e8c0930287a3e1` | `1e5abe9a8d31beef996ce1091045de2d` | `public, private, pg_catalog` | `boolean` |
| `verify_collective_portal_password(text)` | `f5d01e7ab270b1ff332467f2cf80a2f8` | `d85f7c2a1d194151663b4c536c064dad` | `public, private, extensions` | `jsonb` |

All eight use PL/pgSQL or SQL as recorded in the immutable triage inventory; all have owner `postgres`, SECURITY DEFINER true, and canonical ACL entries `anon=EXECUTE/postgres`, `authenticated=EXECUTE/postgres`, and `service_role=EXECUTE/postgres`. The Stage 7 parent-session and password-selector drafts preflight the current Production definitions/ACLs before replacement, retain owner/SECURITY DEFINER/EXECUTE grants, and move the portal RPCs to an empty function `search_path`. The two exam/result read RPCs already use an empty path and consume the hardened private token helper. No Production grant or revoke was performed.

## Manual source review and token boundaries

- **`get_collective_linear_exam_state(uuid,text)`:** calls `private.assert_collective_linear_exam_access` before timeout resolution or state construction. The assertion resolves the child access token to its participant and requires the supplied attempt ID to belong to that exact collective participant. A valid token for Participant A cannot read Participant B's attempt.
- **`get_collective_participant_result(text)`:** resolves the participant only through `private.collective_session_participant`. It creates a canonical participant row only for that token's active participant when one is missing. It returns score/rank/attempt identifiers only when the attempt is FINALIZED and the competition is RESULT_PUBLISHED or ARCHIVED. Before publication, the response explicitly has `published=false` and omits score, rank and attempt ID.
- **`get_collective_participant_certificate(text)`:** the original Production function required a non-revoked, unexpired child token and a PUBLISHED certificate. The Stage 7 draft also requires an active parent-bound child session via `private.collective_session_participant`, `portal_session_id IS NOT NULL`, and `cc.competition_id=s.competition_id`; a token cannot retrieve a certificate outside its own participant/competition binding.
- **`list_collective_portal_competitions(text)`:** lists only participants joined to the session's portal identity by the exact roster-student and owner-user pair. The draft additionally requires an unrevoked/unexpired parent session, ACTIVE identity, enabled credential with matching password version, and ACTIVE participant.
- **`open_collective_competition_session(text,uuid,text)`:** validates the parent portal token through the ACTIVE identity and current credential version, rechecks the live parent session, and requires the participant's roster/owner mapping, competition ID, participant code and ACTIVE status to match. It issues a cryptographically random 256-bit child token, stores only its hash, and caps child expiry at the earlier of the parent expiry or eight hours.
- **`revoke_collective_portal_session(text)`:** locks and revokes the matching parent session and cascades revocation to every still-active child access session linked by `portal_session_id`. Repeating a revoke does not report an active session.
- **`revoke_collective_access_session(text)`:** hashes the supplied child token and revokes only the exact matching active token row. Revoking one child does not invalidate another child's or parent's independent session.
- **`verify_collective_portal_password(text)`:** selects one enabled credential using the indexed 64-bit selector derived from the first 18 characters, then verifies the complete password with bcrypt. Five failures trigger a 15-minute lockout. It refuses non-ACTIVE identities and issues a 256-bit parent token whose raw value is returned once; only the hash is stored with the credential version and an eight-hour expiry. The six-character suffix is still checked by bcrypt, so selector-prefix equality alone does not authenticate a caller.

## Stage 7 draft preflight and disposable regression

Migration `20261123010000_stage7_harden_collective_portal_parent_sessions.sql` pins the exact Production definition hashes, owners, SECURITY DEFINER flags, search paths, canonical ACL grants and effective role permissions for the parent-session helpers/RPCs before applying replacements. It also postflights the empty search paths and unchanged function EXECUTE ACLs. Migration `20261123020000_stage7_harden_collective_portal_password_lookup.sql` separately pins and hardens the credential lookup/verification path. Both are applied only to the schema-only PostgreSQL 17.6 disposable restore by the protected workflow.

The rollback-only valid-token regression uses two fresh synthetic portal identities for separate participants and proves:
- each participant can list/open only their own competition participant; a valid token cannot open or list the other participant;
- the child access token cannot read another participant's exam state or write another participant's answer/draft;
- an unpublished certificate is not returned and a participant result does not expose score, rank or attempt ID before publication;
- after publication, each token receives only its own PUBLISHED certificate and result;
- revoking a parent cascades to its child; revoking one child leaves the other participant's parent/child pair working;
- child-token access fails when the parent credential is disabled, password version is rotated, identity is SUSPENDED, or parent session expires;
- child access expiry never exceeds the parent portal session expiry.

The separate rollback-only invalid-token regression verifies that all 14 anonymous portal RPCs reject invalid password/session tokens. The 64-bit selector regression verifies two 24-character passwords sharing the legacy prefix authenticate independently, a wrong suffix affects only the intended credential, and 5,000 synthetic keys produce 5,000 unique selectors. All test participants, credentials, tokens, attempts, certificates, and role claims are synthetic and rolled back.

## Protected baseline and CI evidence

Protected Auth Production Schema Baseline [#46134092233](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092233) passed **78/78 steps** on commit `05b2ff5d33534b2e9f3bd5061c5523a103edadd7`. It applied the Stage 7 parent-session hardening to the disposable restore (step 59) and the 64-bit credential selector hardening (step 60), then passed the 14 invalid-token checks (step 64), positive token/list/open/revoke and parent-child lifecycle tests (step 65), and 5,000 selector collision checks (step 66). It also passed the Stage 3 trusted-issuer RLS acceptance, all 23 direct RLS boundaries, 69-FK and full Stage 3 rollback, two-user Cloudinary/payment Edge integration, and cleanup of the disposable stack and schema export.

Supabase Local Auth Claims [#46134092348](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092348) passed **23/23**. Cloudflare staging preflight [#46134092242](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092242) passed **9/9** in read-only mode. Auth Worker frontend lint/typecheck/build [#46134092208](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092208) passed **10/10**. PR #358 Stage 3–5 static contracts [#46133878280](https://github.com/taufx98/sykabelajar4.0/actions/runs/46133878280) passed **29/29**; its frontend checks [#46133878292](https://github.com/taufx98/sykabelajar4.0/actions/runs/46133878292) passed **10/10** and Local Auth Claims [#46133878350](https://github.com/taufx98/sykabelajar4.0/actions/runs/46133878350) passed **23/23**.

**Cumulative accepted unique manual review: 106/202 exact signatures; 96 remain.** This adds eight unique anonymous participant-portal token signatures to the previous 98/202 count. All eight Production fingerprints were checked against every prior tranche report and none had previously been accepted. The immutable 21 November triage inventory remains unchanged. The all-functions activation manifest remains `status: blocked` with `reviewedAuthenticatedFunctionCount: 0`; this partial manual-review count does not satisfy the full 202-function activation gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, or application data were changed. No Worker deployment, DNS change, or secret update occurred.
