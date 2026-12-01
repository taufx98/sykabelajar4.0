# Stage 7 SECURITY DEFINER review — Tranche 41

Date: 1 December 2026  
Status: **Accepted after exact-merge protected baseline #46705006160 passed 90/90 on commit `17d081b707a97a57018f8049b1d126cc23a449e5`.**
Scope: ten remaining authenticated user-bound Better Auth RPC signatures from the immutable 202-function triage.  
This tranche adds ten accepted signatures, bringing cumulative accepted manual review to **187/202 (92.6%); 15 remain**.

## Production source and metadata snapshot

All entries below were checked through read-only Production catalog queries. Every function is owned by `postgres`, is `SECURITY DEFINER`, and is written in `plpgsql` except `get_my_canonical_participant(uuid)`, which is SQL. Source/definition fingerprints, effective EXECUTE ACL, language and function settings are pinned in the report:

| Exact signature | Production `md5(prosrc)` | Production `md5(pg_get_functiondef)` | `search_path` | Production EXECUTE |
|---|---|---|---|---|
| `bulk_import_roster_students(uuid,jsonb)` | `e1bfc545f0d4265606a9d7d2aede57a6` | `da567e423319891fb9c71586aa788d91` | `public` | authenticated, service_role, postgres |
| `claim_collective_participant(text,text)` | `04794429468d642b13e2ddc83a38143e` | `26dd8989862a4d0088ae2ac5bbb4ab59` | `public, private` | authenticated, service_role, postgres |
| `get_follow_status(uuid,uuid)` | `25e2d0beb48a56189c76476fa8dc5846` | `422ad966e4513b39b13b8bbd5c9a14d8` | `public` | PUBLIC, anon, authenticated, service_role, postgres |
| `get_my_canonical_participant(uuid)` | `af4934fc4959d6184694518e4cb8db75` | `fa79a1d95d52dcc817de28016b754a4f` | `public, private, pg_catalog` | authenticated, service_role, postgres |
| `get_organizer_exam_preview_report(uuid)` | `95fbac78271a674184a5841130f00e6f` | `d0a7fa27a9ce02ef592b9b83c8388ccd` | empty | authenticated, service_role, postgres |
| `provision_collective_registration(uuid)` | `5f54d0513fb6e67d45844c3ea0a49038` | `754fe1bf3e11bb714d183cf6127a86c0` | `public, private, extensions` | authenticated, service_role, postgres |
| `regenerate_collective_participant_password(uuid)` | `a89af37ac040d26d84748b00ff8a9897` | `9631e5525fef8faf6dcf9bd3ae7fd07c` | `public, private, extensions` | authenticated, service_role, postgres |
| `report_competition_comment(uuid,text)` | `181335d352a41fa553c71d9741121bfc` | `0df17221f33753d802a0aa80984193e5` | empty | authenticated, service_role, postgres |
| `set_collective_participant_password(uuid,text)` | `2dc34dd68761a0266cb5dd1327ae3b4e` | `6ab4e34861abce452bfeb3dd9fa6ac61` | `public, private` | authenticated, service_role, postgres |
| `sync_collective_registration_order_payment(uuid)` | `22863138fc486be751a5a58e85eabf0e` | `45020ee31d0e4474a4529e6bc1bd5f8b` | empty | authenticated, service_role, postgres |

All ten signatures were matched against the 21 November immutable triage and the still-unreviewed set; none duplicates a previously accepted tranche.

## Owner and issuer review

- `bulk_import_roster_students(uuid,jsonb)`: the roster is selected using `teacher_user_id = v_uid`; bulk rows are written only under the supplied roster owned by the caller.
- `claim_collective_participant(text,text)`: requires an authenticated account and active participant/access credential, verifies the credential under row lock, refuses an already-claimed participant owned by another user, and writes the claim/audit actor as the current user.
- `get_follow_status(uuid,uuid)`: returns only a relationship between the current user and the other party, or for an active Admin. The Production ACL includes PUBLIC and anon EXECUTE even though the body rejects anonymous/legacy callers. The disposable migration removes those two grants and retains authenticated, service_role and owner access.
- `get_my_canonical_participant(uuid)`: its result is restricted by both requested competition and `p.user_id = auth.uid()`, with the Better Auth issuer check before the query.
- `get_organizer_exam_preview_report(uuid)`: the attempt must be a completed preview owned by `preview_owner_id = v_uid`; foreign and non-preview attempts are not disclosed.
- `provision_collective_registration(uuid)`: caller must own the registration through `teacher_user_id`; only participants managed by that caller are provisioned and returned.
- `regenerate_collective_participant_password(uuid)`: caller must manage the active participant; credential rotation increments the version, resets lock state, and revokes existing portal/access sessions.
- `report_competition_comment(uuid,text)`: reports only another user's published/visible comment; reporter identity is bound to the caller, with reason validation and duplicate-open-report prevention.
- `set_collective_participant_password(uuid,text)`: caller must be the participant's `managed_by_user_id`; enforces password length and advances credential version on replacement.
- `sync_collective_registration_order_payment(uuid)`: checks `orders.user_id = v_uid`, requires PAID status, then resolves the collective registration owned by the same teacher before provisioning.

## Better Auth implementation and regression

Nine functions already have issuer-first replacement definitions in `AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql`; the shared 68-signature runtime regression includes exact legacy-issuer rejection and Better Auth acceptance. The Stage 3 SECURITY DEFINER draft contains the `get_follow_status(uuid,uuid)` replacement and its legacy-issuer, Better Auth positive, IDOR, and anon ACL regression.

This tranche also fixes a declaration-order defect in `get_follow_status`: the replacement now declares `v_uid` without an initializer, validates `private.current_user_is_better_auth()` first, and only then executes `v_uid := auth.uid()`. A new protected preflight pins the exact original Production source hash `25e2d0beb48a56189c76476fa8dc5846`, owner, SECURITY DEFINER attribute, search_path, language, return type, and the complete five-entry Production ACL **before** replacement. The existing ACL draft revokes PUBLIC/anon EXECUTE only in the disposable restore.

## Acceptance gates

Required before this tranche is accepted:

1. PR contracts pass, including the new source-order and exact fingerprint/ACL preflight assertions.
2. Supabase Local Auth Claims CI passes.
3. Auth Worker CI passes.
4. Protected Auth Production Schema Baseline passes on the exact merge commit, including the Stage 3 SECURITY DEFINER application and runtime issuer/IDOR/ACL regressions.

No Production grants, functions, policies, accounts, or data are changed by this tranche. Protected baseline executes the draft only against the schema-only local disposable restore. Production DB2 remains **NO-GO**.

## Final acceptance — 1 December 2026

Protected Auth Production Schema Baseline [#46705006160](https://github.com/taufx98/sykabelajar4.0/actions/runs/46705006160) completed **90/90 steps** on exact merge commit `17d081b707a97a57018f8049b1d126cc23a449e5`. The Stage 3 SECURITY DEFINER issuer draft and exact Production fingerprint/metadata/ACL preflight for `get_follow_status(uuid,uuid)` passed on the disposable restore at step 49; the Stage 3 trusted-issuer RLS/runtime regression passed at step 58. The remaining issuer, ACL, RLS, rollback, portal, payment-edge and cleanup gates also passed. No Production DDL/DML or grants were applied.

Tranche 41 is accepted: **10 unique signatures**. Cumulative accepted manual review is **187/202 (92.6%); 15 signatures remain**. Production DB2 remains **NO-GO**.
