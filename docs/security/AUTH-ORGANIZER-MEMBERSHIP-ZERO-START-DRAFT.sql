-- DRAFT ONLY — one-transaction handling for the legacy organizer owner-membership guard.
-- Not a Supabase migration. Do not run in Production without separate exact-operation approval.
-- Run only after public.profiles has been cleared, during the frozen zero-start window,
-- and after a fresh catalog/row-count preflight. This file does not touch auth.users.
--
-- The sole trigger disabled below is the BEFORE DELETE governance guard on
-- public.organizer_members. Only private.current_user_is_admin() bypasses the owner-row
-- DELETE guard; auth.uid() equal to the owner UUID does NOT bypass that DELETE branch.
-- The AFTER DELETE role-sync trigger must stay enabled.
-- The exact current catalog fingerprints and aggregate row counts are pinned
-- in AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md and
-- scripts/auth-migration/live-app-trigger-catalog.json.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- Keep application writers out while the one guard is temporarily disabled.
-- The ordered locks also cover the profile predicate and downstream role-sync write.
LOCK TABLE public.organizer_members, public.profiles, public.user_roles
  IN ACCESS EXCLUSIVE MODE;

DO $organizer_members_zero_start_preflight$
DECLARE
  v_row_count bigint;
  v_owner_count bigint;
  v_organizer_profile_count bigint;
  v_trigger_count integer;
  v_guard_type integer;
  v_guard_enabled "char";
  v_guard_function oid;
  v_sync_type integer;
  v_sync_enabled "char";
  v_sync_function oid;
  v_updated_at_type integer;
  v_updated_at_enabled "char";
  v_updated_at_function oid;
  v_guard_hash text;
  v_sync_hash text;
  v_updated_at_hash text;
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_REQUIRES_POSTGRES';
  END IF;

  SELECT count(*) INTO v_row_count
  FROM public.organizer_members;

  SELECT count(*) INTO v_owner_count
  FROM public.organizer_members
  WHERE lower(coalesce(member_role, '')) = 'owner'
     OR lower(coalesce(role, '')) = 'owner';

  -- These counts are the 6 December 2026 read-only inventory. Drift is a stop,
  -- not a reason to silently broaden the reset operation.
  IF v_row_count <> 2 OR v_owner_count <> 1 THEN
    RAISE EXCEPTION
      'ORGANIZER_ZERO_START_ROW_DRIFT: expected 2 memberships/1 owner, found %/%',
      v_row_count, v_owner_count;
  END IF;

  SELECT count(*) INTO v_organizer_profile_count
  FROM public.profiles
  WHERE account_type = 'organizer';

  IF v_organizer_profile_count <> 0 THEN
    RAISE EXCEPTION
      'ORGANIZER_ZERO_START_PROFILES_NOT_EMPTY: clear profiles before memberships, found %',
      v_organizer_profile_count;
  END IF;

  SELECT count(*) INTO v_trigger_count
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND NOT tgisinternal;

  -- The live relation has three non-internal triggers: the DELETE governance
  -- guard, the DELETE role-sync trigger, and the UPDATE-only updated_at trigger.
  -- Pin all three; disabling the guard must not weaken or alter the other two.
  IF v_trigger_count <> 3 THEN
    RAISE EXCEPTION
      'ORGANIZER_ZERO_START_TRIGGER_COUNT_DRIFT: expected 3, found %',
      v_trigger_count;
  END IF;

  SELECT tgtype, tgenabled, tgfoid INTO v_guard_type, v_guard_enabled, v_guard_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_guard_organizer_member_governance'
    AND NOT tgisinternal;

  SELECT tgtype, tgenabled, tgfoid INTO v_sync_type, v_sync_enabled, v_sync_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_sync_organizer_member_user_role'
    AND NOT tgisinternal;

  SELECT tgtype, tgenabled, tgfoid INTO v_updated_at_type, v_updated_at_enabled, v_updated_at_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_organizer_members_updated_at'
    AND NOT tgisinternal;

  SELECT md5(pg_catalog.pg_get_functiondef('private.guard_organizer_member_governance()'::regprocedure))
    INTO v_guard_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('private.sync_organizer_member_user_role()'::regprocedure))
    INTO v_sync_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('public.set_updated_at()'::regprocedure))
    INTO v_updated_at_hash;

  IF v_guard_type IS DISTINCT FROM 31 OR v_guard_enabled IS DISTINCT FROM 'O'
     OR v_guard_function IS DISTINCT FROM 'private.guard_organizer_member_governance()'::regprocedure
     OR v_guard_hash IS DISTINCT FROM '59526e1e7353e7ba53d698889f811da0' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_GOVERNANCE_TRIGGER_DRIFT';
  END IF;

  IF v_sync_type IS DISTINCT FROM 29 OR v_sync_enabled IS DISTINCT FROM 'O'
     OR v_sync_function IS DISTINCT FROM 'private.sync_organizer_member_user_role()'::regprocedure
     OR v_sync_hash IS DISTINCT FROM '158df34eab77fb74def3c1195d0d52ce' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_ROLE_SYNC_TRIGGER_DRIFT';
  END IF;

  IF v_updated_at_type IS DISTINCT FROM 19 OR v_updated_at_enabled IS DISTINCT FROM 'O'
     OR v_updated_at_function IS DISTINCT FROM 'public.set_updated_at()'::regprocedure
     OR v_updated_at_hash IS DISTINCT FROM '42a4d011b7ede419d85ec8d8fa0b14b3' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_UPDATED_AT_TRIGGER_DRIFT';
  END IF;
