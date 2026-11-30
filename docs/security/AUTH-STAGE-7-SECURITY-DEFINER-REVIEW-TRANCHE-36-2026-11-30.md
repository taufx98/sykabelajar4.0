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
