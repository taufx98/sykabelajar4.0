# Organizer access-code table — read-only RLS review (8 December 2026)

## Finding

Supabase's schema advisor reports `private.organizer_access_codes` with RLS disabled. A follow-up PostgreSQL catalog/privilege-only check confirms:

- Table owner is `postgres`; RLS and FORCE RLS are both off.
- No RLS policies exist on the table.
- `anon`, `authenticated`, and `service_role` have no `USAGE` privilege on schema `private` and no direct `SELECT` or `INSERT` privilege on the table.
- Four owner-controlled `SECURITY DEFINER` RPCs reference the table: `admin_create_organizer`, `create_organizer`, `join_organizer`, and `rotate_organizer_access_code`. All are owned by `postgres`; none is executable by `anon`; all are executable by `authenticated` and `service_role`.
- The functions store bcrypt-hashed access codes; no code values or hash values were selected.

## Assessment

The advisor's RLS warning is valid as a defense-in-depth finding, but the separate privilege checks do **not** show direct exposure to the checked API roles. Current access is through the four authenticated SECURITY DEFINER functions. This is not a basis for enabling broad grants or adding browser-role policies.

The remaining risk is that RLS is disabled: a later grant or schema-exposure change could introduce direct access without row-level enforcement. Review whether to enable RLS (without FORCE RLS) while retaining function-only access. The table owner is `postgres`, also the owner of the reviewed SECURITY DEFINER functions; do not alter function ownership or grants as part of this finding.

## Suggested SQL — not executed

```sql
ALTER TABLE private.organizer_access_codes ENABLE ROW LEVEL SECURITY;
```

This statement is a proposed hardening option only. It was **not** applied. Before any Production DDL, verify that all legitimate access remains through the four reviewed SECURITY DEFINER functions, validate their issuer/authorization gates and rollback path, and obtain explicit approval for this exact operation. Do not create direct `anon` or `authenticated` table grants or policies.

## Evidence boundary

Read-only catalog metadata and privilege checks only. No table rows, access-code values, hashes, secrets, or credentials were read. No DDL, DML, GRANT, policy, function, Worker, Pages, or DNS change was performed.

Structured evidence: [AUTH-STAGE-7-ORGANIZER-ACCESS-CODES-RLS-REVIEW-2026-12-08.json](AUTH-STAGE-7-ORGANIZER-ACCESS-CODES-RLS-REVIEW-2026-12-08.json).
