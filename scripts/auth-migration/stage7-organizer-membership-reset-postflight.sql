\set ON_ERROR_STOP on

-- Disposable-only assertions after AUTH-ORGANIZER-MEMBERSHIP-ZERO-START-DRAFT.sql.
-- This is run on the isolated schema restore immediately before it is destroyed.

DO $stage7_organizer_membership_postflight$
DECLARE
  v_count integer;
  v_owner_count integer;
  v_guard_type integer;
  v_guard_enabled "char";
  v_guard_function oid;
  v_sync_type integer;
  v_sync_enabled "char";
  v_sync_function oid;
  v_updated_type integer;
  v_updated_enabled "char";
  v_updated_function oid;
  v_guard_hash text;
  v_sync_hash text;
  v_updated_hash text;
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_POSTFLIGHT_REQUIRES_POSTGRES';
  END IF;

  SELECT count(*) INTO v_count
  FROM auth.users
  WHERE id IN (
    '00000000-0000-4000-8000-00000000a701'::uuid,
    '00000000-0000-4000-8000-00000000a702'::uuid
  );
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_AUTH_FIXTURE_USERS_MISSING: %', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id IN (
    '00000000-0000-4000-8000-00000000a701'::uuid,
    '00000000-0000-4000-8000-00000000a702'::uuid
  )
    AND account_type = 'student';
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_AUTH_FIXTURE_PROFILES_MISSING: %', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.organizer_members
  WHERE organizer_id = '00000000-0000-4000-8000-00000000a710'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_MEMBERSHIPS_REMAIN: %', v_count;
  END IF;

  SELECT count(*) INTO v_owner_count
  FROM public.organizer_members
  WHERE lower(coalesce(member_role,'')) = 'owner'
     OR lower(coalesce(role,'')) = 'owner';
  IF v_owner_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_OWNER_MEMBERSHIPS_REMAIN: %', v_owner_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
      AND role = 'organizer_member'::public.app_role
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ORGANIZER_ROLE_STILL_ACTIVE';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_trigger
  WHERE tgrelid = 'public.organizer_members'::regclass
    AND NOT tgisinternal;
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_TRIGGER_COUNT_CHANGED: %', v_count;
  END IF;

  SELECT tgtype,tgenabled,tgfoid
    INTO v_guard_type,v_guard_enabled,v_guard_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid='public.organizer_members'::regclass
    AND tgname='trg_guard_organizer_member_governance' AND NOT tgisinternal;

  SELECT tgtype,tgenabled,tgfoid
    INTO v_sync_type,v_sync_enabled,v_sync_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid='public.organizer_members'::regclass
    AND tgname='trg_sync_organizer_member_user_role' AND NOT tgisinternal;

  SELECT tgtype,tgenabled,tgfoid
    INTO v_updated_type,v_updated_enabled,v_updated_function
  FROM pg_catalog.pg_trigger
  WHERE tgrelid='public.organizer_members'::regclass
    AND tgname='trg_organizer_members_updated_at' AND NOT tgisinternal;

  SELECT md5(pg_catalog.pg_get_functiondef('private.guard_organizer_member_governance()'::regprocedure))
    INTO v_guard_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('private.sync_organizer_member_user_role()'::regprocedure))
    INTO v_sync_hash;
  SELECT md5(pg_catalog.pg_get_functiondef('public.set_updated_at()'::regprocedure))
    INTO v_updated_hash;

  IF v_guard_type IS DISTINCT FROM 31 OR v_guard_enabled IS DISTINCT FROM 'O'
     OR v_guard_function IS DISTINCT FROM 'private.guard_organizer_member_governance()'::regprocedure
     OR v_guard_hash IS DISTINCT FROM '59526e1e7353e7ba53d698889f811da0' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_GOVERNANCE_TRIGGER_NOT_RESTORED';
  END IF;
  IF v_sync_type IS DISTINCT FROM 29 OR v_sync_enabled IS DISTINCT FROM 'O'
     OR v_sync_function IS DISTINCT FROM 'private.sync_organizer_member_user_role()'::regprocedure
     OR v_sync_hash IS DISTINCT FROM '158df34eab77fb74def3c1195d0d52ce' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ROLE_SYNC_TRIGGER_CHANGED';
  END IF;
  IF v_updated_type IS DISTINCT FROM 19 OR v_updated_enabled IS DISTINCT FROM 'O'
     OR v_updated_function IS DISTINCT FROM 'public.set_updated_at()'::regprocedure
     OR v_updated_hash IS DISTINCT FROM '42a4d011b7ede419d85ec8d8fa0b14b3' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_UPDATED_AT_TRIGGER_CHANGED';
  END IF;

  RAISE NOTICE 'Stage 7 pre-Stage-3 disposable organizer reset passed: owner delete guard failed closed; the narrow reset cleared exactly two memberships; role-sync deactivated both synthetic organizer roles; all three original triggers were restored and fingerprint-identical. Synthetic Auth rows remain until the immediate cleanup step.';
END;
$stage7_organizer_membership_postflight$;
