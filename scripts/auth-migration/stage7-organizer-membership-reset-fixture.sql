\set ON_ERROR_STOP on

-- Disposable-only rehearsal against the original pre-Stage-3 Production schema.
-- These are synthetic legacy auth.users rows, not real users and not imported data.
-- The schema-only baseline workflow discards this local Supabase project after cleanup.
-- Never run this file against a hosted Supabase project.

BEGIN;

DO $stage7_fixture_preflight$
BEGIN
  IF current_user <> 'postgres' THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_FIXTURE_REQUIRES_POSTGRES';
  END IF;

  IF (SELECT count(*) FROM auth.users) <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_AUTH_USERS_NOT_EMPTY';
  END IF;
  IF (SELECT count(*) FROM public.organizer_members) <> 0 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_ORGANIZER_MEMBERS_NOT_EMPTY';
  END IF;
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM auth.identities
    WHERE user_id IN (
      '00000000-0000-4000-8000-00000000a701'::uuid,
      '00000000-0000-4000-8000-00000000a702'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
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

-- Seed two synthetic users through the live `on_auth_user_created` legacy Auth trigger.
-- exists on the live pre-Stage-3 schema. The trigger creates their basic profiles,
-- user_roles and settings. The .example.test addresses cannot receive real mail.
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  is_super_admin, created_at, updated_at, phone, phone_confirmed_at,
  is_sso_user, is_anonymous
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-00000000a701',
    'authenticated',
    'authenticated',
    'stage7-reset-owner@example.test',
    extensions.crypt('Stage7-Disposable-Only-2026!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Stage 7 Disposable Owner","username":"stage7_disposable_owner","account_type":"student"}'::jsonb,
    false, now(), now(), NULL, NULL, false, false
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-00000000a702',
    'authenticated',
    'authenticated',
    'stage7-reset-member@example.test',
    extensions.crypt('Stage7-Disposable-Only-2026!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Stage 7 Disposable Member","username":"stage7_disposable_member","account_type":"student"}'::jsonb,
    false, now(), now(), NULL, NULL, false, false
  );

INSERT INTO auth.identities (
  provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-00000000a701',
    '00000000-0000-4000-8000-00000000a701',
    '{"sub":"00000000-0000-4000-8000-00000000a701","email":"stage7-reset-owner@example.test","email_verified":true,"phone_verified":false}'::jsonb,
    'email', now(), now(), now()
  ),
  (
    '00000000-0000-4000-8000-00000000a702',
    '00000000-0000-4000-8000-00000000a702',
    '{"sub":"00000000-0000-4000-8000-00000000a702","email":"stage7-reset-member@example.test","email_verified":true,"phone_verified":false}'::jsonb,
    'email', now(), now(), now()
  );

-- GoTrue scans nullable token columns into string fields, so disposable inserts
-- must store empty strings before any password-flow test can use them.
UPDATE auth.users
SET confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '',
    email_change_token_current = '',
    reauthentication_token = '',
    phone_change = '',
    phone_change_token = ''
WHERE id IN (
  '00000000-0000-4000-8000-00000000a701'::uuid,
  '00000000-0000-4000-8000-00000000a702'::uuid
);

-- Confirm the Auth insert trigger produced the exact synthetic basic accounts.
DO $stage7_auth_fixture_assertions$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id IN (
    '00000000-0000-4000-8000-00000000a701'::uuid,
    '00000000-0000-4000-8000-00000000a702'::uuid
  )
    AND account_type = 'student';
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_AUTH_PROFILE_TRIGGER_FAILED: %', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.user_roles
  WHERE user_id IN (
    '00000000-0000-4000-8000-00000000a701'::uuid,
    '00000000-0000-4000-8000-00000000a702'::uuid
  )
    AND role = 'student'::public.app_role
    AND is_active = true;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_DISPOSABLE_AUTH_ROLE_TRIGGER_FAILED: %', v_count;
  END IF;
END;
$stage7_auth_fixture_assertions$;

INSERT INTO public.organizers (id, name, slug, owner_user_id, status)
VALUES (
  '00000000-0000-4000-8000-00000000a710'::uuid,
  'Stage 7 Disposable Organizer',
  'stage7-disposable-owner-reset',
  '00000000-0000-4000-8000-00000000a701'::uuid,
  'ACTIVE'
);

-- Insert the owner membership under the owner's own JWT subject. The governance
-- guard must recognize the owner on INSERT but reject an ordinary DELETE.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a701","role":"authenticated"}',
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

-- Add the editor under its own synthetic subject.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a702","role":"authenticated"}',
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

  -- Prove normal deletion fails closed before invoking the narrow reset draft.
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
