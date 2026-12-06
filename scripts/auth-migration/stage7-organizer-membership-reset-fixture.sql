\set ON_ERROR_STOP on

-- Disposable-only runtime fixture for the Stage 7 organizer-membership reset.
-- Run only against the schema-only local restore; this file commits two synthetic
-- Better Auth projection users and one synthetic organizer. The whole local project
-- is discarded by the baseline workflow immediately after the postflight below.
-- Never run this script against a hosted Supabase project.

BEGIN;

DO $stage7_fixture_preflight$
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_FIXTURE_REQUIRES_POSTGRES';
  END IF;
  IF (SELECT count(*) FROM public.organizer_members) <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ORGANIZER_MEMBERS_NOT_EMPTY';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_FIXTURE_ID_COLLISION';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id = '00000000-0000-4000-8000-00000000a710'::uuid
       OR slug = 'stage7-disposable-owner-reset'
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ORGANIZER_COLLISION';
  END IF;
  IF (
    SELECT count(*) FROM public.profiles WHERE account_type = 'organizer'
  ) <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ORGANIZER_PROFILES_NOT_EMPTY';
  END IF;
END;
$stage7_fixture_preflight$;

-- Use the same server-only Better Auth provisioner and caller role used by the
-- existing Stage 3 disposable regression. These synthetic app_users do not create
-- auth.users rows; return to postgres before inserting memberships and testing DDL.
SET LOCAL ROLE service_role;
SELECT public.better_auth_provision_user(
  '00000000-0000-4000-8000-00000000a701'::uuid,
  'student',
  'Stage 7 Disposable Owner',
  'stage7_disposable_owner',
  NULL,
  true,
  NULL::date,
  NULL::text,
  NULL::text,
  NULL::text
);
SELECT public.better_auth_provision_user(
  '00000000-0000-4000-8000-00000000a702'::uuid,
  'student',
  'Stage 7 Disposable Member',
  'stage7_disposable_member',
  NULL,
  true,
  NULL::date,
  NULL::text,
  NULL::text,
  NULL::text
);
RESET ROLE;

INSERT INTO public.organizers (id, name, slug, owner_user_id, status)
VALUES (
  '00000000-0000-4000-8000-00000000a710'::uuid,
  'Stage 7 Disposable Organizer',
  'stage7-disposable-owner-reset',
  '00000000-0000-4000-8000-00000000a701'::uuid,
  'ACTIVE'
);

-- Insert the owner membership under the owner's verified JWT subject. The guard
-- permits creation of the real owner row but must reject ordinary owner deletion.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a701","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  true
);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a701', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.organizer_members (
  organizer_id, user_id, member_role, is_active, role, status
)
VALUES (
  '00000000-0000-4000-8000-00000000a710'::uuid,
  '00000000-0000-4000-8000-00000000a701'::uuid,
  'owner', true, 'owner', 'ACTIVE'
);

-- Add a non-owner active member using that member's own JWT subject.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a702","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  true
);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a702', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

INSERT INTO public.organizer_members (
  organizer_id, user_id, member_role, is_active, role, status
)
VALUES (
  '00000000-0000-4000-8000-00000000a710'::uuid,
  '00000000-0000-4000-8000-00000000a702'::uuid,
  'editor', true, 'editor', 'ACTIVE'
);

DO $stage7_owner_delete_guard$
DECLARE
  v_message text;
  v_deleted bigint;
BEGIN
  SELECT count(*) INTO v_deleted
  FROM public.organizer_members
  WHERE organizer_id = '00000000-0000-4000-8000-00000000a710'::uuid;
  IF v_deleted <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_FIXTURE_MEMBERSHIP_COUNT_WRONG: %', v_deleted;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = '00000000-0000-4000-8000-00000000a701'::uuid
      AND role = 'organizer_member'::public.app_role
      AND is_active = true
  ) OR NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = '00000000-0000-4000-8000-00000000a702'::uuid
      AND role = 'organizer_member'::public.app_role
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ROLE_SYNC_INSERT_FAILED';
  END IF;

  -- Prove that normal owner deletion fails closed before using the narrow draft.
  BEGIN
    DELETE FROM public.organizer_members
    WHERE organizer_id = '00000000-0000-4000-8000-00000000a710'::uuid
      AND user_id = '00000000-0000-4000-8000-00000000a701'::uuid;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    IF v_deleted <> 0 THEN
      RAISE EXCEPTION 'STAGE7_OWNER_DELETE_GUARD_DID_NOT_BLOCK';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message = MESSAGE_TEXT;
    IF v_message IS DISTINCT FROM 'OWNER_MEMBERSHIP_PROTECTED' THEN
      RAISE;
    END IF;
  END;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizer_members
    WHERE organizer_id = '00000000-0000-4000-8000-00000000a710'::uuid
      AND user_id = '00000000-0000-4000-8000-00000000a701'::uuid
      AND member_role = 'owner' AND role = 'owner'
  ) THEN
    RAISE EXCEPTION 'STAGE7_OWNER_ROW_CHANGED_AFTER_BLOCKED_DELETE';
  END IF;
END;
$stage7_owner_delete_guard$;

COMMIT;
