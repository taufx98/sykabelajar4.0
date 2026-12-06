\set ON_ERROR_STOP on

-- Disposable-only cleanup after the Stage 7 organizer membership rehearsal.
-- Remove the synthetic workspace first because organizers.owner_user_id is NO ACTION.
-- Then remove only the two synthetic auth.users identities and assert cascades cleaned
-- their profiles, base roles, settings, identities and memberships.
-- Never run this script against a hosted Supabase project.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $stage7_cleanup_preflight$
DECLARE
  v_count integer;
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_REQUIRES_POSTGRES';
  END IF;
  SELECT count(*) INTO v_count
  FROM auth.users
  WHERE id IN (
    '00000000-0000-4000-8000-00000000a701'::uuid,
    '00000000-0000-4000-8000-00000000a702'::uuid
  );
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_AUTH_USER_DRIFT: %', v_count;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.organizer_members
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_MEMBERSHIPS_REMAIN';
  END IF;
END;
$stage7_cleanup_preflight$;

DO $stage7_workspace_deleted$
DECLARE
  v_deleted integer;
BEGIN
  DELETE FROM public.organizers
  WHERE id = '00000000-0000-4000-8000-00000000a710'::uuid
    AND slug = 'stage7-disposable-owner-reset';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  IF v_deleted <> 1 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_WORKSPACE_ROW_COUNT: %', v_deleted;
  END IF;
END;
$stage7_workspace_deleted$;

DELETE FROM auth.users
WHERE id IN (
  '00000000-0000-4000-8000-00000000a701'::uuid,
  '00000000-0000-4000-8000-00000000a702'::uuid
);

DO $stage7_cleanup_postflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_AUTH_USERS_REMAIN';
  END IF;
  IF EXISTS (
    SELECT 1 FROM auth.identities
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_IDENTITIES_REMAIN';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_PROFILES_REMAIN';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_ROLES_REMAIN';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_settings
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_SETTINGS_REMAIN';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.organizer_members
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id = '00000000-0000-4000-8000-00000000a710'::uuid
       OR slug = 'stage7-disposable-owner-reset'
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_CLEANUP_ORGANIZER_ROWS_REMAIN';
  END IF;
END;
$stage7_cleanup_postflight$;

COMMIT;

DO $stage7_cleanup_complete$
BEGIN
  RAISE NOTICE 'Stage 7 disposable fixture cleanup passed: synthetic workspace, Auth users, identities, profiles, roles and settings were removed before Stage 3 identity-root.';
END;
$stage7_cleanup_complete$;