END;
$organizer_members_zero_start_preflight$;

-- Narrow bypass: only the owner-membership BEFORE DELETE guard is disabled.
-- Role synchronization remains enabled and runs for each deleted membership.
ALTER TABLE public.organizer_members
  DISABLE TRIGGER trg_guard_organizer_member_governance;

DELETE FROM public.organizer_members;

-- Restore the exact guard before any assertion or commit. If anything fails,
-- transaction rollback restores both table contents and trigger state.
ALTER TABLE public.organizer_members
  ENABLE TRIGGER trg_guard_organizer_member_governance;

DO $organizer_members_zero_start_postflight$
DECLARE
  v_row_count bigint;
  v_guard_enabled "char";
  v_sync_enabled "char";
  v_updated_at_enabled "char";
  v_guard_hash text;
  v_sync_hash text;
  v_updated_at_hash text;
BEGIN
  SELECT count(*) INTO v_row_count
  FROM public.organizer_members;

  IF v_row_count <> 0 THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_MEMBERSHIP_ROWS_REMAIN: %', v_row_count;
  END IF;

  SELECT tgenabled INTO v_guard_enabled
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_guard_organizer_member_governance'
    AND NOT tgisinternal;

  SELECT tgenabled INTO v_sync_enabled
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_sync_organizer_member_user_role'
    AND NOT tgisinternal;

  SELECT tgenabled INTO v_updated_at_enabled
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND tgname = 'trg_organizer_members_updated_at'
    AND NOT tgisinternal;

  SELECT md5(pg_catalog.pg_get_functiondef('private.guard_organizer_member_governance()'::regprocedure))
    INTO v_guard_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('private.sync_organizer_member_user_role()'::regprocedure))
    INTO v_sync_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('public.set_updated_at()'::regprocedure))
    INTO v_updated_at_hash;

  IF v_guard_enabled IS DISTINCT FROM 'O'
     OR v_guard_hash IS DISTINCT FROM '59526e1e7353e7ba53d698889f811da0' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_GOVERNANCE_TRIGGER_NOT_RESTORED';
  END IF;

  IF v_sync_enabled IS DISTINCT FROM 'O'
     OR v_sync_hash IS DISTINCT FROM '158df34eab77fb74def3c1195d0d52ce' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_ROLE_SYNC_TRIGGER_CHANGED';
  END IF;

  IF v_updated_at_enabled IS DISTINCT FROM 'O'
     OR v_updated_at_hash IS DISTINCT FROM '42a4d011b7ede419d85ec8d8fa0b14b3' THEN
    RAISE EXCEPTION 'ORGANIZER_ZERO_START_UPDATED_AT_TRIGGER_CHANGED';
  END IF;
END;
$organizer_members_zero_start_postflight$;

-- Do not delete public.user_roles here. The full zero-start sequence deletes
-- organizer_members first, then public.user_roles later after role-sync settles.
COMMIT;
