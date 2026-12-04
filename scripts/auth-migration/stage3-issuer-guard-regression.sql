-- Rollback-only acceptance for the Stage 3 restrictive issuer guard.
-- Run only against the complete disposable schema restore after the guard draft.
\set ON_ERROR_STOP on
BEGIN;

DO $stage7_tranche10_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.commerce_products
    WHERE id = '77777777-7777-4777-8777-777777777793'::uuid
       OR code = 'STAGE7-ISSUER-PRODUCT'
       OR slug = 'stage7-issuer-product'
  ) OR EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id IN (
      '77777777-7777-4777-8777-777777777791'::uuid,
      '77777777-7777-4777-8777-777777777795'::uuid
    ) OR slug IN ('stage7-question-organizer','stage7-foreign-question-organizer')
  ) OR EXISTS (
    SELECT 1 FROM public.question_banks
    WHERE id IN (
      '77777777-7777-4777-8777-777777777792'::uuid,
      '77777777-7777-4777-8777-777777777796'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.questions
    WHERE id = '77777777-7777-4777-8777-777777777797'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.organizer_members
    WHERE organizer_id = '77777777-7777-4777-8777-777777777791'::uuid
       OR (organizer_id = '77777777-7777-4777-8777-777777777791'::uuid
           AND user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid)
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
      AND role = 'student'::public.app_role
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id = '44444444-4444-4444-8444-444444444441'::uuid
       OR slug = 'stage7-organizer-scope-probe'
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id = '44444444-4444-4444-8444-444444444442'::uuid
       OR slug = 'stage7-owner-preview-report-probe'
  ) OR EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id = '77777777-7777-4777-8777-777777777783'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id IN (
      '33333333-3333-4333-8333-333333333334'::uuid,
      '33333333-3333-4333-8333-333333333335'::uuid,
      '33333333-3333-4333-8333-333333333336'::uuid
    ) OR slug IN (
      'stage3-unpublished-result-probe',
      'stage7-tranche12-collective-result-probe'
    )
  ) OR EXISTS (
    SELECT 1 FROM public.teacher_rosters
    WHERE id = '88888888-8888-4888-8888-888888888892'::uuid
       OR (teacher_user_id = 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
           AND name = 'Stage 7 Tranche 12 Collective Result Roster')
  ) OR EXISTS (
    SELECT 1 FROM public.roster_students
    WHERE id = '99999999-9999-4999-8999-999999999983'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.collective_participants
    WHERE id = '66666666-6666-4666-8666-666666666682'::uuid
       OR participant_code = 'STAGE7-T12-COL-001'
  ) OR EXISTS (
    SELECT 1 FROM public.participants
    WHERE collective_participant_id = '66666666-6666-4666-8666-666666666682'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id = '77777777-7777-4777-8777-777777777774'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.participants
    WHERE id IN (
      '55555555-5555-4555-8555-555555555561'::uuid,
      '55555555-5555-4555-8555-555555555562'::uuid,
      '55555555-5555-4555-8555-555555555553'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id IN (
      '77777777-7777-4777-8777-777777777781'::uuid,
      '77777777-7777-4777-8777-777777777782'::uuid,
      '77777777-7777-4777-8777-777777777773'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.grading_items
    WHERE id = '88888888-8888-4888-8888-888888888893'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.registrations
    WHERE id = '66666666-6666-4666-8666-666666666691'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.organizer_custom_plan_requests
    WHERE organizer_id = '77777777-7777-4777-8777-777777777791'::uuid
      AND requester_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
      AND notes = 'Stage 7 Tranche 16 owner custom plan probe'
  ) OR EXISTS (
    SELECT 1 FROM private.app_users WHERE id = '12121212-1212-4212-8212-121212121212'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = '12121212-1212-4212-8212-121212121212'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.commerce_products
    WHERE id = '77777777-7777-4777-8777-777777777794'::uuid
       OR code = 'STAGE7-PAYMENT-ISSUER-CERTIFICATE'
       OR slug = 'stage7-payment-issuer-certificate'
  ) OR EXISTS (
    SELECT 1 FROM public.collective_certificates
    WHERE id = '88888888-8888-4888-8888-888888888894'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.organizer_payment_methods
    WHERE id = '77777777-7777-4777-8777-777777777798'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.platform_settings
    WHERE key = 'collective_certificate_price'
  ) OR EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id IN (
      'a1444444-4444-4444-8444-444444444441'::uuid,
      'a1444444-4444-4444-8444-444444444442'::uuid,
      'a1444444-4444-4444-8444-444444444443'::uuid,
      'a1444444-4444-4444-8444-444444444444'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      'a1444444-4444-4444-8444-444444444441'::uuid,
      'a1444444-4444-4444-8444-444444444442'::uuid,
      'a1444444-4444-4444-8444-444444444443'::uuid,
      'a1444444-4444-4444-8444-444444444444'::uuid
    ) OR username IN (
      'stage7_tr44_org_ok','stage7_tr44_org_dup',
      'stage7_tr44_org_nophone','stage7_tr44_org_noemail'
    )
  ) OR EXISTS (
    SELECT 1 FROM public.organizers
    WHERE slug IN (
      'stage7-tranche44-organizer-ok',
      'stage7-tranche44-organizer-duplicate',
      'stage7-tranche44-organizer-no-phone',
      'stage7-tranche44-organizer-no-email'
    ) OR owner_user_id IN (
      'a1444444-4444-4444-8444-444444444441'::uuid,
      'a1444444-4444-4444-8444-444444444442'::uuid,
      'a1444444-4444-4444-8444-444444444443'::uuid,
      'a1444444-4444-4444-8444-444444444444'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM private.organizer_free_identity_claims
    WHERE identity_hash = 'dd752605096029a73495a91862983963e1947a834a4300808074185af10bb725'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE10_FIXTURE_UUID_COLLISION';
  END IF;
END;
$stage7_tranche10_fixture_preflight$;

CREATE FUNCTION pg_temp.stage3_user_rpc_call_error(p_signature text)
RETURNS text
LANGUAGE plpgsql
AS $function$
DECLARE
  v_oid oid;
  v_schema text;
  v_name text;
  v_returns_set boolean;
  v_args text;
  v_sql text;
BEGIN
  v_oid := pg_catalog.to_regprocedure(p_signature)::oid;
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'STAGE3_USER_RPC_SIGNATURE_MISSING:%', p_signature;
  END IF;

  SELECT n.nspname, p.proname, p.proretset,
         coalesce((
           SELECT string_agg(
             pg_catalog.format('NULL::%s', pg_catalog.format_type(arg.type_oid, NULL)),
             ', ' ORDER BY arg.ordinality
           )
           FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY AS arg(type_oid, ordinality)
         ), '')
    INTO v_schema, v_name, v_returns_set, v_args
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
  WHERE p.oid=v_oid;

  v_sql := CASE WHEN v_returns_set
    THEN pg_catalog.format('SELECT * FROM %I.%I(%s)', v_schema, v_name, v_args)
    ELSE pg_catalog.format('SELECT %I.%I(%s)', v_schema, v_name, v_args)
  END;

  BEGIN
    EXECUTE v_sql;
    RETURN NULL;
  EXCEPTION WHEN OTHERS THEN
    RETURN SQLERRM;
  END;
END;
$function$;


DO $verify_policy_catalog$
DECLARE
  v_authenticated oid;
  v_guard_count integer;
  v_guard_table_count integer;
  v_bad_count integer;
BEGIN
  SELECT oid INTO v_authenticated FROM pg_roles WHERE rolname = 'authenticated';

  SELECT count(*), count(DISTINCT pol.polrelid)
    INTO v_guard_count, v_guard_table_count
  FROM pg_policy pol
  JOIN pg_class tbl ON tbl.oid = pol.polrelid
  JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
  WHERE ns.nspname IN ('public', 'private')
    AND pol.polname = 'better_auth_issuer_guard'
    AND pol.polpermissive = false
    AND pol.polcmd = '*'
    AND pol.polroles @> ARRAY[v_authenticated]::oid[]
    AND pg_get_expr(pol.polqual, pol.polrelid) ILIKE '%auth.jwt%'
    AND pg_get_expr(pol.polwithcheck, pol.polrelid) ILIKE '%auth.jwt%';

  IF v_guard_count <> 61 OR v_guard_table_count <> 61 THEN
    RAISE EXCEPTION 'STAGE3_ISSUER_GUARD_COVERAGE_FAILED: policies %, tables %',
      v_guard_count, v_guard_table_count;
  END IF;

  SELECT count(*) INTO v_bad_count
  FROM pg_policy pol
  JOIN pg_class tbl ON tbl.oid = pol.polrelid
  JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
  WHERE ns.nspname IN ('public', 'private')
    AND pol.polname = 'better_auth_issuer_guard'
    AND (
      pg_get_expr(pol.polqual, pol.polrelid) NOT LIKE '%https://auth-prod.sykabelajar.my.id/api/auth%'
      OR pg_get_expr(pol.polwithcheck, pol.polrelid) NOT LIKE '%https://auth-prod.sykabelajar.my.id/api/auth%'
      OR pg_get_expr(pol.polqual, pol.polrelid) LIKE '%https://mvdczyitbkxkldjughor.supabase.co/auth/v1%'
      OR pg_get_expr(pol.polwithcheck, pol.polrelid) LIKE '%https://mvdczyitbkxkldjughor.supabase.co/auth/v1%'
    );
  IF v_bad_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ISSUER_GUARD_ALLOWED_ISSUER_DRIFT: %', v_bad_count;
  END IF;
END;
$verify_policy_catalog$;

CREATE TABLE public.auth_issuer_guard_probe (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL,
  marker text NOT NULL
);
ALTER TABLE public.auth_issuer_guard_probe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_issuer_guard_probe FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.auth_issuer_guard_probe FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.auth_issuer_guard_probe TO authenticated;

CREATE POLICY auth_issuer_guard_probe_owner
  ON public.auth_issuer_guard_probe
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = owner_id)
  WITH CHECK ((SELECT auth.uid()) = owner_id);

CREATE POLICY better_auth_issuer_guard
  ON public.auth_issuer_guard_probe
  AS RESTRICTIVE
  FOR ALL TO authenticated
  USING ((SELECT auth.jwt() ->> 'iss') = 'https://auth-prod.sykabelajar.my.id/api/auth')
  WITH CHECK ((SELECT auth.jwt() ->> 'iss') = 'https://auth-prod.sykabelajar.my.id/api/auth');

-- Use only fresh synthetic Better Auth identities. The first identity has an active
-- Admin role, but a Supabase Auth or foreign issuer must still fail every issuer guard.
INSERT INTO private.app_users (id, identity_origin)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'better_auth'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'better_auth'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'better_auth'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'better_auth'),
  ('abababab-abab-4aba-8aba-abababababab', 'better_auth'),
  ('12121212-1212-4212-8212-121212121212', 'better_auth'),
  ('ffffffff-ffff-4fff-8fff-fffffffffff6', 'better_auth');

-- Synthetic profiles exercise the SECURITY DEFINER privacy boundary after
-- Stage 3. Two fresh synthetic Better Auth identities have private profiles;
-- public profile C publishes only its following list, not its followers list.
INSERT INTO public.profiles (
  id, username, full_name, is_public, institution, grade, total_xp, edu_coin
)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'stage3_untrusted_issuer_private', 'Untrusted Issuer Probe', false, 'Private Synthetic School', 'SMA 3', 990000, 990000),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'stage3_ba_private', 'Better Auth Owner Probe', false, 'Private Synthetic School', 'SMA 2', 880000, 880000),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'stage3_public_profile', 'Public Profile Probe', true, 'Stage7 Public Synthetic School', 'SMA 1', 120, 80),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'stage3_public_follower', 'Public Follower Probe', true, 'Stage7 Public Synthetic School', 'SMA 1', 60, 40),
  ('abababab-abab-4aba-8aba-abababababab', 'stage7_public_admin_leaderboard_probe', 'Public Admin Must Be Hidden', true, 'Stage7 Public Synthetic School', 'SMA 1', 999999, 999999),
  ('ffffffff-ffff-4fff-8fff-fffffffffff6', 'stage3_ba_private_badge_owner', 'Private Badge Owner Probe', false, 'Private Synthetic School', 'SMA 1', 770000, 770000);

-- The eligibility-positive Admin fixture must have completed the seven-day
-- cooldown; other new profiles retain the production default last_name_change=now().
UPDATE public.profiles
SET last_name_change = now() - interval '8 days'
WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;

INSERT INTO public.profile_ui_settings (
  user_id, show_following_popup, show_social_popup, show_badges, show_badge_collection
)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', false, false, false, false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', false, false, false, false),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', true, false, true, true),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', true, true, true, false),
  ('ffffffff-ffff-4fff-8fff-fffffffffff6', false, false, false, false);

INSERT INTO public.follows (follower_id, following_id, status)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'approved'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'approved'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'approved'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'approved'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'approved');

-- Competition fixtures prove that the SECURITY DEFINER collective-options RPC
-- mirrors the table's PUBLIC/Admin/organizer visibility boundary.
INSERT INTO public.competitions (
  id, slug, title, category, status, visibility, participant_mode, config
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'stage3-public-collective-probe',
    'Stage 3 Public Collective Probe',
    'Stage 3 Test',
    'REGISTRATION_OPEN'::public.competition_status,
    'PUBLIC',
    'COLLECTIVE_TEACHER',
    '{"participant_modes":["COLLECTIVE_TEACHER"]}'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'stage3-private-collective-probe',
    'Stage 3 Private Collective Probe',
    'Stage 3 Test',
    'REGISTRATION_OPEN'::public.competition_status,
    'PRIVATE',
    'COLLECTIVE_TEACHER',
    '{"participant_modes":["COLLECTIVE_TEACHER"]}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'stage3-public-result-probe',
    'Stage 3 Public Result Probe',
    'Stage 3 Test',
    'RESULT_PUBLISHED'::public.competition_status,
    'PUBLIC',
    'INDIVIDUAL',
    '{}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333334',
    'stage3-unpublished-result-probe',
    'Stage 3 Unpublished Result Probe',
    'Stage 3 Test',
    'REGISTRATION_OPEN'::public.competition_status,
    'PUBLIC',
    'INDIVIDUAL',
    '{}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333335',
    'stage7-tranche12-collective-result-probe',
    'Stage 7 Tranche 12 Collective Result Probe',
    'Stage 7 Test',
    'RESULT_PUBLISHED'::public.competition_status,
    'PRIVATE',
    'COLLECTIVE_TEACHER',
    '{"participant_modes":["COLLECTIVE_TEACHER"]}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333336',
    'stage7-tranche21-live-linear-exam-probe',
    'Stage 7 Tranche 21 Live Linear Exam Probe',
    'Stage 7 Test',
    'LIVE'::public.competition_status,
    'PRIVATE',
    'COLLECTIVE_TEACHER',
    '{"participant_modes":["COLLECTIVE_TEACHER"],"duration_minutes":10,"linear_exam_decision_seconds":30,"linear_exam_grace_seconds":30}'::jsonb
  );

-- A public results page may expose the published result, but private badge
-- collections remain private unless read by their real Better Auth owner/Admin.
-- Stage 7 teacher/collective fixtures: same synthetic Better Auth Admin
-- owns the roster and participant, so the legacy-issuer path is tested
-- against actual protected rows rather than only absent UUIDs.
DO $stage7_tranche09_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.participants
    WHERE competition_id = '22222222-2222-4222-8222-222222222222'::uuid
      AND participant_code = 'STAGE7-T09-NEW-001'
  ) OR EXISTS (
    SELECT 1 FROM public.collective_participants
    WHERE participant_code = 'STAGE7-T09-NEW-001'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE09_PARTICIPANT_CODE_COLLISION';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.participants
    WHERE competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND participant_code = 'STAGE7-T21-LINEAR-001'
  ) OR EXISTS (
    SELECT 1 FROM public.collective_participants
    WHERE competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND participant_code = 'STAGE7-T21-LINEAR-001'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE21_PARTICIPANT_CODE_COLLISION';
  END IF;
END;
$stage7_tranche09_fixture_preflight$;

INSERT INTO public.teacher_rosters (id, teacher_user_id, name, is_active)
VALUES
  (
    '88888888-8888-4888-8888-888888888891',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Stage 7 issuer boundary roster',
    true
  ),
  (
    '88888888-8888-4888-8888-888888888892',
    'ffffffff-ffff-4fff-8fff-fffffffffff6',
    'Stage 7 Tranche 12 Collective Result Roster',
    true
  );

INSERT INTO public.roster_students (id, roster_id, full_name, is_active)
VALUES
  (
    '99999999-9999-4999-8999-999999999981',
    '88888888-8888-4888-8888-888888888891',
    'Stage 7 Existing Collective Participant',
    true
  ),
  (
    '99999999-9999-4999-8999-999999999982',
    '88888888-8888-4888-8888-888888888891',
    'Stage 7 New Collective Participant',
    true
  ),
  (
    '99999999-9999-4999-8999-999999999983',
    '88888888-8888-4888-8888-888888888892',
    'Stage 7 Tranche 12 Collective Result Participant',
    true
  ),
  (
    '99999999-9999-4999-8999-999999999984',
    '88888888-8888-4888-8888-888888888891',
    'Stage 7 Tranche 21 Live Linear Exam Participant',
    true
  );

INSERT INTO public.collective_participants (
  id, competition_id, roster_student_id, managed_by_user_id,
  participant_code, full_name, status
)
VALUES (
  '66666666-6666-4666-8666-666666666681',
  '22222222-2222-4222-8222-222222222222',
  '99999999-9999-4999-8999-999999999981',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'STAGE7-T09-NEW-001',
  'Stage 7 Existing Collective Participant',
  'ACTIVE'
);

INSERT INTO public.collective_participants (
  id, competition_id, roster_student_id, managed_by_user_id,
  participant_code, full_name, status
)
VALUES (
  '66666666-6666-4666-8666-666666666682',
  '33333333-3333-4333-8333-333333333335',
  '99999999-9999-4999-8999-999999999983',
  'ffffffff-ffff-4fff-8fff-fffffffffff6',
  'STAGE7-T12-COL-001',
  'Stage 7 Tranche 12 Collective Result Participant',
  'ACTIVE'
);

INSERT INTO public.collective_participants (
  id, competition_id, roster_student_id, managed_by_user_id,
  participant_code, full_name, status
)
VALUES (
  '66666666-6666-4666-8666-666666666683',
  '33333333-3333-4333-8333-333333333336',
  '99999999-9999-4999-8999-999999999984',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'STAGE7-T21-LINEAR-001',
  'Stage 7 Tranche 21 Live Linear Exam Participant',
  'ACTIVE'
);

-- Active collective_participants are canonicalized by
-- trg_collective_participant_canonical. Assert that the trigger created the
-- canonical row instead of inserting a duplicate manually.
DO $stage7_tranche09_canonical_fixture$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.participants p
    WHERE p.competition_id = '22222222-2222-4222-8222-222222222222'::uuid
      AND p.collective_participant_id = '66666666-6666-4666-8666-666666666681'::uuid
      AND p.participant_type = 'COLLECTIVE'
      AND p.participant_code = 'STAGE7-T09-NEW-001'
  ) OR NOT EXISTS (
    SELECT 1
    FROM public.participants p
    WHERE p.competition_id = '33333333-3333-4333-8333-333333333335'::uuid
      AND p.collective_participant_id = '66666666-6666-4666-8666-666666666682'::uuid
      AND p.participant_type = 'COLLECTIVE'
      AND p.participant_code = 'STAGE7-T12-COL-001'
      AND p.user_id IS NULL
  ) OR NOT EXISTS (
    SELECT 1
    FROM public.participants p
    WHERE p.competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND p.collective_participant_id = '66666666-6666-4666-8666-666666666683'::uuid
      AND p.participant_type = 'COLLECTIVE'
      AND p.participant_code = 'STAGE7-T21-LINEAR-001'
      AND p.user_id IS NULL
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE09_OR_T12_CANONICAL_PARTICIPANT_NOT_CREATED';
  END IF;
END;
$stage7_tranche09_canonical_fixture$;

-- Keep the trigger-generated canonical ID for the later cross-user IDOR test.
-- The ID is captured while the schema-only fixture runner still has its
-- privileged database role, then reused unchanged after switching JWT claims.
SELECT set_config(
  'stage7.tranche12.canonical_participant_id',
  (
    SELECT id::text
    FROM public.participants
    WHERE collective_participant_id = '66666666-6666-4666-8666-666666666682'::uuid
  ),
  TRUE
);

INSERT INTO public.participants (
  id, competition_id, user_id, participant_type, full_name
)
VALUES
  ('55555555-5555-4555-8555-555555555551', '33333333-3333-4333-8333-333333333333',
   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'INDIVIDUAL', 'Untrusted Issuer Private Participant'),
  ('55555555-5555-4555-8555-555555555552', '33333333-3333-4333-8333-333333333333',
   'ffffffff-ffff-4fff-8fff-fffffffffff6', 'INDIVIDUAL', 'Better Auth Private Participant'),
  ('55555555-5555-4555-8555-555555555553', '33333333-3333-4333-8333-333333333334',
   'ffffffff-ffff-4fff-8fff-fffffffffff6', 'INDIVIDUAL', 'Unpublished Result Participant'),
  ('55555555-5555-4555-8555-555555555554', '33333333-3333-4333-8333-333333333334',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'INDIVIDUAL', 'Active Exam Issuer Probe Participant');

INSERT INTO public.attempts (
  id, competition_id, participant_id, canonical_participant_id, status, score, finalized_at
)
VALUES
  ('77777777-7777-4777-8777-777777777771', '33333333-3333-4333-8333-333333333333',
   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '55555555-5555-4555-8555-555555555551',
   'FINALIZED'::public.attempt_status, 91, now()),
  ('77777777-7777-4777-8777-777777777772', '33333333-3333-4333-8333-333333333333',
   'ffffffff-ffff-4fff-8fff-fffffffffff6', '55555555-5555-4555-8555-555555555552',
   'FINALIZED'::public.attempt_status, 92, now()),
  ('77777777-7777-4777-8777-777777777773', '33333333-3333-4333-8333-333333333334',
   'ffffffff-ffff-4fff-8fff-fffffffffff6', '55555555-5555-4555-8555-555555555553',
   'FINALIZED'::public.attempt_status, 88, now());

-- An existing in-progress attempt specifically exercises the legacy-issuer
-- start/resume path before any runtime initialization is attempted.
INSERT INTO public.attempts (
  id, competition_id, participant_id, canonical_participant_id, status
)
VALUES (
  '77777777-7777-4777-8777-777777777775',
  '33333333-3333-4333-8333-333333333334',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '55555555-5555-4555-8555-555555555554',
  'IN_PROGRESS'::public.attempt_status
);

-- A collective attempt must link both the canonical participant and the
-- collective participant while leaving the individual Auth participant NULL.
INSERT INTO public.attempts (
  id, competition_id, collective_participant_id, canonical_participant_id,
  status, score, finalized_at
)
SELECT
  '77777777-7777-4777-8777-777777777774',
  cp.competition_id,
  cp.id,
  p.id,
  'FINALIZED'::public.attempt_status,
  87,
  now()
FROM public.collective_participants cp
JOIN public.participants p ON p.collective_participant_id = cp.id
WHERE cp.id = '66666666-6666-4666-8666-666666666682'::uuid;

-- Stage 7 payment issuer boundary fixtures. All rows are synthetic and the
-- enclosing schema regression transaction rolls them back.
INSERT INTO public.platform_settings (key, value)
VALUES ('collective_certificate_price', '{"amount":10000}'::jsonb);

INSERT INTO public.organizer_payment_methods (
  id, name, payment_type, details, is_active, sort_order
)
VALUES (
  '77777777-7777-4777-8777-777777777798',
  'Stage 7 payment issuer probe',
  'BANK_TRANSFER',
  '{}'::jsonb,
  TRUE,
  999
);

INSERT INTO public.commerce_products (
  id, code, slug, name, product_type, audiences, price, currency,
  is_active, is_featured, sort_order, metadata
)
VALUES (
  '77777777-7777-4777-8777-777777777794',
  'STAGE7-PAYMENT-ISSUER-CERTIFICATE',
  'stage7-payment-issuer-certificate',
  'Stage 7 Payment Issuer Certificate',
  'COLLECTIVE_CERTIFICATE',
  ARRAY['teacher']::text[],
  10000,
  'IDR',
  TRUE,
  FALSE,
  999,
  '{}'::jsonb
);

INSERT INTO public.collective_certificates (
  id, collective_participant_id, competition_id, status
)
VALUES (
  '88888888-8888-4888-8888-888888888894',
  '66666666-6666-4666-8666-666666666682',
  '33333333-3333-4333-8333-333333333335',
  'ELIGIBLE'
);

-- Verify the fixture's owner boundary with the privileged setup role before
-- the script switches to authenticated (which correctly cannot read this row).
DO $stage7_certificate_owner_fixture_preflight$
DECLARE
  v_certificate_id uuid;
  v_collective_participant_id uuid;
  v_manager uuid;
  v_user uuid;
BEGIN
  SELECT cert.id, cp.id, cp.managed_by_user_id, cp.user_id
    INTO v_certificate_id, v_collective_participant_id, v_manager, v_user
  FROM public.collective_certificates AS cert
  JOIN public.collective_participants AS cp
    ON cp.id=cert.collective_participant_id
  WHERE cert.id='88888888-8888-4888-8888-888888888894'::uuid;

  IF v_certificate_id IS DISTINCT FROM '88888888-8888-4888-8888-888888888894'::uuid
     OR v_collective_participant_id IS DISTINCT FROM '66666666-6666-4666-8666-666666666682'::uuid
     OR v_manager IS DISTINCT FROM 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
     OR v_user IS NOT NULL THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_OWNER_FIXTURE_INVALID:certificate=%:participant=%:manager=%:user=%',
      v_certificate_id, v_collective_participant_id, v_manager, v_user;
  END IF;
END;
$stage7_certificate_owner_fixture_preflight$;

INSERT INTO public.badges (id, code, name, slug, status, award_type)
VALUES ('88888888-8888-4888-8888-888888888881', 'stage3-private-badge',
        'Stage 3 Private Badge', 'stage3-private-badge', 'ACTIVE', 'MANUAL');

INSERT INTO public.user_badges (user_id, badge_id, award_source, reason, source_reference)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '88888888-8888-4888-8888-888888888881',
   'MANUAL', 'Legacy private badge probe', '33333333-3333-4333-8333-333333333333'),
  ('ffffffff-ffff-4fff-8fff-fffffffffff6', '88888888-8888-4888-8888-888888888881',
   'MANUAL', 'Better Auth private badge probe', '33333333-3333-4333-8333-333333333333'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-8888-4888-8888-888888888881',
   'MANUAL', 'Public badge probe', '33333333-3333-4333-8333-333333333334'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '88888888-8888-4888-8888-888888888881',
   'MANUAL', 'Hidden public badge collection probe', '33333333-3333-4333-8333-333333333335');
INSERT INTO public.user_roles (user_id, role, is_active)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'admin'::public.app_role, TRUE),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'admin'::public.app_role, TRUE),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'student'::public.app_role, TRUE),
  ('abababab-abab-4aba-8aba-abababababab', 'admin'::public.app_role, TRUE);

-- Stage 7 Tranche 10 fixtures: a student catalog product, an active
-- organizer membership/question bank, and a foreign-bank question.
INSERT INTO public.commerce_products (
  id, code, slug, name, product_type, audiences, price, currency,
  is_active, is_featured, sort_order, metadata
)
VALUES (
  '77777777-7777-4777-8777-777777777793',
  'STAGE7-ISSUER-PRODUCT',
  'stage7-issuer-product',
  'Stage 7 Issuer Boundary Product',
  'DIGITAL_ITEM',
  ARRAY['student']::text[],
  1250,
  'IDR',
  TRUE,
  FALSE,
  0,
  '{}'::jsonb
);

INSERT INTO public.organizers (
  id, name, slug, owner_user_id, status, access_code
)
VALUES
  (
    '77777777-7777-4777-8777-777777777791',
    'Stage 7 Question Organizer',
    'stage7-question-organizer',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'ACTIVE',
    'DEPRECATED'
  ),
  (
    '77777777-7777-4777-8777-777777777795',
    'Stage 7 Foreign Question Organizer',
    'stage7-foreign-question-organizer',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'ACTIVE',
    'DEPRECATED'
  );

-- The owner must establish their own owner membership under the exact
-- Better Auth identity; the governance trigger rejects an unauthenticated
-- fixture even when the inserted user_id matches organizers.owner_user_id.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  TRUE
);
INSERT INTO public.organizer_members (
  organizer_id, user_id, member_role, is_active, role, status
)
VALUES (
  '77777777-7777-4777-8777-777777777791',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'owner',
  TRUE,
  'owner',
  'ACTIVE'
);
-- The two question banks belong to different synthetic organizers.
-- Use the existing Better Auth Admin identity for this shared fixture insert;
-- the question-bank entitlement trigger correctly rejects an unrelated owner.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

INSERT INTO public.question_banks (id, organizer_id, name, status)
VALUES
  (
    '77777777-7777-4777-8777-777777777792',
    '77777777-7777-4777-8777-777777777791',
    'Stage 7 Owned Question Bank',
    'DRAFT'
  ),
  (
    '77777777-7777-4777-8777-777777777796',
    '77777777-7777-4777-8777-777777777795',
    'Stage 7 Foreign Question Bank',
    'DRAFT'
  );

-- Schema-only restores contain the plan tables but not their production
-- catalog rows. Seed a minimal FREE package/entitlement only for this
-- rollback-only test so the real organizer question-quota trigger can pass.
-- This synthetic configuration is removed by the outer transaction rollback.
INSERT INTO public.plan_catalog (
  plan_code, name, badge, description, monthly_price, yearly_price,
  monthly_discount_percent, yearly_discount_percent, currency,
  sort_order, is_active, config
)
VALUES (
  'FREE',
  'Stage 7 Disposable Fixture Plan',
  NULL,
  'Rollback-only Stage 7 entitlement fixture',
  0,
  0,
  0,
  0,
  'IDR',
  0,
  TRUE,
  '{}'::jsonb
)
ON CONFLICT (plan_code) DO NOTHING;

INSERT INTO public.plan_entitlements (
  plan_code, capability, limit_value, config
)
VALUES (
  'FREE',
  'question_limit',
  10,
  '{}'::jsonb
)
ON CONFLICT (plan_code, capability) DO NOTHING;

-- The organizer-owned finalize probe must pass the real manual_grading
-- entitlement check before it reaches the safe non-finalizable status guard.
INSERT INTO public.plan_entitlements (
  plan_code, capability, limit_value, config
)
VALUES (
  'FREE',
  'manual_grading',
  1,
  '{}'::jsonb
)
ON CONFLICT (plan_code, capability) DO NOTHING;

INSERT INTO public.organizer_plans (
  organizer_id, plan_code, starts_at, ends_at, is_active
)
VALUES (
  '77777777-7777-4777-8777-777777777791',
  'FREE',
  now() - interval '1 minute',
  now() + interval '1 day',
  TRUE
);

DO $stage7_question_entitlement_preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.plan_entitlements pe
    WHERE pe.plan_code = 'FREE'
      AND pe.capability = 'question_limit'
      AND pe.limit_value > 0
  ) THEN
    RAISE EXCEPTION 'STAGE7_QUESTION_QUOTA_FIXTURE_MISSING';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.plan_entitlements pe
    WHERE pe.plan_code = 'FREE'
      AND pe.capability = 'manual_grading'
      AND pe.limit_value > 0
  ) THEN
    RAISE EXCEPTION 'STAGE7_MANUAL_GRADING_ENTITLEMENT_FIXTURE_MISSING';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.organizer_plans op
    WHERE op.organizer_id = '77777777-7777-4777-8777-777777777791'::uuid
      AND op.plan_code = 'FREE'
      AND op.is_active = TRUE
      AND op.starts_at <= now()
      AND (op.ends_at IS NULL OR op.ends_at > now())
  ) THEN
    RAISE EXCEPTION 'STAGE7_ORGANIZER_PLAN_FIXTURE_MISSING';
  END IF;
END;
$stage7_question_entitlement_preflight$;

INSERT INTO public.questions (
  id, question_bank_id, type, prompt, points, required,
  display_order, status, config
)
VALUES (
  '77777777-7777-4777-8777-777777777797',
  '77777777-7777-4777-8777-777777777796',
  'multiple-choice',
  'Stage 7 foreign-bank question that must not be moved',
  1,
  TRUE,
  1,
  'DRAFT',
  '{}'::jsonb
);

INSERT INTO public.question_options (
  question_id, label, value, is_correct, display_order
)
VALUES (
  '77777777-7777-4777-8777-777777777797',
  'Foreign existing option',
  'foreign-existing-option',
  TRUE,
  1
);

-- Public/private question-count boundary: a private result competition has
-- published questions too, so an anonymous count must still return zero.
-- The existing disposable Admin identity bypasses the organizer quota guard.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);
INSERT INTO public.questions (
  id, question_bank_id, competition_id, type, prompt, points, required,
  display_order, status, config
)
VALUES
  (
    '77777777-7777-4777-8777-777777777798',
    '77777777-7777-4777-8777-777777777792',
    '33333333-3333-4333-8333-333333333333',
    'multiple-choice',
    'Stage 7 public competition published question-count probe',
    1, TRUE, 2, 'PUBLISHED', '{}'::jsonb
  ),
  (
    '77777777-7777-4777-8777-777777777799',
    '77777777-7777-4777-8777-777777777796',
    '33333333-3333-4333-8333-333333333335',
    'multiple-choice',
    'Stage 7 private competition published question-count probe',
    1, TRUE, 2, 'PUBLISHED', '{}'::jsonb
  );

-- Tranche 11 owner-scope fixture: bind the organizer when the competition is
-- created. The application intentionally makes organizer_id immutable after
-- insert; do not retarget an unrelated pre-existing competition.
-- The synthetic Admin JWT is active, and the outer transaction rolls back.
INSERT INTO public.competitions (
  id, slug, title, category, status, visibility,
  participant_mode, config, organizer_id
)
VALUES (
  '44444444-4444-4444-8444-444444444441',
  'stage7-organizer-scope-probe',
  'Stage 7 Organizer Scope Probe',
  'Stage 7 Test',
  'RESULT_PUBLISHED'::public.competition_status,
  'PRIVATE',
  'INDIVIDUAL',
  '{}'::jsonb,
  '77777777-7777-4777-8777-777777777791'::uuid
);

-- A distinct DRAFT competition is used only to seed the owner-only preview report.
INSERT INTO public.competitions (
  id, slug, title, category, status, visibility,
  participant_mode, config, organizer_id
)
VALUES (
  '44444444-4444-4444-8444-444444444442',
  'stage7-owner-preview-report-probe',
  'Stage 7 Owner Preview Report Probe',
  'Stage 7 Test',
  'DRAFT'::public.competition_status,
  'PRIVATE',
  'INDIVIDUAL',
  '{}'::jsonb,
  '77777777-7777-4777-8777-777777777791'::uuid
);

INSERT INTO public.participants (
  id, competition_id, user_id, participant_type, full_name
)
VALUES
  (
    '55555555-5555-4555-8555-555555555561',
    '44444444-4444-4444-8444-444444444441',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'INDIVIDUAL',
    'Stage 7 Organizer Finalized Attempt'
  ),
  (
    '55555555-5555-4555-8555-555555555562',
    '44444444-4444-4444-8444-444444444441',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'INDIVIDUAL',
    'Stage 7 Organizer Grading Limits Attempt'
  );

INSERT INTO public.attempts (
  id, competition_id, participant_id, canonical_participant_id,
  status, score, finalized_at, is_preview
)
VALUES
  (
    '77777777-7777-4777-8777-777777777781',
    '44444444-4444-4444-8444-444444444441',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    '55555555-5555-4555-8555-555555555561',
    'FINALIZED'::public.attempt_status,
    91,
    now(),
    FALSE
  ),
  (
    '77777777-7777-4777-8777-777777777782',
    '44444444-4444-4444-8444-444444444441',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '55555555-5555-4555-8555-555555555562',
    'FINALIZED'::public.attempt_status,
    92,
    now(),
    FALSE
  );

-- The completed preview intentionally contains a recognizable answer key.
-- Only preview_owner_id may retrieve this report, including its answer_key field.
INSERT INTO public.attempts (
  id, competition_id, attempt_number, status, started_at, submitted_at,
  score, is_preview, preview_owner_id
)
VALUES (
  '77777777-7777-4777-8777-777777777783',
  '44444444-4444-4444-8444-444444444442',
  1,
  'SUBMITTED'::public.attempt_status,
  now() - interval '2 minutes',
  now(),
  1,
  TRUE,
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
);

INSERT INTO public.exam_attempt_runtime (
  attempt_id, current_position, question_count, duration_seconds, phase, global_deadline
)
VALUES (
  '77777777-7777-4777-8777-777777777783',
  1, 1, 60, 'COMPLETED', now() + interval '1 minute'
);

INSERT INTO public.exam_attempt_questions (
  attempt_id, position, question_id, question_snapshot, answer_key_snapshot,
  points_snapshot, base_seconds, state, opened_at, closed_at, elapsed_seconds, transition_reason
)
VALUES (
  '77777777-7777-4777-8777-777777777783',
  1,
  '77777777-7777-4777-8777-777777777797',
  jsonb_build_object(
    'id', '77777777-7777-4777-8777-777777777797',
    'prompt', 'Stage 7 owner-only preview question',
    'type', 'multiple-choice',
    'points', 1,
    'display_order', 1,
    'options', jsonb_build_array(jsonb_build_object('id', 'preview-correct-option', 'label', 'Preview option'))
  ),
  jsonb_build_object(
    'correct_option_ids', jsonb_build_array('preview-correct-option'),
    'accepted_answers', '[]'::jsonb,
    'answer_key', 'preview-answer-key-secret'
  ),
  1, 60, 'SKIPPED', now() - interval '1 minute', now(), 0, 'SKIPPED'
);

INSERT INTO public.grading_items (
  id, attempt_id, question_id, score, feedback
)
VALUES (
  '88888888-8888-4888-8888-888888888893',
  '77777777-7777-4777-8777-777777777781',
  '77777777-7777-4777-8777-777777777797',
  0,
  'Stage 7 tranche 14 rollback-only authorization fixture'
);

-- Tranche 16 organizer registration fixture. It reuses the fresh synthetic
-- owner/competition created above and one unrelated synthetic student profile.
-- This row exists only to test review_registration authorization against a
-- private, already-published competition. It is not a normal registration
-- acceptance test, so bypass only the normal INSERT validation trigger while
-- inserting this privileged rollback fixture; keep all other table triggers,
-- constraints and the production registration trigger intact afterward.
DO $stage3_registration_fixture_trigger_preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger t
    WHERE t.tgrelid = 'public.registrations'::regclass
      AND t.tgname = 'trg_validate_registration_insert'
      AND NOT t.tgisinternal
      AND t.tgenabled <> 'D'
  ) THEN
    RAISE EXCEPTION 'STAGE3_REGISTRATION_FIXTURE_VALIDATION_TRIGGER_MISSING';
  END IF;
END;
$stage3_registration_fixture_trigger_preflight$;

ALTER TABLE public.registrations DISABLE TRIGGER trg_validate_registration_insert;
INSERT INTO public.registrations (
  id, competition_id, user_id, status, metadata
)
VALUES (
  '66666666-6666-4666-8666-666666666691',
  '44444444-4444-4444-8444-444444444441',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'PENDING'::public.registration_status,
  jsonb_build_object('fixture', 'stage7-tranche16')
);
ALTER TABLE public.registrations ENABLE TRIGGER trg_validate_registration_insert;

SELECT set_config('request.jwt.claims', '{}', TRUE);
SELECT set_config('request.jwt.claim.sub', '', TRUE);

INSERT INTO public.auth_issuer_guard_probe(id, owner_id, marker)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner-a'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'owner-b');

-- Tranche 20 public-feed and certificate visibility fixtures. Posts are
-- intentionally authorless so this check validates publication state only.
INSERT INTO public.posts (
  id, author_user_id, competition_id, title, body, status
)
VALUES
  (
    '88888888-8888-4888-8888-888888888897',
    NULL,
    NULL,
    'Stage 7 public feed boundary probe',
    'Published synthetic feed entry for anonymous read testing',
    'PUBLISHED'
  ),
  (
    '88888888-8888-4888-8888-888888888898',
    NULL,
    NULL,
    'Stage 7 draft feed boundary probe',
    'Draft synthetic feed entry must remain hidden from guests',
    'DRAFT'
  );

UPDATE public.collective_certificates
SET verification_code = 'STAGE7-TRANCHE20-ELIGIBLE-CERT'
WHERE id = '88888888-8888-4888-8888-888888888894'::uuid
  AND status = 'ELIGIBLE';

DO $stage7_tranche20_fixture_preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.posts
    WHERE id = '88888888-8888-4888-8888-888888888897'::uuid
      AND status = 'PUBLISHED'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.posts
    WHERE id = '88888888-8888-4888-8888-888888888898'::uuid
      AND status = 'DRAFT'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE20_FEED_FIXTURE_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.collective_certificates
    WHERE id = '88888888-8888-4888-8888-888888888894'::uuid
      AND status = 'ELIGIBLE'
      AND verification_code = 'STAGE7-TRANCHE20-ELIGIBLE-CERT'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE20_CERTIFICATE_FIXTURE_MISSING';
  END IF;
END;
$stage7_tranche20_fixture_preflight$;


-- Tranche 21: token-bound linear collective exam fixtures. All rows are
-- synthetic and live only inside this rollback-only disposable regression.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

-- Use the separate LIVE private collective fixture inserted at setup.
-- The T12 RESULT_PUBLISHED fixture remains unchanged for prior tests.

INSERT INTO public.questions (
  id, question_bank_id, competition_id, type, prompt, points, required,
  display_order, status, config
)
VALUES
  (
    '77777777-7777-4777-8777-777777777900',
    '77777777-7777-4777-8777-777777777796',
    '33333333-3333-4333-8333-333333333336',
    'multiple-choice',
    'Stage 7 Tranche 21 token-bound linear exam question one',
    1, TRUE, 1, 'PUBLISHED', '{}'::jsonb
  ),
  (
    '77777777-7777-4777-8777-777777777902',
    '77777777-7777-4777-8777-777777777796',
    '33333333-3333-4333-8333-333333333336',
    'multiple-choice',
    'Stage 7 Tranche 21 token-bound linear exam question two',
    1, TRUE, 2, 'PUBLISHED', '{}'::jsonb
  );

INSERT INTO public.collective_access_sessions (
  id, collective_participant_id, token_hash, expires_at, last_seen_at,
  revoked_at, session_type, competition_id
)
VALUES
  (
    '88888888-8888-4888-8888-888888888901',
    '66666666-6666-4666-8666-666666666683',
    private.hash_collective_token('stage7-tranche21-valid-linear-exam-token-20261128-a'),
    now() + interval '1 hour',
    now(),
    NULL,
    'COMPETITION',
    '33333333-3333-4333-8333-333333333336'
  ),
  (
    '88888888-8888-4888-8888-888888888902',
    '66666666-6666-4666-8666-666666666683',
    private.hash_collective_token('stage7-tranche21-expired-linear-exam-token-20261128-b'),
    now() - interval '1 minute',
    now(),
    NULL,
    'COMPETITION',
    '33333333-3333-4333-8333-333333333336'
  ),
  (
    '88888888-8888-4888-8888-888888888903',
    '66666666-6666-4666-8666-666666666683',
    private.hash_collective_token('stage7-tranche21-revoked-linear-exam-token-20261128-c'),
    now() + interval '1 hour',
    now(),
    now(),
    'COMPETITION',
    '33333333-3333-4333-8333-333333333336'
  );

-- A second participant's attempt proves that a valid token cannot cross the
-- participant/attempt binding enforced by private.assert_collective_linear_exam_access.
INSERT INTO public.attempts (
  id, competition_id, participant_id, collective_participant_id,
  canonical_participant_id, attempt_number, status, started_at, expires_at,
  score, is_preview
)
SELECT
  '77777777-7777-4777-8777-777777777901',
  cp.competition_id,
  NULL,
  cp.id,
  p.id,
  99,
  'IN_PROGRESS'::public.attempt_status,
  now(),
  now() + interval '10 minutes',
  0,
  FALSE
FROM public.collective_participants AS cp
JOIN public.participants AS p
  ON p.collective_participant_id = cp.id
 AND p.competition_id = cp.competition_id
WHERE cp.id = '66666666-6666-4666-8666-666666666681'::uuid
  AND cp.competition_id = '22222222-2222-4222-8222-222222222222'::uuid;

DO $stage7_tranche21_fixture_preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id = '33333333-3333-4333-8333-333333333336'::uuid
      AND status = 'LIVE'
      AND visibility = 'PRIVATE'
      AND participant_mode = 'COLLECTIVE_TEACHER'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.questions
    WHERE id = '77777777-7777-4777-8777-777777777900'::uuid
      AND competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND status = 'PUBLISHED'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.questions
    WHERE id = '77777777-7777-4777-8777-777777777902'::uuid
      AND competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND status = 'PUBLISHED'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.collective_access_sessions
    WHERE id = '88888888-8888-4888-8888-888888888901'::uuid
      AND collective_participant_id = '66666666-6666-4666-8666-666666666683'::uuid
      AND competition_id = '33333333-3333-4333-8333-333333333336'::uuid
      AND revoked_at IS NULL
      AND expires_at > now()
  ) OR NOT EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id = '77777777-7777-4777-8777-777777777901'::uuid
      AND collective_participant_id = '66666666-6666-4666-8666-666666666681'::uuid
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE21_LINEAR_EXAM_FIXTURE_MISSING';
  END IF;
END;
$stage7_tranche21_fixture_preflight$;

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims',
  '{"role":"anon","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  true);
SELECT set_config('request.jwt.claim.sub', '', true);

DO $profile_anon$
DECLARE
  v_count integer;
  v_detail jsonb;
  v_snapshot jsonb;
  v_status text;
  v_show_badges boolean;
  v_show_badge_collection boolean;
  v_show_social_popup boolean;
  v_show_following_popup boolean;
  v_denied boolean := false;
  v_public_row_count integer;
  v_private_row_count integer;
  v_public_school_count integer;
  v_linear_state jsonb;
  v_linear_attempt_id uuid;
  v_linear_question_id uuid;
  v_linear_second_question_id uuid;
  v_linear_token text := 'stage7-tranche21-valid-linear-exam-token-20261128-a';
BEGIN
  -- A private profile remains private even when its popup setting is enabled.
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'following');
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_PROFILE_CONNECTIONS_ALLOWED'; END IF;

  -- Public connection lists are available only for the enabled mode.
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 'following');
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_FOLLOWING_LIST_FAILED:%', v_count; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 'followers');
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_ANON_HIDDEN_FOLLOWERS_LIST_ALLOWED'; END IF;

  -- Public profile projections remain available to guests, but the badge
  -- collection flag controls whether the underlying badge rows are returned.
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_BADGE_VISIBILITY_FAILED:%', v_count;
  END IF;
  SELECT show_badges, show_badge_collection
    INTO v_show_badges, v_show_badge_collection
  FROM public.get_public_profile_badge_visibility('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_show_badges IS DISTINCT FROM true OR v_show_badge_collection IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_BADGE_VISIBILITY_VALUES_FAILED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_BADGES_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ANON_HIDDEN_PUBLIC_BADGE_COLLECTION_ALLOWED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_UI_SETTINGS_FAILED:%', v_count;
  END IF;
  SELECT show_social_popup, show_following_popup
    INTO v_show_social_popup, v_show_following_popup
  FROM public.get_public_profile_ui_settings('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_show_social_popup IS DISTINCT FROM false OR v_show_following_popup IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_UI_SETTINGS_VALUES_FAILED';
  END IF;

  -- Private profile projections stay hidden from guests even when the
  -- private owner has a stored badge and UI settings row.
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_BADGE_VISIBILITY_ALLOWED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_BADGES_ALLOWED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_UI_SETTINGS_ALLOWED';
  END IF;

  v_detail := public.get_competition_participant_detail(
    'stage3-public-result-probe',
    '55555555-5555-4555-8555-555555555551'::uuid
  );
  IF jsonb_array_length(coalesce(v_detail->'badges', '[]'::jsonb)) <> 0 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_RESULT_BADGES_ALLOWED';
  END IF;
  IF coalesce(v_detail ? 'answers', false)
     OR coalesce(v_detail ? 'answer', false)
     OR coalesce(v_detail ? 'question_snapshot', false)
     OR coalesce(v_detail ? 'answer_key', false)
     OR coalesce(v_detail ? 'answer_key_snapshot', false)
     OR coalesce(v_detail::text ILIKE '%correct_option_ids%', false)
     OR coalesce(v_detail::text ILIKE '%accepted_answers%', false) THEN
    RAISE EXCEPTION 'STAGE3_ANON_PARTICIPANT_DETAIL_QUESTION_SNAPSHOT_LEAKED:%', v_detail;
  END IF;


  -- Public home/feed projections expose only PUBLISHED posts and compose
  -- the already-reviewed public competition, leaderboard and aggregate RPCs.
  SELECT count(*) INTO v_count
  FROM public.get_public_feed(31, NULL)
  WHERE id = '88888888-8888-4888-8888-888888888897'::uuid;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_FEED_PUBLISHED_POST_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_feed(31, NULL)
  WHERE id = '88888888-8888-4888-8888-888888888898'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_FEED_DRAFT_POST_LEAK:%', v_count;
  END IF;

  v_snapshot := public.get_home_snapshot(16);
  IF v_snapshot IS NULL
     OR jsonb_typeof(v_snapshot->'competitions') IS DISTINCT FROM 'array'
     OR jsonb_typeof(v_snapshot->'leaderboard') IS DISTINCT FROM 'array'
     OR jsonb_typeof(v_snapshot->'coin_leaderboard') IS DISTINCT FROM 'array'
     OR jsonb_typeof(v_snapshot->'stats') IS DISTINCT FROM 'object'
     OR jsonb_typeof(v_snapshot->'feed') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE7_ANON_HOME_SNAPSHOT_SHAPE_FAILED:%', v_snapshot;
  END IF;
  SELECT count(*) INTO v_count
  FROM jsonb_array_elements(coalesce(v_snapshot->'feed', '[]'::jsonb)) AS feed_row
  WHERE feed_row->>'id' = '88888888-8888-4888-8888-888888888897';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_HOME_SNAPSHOT_PUBLIC_FEED_MISSING:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM jsonb_array_elements(coalesce(v_snapshot->'feed', '[]'::jsonb)) AS feed_row
  WHERE feed_row->>'id' = '88888888-8888-4888-8888-888888888898';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_HOME_SNAPSHOT_DRAFT_FEED_LEAK:%', v_count;
  END IF;

  -- A public Admin profile may expose a boolean role marker; a private Admin
  -- profile and a public non-Admin profile must not reveal active admin status.
  IF public.is_public_profile_admin('abababab-abab-4aba-8aba-abababababab'::uuid) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_ADMIN_PROFILE_FLAG_FAILED';
  END IF;
  IF public.is_public_profile_admin('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid) IS DISTINCT FROM FALSE THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_ADMIN_PROFILE_FLAG_LEAK';
  END IF;
  IF public.is_public_profile_admin('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid) IS DISTINCT FROM FALSE THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_NON_ADMIN_PROFILE_FLAG_FAILED';
  END IF;

  -- A known certificate code does not make an ELIGIBLE/DRAFT certificate
  -- public before it reaches the explicit PUBLISHED or REVOKED states.
  IF public.get_public_collective_certificate('STAGE7-TRANCHE20-ELIGIBLE-CERT') IS NOT NULL THEN
    RAISE EXCEPTION 'STAGE7_ANON_ELIGIBLE_COLLECTIVE_CERTIFICATE_LEAK';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_competition_participant_detail(
      'stage3-private-collective-probe',
      '55555555-5555-4555-8555-555555555551'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'RESULT_NOT_PUBLISHED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_PARTICIPANT_DETAIL_ALLOWED';
  END IF;

  -- Token-bound collective linear exam RPCs require an active, unrevoked,
  -- unexpired COMPETITION session whose participant owns the requested attempt.
  v_denied := false;
  BEGIN
    PERFORM public.start_collective_linear_exam_attempt(
      '33333333-3333-4333-8333-333333333336'::uuid,
      'stage7-tranche21-unknown-linear-exam-token'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_START_INVALID_TOKEN_ALLOWED';
  END IF;

  -- A valid token is bound to one collective participant and therefore one
  -- competition; it cannot be replayed against a different competition UUID.
  v_denied := false;
  BEGIN
    PERFORM public.start_collective_linear_exam_attempt(
      '22222222-2222-4222-8222-222222222222'::uuid,
      v_linear_token
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'PARTICIPANT_NOT_REGISTERED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_CROSS_COMPETITION_START_ALLOWED';
  END IF;

  v_linear_state := public.start_collective_linear_exam_attempt(
    '33333333-3333-4333-8333-333333333336'::uuid,
    v_linear_token
  );
  v_linear_attempt_id := (v_linear_state->>'attempt_id')::uuid;
  IF v_linear_attempt_id IS NULL
     OR v_linear_state->>'phase' IS DISTINCT FROM 'ACTIVE'
     OR v_linear_state->>'position' IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_VALID_START_FAILED:%', v_linear_state;
  END IF;

  v_linear_state := public.get_collective_linear_exam_state(
    v_linear_attempt_id,
    v_linear_token
  );
  IF v_linear_state->>'attempt_id' IS DISTINCT FROM v_linear_attempt_id::text
     OR v_linear_state->>'phase' IS DISTINCT FROM 'ACTIVE'
     OR v_linear_state ? 'answer_key'
     OR coalesce(v_linear_state::text ILIKE '%correct_option_ids%', false)
     OR coalesce(v_linear_state::text ILIKE '%accepted_answers%', false) THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_VALID_STATE_FAILED:%', v_linear_state;
  END IF;
  v_linear_question_id := (v_linear_state->'question'->>'id')::uuid;
  IF v_linear_question_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777900'::uuid THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_CURRENT_QUESTION_MISMATCH:%', v_linear_state;
  END IF;

  -- Wrong, expired, and revoked tokens all fail before a state read.
  v_denied := false;
  BEGIN
    PERFORM public.get_collective_linear_exam_state(
      v_linear_attempt_id,
      'stage7-tranche21-unknown-linear-exam-token'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_STATE_INVALID_TOKEN_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_collective_linear_exam_state(
      v_linear_attempt_id,
      'stage7-tranche21-expired-linear-exam-token-20261128-b'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_EXPIRED_TOKEN_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_collective_linear_exam_state(
      v_linear_attempt_id,
      'stage7-tranche21-revoked-linear-exam-token-20261128-c'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_REVOKED_TOKEN_ALLOWED'; END IF;

  -- A valid participant token cannot read another participant's attempt UUID.
  v_denied := false;
  BEGIN
    PERFORM public.get_collective_linear_exam_state(
      '77777777-7777-4777-8777-777777777901'::uuid,
      v_linear_token
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_ATTEMPT_IDOR_ALLOWED'; END IF;

  -- All draft/answer/skip mutations apply the same token + attempt guard.
  v_denied := false;
  BEGIN
    PERFORM public.save_collective_linear_exam_draft(
      v_linear_attempt_id,
      'stage7-tranche21-unknown-linear-exam-token',
      v_linear_question_id,
      '{"value":"invalid-token-must-not-save"}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_DRAFT_INVALID_TOKEN_ALLOWED'; END IF;

  v_linear_state := public.save_collective_linear_exam_draft(
    v_linear_attempt_id,
    v_linear_token,
    v_linear_question_id,
    '{"value":"stage7-tranche21-draft-saved"}'::jsonb
  );
  IF v_linear_state->'answer'->>'value' IS DISTINCT FROM 'stage7-tranche21-draft-saved' THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_VALID_DRAFT_FAILED:%', v_linear_state;
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.answer_collective_linear_exam_question(
      v_linear_attempt_id,
      'stage7-tranche21-unknown-linear-exam-token',
      v_linear_question_id,
      '{"value":"invalid-token-must-not-answer"}'::jsonb,
      FALSE
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_ANSWER_INVALID_TOKEN_ALLOWED'; END IF;

  v_linear_state := public.answer_collective_linear_exam_question(
    v_linear_attempt_id,
    v_linear_token,
    v_linear_question_id,
    '{"value":"stage7-tranche21-answer-saved"}'::jsonb,
    FALSE
  );
  IF v_linear_state->>'phase' IS DISTINCT FROM 'ACTIVE'
     OR v_linear_state->>'position' IS DISTINCT FROM '2' THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_VALID_ANSWER_FAILED:%', v_linear_state;
  END IF;
  v_linear_second_question_id := (v_linear_state->'question'->>'id')::uuid;
  IF v_linear_second_question_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777902'::uuid THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_SECOND_QUESTION_MISMATCH:%', v_linear_state;
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.skip_collective_linear_exam_question(
      v_linear_attempt_id,
      'stage7-tranche21-unknown-linear-exam-token'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COLLECTIVE_SESSION_INVALID' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_SKIP_INVALID_TOKEN_ALLOWED'; END IF;

  v_linear_state := public.skip_collective_linear_exam_question(
    v_linear_attempt_id,
    v_linear_token
  );
  IF v_linear_state->>'phase' IS DISTINCT FROM 'COMPLETED'
     OR v_linear_state->>'attempt_id' IS DISTINCT FROM v_linear_attempt_id::text THEN
    RAISE EXCEPTION 'STAGE7_ANON_LINEAR_EXAM_VALID_SKIP_FAILED:%', v_linear_state;
  END IF;

  -- Public results are available only after publication on a PUBLIC competition.
  v_detail := public.get_public_competition_results('stage3-public-result-probe', 100, 0);
  IF v_detail->'competition'->>'slug' IS DISTINCT FROM 'stage3-public-result-probe'
     OR coalesce((v_detail->>'result_count')::integer, 0) < 1
     OR jsonb_array_length(coalesce(v_detail->'results', '[]'::jsonb)) < 1 THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_RESULTS_READ_FAILED:%', v_detail;
  END IF;
  IF (v_detail->'results'->0) ? 'answers'
     OR (v_detail->'results'->0) ? 'answer_key'
     OR (v_detail->'results'->0) ? 'question_snapshot'
     OR (v_detail->'results'->0) ? 'answer_key_snapshot'
     OR (v_detail->'results'->0) ? 'social_proof_url'
     OR (v_detail->'results'->0) ? 'registration_metadata'
     OR coalesce((v_detail->'results'->0)::text ILIKE '%correct_option_ids%', false)
     OR coalesce((v_detail->'results'->0)::text ILIKE '%accepted_answers%', false) THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_RESULTS_PRIVATE_FIELDS_LEAKED:%', v_detail;
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_public_competition_results('stage3-unpublished-result-probe', 100, 0);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_RESULTS_NOT_FOUND' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_ANON_UNPUBLISHED_COMPETITION_RESULTS_ALLOWED';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_public_competition_results('stage7-tranche12-collective-result-probe', 100, 0);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_RESULTS_NOT_FOUND' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_COMPETITION_RESULTS_ALLOWED';
  END IF;

  -- Public competition metadata endpoints remain public-read, but private
  -- competition identifiers and their published-question counts stay hidden.
  SELECT count(*) INTO v_count
  FROM public.get_public_competitions(20) AS public_competition
  WHERE public_competition.id = '33333333-3333-4333-8333-333333333333'::uuid;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_COMPETITIONS_READ_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_competitions(20) AS public_competition
  WHERE public_competition.id = '33333333-3333-4333-8333-333333333335'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_COMPETITIONS_LEAK:%', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.get_public_competition_detail_summary(
    '33333333-3333-4333-8333-333333333333'::uuid
  );
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_COMPETITION_DETAIL_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_competition_detail_summary(
    '33333333-3333-4333-8333-333333333335'::uuid
  );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_COMPETITION_DETAIL_LEAK:%', v_count;
  END IF;

  v_detail := public.get_public_competition_participants(
    'stage3-public-result-probe', 100, 0
  );
  IF v_detail IS NULL OR jsonb_typeof(v_detail->'participants') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_COMPETITION_PARTICIPANTS_FAILED:%', v_detail;
  END IF;
  v_denied := false;
  BEGIN
    PERFORM public.get_public_competition_participants(
      'stage7-tranche12-collective-result-probe', 100, 0
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_COMPETITION_PARTICIPANTS_ALLOWED';
  END IF;

  IF public.get_public_competition_question_count(
       '33333333-3333-4333-8333-333333333333'::uuid
     ) <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_COMPETITION_QUESTION_COUNT_FAILED:%',
      public.get_public_competition_question_count('33333333-3333-4333-8333-333333333333'::uuid);
  END IF;
  IF public.get_public_competition_question_count(
       '33333333-3333-4333-8333-333333333335'::uuid
     ) <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_COMPETITION_QUESTION_COUNT_LEAK:%',
      public.get_public_competition_question_count('33333333-3333-4333-8333-333333333335'::uuid);
  END IF;

  -- The explicitly public leaderboard/statistics RPCs may be called by
  -- guests, but must not expose private profiles or active Admin identities.
  SELECT count(*) INTO v_count FROM public.get_platform_stats();
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PLATFORM_STATS_ROW_FAILED:%', v_count;
  END IF;

  SELECT count(*) INTO v_public_row_count
  FROM public.get_public_leaderboard(1000)
  WHERE user_id IN (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  );
  IF v_public_row_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_XP_LEADERBOARD_FAILED:%', v_public_row_count;
  END IF;
  SELECT count(*) INTO v_private_row_count
  FROM public.get_public_leaderboard(1000)
  WHERE user_id IN (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
    'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
  );
  IF v_private_row_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_XP_LEADERBOARD_LEAK:%', v_private_row_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_leaderboard(1000)
  WHERE user_id = 'abababab-abab-4aba-8aba-abababababab'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_ADMIN_XP_LEADERBOARD_LEAK:%', v_count;
  END IF;

  SELECT count(*) INTO v_public_row_count
  FROM public.get_public_coin_leaderboard(1000)
  WHERE user_id IN (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  );
  IF v_public_row_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_COIN_LEADERBOARD_FAILED:%', v_public_row_count;
  END IF;
  SELECT count(*) INTO v_private_row_count
  FROM public.get_public_coin_leaderboard(1000)
  WHERE user_id IN (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
    'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
  );
  IF v_private_row_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_COIN_LEADERBOARD_LEAK:%', v_private_row_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_coin_leaderboard(1000)
  WHERE user_id = 'abababab-abab-4aba-8aba-abababababab'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_ADMIN_COIN_LEADERBOARD_LEAK:%', v_count;
  END IF;

  SELECT count(*) INTO v_public_row_count
  FROM public.get_public_leaderboard_enriched('all', 1000)
  WHERE user_id IN (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  );
  IF v_public_row_count <> 2 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_ENRICHED_LEADERBOARD_FAILED:%', v_public_row_count;
  END IF;
  SELECT count(*) INTO v_private_row_count
  FROM public.get_public_leaderboard_enriched('all', 1000)
  WHERE user_id IN (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
    'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
  );
  IF v_private_row_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PRIVATE_ENRICHED_LEADERBOARD_LEAK:%', v_private_row_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_leaderboard_enriched('all', 1000)
  WHERE user_id = 'abababab-abab-4aba-8aba-abababababab'::uuid;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_ADMIN_ENRICHED_LEADERBOARD_LEAK:%', v_count;
  END IF;

  SELECT count(*) INTO v_public_school_count
  FROM public.get_public_school_leaderboard('all', 1000) s
  WHERE s.school_name = 'STAGE7 PUBLIC SYNTHETIC SCHOOL'
    AND s.student_count = 2
    AND (
      SELECT count(*)
      FROM jsonb_array_elements(s.top_students) AS student
      WHERE student->>'user_id' IN (
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      )
    ) = 2
    AND (
      SELECT count(*)
      FROM jsonb_array_elements(s.top_students) AS student
      WHERE student->>'user_id' IN (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        'ffffffff-ffff-4fff-8fff-fffffffffff6'
      )
    ) = 0
    AND (
      SELECT count(*)
      FROM jsonb_array_elements(s.top_students) AS student
      WHERE student->>'user_id' = 'abababab-abab-4aba-8aba-abababababab'
    ) = 0;
  IF v_public_school_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_ANON_PUBLIC_SCHOOL_LEADERBOARD_FAILED:%', v_public_school_count;
  END IF;

  -- The social summary deliberately has no anon/PUBLIC EXECUTE grant.
  IF has_function_privilege('anon', 'public.get_public_profile_social(uuid)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_SOCIAL_SUMMARY_GRANT_REMAINS';
  END IF;
  BEGIN
    PERFORM * FROM public.get_public_profile_social('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_ANON_SOCIAL_SUMMARY_ALLOWED'; END IF;

  -- Anonymous pages may sync only public competitions whose schedule has
  -- crossed a registration boundary; private IDs do not reveal status.
  v_status := public.sync_competition_registration_status('11111111-1111-4111-8111-111111111111'::uuid);
  IF v_status IS DISTINCT FROM 'REGISTRATION_OPEN' THEN
    RAISE EXCEPTION 'STAGE3_ANON_PUBLIC_COMPETITION_STATUS_SYNC_FAILED:%', v_status;
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.sync_competition_registration_status('22222222-2222-4222-8222-222222222222'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_ANON_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED'; END IF;

  -- Verified referral details are private to a Better Auth referrer.
  IF has_function_privilege('anon', 'public.get_my_verified_referrals()'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_GET_MY_VERIFIED_REFERRALS_EXECUTE_REMAINS';
  END IF;
  v_denied := false;
  BEGIN
    PERFORM * FROM public.get_my_verified_referrals();
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_ANON_GET_MY_VERIFIED_REFERRALS_ALLOWED';
  END IF;

  -- Login/Admin-only RPCs must not be directly executable as anon.
  IF has_function_privilege('anon', 'public.admin_diagnose_organizer_voucher_delete(uuid)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_ADMIN_DIAGNOSE_EXECUTE_REMAINS';
  END IF;
  IF has_function_privilege('anon', 'public.admin_evaluate_badges()'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_ADMIN_EVALUATE_BADGES_EXECUTE_REMAINS';
  END IF;
  IF has_function_privilege('anon', 'public.admin_update_system_error_status(uuid,text,text)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_ADMIN_UPDATE_SYSTEM_ERROR_EXECUTE_REMAINS';
  END IF;
  IF has_function_privilege('anon', 'public.reopen_system_error_incident(uuid,text)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_REOPEN_SYSTEM_ERROR_EXECUTE_REMAINS';
  END IF;
  IF has_function_privilege('anon', 'public.get_follow_status(uuid,uuid)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_GET_FOLLOW_STATUS_EXECUTE_REMAINS';
  END IF;
  IF has_function_privilege('anon', 'public.get_collective_registration_options(uuid)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE3_ANON_COLLECTIVE_OPTIONS_EXECUTE_REMAINS';
  END IF;
END;
$profile_anon$;

RESET ROLE;
DO $stage7_tranche44_health_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.global_settings
    WHERE key IN (
      '__rpc_health:stage7_tranche44_admin_probe',
      '__rpc_health:stage7_tranche44_admin_failure',
      '__rpc_health:stage7_tranche44_student_claim',
      '__rpc_health:stage7_tranche44_student_mark',
      '__rpc_health:stage7_tranche44_student_failure'
    )
  ) OR EXISTS (
    SELECT 1 FROM public.system_error_events
    WHERE fingerprint IN ('stage7-tranche44-shared-fingerprint')
       OR error_message LIKE 'Stage 7 Tranche 44 rate-limit fixture%'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_HEALTH_FIXTURE_COLLISION';
  END IF;
END;
$stage7_tranche44_health_fixture_preflight$;

INSERT INTO public.global_settings(key, value)
VALUES
  ('__rpc_health:stage7_tranche44_admin_probe',
   jsonb_build_object('status','BLOCKED','backend_version',-1,'error_code','57P01','error_message','admin recovery fixture')),
  ('__rpc_health:stage7_tranche44_student_claim',
   jsonb_build_object('status','BLOCKED','backend_version',-1,'error_code','57P01','error_message','student claim fixture')),
  ('__rpc_health:stage7_tranche44_student_mark',
   jsonb_build_object('status','PROBING','backend_version',1,'error_code','57P01','error_message','student mark fixture')),
  ('__rpc_health:stage7_tranche44_student_failure',
   jsonb_build_object('status','OPEN','backend_version',1));

-- Privileged read-only inspectors let this rollback-only regression verify
-- protected global state without granting authenticated users table SELECT.
CREATE FUNCTION pg_temp.stage7_tranche44_read_health_state(p_key text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT gs.value FROM public.global_settings AS gs WHERE gs.key = p_key
$function$;
GRANT EXECUTE ON FUNCTION pg_temp.stage7_tranche44_read_health_state(text) TO authenticated;

CREATE FUNCTION pg_temp.stage7_tranche44_read_error_event(p_id uuid)
RETURNS TABLE(user_id uuid,severity text,occurrence_count integer,fingerprint text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT e.user_id,e.severity::text,e.occurrence_count::integer,e.fingerprint
  FROM public.system_error_events AS e
  WHERE e.id = p_id
$function$;
GRANT EXECUTE ON FUNCTION pg_temp.stage7_tranche44_read_error_event(uuid) TO authenticated;

CREATE FUNCTION pg_temp.stage7_tranche44_count_user_error_events(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT count(*)::integer
  FROM public.system_error_events AS e
  WHERE e.user_id = p_user_id
    AND e.first_seen_at >= now() - interval '10 minutes'
$function$;
GRANT EXECUTE ON FUNCTION pg_temp.stage7_tranche44_count_user_error_events(uuid) TO authenticated;

DO $stage3_exam_start_active_attempt_fixture_preflight$
BEGIN
  -- Check the active attempt while this rollback-only regression is still
  -- running with the privileged session role. The later legacy JWT must not
  -- be able to read this fixture through the restrictive issuer RLS policy.
  IF NOT EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id = '77777777-7777-4777-8777-777777777775'::uuid
      AND competition_id = '33333333-3333-4333-8333-333333333334'::uuid
      AND participant_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
      AND status = 'IN_PROGRESS'::public.attempt_status
  ) THEN
    RAISE EXCEPTION 'STAGE3_EXAM_START_ACTIVE_ATTEMPT_FIXTURE_MISSING';
  END IF;
END;
$stage3_exam_start_active_attempt_fixture_preflight$;

SET LOCAL ROLE authenticated;

-- Supabase Auth is not a trusted application login after this cutover.
-- A Supabase Auth issuer is no longer trusted, even for a fresh UUID that has an active role.
SELECT set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  true);
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
DO $all_user_rpc_legacy_issuer$
DECLARE
  v_signature text;
  v_error text;
  v_rpc_source text;
  v_count integer := 0;
BEGIN
  -- This subject owns the active synthetic attempt verified by the privileged
  -- fixture preflight above. The legacy issuer must be rejected before the
  -- start/resume RPC can read or initialize that row.
  v_error := NULL;
  BEGIN
    PERFORM public.start_linear_exam_attempt(
      '33333333-3333-4333-8333-333333333334'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_START_LINEAR_EXAM_ACTIVE_ATTEMPT_NOT_DENIED:%',
      coalesce(v_error, '<no error>');
  END IF;

  FOREACH v_signature IN ARRAY ARRAY[
    'public.answer_linear_exam_question(uuid,uuid,jsonb,boolean)',
    'public.archive_my_order_history(uuid)',
    'public.bulk_import_roster_students(uuid,jsonb)',
    'public.cancel_my_pending_order(uuid)',
    'public.choose_linear_exam_timeout(uuid,text)',
    'public.claim_and_complete_daily_task(uuid)',
    'public.claim_collective_participant(text,text)',
    'public.claim_daily_checkin(date,integer)',
    'public.claim_daily_task(uuid)',
    'public.claim_organizer_voucher(uuid)',
    'public.claim_rpc_recovery(text)',
    'public.complete_daily_task(uuid)',
    'public.create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)',
    'public.create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)',
    'public.create_follow_request(uuid)',
    'public.create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])',
    'public.create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])',
    'public.create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])',
    'public.ensure_referral_code()',
    'public.get_collective_registration(uuid)',
    'public.get_collective_registration_options(uuid)',
    'public.get_daily_checkin_streak_rewards(date)',
    'public.get_follow_status(uuid,uuid)',
    'public.get_linear_exam_state(uuid)',
    'public.get_my_canonical_competition_result(uuid)',
    'public.get_my_canonical_participant(uuid)',
    'public.get_my_learning_insights()',
    'public.get_my_referral_tier_awards()',
    'public.get_my_referrals()',
    'public.get_my_referrals_v2()',
    'public.get_my_verified_referrals()',
    'public.get_organizer_exam_preview_report(uuid)',
    'public.get_organizer_payment_config()',
    'public.get_public_profile_social(uuid)',
    'public.get_referral_program_settings()',
    'public.get_referral_program_settings_v2()',
    'public.join_organizer(text,text)',
    'public.list_claimable_organizer_vouchers()',
    'public.list_my_canonical_certificates()',
    'public.list_my_claimed_collective_history()',
    'public.list_my_competition_dashboard()',
    'public.list_my_participant_core()',
    'public.list_my_shop_vouchers()',
    'public.list_shop_checkout_vouchers(uuid,integer,numeric,numeric)',
    'public.list_teacher_collective_participants(uuid)',
    'public.mark_my_shop_vouchers_seen()',
    'public.mark_rpc_healthy(text)',
    'public.provision_collective_registration(uuid)',
    'public.regenerate_collective_participant_password(uuid)',
    'public.register_for_competition(uuid,text,uuid,text,boolean,text,text,text)',
    'public.register_for_competition_with_integrity(uuid,text,uuid,text,boolean,text,text,text,boolean)',
    'public.register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)',
    'public.remove_follow(uuid)',
    'public.report_competition_comment(uuid,text)',
    'public.report_rpc_failure(text,text,text)',
    'public.report_system_error(text,text,text,text,jsonb,text,text)',
    'public.resolve_linear_exam_timeout(uuid)',
    'public.respond_follow_request(uuid,boolean)',
    'public.save_linear_exam_draft(uuid,uuid,jsonb)',
    'public.save_my_commerce_product_review(uuid,smallint,text)',
    'public.set_collective_participant_password(uuid,text)',
    'public.skip_linear_exam_question(uuid)',
    'public.start_linear_exam_attempt(uuid)',
    'public.sync_collective_registration_order_payment(uuid)',
    'public.validate_organizer_voucher(text)',
    'public.validate_organizer_voucher(text,text,text)',
    'public.create_collective_certificate_order(uuid)',
    'public.create_product_order(uuid,integer)'
  ] LOOP
    -- The one-argument overload is shadowed by the three-argument overload's
    -- DEFAULT parameters for a positional one-argument call. Resolve its exact
    -- pg_proc identity and verify its issuer guard statically; the three-argument
    -- overload remains covered by the runtime call immediately after this case.
    IF v_signature = 'public.validate_organizer_voucher(text)' THEN
      SELECT p.prosrc
        INTO v_rpc_source
      FROM pg_catalog.pg_proc p
      WHERE p.oid = pg_catalog.to_regprocedure(v_signature);

      IF v_rpc_source IS NULL
         OR pg_catalog.strpos(v_rpc_source, 'private.current_user_is_better_auth()') = 0 THEN
        RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_MISSING:%', v_signature;
      END IF;

      v_count := v_count + 1;
      CONTINUE;
    END IF;

    v_error := pg_temp.stage3_user_rpc_call_error(v_signature);
    IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_NOT_DENIED:%:%', v_signature, coalesce(v_error, '<no error>');
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count <> 68 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_TEST_COUNT_MISMATCH:%', v_count;
  END IF;
END;
$all_user_rpc_legacy_issuer$;

DO $legacy_issuer$
DECLARE
  v_count integer;
  v_detail jsonb;
  v_status text;
  v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_count FROM public.auth_issuer_guard_probe;
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_LEGACY_ISSUER_READ_ALLOWED'; END IF;

  v_detail := public.get_competition_participant_detail(
    'stage3-public-result-probe',
    '55555555-5555-4555-8555-555555555551'::uuid
  );
  IF jsonb_array_length(coalesce(v_detail->'badges', '[]'::jsonb)) <> 0 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_PRIVATE_RESULT_BADGES_ALLOWED';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.sync_competition_registration_status('22222222-2222-4222-8222-222222222222'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED'; END IF;
  -- The private schema intentionally has no USAGE for API roles.
  -- Verify that boundary; exercise its SECURITY DEFINER helpers through
  -- public entrypoints below instead of invoking private functions directly.
  IF has_schema_privilege(current_user, 'private', 'USAGE') THEN
    RAISE EXCEPTION 'STAGE3_PRIVATE_SCHEMA_USAGE_UNEXPECTED';
  END IF;
  IF public.is_active_admin('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid) THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ISSUER_IS_ACTIVE_ADMIN_ALLOWED';
  END IF;
  IF public.can_change_display_name('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid) THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_CAN_CHANGE_DISPLAY_NAME_ALLOWED';
  END IF;

  -- Matching a private profile UUID does not make a legacy Supabase Auth
  -- session its Better Auth owner.
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'following');
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_LEGACY_PRIVATE_PROFILE_OWNER_BYPASS'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.get_public_profile_social('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_SOCIAL_SUMMARY_ALLOWED'; END IF;

  -- An old Supabase Auth subject must be rejected before a SECURITY DEFINER
  -- An untrusted issuer cannot inspect an attempt owned by the same UUID.
  v_denied := false;
  BEGIN
    PERFORM public.get_linear_exam_state('ffffffff-ffff-4fff-8fff-fffffffffff4'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_INDIVIDUAL_EXAM_RPC_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_collective_registration_options('ffffffff-ffff-4fff-8fff-fffffffffff5'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_COLLECTIVE_OPTIONS_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_set_collective_certificate_price(12);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ISSUER_DIRECT_ADMIN_RPC_ALLOWED';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.get_follow_status(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_GET_FOLLOW_STATUS_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_diagnose_organizer_voucher_delete(
      'ffffffff-ffff-4fff-8fff-fffffffffff1'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_DIAGNOSE_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_evaluate_badges();
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_EVALUATE_BADGES_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_update_system_error_status(
      'ffffffff-ffff-4fff-8fff-fffffffffff2'::uuid,
      'resolved',
      'stage3 negative issuer test'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_UPDATE_SYSTEM_ERROR_ALLOWED'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.reopen_system_error_incident(
      'ffffffff-ffff-4fff-8fff-fffffffffff3'::uuid,
      'stage3 negative issuer test'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_REOPEN_SYSTEM_ERROR_ALLOWED'; END IF;

  BEGIN
    INSERT INTO public.auth_issuer_guard_probe(id, owner_id, marker)
    VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'legacy-insert');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ISSUER_INSERT_ALLOWED'; END IF;
END;
$legacy_issuer$;

-- User-scoped SECURITY DEFINER RPCs must reject a legacy Supabase Auth
-- subject before reading or changing the subject's application records.
DO $legacy_user_rpc_issuer_gate$
DECLARE
  v_denied boolean;
  v_count integer;
BEGIN
  -- A legacy Supabase Auth issuer cannot use a real active student role
  -- to probe or purchase this active student-audience catalog product.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',TRUE);
  v_denied := false;
  BEGIN
    PERFORM public.create_product_order(
      '77777777-7777-4777-8777-777777777793'::uuid, 1
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:create_product_order';
  END IF;

  -- A legacy issuer also cannot use an existing active organizer-membership
  -- row to read or mutate a question bank.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);
  v_denied := false;
  BEGIN
    PERFORM public.save_question_with_options(
      NULL::uuid,
      '77777777-7777-4777-8777-777777777792'::uuid,
      'multiple-choice',
      'Legacy issuer must not add this question',
      1,
      TRUE,
      1,
      'DRAFT',
      '{}'::jsonb,
      '[]'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:save_question_with_options';
  END IF;

  -- Restore the existing legacy Admin fixture for the earlier Admin probes.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

  v_denied := false;
  BEGIN
    PERFORM public.archive_my_order_history('99999999-9999-4999-8999-999999999991'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:archive_my_order_history';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.bulk_import_roster_students('99999999-9999-4999-8999-999999999992'::uuid, '[]'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:bulk_import_roster_students';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.cancel_my_pending_order('99999999-9999-4999-8999-999999999993'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:cancel_my_pending_order';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.claim_and_complete_daily_task('99999999-9999-4999-8999-999999999994'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:claim_and_complete_daily_task';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.claim_daily_checkin((pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date, NULL::integer);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:claim_daily_checkin';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.claim_daily_task('99999999-9999-4999-8999-999999999995'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:claim_daily_task';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.claim_organizer_voucher('99999999-9999-4999-8999-999999999996'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:claim_organizer_voucher';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.claim_rpc_recovery('stage3_user_rpc_issuer_probe');
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:claim_rpc_recovery';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.complete_daily_task('99999999-9999-4999-8999-999999999997'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:complete_daily_task';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.create_ad_banner_payment_order('99999999-9999-4999-8999-999999999998'::uuid, '99999999-9999-4999-8999-999999999999'::uuid, NULL::text, NULL::text, NULL::integer, NULL::integer, NULL::text, NULL::text, 0);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ISSUER_GUARD_FAILED:create_ad_banner_payment_order';
  END IF;


  -- A Supabase Auth issuer must not inherit private-profile
  -- moderation exceptions after the Better Auth issuer boundary is installed.
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_PRIVATE_BADGE_VISIBILITY_ALLOWED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_PRIVATE_BADGES_ALLOWED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_PRIVATE_UI_SETTINGS_ALLOWED';
  END IF;

  -- Stage 7 Admin/organizer tranche: the same UUID has an active Admin role,
  -- but the legacy Supabase Auth issuer must not authorize any of these RPCs.
  v_denied := false;
  BEGIN
    PERFORM public.admin_adjust_user_currency(
      '99999999-9999-4999-8999-999999999981'::uuid, 'xp', 1, 'Stage 3 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Unauthorized: only admins can adjust currency.' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_adjust_user_currency'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_bulk_adjust_currency(
      ARRAY['99999999-9999-4999-8999-999999999982'::uuid], 'xp', 1, 'Stage 3 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Unauthorized: only admins can bulk adjust currency.' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_bulk_adjust_currency'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_assign_organizer_plan(
      '99999999-9999-4999-8999-999999999983'::uuid,
      'STAGE3_AUDIT_NO_SUCH_PLAN_20261123',
      now(),
      NULL
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_assign_organizer_plan'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_change_username(
      NULL::uuid, 'stage3-issuer-probe', 'Stage 3 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_change_username'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_create_organizer(
      NULL::uuid, 'Stage 3 issuer probe', 'stage3-issuer-probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_create_organizer'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_create_organizer_payment_method(
      NULL::text, 'TEST', '{}'::jsonb, 0, NULL::text, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_create_organizer_payment_method'; END IF;


  -- Tranche 03: privileged mutation RPCs must deny the same active Admin UUID
  -- when the token issuer is still Supabase Auth.
  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_competition(
      '99999999-9999-4999-8999-999999999971'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_competition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_force_delete_competition(
      '99999999-9999-4999-8999-999999999972'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_force_delete_competition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_force_complete_pending_order(
      '99999999-9999-4999-8999-999999999973'::uuid, 'Stage 7 audit probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_force_complete_pending_order'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_review_manual_order(
      '99999999-9999-4999-8999-999999999974'::uuid, 'REJECT', 'Stage 7 audit probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_review_manual_order'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_set_user_role(
      '99999999-9999-4999-8999-999999999975'::uuid,
      'teacher'::public.app_role, true, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_set_user_role'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_set_user_status(
      '99999999-9999-4999-8999-999999999976'::uuid,
      'ACTIVE'::public.user_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_set_user_status'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_issue_shop_voucher(
      '99999999-9999-4999-8999-999999999977'::uuid, 'stage7-no-such-user'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_issue_shop_voucher'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_shop_voucher_definition('{"name":""}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_shop_voucher_definition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_set_comment_moderation(
      NULL::uuid, 'INVALID_STAGE7_STATE', 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_set_comment_moderation'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_update_referral_program_settings(
      NULL::boolean, 100, NULL::integer, NULL::text, NULL::text,
      NULL::timestamptz, NULL::timestamptz
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_update_referral_program_settings'; END IF;


  -- Tranche 04: certificate/award RPCs must reject a legacy issuer before
  -- reading the protected attempt, competition, award or certificate rows.
  v_denied := false;
  BEGIN
    PERFORM public.auto_grade_essay_item(
      '99999999-9999-4999-8999-999999999961'::uuid,
      '99999999-9999-4999-8999-999999999962'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ALLOWED:auto_grade_essay_item'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.generate_awards_for_competition(
      '99999999-9999-4999-8999-999999999963'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ALLOWED:generate_awards_for_competition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.issue_certificate_for_award(
      '99999999-9999-4999-8999-999999999964'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_USER_RPC_ALLOWED:issue_certificate_for_award'; END IF;

  -- Direct Admin certificate/order functions must also deny the matching
  -- active role when presented with the old Supabase Auth issuer.
  v_denied := false;
  BEGIN
    PERFORM public.admin_set_certificate_status(
      '99999999-9999-4999-8999-999999999965'::uuid,
      'PUBLISHED'::public.certificate_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_set_certificate_status'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_transition_certificate(
      '99999999-9999-4999-8999-999999999966'::uuid,
      'PUBLISHED'::public.certificate_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_transition_certificate'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_transition_order(
      '99999999-9999-4999-8999-999999999967'::uuid,
      'COMPLETED'::public.order_status, 'Stage 7 issuer probe', NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_transition_order'; END IF;


  -- Tranche 05: remaining Admin delete/read RPCs must reject the legacy
  -- Supabase Auth issuer before any row read, delete or diagnostic projection.
  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_organizer_payment_method(
      '99999999-9999-4999-8999-999999999951'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_organizer_payment_method'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_post(
      '99999999-9999-4999-8999-999999999952'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_post'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_product(
      '99999999-9999-4999-8999-999999999953'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_product'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_shop_promo_banner(
      '99999999-9999-4999-8999-999999999954'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_shop_promo_banner'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_get_attempt_investigation(
      '99999999-9999-4999-8999-999999999955'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_get_attempt_investigation'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_get_competition_delete_blockers(
      '99999999-9999-4999-8999-999999999956'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_get_competition_delete_blockers'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_get_monitoring_dashboard(
      NULL::uuid, NULL::text, NULL::text, 25, 0
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_get_monitoring_dashboard'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_list_issued_shop_vouchers();
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_list_issued_shop_vouchers'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_list_shop_promo_banners();
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_list_shop_promo_banners'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_list_shop_voucher_definitions();
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_list_shop_voucher_definitions'; END IF;


  -- Tranche 06: privileged voucher/plan/referral/content RPCs must deny
  -- the same active Admin UUID under the legacy Supabase Auth issuer.
  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_organizer_voucher(
      '99999999-9999-4999-8999-999999999941'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_ONLY' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_delete_organizer_voucher'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_generate_organizer_vouchers(1, 0);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_generate_organizer_vouchers'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_save_organizer_payment_fields('{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_organizer_payment_fields'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_plan_bundle(
      'INVALID_STAGE7_PLAN', NULL::text, NULL::text, NULL::text,
      NULL::numeric, NULL::numeric, NULL::boolean, '[]'::jsonb,
      NULL::numeric, NULL::numeric
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_plan_bundle'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_upsert_organizer_voucher(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::numeric,
      NULL::text, NULL::integer, NULL::text[], NULL::text[], NULL::integer,
      NULL::timestamptz, NULL::timestamptz, NULL::boolean
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_ONLY' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_upsert_organizer_voucher'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_update_referral_program_settings_v2(
      NULL::boolean, 100, NULL::integer, NULL::text, NULL::text,
      NULL::timestamptz, NULL::timestamptz, '[]'::jsonb, NULL::boolean,
      NULL::text, NULL::text, NULL::text, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_update_referral_program_settings_v2'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_competition(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::text, NULL::public.competition_status,
      NULL::timestamptz, NULL::timestamptz, NULL::timestamptz, NULL::timestamptz,
      NULL::text, NULL::boolean, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_competition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_post(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_post'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_product(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::text[], NULL::numeric, NULL::text,
      NULL::text, NULL::boolean, NULL::boolean, NULL::integer, NULL::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_product'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_shop_promo_banner(
      NULL::uuid, NULL::text, NULL::text, NULL::integer, NULL::integer, NULL::boolean
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ADMIN_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_shop_promo_banner'; END IF;


  -- Tranche 07: final two explicit Admin RPCs must reject the old issuer.
  v_denied := false;
  BEGIN
    PERFORM public.admin_save_organizer_payment_config(
      '{"mode":"MANUAL_TRANSFER","manual":{"bank_name":"LEGACY-PROBE"}}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_save_organizer_payment_config'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_set_collective_certificate_price(NULL::numeric);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:admin_set_collective_certificate_price'; END IF;


  -- Tranche 08: collective order, organizer serial and certificate asset
  -- RPCs reject the legacy issuer before the first protected row read.
  v_denied := false;
  BEGIN
    PERFORM public.create_collective_certificate_order(
      '99999999-9999-4999-8999-999999999931'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:create_collective_certificate_order'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.assign_organizer_serial(
      '99999999-9999-4999-8999-999999999932'::uuid,
      '99999999-9999-4999-8999-999999999933'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:assign_organizer_serial'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.create_certificate_asset(
      '99999999-9999-4999-8999-999999999934'::uuid,
      'stage7-legacy-probe',
      'https://res.cloudinary.com/stage7/image/upload/legacy-probe.png'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:create_certificate_asset'; END IF;


  -- Tranche 09: collective/teacher/organizer functions reject the old issuer
  -- even when the subject owns a matching synthetic Admin role and roster.
  v_denied := false;
  BEGIN
    PERFORM * FROM public.create_collective_participants(
      '22222222-2222-4222-8222-222222222222'::uuid,
      ARRAY['99999999-9999-4999-8999-999999999982'::uuid]
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:create_collective_participants'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.save_organizer_competition_config(
      '22222222-2222-4222-8222-222222222222'::uuid,
      '{}'::jsonb,
      '{"minimum_participants":0}'::jsonb,
      '[]'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:save_organizer_competition_config'; END IF;

  SELECT count(*) INTO v_count
  FROM public.list_teacher_collective_certificates('22222222-2222-4222-8222-222222222222'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:list_teacher_collective_certificates';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.list_teacher_achievement_report(
      '22222222-2222-4222-8222-222222222222'::uuid, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:list_teacher_achievement_report'; END IF;

-- Tranche 11: reject legacy Supabase Auth before attempt/competition reads.
  v_denied := false;
  BEGIN
    PERFORM public.finalize_attempt_manual(
      '99999999-9999-4999-8999-999999999991'::uuid,
      1::numeric,
      'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:finalize_attempt_manual'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.get_attempt_grading_limits(
      '99999999-9999-4999-8999-999999999992'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:get_attempt_grading_limits'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.publish_competition_results(
      '99999999-9999-4999-8999-999999999993'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:publish_competition_results'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.release_organizer_competition(
      '99999999-9999-4999-8999-999999999994'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_LEGACY_ADMIN_RPC_ALLOWED:release_organizer_competition'; END IF;


END;
$legacy_user_rpc_issuer_gate$;


-- Better Auth issuer is also valid and still sees only its own UUID.
SELECT set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  true);
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
DO $all_user_rpc_better_auth_issuer$
DECLARE
  v_signature text;
  v_error text;
  v_count integer := 0;
BEGIN
  FOREACH v_signature IN ARRAY ARRAY[
    'public.answer_linear_exam_question(uuid,uuid,jsonb,boolean)',
    'public.archive_my_order_history(uuid)',
    'public.bulk_import_roster_students(uuid,jsonb)',
    'public.cancel_my_pending_order(uuid)',
    'public.choose_linear_exam_timeout(uuid,text)',
    'public.claim_and_complete_daily_task(uuid)',
    'public.claim_collective_participant(text,text)',
    'public.claim_daily_checkin(date,integer)',
    'public.claim_daily_task(uuid)',
    'public.claim_organizer_voucher(uuid)',
    'public.claim_rpc_recovery(text)',
    'public.complete_daily_task(uuid)',
    'public.create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)',
    'public.create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)',
    'public.create_follow_request(uuid)',
    'public.create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])',
    'public.create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])',
    'public.create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])',
    'public.ensure_referral_code()',
    'public.get_collective_registration(uuid)',
    'public.get_collective_registration_options(uuid)',
    'public.get_daily_checkin_streak_rewards(date)',
    'public.get_follow_status(uuid,uuid)',
    'public.get_linear_exam_state(uuid)',
    'public.get_my_canonical_competition_result(uuid)',
    'public.get_my_canonical_participant(uuid)',
    'public.get_my_learning_insights()',
    'public.get_my_referral_tier_awards()',
    'public.get_my_referrals()',
    'public.get_my_referrals_v2()',
    'public.get_my_verified_referrals()',
    'public.get_organizer_exam_preview_report(uuid)',
    'public.get_organizer_payment_config()',
    'public.get_public_profile_social(uuid)',
    'public.get_referral_program_settings()',
    'public.get_referral_program_settings_v2()',
    'public.join_organizer(text,text)',
    'public.list_claimable_organizer_vouchers()',
    'public.list_my_canonical_certificates()',
    'public.list_my_claimed_collective_history()',
    'public.list_my_competition_dashboard()',
    'public.list_my_participant_core()',
    'public.list_my_shop_vouchers()',
    'public.list_shop_checkout_vouchers(uuid,integer,numeric,numeric)',
    'public.list_teacher_collective_participants(uuid)',
    'public.mark_my_shop_vouchers_seen()',
    'public.mark_rpc_healthy(text)',
    'public.provision_collective_registration(uuid)',
    'public.regenerate_collective_participant_password(uuid)',
    'public.register_for_competition(uuid,text,uuid,text,boolean,text,text,text)',
    'public.register_for_competition_with_integrity(uuid,text,uuid,text,boolean,text,text,text,boolean)',
    'public.register_for_competition_with_integrity_and_coin_bypass(uuid,text,uuid,text,text,text,text,boolean,boolean)',
    'public.remove_follow(uuid)',
    'public.report_competition_comment(uuid,text)',
    'public.report_rpc_failure(text,text,text)',
    'public.report_system_error(text,text,text,text,jsonb,text,text)',
    'public.resolve_linear_exam_timeout(uuid)',
    'public.respond_follow_request(uuid,boolean)',
    'public.save_linear_exam_draft(uuid,uuid,jsonb)',
    'public.save_my_commerce_product_review(uuid,smallint,text)',
    'public.set_collective_participant_password(uuid,text)',
    'public.skip_linear_exam_question(uuid)',
    'public.start_linear_exam_attempt(uuid)',
    'public.sync_collective_registration_order_payment(uuid)',
    'public.validate_organizer_voucher(text)',
    'public.validate_organizer_voucher(text,text,text)',
    'public.create_collective_certificate_order(uuid)',
    'public.create_product_order(uuid,integer)'
  ] LOOP
    v_error := pg_temp.stage3_user_rpc_call_error(v_signature);
    IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_REJECTED:%', v_signature;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count <> 68 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_TEST_COUNT_MISMATCH:%', v_count;
  END IF;
END;
$all_user_rpc_better_auth_issuer$;

DO $better_auth_issuer$
DECLARE
  v_count integer;
  v_result jsonb;
  v_status text;
  v_exam_denied boolean := false;
  v_options jsonb;
  v_order public.orders;
  v_question public.questions;
  v_option_count integer;
  v_certificate_actor uuid;
  v_certificate_actor_admin boolean;
  v_health_error text;
  v_health_value jsonb;
  v_admin_error_id uuid;
  v_student_error_id uuid;
  v_event_user uuid;
  v_event_severity text;
  v_event_occurrences integer;
  v_student_fingerprint text;
BEGIN
  -- Only an active Better Auth Admin may change global circuit-breaker state.
  IF public.claim_rpc_recovery('stage7_tranche44_admin_probe') IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_RECOVERY_CLAIM_FAILED';
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_admin_probe');
  IF v_health_value->>'status' IS DISTINCT FROM 'PROBING' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_RECOVERY_NOT_PROBING:%',v_health_value;
  END IF;
  IF public.mark_rpc_healthy('stage7_tranche44_admin_probe') IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_HEALTHY_MARK_FAILED';
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_admin_probe');
  IF v_health_value->>'status' IS DISTINCT FROM 'OPEN' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_HEALTHY_MARK_NOT_OPEN:%',v_health_value;
  END IF;

  v_result := public.report_rpc_failure(
    'stage7_tranche44_admin_failure','57P01','admin diagnostic failure fixture'
  );
  IF v_result->>'status' IS DISTINCT FROM 'BLOCKED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_FAILURE_REPORT_FAILED:%',v_result;
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_admin_failure');
  IF v_health_value->>'status' IS DISTINCT FROM 'BLOCKED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_FAILURE_REPORT_NOT_BLOCKED:%',v_health_value;
  END IF;

  -- Admin telemetry may group across accounts; ordinary users may only
  -- update their own fingerprint namespace.
  v_result := public.report_system_error(
    'rpc','57P01','Admin shared incident fixture','critical',
    '{}'::jsonb,'/stage7/tranche44','stage7-tranche44-shared-fingerprint'
  );
  v_admin_error_id := (v_result->>'id')::uuid;
  IF v_admin_error_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ADMIN_SYSTEM_ERROR_REPORT_FAILED:%',v_result;
  END IF;

  SELECT count(*) INTO v_count FROM public.auth_issuer_guard_probe;
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ISSUER_OWNER_READ_FAILED'; END IF;
  IF has_schema_privilege(current_user, 'private', 'USAGE') THEN
    RAISE EXCEPTION 'STAGE3_PRIVATE_SCHEMA_USAGE_UNEXPECTED';
  END IF;
  IF NOT public.is_active_admin('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid) THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_IS_ACTIVE_ADMIN_DENIED';
  END IF;
  IF NOT public.can_change_display_name('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid) THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_CAN_CHANGE_DISPLAY_NAME_DENIED';
  END IF;
  IF public.can_change_display_name('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid) THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_CAN_CHANGE_DISPLAY_NAME_COOLDOWN_BYPASSED';
  END IF;

  -- A non-Admin Better Auth student with the matching active role may buy
  -- the student-audience product. The enclosing transaction rolls back order,
  -- order_items, and audit rows after this end-to-end check.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',TRUE);

  -- A valid non-Admin Better Auth student cannot mutate global circuit state.
  v_health_error := NULL;
  BEGIN
    PERFORM public.claim_rpc_recovery('stage7_tranche44_student_claim');
  EXCEPTION WHEN OTHERS THEN
    v_health_error := SQLERRM;
  END;
  IF v_health_error IS DISTINCT FROM 'ADMIN_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_RECOVERY_CLAIM_ALLOWED:%',coalesce(v_health_error,'NO_ERROR');
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_student_claim');
  IF v_health_value->>'status' IS DISTINCT FROM 'BLOCKED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_RECOVERY_CLAIM_MUTATED_STATE:%',v_health_value;
  END IF;

  v_health_error := NULL;
  BEGIN
    PERFORM public.mark_rpc_healthy('stage7_tranche44_student_mark');
  EXCEPTION WHEN OTHERS THEN
    v_health_error := SQLERRM;
  END;
  IF v_health_error IS DISTINCT FROM 'ADMIN_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_HEALTHY_MARK_ALLOWED:%',coalesce(v_health_error,'NO_ERROR');
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_student_mark');
  IF v_health_value->>'status' IS DISTINCT FROM 'PROBING' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_HEALTHY_MARK_MUTATED_STATE:%',v_health_value;
  END IF;

  v_health_error := NULL;
  BEGIN
    PERFORM public.report_rpc_failure(
      'stage7_tranche44_student_failure','57P01','spoofed student failure'
    );
  EXCEPTION WHEN OTHERS THEN
    v_health_error := SQLERRM;
  END;
  IF v_health_error IS DISTINCT FROM 'ADMIN_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_FAILURE_REPORT_ALLOWED:%',coalesce(v_health_error,'NO_ERROR');
  END IF;
  v_health_value := pg_temp.stage7_tranche44_read_health_state('__rpc_health:stage7_tranche44_student_failure');
  IF v_health_value->>'status' IS DISTINCT FROM 'OPEN' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_FAILURE_REPORT_MUTATED_STATE:%',v_health_value;
  END IF;

  -- A non-Admin can submit error telemetry, but a caller-supplied shared
  -- fingerprint is namespaced to the authenticated UUID and CRITICAL is capped.
  v_result := public.report_system_error(
    'rpc','57P01','Student shared incident fixture','critical',
    '{}'::jsonb,'/stage7/tranche44','stage7-tranche44-shared-fingerprint'
  );
  v_student_error_id := (v_result->>'id')::uuid;
  IF v_student_error_id IS NULL OR v_student_error_id = v_admin_error_id THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_SYSTEM_ERROR_NOT_SCOPED:%',v_result;
  END IF;
  v_student_fingerprint := pg_catalog.md5(
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc:stage7-tranche44-shared-fingerprint'
  );
  SELECT user_id,severity,occurrence_count INTO v_event_user,v_event_severity,v_event_occurrences
  FROM pg_temp.stage7_tranche44_read_error_event(v_student_error_id);
  IF NOT EXISTS (
    SELECT 1
    FROM pg_temp.stage7_tranche44_read_error_event(v_student_error_id) AS event
    WHERE event.fingerprint = v_student_fingerprint
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_SYSTEM_ERROR_FINGERPRINT_NOT_SCOPED';
  END IF;
  IF v_event_user IS DISTINCT FROM 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
     OR v_event_severity IS DISTINCT FROM 'error'
     OR v_event_occurrences IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_SYSTEM_ERROR_SCOPE_OR_SEVERITY_FAILED:%:%:%',
      v_event_user,v_event_severity,v_event_occurrences;
  END IF;
  SELECT user_id,occurrence_count INTO v_event_user,v_event_occurrences
  FROM pg_temp.stage7_tranche44_read_error_event(v_admin_error_id);
  IF v_event_user IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
     OR v_event_occurrences IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_NON_ADMIN_REWROTE_ADMIN_INCIDENT:%:%',
      v_event_user,v_event_occurrences;
  END IF;

  FOR i IN 1..19 LOOP
    v_result := public.report_system_error(
      'frontend','STAGE7-RATE-LIMIT','Stage 7 Tranche 44 rate-limit fixture '||i,'warning',
      '{}'::jsonb,'/stage7/tranche44','stage7-tranche44-rate-'||i
    );
    IF coalesce((v_result->>'ok')::boolean,false) IS DISTINCT FROM TRUE THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE44_USER_TELEMETRY_WITHIN_LIMIT_FAILED:%',v_result;
    END IF;
  END LOOP;
  v_result := public.report_system_error(
    'frontend','STAGE7-RATE-LIMIT','Stage 7 Tranche 44 rate-limit fixture overflow','warning',
    '{}'::jsonb,'/stage7/tranche44','stage7-tranche44-rate-overflow'
  );
  IF v_result->>'reason' IS DISTINCT FROM 'RATE_LIMITED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_USER_TELEMETRY_RATE_LIMIT_NOT_ENFORCED:%',v_result;
  END IF;
  v_count := pg_temp.stage7_tranche44_count_user_error_events(
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
  );
  IF v_count <> 20 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_USER_TELEMETRY_RATE_LIMIT_ROW_COUNT:%',v_count;
  END IF;

  v_order := public.create_product_order(
    '77777777-7777-4777-8777-777777777793'::uuid,
    2
  );
  IF v_order.user_id <> 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
     OR v_order.status <> 'DRAFT'
     OR v_order.total <> 2500 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_STUDENT_PRODUCT_ORDER_FAILED:%',v_order;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.order_items
  WHERE order_id = v_order.id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_STUDENT_PRODUCT_ORDER_ITEMS_FAILED:%',v_count;
  END IF;

  -- The user-facing wrapper remains functional even after direct authenticated
  -- EXECUTE on its internal SECURITY DEFINER reward resolver is revoked.
  v_result := public.get_daily_checkin_streak_rewards(
    (pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date
  );
  IF jsonb_typeof(v_result) IS DISTINCT FROM 'array'
     OR jsonb_array_length(v_result) <> 7 THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_WRAPPER_CALL_FAILED:%', v_result;
  END IF;

  -- An active organizer member without an Admin role may create a question
  -- in their own bank. A foreign-bank question ID must not be movable into it.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);
  v_question := public.save_question_with_options(
    NULL::uuid,
    '77777777-7777-4777-8777-777777777792'::uuid,
    'multiple-choice',
    'Stage 7 owner-scoped question creation',
    1,
    TRUE,
    1,
    'DRAFT',
    '{}'::jsonb,
    '[
      {"label":"A","value":"stage7-own-A","is_correct":true,"display_order":1},
      {"label":"B","value":"stage7-own-B","is_correct":false,"display_order":2},
      {"label":"C","value":"stage7-own-C","is_correct":false,"display_order":3}
    ]'::jsonb
  );
  IF v_question.question_bank_id <> '77777777-7777-4777-8777-777777777792'::uuid THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_QUESTION_BANK_OWNERSHIP_FAILED:%',v_question;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.question_options
  WHERE question_id = v_question.id;
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_QUESTION_OPTIONS_FAILED:%',v_count;
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.save_question_with_options(
      '77777777-7777-4777-8777-777777777797'::uuid,
      '77777777-7777-4777-8777-777777777792'::uuid,
      'multiple-choice',
      'Attempt to move a question from another organizer',
      1,
      TRUE,
      2,
      'DRAFT',
      '{}'::jsonb,
      '[
        {"label":"A","value":"stage7-foreign-A","is_correct":true,"display_order":1},
        {"label":"B","value":"stage7-foreign-B","is_correct":false,"display_order":2},
        {"label":"C","value":"stage7-foreign-C","is_correct":false,"display_order":3}
      ]'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'QUESTION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_QUESTION_CROSS_BANK_UPDATE_ALLOWED';
  END IF;

    -- The unrelated/foreign bank must remain invisible to the organizer caller.
  -- Switch to the synthetic Better Auth Admin only for integrity inspection;
  -- this prevents RLS visibility from making an unchanged row look deleted.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

SELECT count(*) INTO v_count
  FROM public.questions
  WHERE id = '77777777-7777-4777-8777-777777777797'::uuid
    AND question_bank_id = '77777777-7777-4777-8777-777777777796'::uuid;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_FOREIGN_QUESTION_BANK_CHANGED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.question_options
  WHERE question_id = '77777777-7777-4777-8777-777777777797'::uuid
    AND value = 'foreign-existing-option';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_FOREIGN_QUESTION_OPTIONS_CHANGED';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_teacher_collective_certificates('22222222-2222-4222-8222-222222222222'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:list_teacher_collective_certificates:%', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_teacher_achievement_report('22222222-2222-4222-8222-222222222222'::uuid, NULL::text);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:list_teacher_achievement_report:%', v_count;
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.save_organizer_competition_config(
      '22222222-2222-4222-8222-222222222222'::uuid,
      '{}'::jsonb,
      '{"minimum_participants":0}'::jsonb,
      '[]'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'MINIMUM_PARTICIPANTS_INVALID' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:save_organizer_competition_config';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.create_collective_participants(
    '22222222-2222-4222-8222-222222222222'::uuid,
    ARRAY['99999999-9999-4999-8999-999999999982'::uuid]
  );
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:create_collective_participants:%', v_count;
  END IF;


  -- A fresh Better Auth identity with no role, organizer membership, or
  -- participant ownership must be denied before price/gateway state is read.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"12121212-1212-4212-8212-121212121212","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','12121212-1212-4212-8212-121212121212',TRUE);

  -- This check runs as authenticated: prove the effective JWT identity and
  -- issuer-gated Admin status, without querying participant rows hidden by RLS.
  v_certificate_actor := auth.uid();
  SELECT public.is_active_admin(v_certificate_actor)
    INTO v_certificate_actor_admin;

  IF v_certificate_actor IS DISTINCT FROM '12121212-1212-4212-8212-121212121212'::uuid
     OR coalesce(v_certificate_actor_admin,false) THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_FOREIGN_ACTOR_JWT_INVALID:uid=%:admin=%',
      v_certificate_actor, v_certificate_actor_admin;
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.create_collective_certificate_order(
      '88888888-8888-4888-8888-888888888894'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'FORBIDDEN' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_GATEWAY_FOREIGN_OWNER_NOT_DENIED';
  END IF;

  -- A legacy Supabase Auth issuer cannot reach certificate ownership or
  -- payment gateway state even with the correct participant UUID.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','ffffffff-ffff-4fff-8fff-fffffffffff6',TRUE);
  v_exam_denied := false;
  BEGIN
    PERFORM public.create_collective_certificate_order(
      '88888888-8888-4888-8888-888888888894'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'BETTER_AUTH_ISSUER_REQUIRED' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_GATEWAY_LEGACY_ISSUER_NOT_DENIED';
  END IF;

  -- A Better Auth Admin is allowed through owner scope; the global gateway is
  -- disabled in this disposable baseline, so no order is written.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);
  v_exam_denied := false;
  BEGIN
    PERFORM public.create_collective_certificate_order(
      '88888888-8888-4888-8888-888888888894'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE 'GLOBAL_GATEWAY_NOT_ACTIVE%' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:create_collective_certificate_order';
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.assign_organizer_serial(
      '99999999-9999-4999-8999-999999999932'::uuid,
      '99999999-9999-4999-8999-999999999933'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'SERIAL_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:assign_organizer_serial';
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.create_certificate_asset(
      '99999999-9999-4999-8999-999999999934'::uuid,
      'stage7-better-auth-probe',
      'https://res.cloudinary.com/stage7/image/upload/better-auth-probe.png'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'CERTIFICATE_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:create_certificate_asset';
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_set_collective_certificate_price(NULL::numeric);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_AMOUNT' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_set_collective_certificate_price';
  END IF;

  -- This RPC writes a global setting and an audit row. Force an exception
  -- after verifying its normalized return value so the PL/pgSQL exception
  -- subtransaction rolls both writes back immediately.
  v_exam_denied := false;
  BEGIN
    v_result := public.admin_save_organizer_payment_config(
      '{"mode":"MANUAL_TRANSFER","manual":{"bank_name":"STAGE7-DISPOSABLE","account_number":"000000","account_name":"ROLLBACK ONLY","instructions":"Synthetic rollback-only probe"}}'::jsonb
    );
    IF v_result #>> '{mode}' IS DISTINCT FROM 'MANUAL_TRANSFER'
       OR v_result #>> '{manual,bank_name}' IS DISTINCT FROM 'STAGE7-DISPOSABLE'
       OR v_result #>> '{manual,account_number}' IS DISTINCT FROM '000000' THEN
      RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_RESULT_INVALID:admin_save_organizer_payment_config:%', v_result;
    END IF;
    RAISE EXCEPTION 'STAGE3_ADMIN_PAYMENT_CONFIG_ROLLBACK_SENTINEL';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'STAGE3_ADMIN_PAYMENT_CONFIG_ROLLBACK_SENTINEL' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_organizer_payment_config';
  END IF;

  -- The valid Better Auth Admin can execute the scoped Admin/social RPCs.
  v_result := public.admin_diagnose_organizer_voucher_delete(
    'ffffffff-ffff-4fff-8fff-fffffffffff1'::uuid
  );
  IF COALESCE((v_result ->> 'ok')::boolean, false) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_DIAGNOSE_RPC_FAILED:%', v_result;
  END IF;

  PERFORM public.admin_evaluate_badges();

  -- A verified Better Auth Admin keeps the intended private-profile
  -- moderation projections, including private targets with hidden popups.
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_BADGE_VISIBILITY_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_BADGES_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_UI_SETTINGS_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_social('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_SOCIAL_FAILED:%', v_count;
  END IF;


  v_result := NULL;
  BEGIN
    v_result := public.admin_update_system_error_status(
      'ffffffff-ffff-4fff-8fff-fffffffffff2'::uuid,
      'resolved',
      'stage3 positive admin test'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'INCIDENT_NOT_FOUND' THEN RAISE; END IF;
  END;
  IF v_result IS NOT NULL THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_UPDATE_SYSTEM_ERROR_UNEXPECTED_RESULT:%', v_result;
  END IF;

  v_result := NULL;
  BEGIN
    v_result := public.reopen_system_error_incident(
      'ffffffff-ffff-4fff-8fff-fffffffffff3'::uuid,
      'stage3 positive admin test'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'INCIDENT_NOT_FOUND' THEN RAISE; END IF;
  END;
  IF v_result IS NOT NULL THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_REOPEN_SYSTEM_ERROR_UNEXPECTED_RESULT:%', v_result;
  END IF;

  v_status := public.get_follow_status(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
  );
  IF v_status IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_GET_FOLLOW_STATUS_FAILED:%', v_status;
  END IF;

  -- Schema-only baseline imports no referral rows. A valid Better Auth
  -- identity with identity_origin=better_auth gets the empty owned projection.
  SELECT count(*) INTO v_count
  FROM public.get_my_verified_referrals();
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_GET_MY_VERIFIED_REFERRALS_EMPTY_PROJECTION_FAILED:%', v_count;
  END IF;

  -- A valid Better Auth identity passes the shared issuer gate before the
  -- missing-attempt check; use an impossible UUID so no business row is read
  -- or changed in this positive boundary probe.
  BEGIN
    PERFORM public.get_linear_exam_state('ffffffff-ffff-4fff-8fff-fffffffffff4'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_INDIVIDUAL_EXAM_ISSUER_GATE_FAILED';
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.get_collective_registration_options('ffffffff-ffff-4fff-8fff-fffffffffff5'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_COLLECTIVE_OPTIONS_ISSUER_GATE_FAILED';
  END IF;

  v_options := public.get_collective_registration_options('22222222-2222-4222-8222-222222222222'::uuid);
  IF v_options #>> '{competition,title}' IS DISTINCT FROM 'Stage 3 Private Collective Probe' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_COLLECTIVE_OPTIONS_FAILED:%', v_options;
  END IF;

  v_status := public.sync_competition_registration_status('22222222-2222-4222-8222-222222222222'::uuid);
  IF v_status IS DISTINCT FROM 'REGISTRATION_OPEN' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_PRIVATE_STATUS_SYNC_FAILED:%', v_status;
  END IF;

  -- A verified Better Auth owner may read their own private/hidden connections
  -- and social summary; the same session may see public social summaries.
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'following');
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_PRIVATE_OWNER_CONNECTIONS_FAILED:%', v_count; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'followers');
  IF v_count <> 2 THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_PRIVATE_OWNER_FOLLOWERS_FAILED:%', v_count; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_social('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid);
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_PRIVATE_OWNER_SOCIAL_FAILED:%', v_count; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_social('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_PUBLIC_SOCIAL_FAILED:%', v_count; END IF;

  -- Each Admin RPC must accept the exact Better Auth issuer and proceed to
  -- its next business validation. Inputs deliberately cause no row writes.
  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_adjust_user_currency(
      '99999999-9999-4999-8999-999999999981'::uuid, 'xp', 1, 'Stage 3 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE 'User not found:%' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_adjust_user_currency'; END IF;

  v_result := public.admin_bulk_adjust_currency(
    ARRAY['99999999-9999-4999-8999-999999999982'::uuid], 'xp', 1, 'Stage 3 issuer probe'
  );
  IF v_result ->> 'success' IS DISTINCT FROM '0'
     OR v_result ->> 'failed' IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_bulk_adjust_currency:%', v_result;
  END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_assign_organizer_plan(
      '99999999-9999-4999-8999-999999999983'::uuid,
      'STAGE3_AUDIT_NO_SUCH_PLAN_20261123',
      now(),
      NULL
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'PLAN_NOT_AVAILABLE' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_assign_organizer_plan'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_change_username(
      NULL::uuid, 'stage3-issuer-probe', 'Stage 3 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'USER_ID_REQUIRED' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_change_username'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_create_organizer(
      NULL::uuid, 'Stage 3 issuer probe', 'stage3-issuer-probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'OWNER_REQUIRED' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_create_organizer'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_create_organizer_payment_method(
      NULL::text, 'TEST', '{}'::jsonb, 0, NULL::text, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'PAYMENT_METHOD_NAME_REQUIRED' THEN
      v_exam_denied := true;
    ELSE
      RAISE;
    END IF;
  END;

  -- Under the exact Better Auth issuer each Admin mutation must pass the
  -- shared Admin guard and stop at a deliberate no-write business boundary.
  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_delete_competition(
      '99999999-9999-4999-8999-999999999971'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_competition'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_force_delete_competition(
      '99999999-9999-4999-8999-999999999972'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_force_delete_competition'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_force_complete_pending_order(
      '99999999-9999-4999-8999-999999999973'::uuid, 'Stage 7 audit probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ORDER_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_force_complete_pending_order'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_review_manual_order(
      '99999999-9999-4999-8999-999999999974'::uuid, 'REJECT', 'Stage 7 audit probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ORDER_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_review_manual_order'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_set_user_role(
      '99999999-9999-4999-8999-999999999975'::uuid,
      'teacher'::public.app_role, true, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN foreign_key_violation THEN
    v_exam_denied := true;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_set_user_role'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_set_user_status(
      '99999999-9999-4999-8999-999999999976'::uuid,
      'ACTIVE'::public.user_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'USER_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_set_user_status'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_issue_shop_voucher(
      '99999999-9999-4999-8999-999999999977'::uuid, 'stage7-no-such-user'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'VOUCHER_DEFINITION_NOT_AVAILABLE' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_issue_shop_voucher'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_save_shop_voucher_definition('{"name":""}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'VOUCHER_NAME_REQUIRED' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_shop_voucher_definition'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_set_comment_moderation(
      NULL::uuid, 'INVALID_STAGE7_STATE', 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_STATE' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_set_comment_moderation'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_update_referral_program_settings(
      NULL::boolean, 100, NULL::integer, NULL::text, NULL::text,
      NULL::timestamptz, NULL::timestamptz
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACTIVE_FLAG_REQUIRED' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_update_referral_program_settings'; END IF;

  -- Tranche 04: valid Better Auth issuer passes the identity gate, then
  -- reaches not-found business validation without any fixture-row writes.
  v_exam_denied := false;
  BEGIN
    PERFORM public.auto_grade_essay_item(
      '99999999-9999-4999-8999-999999999961'::uuid,
      '99999999-9999-4999-8999-999999999962'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:auto_grade_essay_item'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.generate_awards_for_competition(
      '99999999-9999-4999-8999-999999999963'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:generate_awards_for_competition'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.issue_certificate_for_award(
      '99999999-9999-4999-8999-999999999964'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'AWARD_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_ISSUER_GATE_FAILED:issue_certificate_for_award'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_set_certificate_status(
      '99999999-9999-4999-8999-999999999965'::uuid,
      'PUBLISHED'::public.certificate_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'CERTIFICATE_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_set_certificate_status'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_transition_certificate(
      '99999999-9999-4999-8999-999999999966'::uuid,
      'PUBLISHED'::public.certificate_status, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'CERTIFICATE_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_transition_certificate'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.admin_transition_order(
      '99999999-9999-4999-8999-999999999967'::uuid,
      'COMPLETED'::public.order_status, 'Stage 7 issuer probe', NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ORDER_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_transition_order'; END IF;


  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_create_organizer_payment_method'; END IF;


  INSERT INTO public.auth_issuer_guard_probe(id, owner_id, marker)
  VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee4', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'better-auth-insert');

-- Exact Better Auth Admin reaches the scoped first lookup; all synthetic
  -- UUIDs are absent, so none of these calls performs a business mutation.
  v_exam_denied := false;
  BEGIN
    PERFORM public.finalize_attempt_manual(
      '99999999-9999-4999-8999-999999999991'::uuid,
      1::numeric,
      'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:finalize_attempt_manual'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM * FROM public.get_attempt_grading_limits(
      '99999999-9999-4999-8999-999999999992'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:get_attempt_grading_limits'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.publish_competition_results(
      '99999999-9999-4999-8999-999999999993'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:publish_competition_results'; END IF;

  v_exam_denied := false;
  BEGIN
    PERFORM public.release_organizer_competition(
      '99999999-9999-4999-8999-999999999994'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_exam_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_exam_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:release_organizer_competition'; END IF;

END;
$better_auth_issuer$;

-- Tranche 05 positive Admin tests execute only against the schema-only
-- disposable restore. Missing synthetic IDs stop delete RPCs before mutation;
-- read RPCs return only their normal shape/empty projections.
DO $stage7_more_admin_positive$
DECLARE
  v_count integer;
  v_result jsonb;
  v_deleted boolean;
  v_error text;
BEGIN
  BEGIN
    PERFORM public.admin_delete_organizer_payment_method(
      '99999999-9999-4999-8999-999999999951'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'PAYMENT_METHOD_NOT_FOUND' THEN
      v_count := 1;
    ELSE
      RAISE;
    END IF;
  END;
  IF v_count IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_organizer_payment_method';
  END IF;

  v_count := 0;
  BEGIN
    PERFORM public.admin_delete_post(
      '99999999-9999-4999-8999-999999999952'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'POST_NOT_FOUND' THEN v_count := 1; ELSE RAISE; END IF;
  END;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_post';
  END IF;

  v_count := 0;
  BEGIN
    PERFORM public.admin_delete_product(
      '99999999-9999-4999-8999-999999999953'::uuid, 'Stage 7 issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'PRODUCT_NOT_FOUND' THEN v_count := 1; ELSE RAISE; END IF;
  END;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_product';
  END IF;

  v_deleted := public.admin_delete_shop_promo_banner(
    '99999999-9999-4999-8999-999999999954'::uuid
  );
  IF v_deleted IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_shop_promo_banner';
  END IF;

  v_count := 0;
  BEGIN
    v_result := public.admin_get_attempt_investigation(
      '99999999-9999-4999-8999-999999999955'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ATTEMPT_NOT_FOUND' THEN v_count := 1; ELSE RAISE; END IF;
  END;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_get_attempt_investigation';
  END IF;

  v_count := 0;
  BEGIN
    v_result := public.admin_get_competition_delete_blockers(
      '99999999-9999-4999-8999-999999999956'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN v_count := 1; ELSE RAISE; END IF;
  END;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_get_competition_delete_blockers';
  END IF;

  v_result := public.admin_get_monitoring_dashboard(
    NULL::uuid, NULL::text, NULL::text, 25, 0
  );
  IF jsonb_typeof(v_result) IS DISTINCT FROM 'object'
     OR jsonb_typeof(v_result -> 'summary') IS DISTINCT FROM 'object'
     OR jsonb_typeof(v_result -> 'attempts') IS DISTINCT FROM 'array'
     OR jsonb_typeof(v_result -> 'competitions') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_get_monitoring_dashboard';
  END IF;
  IF coalesce(v_result::text ILIKE '%77777777-7777-4777-8777-777777777783%', false) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_MONITORING_PREVIEW_LEAKED:%', v_result;
  END IF;

  v_result := public.admin_get_attempt_investigation(
    '77777777-7777-4777-8777-777777777781'::uuid
  );
  IF v_result->>'attempt_id' IS DISTINCT FROM '77777777-7777-4777-8777-777777777781'
     OR jsonb_typeof(v_result->'events') IS DISTINCT FROM 'array'
     OR jsonb_typeof(v_result->'audit_events') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_INVESTIGATION_READ_FAILED:%', v_result;
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_get_attempt_investigation(
      '77777777-7777-4777-8777-777777777783'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_INVESTIGATION_PREVIEW_NOT_EXCLUDED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  SELECT count(*) INTO v_count FROM public.admin_list_issued_shop_vouchers();
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_list_issued_shop_vouchers';
  END IF;

  SELECT count(*) INTO v_count FROM public.admin_list_shop_promo_banners();
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_list_shop_promo_banners';
  END IF;

  SELECT count(*) INTO v_count FROM public.admin_list_shop_voucher_definitions();
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_list_shop_voucher_definitions';
  END IF;
END;
$stage7_more_admin_positive$;

-- Tranche 06 positive Admin tests stop at validation errors before inserts,
-- deletes, settings upserts, or downstream reward/Realtime side effects.
DO $stage7_admin_mutation_validation_positive$
DECLARE
  v_denied boolean;
BEGIN
  v_denied := false;
  BEGIN
    PERFORM public.admin_delete_organizer_voucher(
      '99999999-9999-4999-8999-999999999941'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'VOUCHER_NOT_FOUND' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_delete_organizer_voucher'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_generate_organizer_vouchers(1, 0);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_DISCOUNT_PERCENT' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_generate_organizer_vouchers'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_save_organizer_payment_fields('{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_FIELDS_PAYLOAD' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_organizer_payment_fields'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_plan_bundle(
      'INVALID_STAGE7_PLAN', NULL::text, NULL::text, NULL::text,
      NULL::numeric, NULL::numeric, NULL::boolean, '[]'::jsonb,
      NULL::numeric, NULL::numeric
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_PLAN_CODE' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_plan_bundle'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_upsert_organizer_voucher(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::numeric,
      NULL::text, NULL::integer, NULL::text[], NULL::text[], NULL::integer,
      NULL::timestamptz, NULL::timestamptz, NULL::boolean
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'TITLE_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_upsert_organizer_voucher'; END IF;

  v_denied := false;
  BEGIN
    PERFORM * FROM public.admin_update_referral_program_settings_v2(
      NULL::boolean, 100, NULL::integer, NULL::text, NULL::text,
      NULL::timestamptz, NULL::timestamptz, '[]'::jsonb, NULL::boolean,
      NULL::text, NULL::text, NULL::text, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACTIVE_FLAG_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_update_referral_program_settings_v2'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_competition(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::text, NULL::public.competition_status,
      NULL::timestamptz, NULL::timestamptz, NULL::timestamptz, NULL::timestamptz,
      NULL::text, NULL::boolean, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'TITLE_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_competition'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_post(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::uuid, NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'TITLE_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_post'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_product(
      NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::text[], NULL::numeric, NULL::text,
      NULL::text, NULL::boolean, NULL::boolean, NULL::integer, NULL::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'NAME_REQUIRED' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_product'; END IF;

  v_denied := false;
  BEGIN
    PERFORM public.admin_save_shop_promo_banner(
      NULL::uuid, NULL::text, NULL::text, NULL::integer, NULL::integer, NULL::boolean
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'INVALID_BANNER_IMAGE_URL' THEN v_denied := true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ADMIN_RPC_ISSUER_GATE_FAILED:admin_save_shop_promo_banner'; END IF;
END;
$stage7_admin_mutation_validation_positive$;

-- The same user-scoped RPCs must accept the exact Better Auth issuer and
-- continue into their existing business validation/ownership checks.
-- A business error or a successful no-op is expected; the issuer gate itself
-- must not reject a projected Better Auth identity.
DO $better_auth_user_rpc_issuer_gate$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.archive_my_order_history('99999999-9999-4999-8999-999999999991'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:archive_my_order_history';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.bulk_import_roster_students('99999999-9999-4999-8999-999999999992'::uuid, '[]'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:bulk_import_roster_students';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.cancel_my_pending_order('99999999-9999-4999-8999-999999999993'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:cancel_my_pending_order';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.claim_and_complete_daily_task('99999999-9999-4999-8999-999999999994'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:claim_and_complete_daily_task';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.claim_daily_checkin((pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date, NULL::integer);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:claim_daily_checkin';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.claim_daily_task('99999999-9999-4999-8999-999999999995'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:claim_daily_task';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.claim_organizer_voucher('99999999-9999-4999-8999-999999999996'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:claim_organizer_voucher';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.claim_rpc_recovery('stage3_user_rpc_issuer_probe');
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:claim_rpc_recovery';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.complete_daily_task('99999999-9999-4999-8999-999999999997'::uuid);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:complete_daily_task';
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.create_ad_banner_payment_order('99999999-9999-4999-8999-999999999998'::uuid, '99999999-9999-4999-8999-999999999999'::uuid, NULL::text, NULL::text, NULL::integer, NULL::integer, NULL::text, NULL::text, 0);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error = 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_USER_RPC_WRONGLY_REJECTED:create_ad_banner_payment_order';
  END IF;

END;
$better_auth_user_rpc_issuer_gate$;


-- A different Better Auth identity may see public profile social projections,
-- but must not inspect another user's private connection list or summary.
SELECT set_config('request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  true);
SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', true);
DO $better_auth_other_user$
DECLARE
  v_count integer;
  v_options jsonb;
  v_detail jsonb;
  v_status text;
  v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.get_profile_connections('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'following');
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_CONNECTIONS_ALLOWED'; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_social('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid);
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_SOCIAL_ALLOWED'; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_BADGE_VISIBILITY_ALLOWED'; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_BADGES_ALLOWED'; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_UI_SETTINGS_ALLOWED'; END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_social('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_count <> 1 THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PUBLIC_SOCIAL_FAILED:%', v_count; END IF;

  -- Use a dedicated Better Auth identity whose fixture preflight proves it
  -- has no user role or organizer membership.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"12121212-1212-4212-8212-121212121212","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','12121212-1212-4212-8212-121212121212',TRUE);

  -- An unrelated Better Auth identity cannot inspect a follow edge between
  -- two other users, even though the follow status RPC has a valid JWT.
  v_denied := false;
  BEGIN
    PERFORM public.get_follow_status(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_FOLLOW_STATUS_IDOR_ALLOWED';
  END IF;

  -- Private/unpublished competition detail is restricted to its Admin or
  -- organizer editor; a valid but unrelated Better Auth user is denied before
  -- participant lookup.
  v_denied := false;
  BEGIN
    PERFORM public.get_competition_participant_detail(
      'stage3-private-collective-probe',
      '55555555-5555-4555-8555-555555555551'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'ACCESS_DENIED' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_PARTICIPANT_DETAIL_ALLOWED';
  END IF;

  -- Restore the organizer-owner identity used by the remaining collective
  -- owner/Admin checks in this same regression block.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);

  v_denied := false;
  BEGIN
    v_options := public.get_collective_registration_options('22222222-2222-4222-8222-222222222222'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_COLLECTIVE_OPTIONS_ALLOWED';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM public.sync_competition_registration_status('22222222-2222-4222-8222-222222222222'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'COMPETITION_NOT_FOUND' THEN
      v_denied := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_COMPETITION_STATUS_SYNC_ALLOWED'; END IF;

  v_status := public.sync_competition_registration_status('11111111-1111-4111-8111-111111111111'::uuid);
  IF v_status IS DISTINCT FROM 'REGISTRATION_OPEN' THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PUBLIC_STATUS_SYNC_FAILED:%', v_status;
  END IF;

  v_detail := public.get_competition_participant_detail(
    'stage3-public-result-probe',
    '55555555-5555-4555-8555-555555555552'::uuid
  );
  IF jsonb_array_length(coalesce(v_detail->'badges', '[]'::jsonb)) <> 0 THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PRIVATE_RESULT_BADGES_ALLOWED';
  END IF;

  v_options := public.get_collective_registration_options('11111111-1111-4111-8111-111111111111'::uuid);
  IF v_options #>> '{competition,title}' IS DISTINCT FROM 'Stage 3 Public Collective Probe' THEN
    RAISE EXCEPTION 'STAGE3_OTHER_BETTER_AUTH_PUBLIC_COLLECTIVE_OPTIONS_FAILED:%', v_options;
  END IF;
END;
$better_auth_other_user$;

-- The Better Auth owner of a private profile may see their own badge
-- collection within a published public results page.
SELECT set_config('request.jwt.claims',
  '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  true);
SELECT set_config('request.jwt.claim.sub', 'ffffffff-ffff-4fff-8fff-fffffffffff6', true);
DO $better_auth_private_badge_owner$
DECLARE
  v_detail jsonb;
  v_count integer;
  v_show_badges boolean;
  v_show_badge_collection boolean;
  v_show_social_popup boolean;
  v_show_following_popup boolean;
BEGIN
  v_detail := public.get_competition_participant_detail(
    'stage3-public-result-probe',
    '55555555-5555-4555-8555-555555555552'::uuid
  );
  IF jsonb_array_length(coalesce(v_detail->'badges', '[]'::jsonb)) <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_PRIVATE_RESULT_BADGE_OWNER_FAILED:%', v_detail;
  END IF;

  -- A private-profile owner keeps self access to badge and UI projections even
  -- when those projections are hidden from guests and unrelated identities.
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badge_visibility('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGE_VISIBILITY_FAILED:%', v_count;
  END IF;
  SELECT show_badges, show_badge_collection
    INTO v_show_badges, v_show_badge_collection
  FROM public.get_public_profile_badge_visibility('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_show_badges IS DISTINCT FROM false OR v_show_badge_collection IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGE_VISIBILITY_VALUES_FAILED';
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_badges('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OWNER_PRIVATE_BADGES_FAILED:%', v_count;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.get_public_profile_ui_settings('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OWNER_PRIVATE_UI_SETTINGS_FAILED:%', v_count;
  END IF;
  SELECT show_social_popup, show_following_popup
    INTO v_show_social_popup, v_show_following_popup
  FROM public.get_public_profile_ui_settings('ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid);
  IF v_show_social_popup IS DISTINCT FROM false OR v_show_following_popup IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OWNER_PRIVATE_UI_SETTINGS_VALUES_FAILED';
  END IF;
END;
$better_auth_private_badge_owner$;

-- A syntactically valid UUID from an untrusted issuer receives no row access
-- and cannot insert even when its sub matches a real owner UUID.
SELECT set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","iss":"https://attacker.invalid"}',
  true);
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
DO $untrusted_issuer$
DECLARE
  v_count integer;
  v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_count FROM public.auth_issuer_guard_probe;
  IF v_count <> 0 THEN RAISE EXCEPTION 'STAGE3_UNTRUSTED_ISSUER_READ_ALLOWED'; END IF;
  BEGIN
    INSERT INTO public.auth_issuer_guard_probe(id, owner_id, marker)
    VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee5', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'untrusted-insert');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE3_UNTRUSTED_ISSUER_INSERT_ALLOWED'; END IF;
END;
$untrusted_issuer$;

-- Stage 7 tranche 11 organizer-owner positive tests: all four guarded RPCs
-- must accept a real Better Auth organizer membership, then stop at safe
-- business boundaries without publishing, releasing, or grading any row.
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  TRUE
);
DO $stage7_tranche11_organizer_positive$
DECLARE
  v_error text;
  v_result jsonb;
  v_row_count integer;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.finalize_attempt_manual(
      '77777777-7777-4777-8777-777777777781'::uuid,
      1::numeric,
      'Stage 7 organizer authorization probe'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_FINALIZABLE' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ORGANIZER_RPC_SCOPE_FAILED:finalize_attempt_manual:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  SELECT count(*)::integer
  INTO v_row_count
  FROM public.get_attempt_grading_limits(
    '77777777-7777-4777-8777-777777777782'::uuid
  );
  -- An empty grading projection is valid for this fixture; reaching the
  -- function result proves the organizer-scoped attempt lookup succeeded.

  v_result := public.publish_competition_results(
    '44444444-4444-4444-8444-444444444441'::uuid
  );
  IF v_result ->> 'already_published' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ORGANIZER_RPC_SCOPE_FAILED:publish_competition_results:%',
      v_result;
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.release_organizer_competition(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'COMPETITION_NOT_DRAFT' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_ORGANIZER_RPC_SCOPE_FAILED:release_organizer_competition:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche11_organizer_positive$;

-- A different Better Auth student has no membership in this organizer. The
-- same existing protected UUIDs must be indistinguishable from absent rows.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  TRUE
);
DO $stage7_tranche11_unrelated_user$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.finalize_attempt_manual(
      '77777777-7777-4777-8777-777777777781'::uuid,
      1::numeric,
      'Stage 7 unrelated Better Auth user probe'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OUTSIDER_RPC_SCOPE_FAILED:finalize_attempt_manual:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.get_attempt_grading_limits(
      '77777777-7777-4777-8777-777777777782'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OUTSIDER_RPC_SCOPE_FAILED:get_attempt_grading_limits:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.publish_competition_results(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'COMPETITION_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OUTSIDER_RPC_SCOPE_FAILED:publish_competition_results:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.release_organizer_competition(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'COMPETITION_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE3_BETTER_AUTH_OUTSIDER_RPC_SCOPE_FAILED:release_organizer_competition:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche11_unrelated_user$;


-- Stage 7 tranche 12: canonical competition result RPCs must reject legacy
-- issuers before participant reads, retain owner/Admin access, deny IDOR, and
-- withhold attempt score/rank until official result publication.
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'ffffffff-ffff-4fff-8fff-fffffffffff6',
  TRUE
);
DO $stage7_tranche12_legacy_issuer$
DECLARE
  v_error text;
BEGIN
  v_error := pg_temp.stage3_user_rpc_call_error(
    'public.get_canonical_competition_result(uuid)'
  );
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_LEGACY_DIRECT_RESULT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := pg_temp.stage3_user_rpc_call_error(
    'public.get_my_canonical_competition_result(uuid)'
  );
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_LEGACY_MY_RESULT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche12_legacy_issuer$;

-- The real Better Auth participant can read their own published result through
-- the frontend wrapper and direct RPC; the same score remains hidden before
-- publication even for the same valid owner identity.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'ffffffff-ffff-4fff-8fff-fffffffffff6',
  TRUE
);
DO $stage7_tranche12_participant_positive$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.get_my_canonical_competition_result(
    '33333333-3333-4333-8333-333333333333'::uuid
  );
  IF v_result ->> 'participant_id' IS DISTINCT FROM
     '55555555-5555-4555-8555-555555555552'
     OR v_result #>> '{attempt,score}' IS DISTINCT FROM '92'
     OR v_result ->> 'published' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_MY_PUBLISHED_RESULT_FAILED:%', v_result;
  END IF;

  v_result := public.get_canonical_competition_result(
    '55555555-5555-4555-8555-555555555552'::uuid
  );
  IF v_result #>> '{attempt,score}' IS DISTINCT FROM '92'
     OR v_result ->> 'published' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_DIRECT_OWNER_RESULT_FAILED:%', v_result;
  END IF;

  v_result := public.get_canonical_competition_result(
    '55555555-5555-4555-8555-555555555553'::uuid
  );
  IF v_result ->> 'published' IS DISTINCT FROM 'false'
     OR v_result -> 'attempt' IS DISTINCT FROM 'null'::jsonb
     OR v_result ->> 'rank' IS NOT NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_UNPUBLISHED_SCORE_LEAK:%', v_result;
  END IF;
END;
$stage7_tranche12_participant_positive$;

-- A valid Better Auth student cannot read another participant's private result.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  TRUE
);
DO $stage7_tranche12_unrelated_user$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.get_canonical_competition_result(
      '55555555-5555-4555-8555-555555555552'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'NOT_AUTHORIZED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_CROSS_PARTICIPANT_RESULT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.get_canonical_competition_result(
      current_setting('stage7.tranche12.canonical_participant_id')::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'NOT_AUTHORIZED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_COLLECTIVE_IDOR_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche12_unrelated_user$;

-- Admin access remains available through the issuer-gated Admin helper.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);
DO $stage7_tranche12_admin_positive$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.get_canonical_competition_result(
    '55555555-5555-4555-8555-555555555552'::uuid
  );
  IF v_result #>> '{attempt,score}' IS DISTINCT FROM '92'
     OR v_result ->> 'published' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_ADMIN_RESULT_FAILED:%', v_result;
  END IF;
END;
$stage7_tranche12_admin_positive$;

-- A non-Admin Better Auth teacher who manages a collective roster may read
-- the official result for that collective participant, but not another user's.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'ffffffff-ffff-4fff-8fff-fffffffffff6',
  TRUE
);
DO $stage7_tranche12_collective_manager_positive$
DECLARE
  v_canonical_participant_id uuid;
  v_result jsonb;
BEGIN
  SELECT id INTO v_canonical_participant_id
  FROM public.participants
  WHERE collective_participant_id = '66666666-6666-4666-8666-666666666682'::uuid;

  IF v_canonical_participant_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_COLLECTIVE_CANONICAL_PARTICIPANT_MISSING';
  END IF;

  v_result := public.get_canonical_competition_result(v_canonical_participant_id);
  IF v_result ->> 'participant_type' IS DISTINCT FROM 'COLLECTIVE'
     OR v_result #>> '{attempt,score}' IS DISTINCT FROM '87'
     OR v_result ->> 'published' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE12_COLLECTIVE_OWNER_RESULT_FAILED:%', v_result;
  END IF;
END;
$stage7_tranche12_collective_manager_positive$;


-- Stage 7 tranche 13: Admin/organizer entitlement reads and currency logs.
-- The fixture has no imported auth.users or currency-log rows, so the tests
-- assert caller authorization, owner scoping and successful valid paths while
-- keeping all state inside this outer rollback-only transaction.
RESET ROLE;
SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  TRUE
);

DO $stage7_tranche13_legacy_issuer$
DECLARE
  v_count integer;
  v_error text;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.get_all_currency_logs(100);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_LEGACY_ALL_CURRENCY_LOGS_LEAKED:%', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.get_user_currency_logs(auth.uid(), 50);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_LEGACY_SELF_CURRENCY_LOGS_LEAKED:%', v_count;
  END IF;

  v_error := pg_temp.stage3_user_rpc_call_error(
    'public.get_active_organizer_entitlements(uuid)'
  );
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_LEGACY_ENTITLEMENTS_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;

  v_error := pg_temp.stage3_user_rpc_call_error(
    'public.get_organizer_effective_plan(uuid)'
  );
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_LEGACY_EFFECTIVE_PLAN_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;

  v_error := pg_temp.stage3_user_rpc_call_error(
    'public.get_organizer_competition_quota(uuid)'
  );
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_LEGACY_COMPETITION_QUOTA_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche13_legacy_issuer$;

-- Better Auth Admin retains the admin log and organizer plan/quota reads.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

DO $stage7_tranche13_admin_positive$
DECLARE
  v_count integer;
  v_plan text;
  v_quota record;
BEGIN
  PERFORM * FROM public.get_all_currency_logs(100);
  PERFORM * FROM public.get_user_currency_logs(auth.uid(), 50);

  SELECT count(*) INTO v_count
  FROM public.get_active_organizer_entitlements(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_count < 2 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ADMIN_ENTITLEMENTS_MISSING:%', v_count;
  END IF;

  SELECT plan_code INTO v_plan
  FROM public.get_organizer_effective_plan(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_plan IS DISTINCT FROM 'FREE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ADMIN_EFFECTIVE_PLAN_FAILED:%',
      COALESCE(v_plan, 'NULL');
  END IF;

  SELECT * INTO v_quota
  FROM public.get_organizer_competition_quota(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_quota.plan_code IS DISTINCT FROM 'FREE'
     OR v_quota.is_admin IS DISTINCT FROM TRUE
     OR v_quota.can_publish IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ADMIN_COMPETITION_QUOTA_FAILED:%',
      row_to_json(v_quota);
  END IF;
END;
$stage7_tranche13_admin_positive$;

-- The active Better Auth organizer owner may inspect only their own plan,
-- entitlements and publication quota; a different authenticated user cannot.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  TRUE
);

DO $stage7_tranche13_organizer_positive$
DECLARE
  v_count integer;
  v_plan text;
  v_quota record;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.get_active_organizer_entitlements(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_count < 2 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ORGANIZER_ENTITLEMENTS_MISSING:%', v_count;
  END IF;

  SELECT plan_code INTO v_plan
  FROM public.get_organizer_effective_plan(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_plan IS DISTINCT FROM 'FREE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ORGANIZER_EFFECTIVE_PLAN_FAILED:%',
      COALESCE(v_plan, 'NULL');
  END IF;

  SELECT * INTO v_quota
  FROM public.get_organizer_competition_quota(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_quota.plan_code IS DISTINCT FROM 'FREE'
     OR v_quota.is_admin IS DISTINCT FROM FALSE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_ORGANIZER_COMPETITION_QUOTA_FAILED:%',
      row_to_json(v_quota);
  END IF;

  PERFORM * FROM public.get_user_currency_logs(auth.uid(), 50);
END;
$stage7_tranche13_organizer_positive$;

-- An unrelated Better Auth student cannot inspect a different organizer's
-- entitlements, effective plan or publication quota, nor another user's logs.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  TRUE
);

DO $stage7_tranche13_unrelated_user$
DECLARE
  v_error text;
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.get_user_currency_logs(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
    50
  );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_FOREIGN_CURRENCY_LOGS_LEAKED:%', v_count;
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.get_active_organizer_entitlements(
      '77777777-7777-4777-8777-777777777791'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_FOREIGN_ENTITLEMENTS_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.get_organizer_effective_plan(
      '77777777-7777-4777-8777-777777777791'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_FOREIGN_EFFECTIVE_PLAN_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.get_organizer_competition_quota(
      '77777777-7777-4777-8777-777777777791'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE13_FOREIGN_COMPETITION_QUOTA_ALLOWED:%',
      COALESCE(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche13_unrelated_user$;



-- Stage 7 tranche 14: exam activity, grading and organizer preview must
-- reject legacy issuers before protected reads/locks, retain owner/Admin
-- access, and deny unrelated Better Auth identities.
RESET ROLE;
SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

DO $stage7_tranche14_legacy_issuer$
DECLARE
  v_signature text;
  v_error text;
BEGIN
  FOREACH v_signature IN ARRAY ARRAY[
    'public.get_linear_exam_activity(uuid,integer,integer)',
    'public.grade_competition_attempt(uuid)',
    'public.grade_essay_similarity(uuid,uuid)',
    'public.save_manual_grading_item(uuid,numeric,text)',
    'public.start_organizer_exam_preview(uuid)'
  ] LOOP
    v_error := pg_temp.stage3_user_rpc_call_error(v_signature);
    IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE14_LEGACY_ISSUER_ALLOWED:%:%',
        v_signature, coalesce(v_error, 'NO_ERROR');
    END IF;
  END LOOP;
END;
$stage7_tranche14_legacy_issuer$;

-- The real organizer owner can inspect activity and reach the safe
-- business-state boundary for grading and preview without mutating attempts.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  TRUE
);

DO $stage7_tranche14_organizer_owner$
DECLARE
  v_activity jsonb;
  v_attempt public.attempts%rowtype;
  v_error text;
  v_preview_report jsonb;
BEGIN
  v_activity := public.get_linear_exam_activity(
    '44444444-4444-4444-8444-444444444441'::uuid, 100, 0
  );
  IF v_activity ->> 'competition_id' IS DISTINCT FROM
     '44444444-4444-4444-8444-444444444441'
     OR jsonb_typeof(v_activity -> 'participants') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_ACTIVITY_FAILED:%', v_activity;
  END IF;

  v_attempt := public.grade_competition_attempt(
    '77777777-7777-4777-8777-777777777781'::uuid
  );
  IF v_attempt.id IS DISTINCT FROM '77777777-7777-4777-8777-777777777781'::uuid
     OR v_attempt.status::text IS DISTINCT FROM 'FINALIZED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_GRADE_ATTEMPT_FAILED:%', row_to_json(v_attempt);
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.grade_essay_similarity(
      '77777777-7777-4777-8777-777777777781'::uuid,
      '77777777-7777-4777-8777-777777777797'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_GRADABLE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_AI_GRADE_SCOPE_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.save_manual_grading_item(
      '88888888-8888-4888-8888-888888888893'::uuid,
      0,
      'Rollback-only owner authorization probe'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_GRADABLE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_MANUAL_GRADE_SCOPE_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.start_organizer_exam_preview(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PREVIEW_REQUIRES_DRAFT_COMPETITION' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_PREVIEW_SCOPE_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_preview_report := public.get_organizer_exam_preview_report(
    '77777777-7777-4777-8777-777777777783'::uuid
  );
  IF v_preview_report->>'attempt_id' IS DISTINCT FROM '77777777-7777-4777-8777-777777777783'
     OR jsonb_array_length(coalesce(v_preview_report->'questions', '[]'::jsonb)) <> 1
     OR v_preview_report->'questions'->0->'answer_key'->'correct_option_ids'->>0
          IS DISTINCT FROM 'preview-correct-option'
     OR v_preview_report->'questions'->0->'answer_key'->>'answer_key'
          IS DISTINCT FROM 'preview-answer-key-secret' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_OWNER_PREVIEW_REPORT_FAILED:%', v_preview_report;
  END IF;
END;
$stage7_tranche14_organizer_owner$;

-- Admin access remains available for the same exam/activity and grading scope.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

DO $stage7_tranche14_admin_positive$
DECLARE
  v_activity jsonb;
  v_attempt public.attempts%rowtype;
  v_error text;
BEGIN
  v_activity := public.get_linear_exam_activity(
    '44444444-4444-4444-8444-444444444441'::uuid, 100, 0
  );
  IF v_activity ->> 'competition_id' IS DISTINCT FROM
     '44444444-4444-4444-8444-444444444441' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_ACTIVITY_FAILED:%', v_activity;
  END IF;

  v_attempt := public.grade_competition_attempt(
    '77777777-7777-4777-8777-777777777781'::uuid
  );
  IF v_attempt.status::text IS DISTINCT FROM 'FINALIZED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_GRADE_ATTEMPT_FAILED:%', row_to_json(v_attempt);
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.grade_essay_similarity(
      '77777777-7777-4777-8777-777777777781'::uuid,
      '77777777-7777-4777-8777-777777777797'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_GRADABLE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_AI_GRADE_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.save_manual_grading_item(
      '88888888-8888-4888-8888-888888888893'::uuid,
      0,
      'Rollback-only Admin authorization probe'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_GRADABLE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_MANUAL_GRADE_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.start_organizer_exam_preview(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PREVIEW_REQUIRES_DRAFT_COMPETITION' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_PREVIEW_FAILED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.get_organizer_exam_preview_report(
      '77777777-7777-4777-8777-777777777783'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PREVIEW_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_ADMIN_PREVIEW_REPORT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche14_admin_positive$;

-- An unrelated Better Auth student cannot inspect or invoke any organizer
-- exam, grading, manual-grading or preview entrypoint.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  TRUE
);

DO $stage7_tranche14_unrelated_user$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.get_linear_exam_activity(
      '44444444-4444-4444-8444-444444444441'::uuid, 100, 0
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FORBIDDEN' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_ACTIVITY_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_get_attempt_investigation(
      '77777777-7777-4777-8777-777777777781'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ADMIN_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_NON_ADMIN_INVESTIGATION_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_get_monitoring_dashboard(
      NULL::uuid, NULL::text, NULL::text, 25, 0
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ADMIN_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_NON_ADMIN_MONITORING_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.grade_competition_attempt(
      '77777777-7777-4777-8777-777777777781'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FORBIDDEN' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_GRADE_ATTEMPT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.grade_essay_similarity(
      '77777777-7777-4777-8777-777777777781'::uuid,
      '77777777-7777-4777-8777-777777777797'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FORBIDDEN' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_AI_GRADE_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.save_manual_grading_item(
      '88888888-8888-4888-8888-888888888893'::uuid,
      0,
      'Rollback-only outsider authorization probe'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'GRADING_ITEM_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_MANUAL_GRADE_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.start_organizer_exam_preview(
      '44444444-4444-4444-8444-444444444441'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'NOT_AUTHORIZED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_PREVIEW_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.get_organizer_exam_preview_report(
      '77777777-7777-4777-8777-777777777783'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PREVIEW_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE14_FOREIGN_PREVIEW_REPORT_ALLOWED:%',
      coalesce(v_error, 'NO_ERROR');
  END IF;
END;
$stage7_tranche14_unrelated_user$;



-- Stage 7 tranche 15: Admin-only RPCs rely on the shared current_user_is_admin
-- -> current_user_has_role -> current_user_is_better_auth chain. Seed one plan
-- row only in this transaction so organizer creation/plan assignment can be
-- exercised without importing Production catalog data. Production constrains
-- plan_code to FREE, PREMIUM, or PRO; use PRO on this empty schema-only restore
-- and fail closed if that key unexpectedly exists.
RESET ROLE;

DO $stage7_tranche15_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.plan_catalog
    WHERE plan_code = 'PRO'
  ) OR EXISTS (
    SELECT 1 FROM public.organizers
    WHERE owner_user_id = 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
  ) OR EXISTS (
    SELECT 1 FROM public.organizers
    WHERE slug = 'stage7-tranche15-fixture'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE username = 'stage7t15target'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FIXTURE_UUID_OR_KEY_COLLISION';
  END IF;
END;
$stage7_tranche15_fixture_preflight$;

INSERT INTO public.plan_catalog (plan_code, name, is_active)
VALUES ('PRO', 'Stage 7 Tranche 15 Synthetic Plan', TRUE);

SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

DO $stage7_tranche15_legacy_issuer$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.admin_adjust_user_currency(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid, 'xp', 1, 'Stage 7 T15 legacy issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'Unauthorized: only admins can adjust currency.' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_LEGACY_CURRENCY_ADJUST_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_bulk_adjust_currency(
      ARRAY['dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid],
      'edu_coin', 1, 'Stage 7 T15 legacy issuer bulk probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'Unauthorized: only admins can bulk adjust currency.' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_LEGACY_BULK_CURRENCY_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_assign_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid,
      'PRO', clock_timestamp(), clock_timestamp() + interval '30 days'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_LEGACY_PLAN_ASSIGN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_change_username(
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
      'stage7t15legacyname', 'Stage 7 T15 legacy issuer probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_LEGACY_USERNAME_CHANGE_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.admin_create_organizer(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
      'Stage 7 T15 Legacy Organizer',
      'stage7-t15-legacy-organizer'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_LEGACY_ORGANIZER_CREATE_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;
END;
$stage7_tranche15_legacy_issuer$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  TRUE
);

DO $stage7_tranche15_unrelated_user$
DECLARE
  v_error text;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.admin_adjust_user_currency(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid, 'xp', 1, 'Stage 7 T15 outsider probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'Unauthorized: only admins can adjust currency.' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FOREIGN_CURRENCY_ADJUST_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_bulk_adjust_currency(
      ARRAY['dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid],
      'edu_coin', 1, 'Stage 7 T15 outsider bulk probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'Unauthorized: only admins can bulk adjust currency.' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FOREIGN_BULK_CURRENCY_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_assign_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid,
      'PRO', clock_timestamp(), clock_timestamp() + interval '30 days'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FOREIGN_PLAN_ASSIGN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.admin_change_username(
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
      'stage7t15outsidername', 'Stage 7 T15 outsider probe'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FOREIGN_USERNAME_CHANGE_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.admin_create_organizer(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
      'Stage 7 T15 Outsider Organizer',
      'stage7-t15-outsider-organizer'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_FOREIGN_ORGANIZER_CREATE_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;
END;
$stage7_tranche15_unrelated_user$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  TRUE
);

DO $stage7_tranche15_admin_positive$
DECLARE
  v_before_xp bigint;
  v_before_coin bigint;
  v_adjustment jsonb;
  v_bulk jsonb;
  v_profile public.profiles%ROWTYPE;
  v_created_organizer record;
  v_assigned_plan public.organizer_plans%ROWTYPE;
  v_owner_membership_count integer;
BEGIN
  SELECT total_xp, edu_coin
  INTO v_before_xp, v_before_coin
  FROM public.profiles
  WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_TARGET_PROFILE_MISSING';
  END IF;

  SELECT public.admin_adjust_user_currency(
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
    'xp', 3, 'Stage 7 T15 rollback-only Admin currency adjustment'
  ) INTO v_adjustment;
  IF (v_adjustment ->> 'balance_after')::bigint IS DISTINCT FROM coalesce(v_before_xp,0) + 3 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_CURRENCY_ADJUST_FAILED:%', v_adjustment;
  END IF;

  SELECT public.admin_bulk_adjust_currency(
    ARRAY['dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid],
    'edu_coin', 5, 'Stage 7 T15 rollback-only Admin bulk adjustment'
  ) INTO v_bulk;
  IF (v_bulk ->> 'success')::integer IS DISTINCT FROM 1
     OR (v_bulk ->> 'failed')::integer IS DISTINCT FROM 0
     OR (v_bulk -> 'results' -> 0 ->> 'new')::bigint IS DISTINCT FROM coalesce(v_before_coin,0) + 5 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_BULK_CURRENCY_FAILED:%', v_bulk;
  END IF;

  SELECT * INTO v_profile
  FROM public.admin_change_username(
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
    'stage7t15target',
    'Stage 7 T15 rollback-only Admin username change'
  );
  IF v_profile.id IS DISTINCT FROM 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
     OR v_profile.username IS DISTINCT FROM 'stage7t15target' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_USERNAME_CHANGE_FAILED:%', row_to_json(v_profile);
  END IF;

  SELECT * INTO v_created_organizer
  FROM public.admin_create_organizer(
    'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid,
    'Stage 7 Tranche 15 Synthetic Organizer',
    'stage7-tranche15-fixture'
  );
  IF v_created_organizer.id IS NULL
     OR v_created_organizer.slug IS DISTINCT FROM 'stage7-tranche15-fixture'
     OR length(v_created_organizer.access_code) <> 10 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_ORGANIZER_CREATE_FAILED:%', row_to_json(v_created_organizer);
  END IF;

  SELECT count(*) INTO v_owner_membership_count
  FROM public.organizer_members
  WHERE organizer_id = v_created_organizer.id
    AND user_id = 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid
    AND member_role = 'owner'
    AND role = 'owner'
    AND is_active IS TRUE
    AND status = 'ACTIVE';
  IF v_owner_membership_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_OWNER_MEMBERSHIP_FAILED:%', v_owner_membership_count;
  END IF;

  PERFORM set_config('stage7.tranche15.organizer_id', v_created_organizer.id::text, TRUE);
  PERFORM set_config('stage7.tranche15.access_code', v_created_organizer.access_code, TRUE);

  SELECT * INTO v_assigned_plan
  FROM public.admin_assign_organizer_plan(
    v_created_organizer.id,
    'PRO',
    clock_timestamp(),
    clock_timestamp() + interval '30 days'
  );
  IF v_assigned_plan.organizer_id IS DISTINCT FROM v_created_organizer.id
     OR v_assigned_plan.plan_code IS DISTINCT FROM 'PRO'
     OR v_assigned_plan.is_active IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ADMIN_PLAN_ASSIGN_FAILED:%', row_to_json(v_assigned_plan);
  END IF;
END;
$stage7_tranche15_admin_positive$;

-- The caller-facing RPC test remains under authenticated Admin. Inspect the
-- private credential table only after restoring the disposable database owner.
RESET ROLE;
DO $stage7_tranche15_access_code_hash_only$
DECLARE
  v_organizer_id uuid := nullif(current_setting('stage7.tranche15.organizer_id', TRUE), '')::uuid;
  v_access_code text := current_setting('stage7.tranche15.access_code', TRUE);
  v_stored_access_code text;
  v_code_hash text;
BEGIN
  IF v_organizer_id IS NULL OR v_access_code IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ACCESS_CODE_FIXTURE_MISSING';
  END IF;
  SELECT access_code INTO v_stored_access_code
  FROM public.organizers
  WHERE id = v_organizer_id;
  SELECT code_hash INTO v_code_hash
  FROM private.organizer_access_codes
  WHERE organizer_id = v_organizer_id;
  IF v_stored_access_code IS DISTINCT FROM 'SECURED'
     OR v_code_hash IS NULL
     OR length(v_code_hash) < 30
     OR v_code_hash = v_access_code
     OR extensions.crypt(v_access_code, v_code_hash) IS DISTINCT FROM v_code_hash THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE15_ACCESS_CODE_NOT_HASH_ONLY';
  END IF;
END;
$stage7_tranche15_access_code_hash_only$;

-- Stage 7 Tranche 16: organizer result, registration and plan RPC issuer/scope boundary.
-- All fixtures are synthetic and the outer transaction remains rollback-only.
SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', TRUE);

DO $stage7_tranche16_legacy_issuer$
DECLARE
  v_error text;
  v_count integer;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.get_organizer_competition_result_overview(
      '44444444-4444-4444-8444-444444444441'::uuid, 20, 0
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_LEGACY_OVERVIEW_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_organizer_registrations('77777777-7777-4777-8777-777777777791'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_LEGACY_REGISTRATIONS_LEAKED:%', v_count;
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.review_registration(
      '66666666-6666-4666-8666-666666666691'::uuid, 'APPROVED', NULL
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_LEGACY_REVIEW_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.choose_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid, 'FREE'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_LEGACY_PLAN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.request_custom_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '{"features":["competition_create"],"quantities":{"competition_create":1}}'::jsonb,
      'Stage 7 Tranche 16 legacy issuer probe',
      '081234567890'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_LEGACY_CUSTOM_PLAN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;
END;
$stage7_tranche16_legacy_issuer$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', TRUE);

DO $stage7_tranche16_unrelated_user$
DECLARE
  v_error text;
  v_count integer;
BEGIN
  v_error := NULL;
  BEGIN
    PERFORM public.get_organizer_competition_result_overview(
      '44444444-4444-4444-8444-444444444441'::uuid, 20, 0
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'COMPETITION_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_FOREIGN_OVERVIEW_DISCLOSED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_organizer_registrations('77777777-7777-4777-8777-777777777791'::uuid);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_FOREIGN_REGISTRATIONS_LEAKED:%', v_count;
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.review_registration(
      '66666666-6666-4666-8666-666666666691'::uuid, 'APPROVED', NULL
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'REGISTRATION_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_FOREIGN_REVIEW_DISCLOSED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.choose_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid, 'FREE'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_FOREIGN_PLAN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;

  v_error := NULL;
  BEGIN
    PERFORM public.request_custom_organizer_plan(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '{"features":["competition_create"],"quantities":{"competition_create":1}}'::jsonb,
      'Stage 7 Tranche 16 unrelated user probe',
      '081234567890'
    );
  EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_FOREIGN_CUSTOM_PLAN_ALLOWED:%', coalesce(v_error,'NO_ERROR');
  END IF;
END;
$stage7_tranche16_unrelated_user$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', TRUE);

DO $stage7_tranche16_owner_positive$
DECLARE
  v_overview jsonb;
  v_count integer;
  v_registration public.registrations;
  v_plan public.organizer_plans;
  v_request public.organizer_custom_plan_requests;
BEGIN
  v_overview := public.get_organizer_competition_result_overview(
    '44444444-4444-4444-8444-444444444441'::uuid, 20, 0
  );
  IF v_overview->'competition'->>'slug' IS DISTINCT FROM 'stage7-organizer-scope-probe'
     OR jsonb_typeof(v_overview->'results') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_OWNER_OVERVIEW_FAILED:%', v_overview;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_organizer_registrations('77777777-7777-4777-8777-777777777791'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_OWNER_REGISTRATIONS_FAILED:%', v_count;
  END IF;

  SELECT * INTO v_registration
  FROM public.review_registration(
    '66666666-6666-4666-8666-666666666691'::uuid, 'APPROVED', NULL
  );
  IF v_registration.id IS DISTINCT FROM '66666666-6666-4666-8666-666666666691'::uuid
     OR v_registration.status::text IS DISTINCT FROM 'ACTIVE'
     OR v_registration.approved_by IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_OWNER_REVIEW_FAILED:%', row_to_json(v_registration);
  END IF;

  SELECT * INTO v_plan
  FROM public.choose_organizer_plan(
    '77777777-7777-4777-8777-777777777791'::uuid, 'FREE'
  );
  IF v_plan.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_plan.plan_code IS DISTINCT FROM 'FREE'
     OR v_plan.is_active IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_OWNER_PLAN_FAILED:%', row_to_json(v_plan);
  END IF;

  SELECT * INTO v_request
  FROM public.request_custom_organizer_plan(
    '77777777-7777-4777-8777-777777777791'::uuid,
    '{"features":["competition_create"],"quantities":{"competition_create":1}}'::jsonb,
    'Stage 7 Tranche 16 owner custom plan probe',
    '081234567890'
  );
  IF v_request.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_request.requester_user_id IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
     OR v_request.status IS DISTINCT FROM 'PENDING' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_OWNER_CUSTOM_PLAN_FAILED:%', row_to_json(v_request);
  END IF;
END;
$stage7_tranche16_owner_positive$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', TRUE);

DO $stage7_tranche16_admin_positive$
DECLARE
  v_overview jsonb;
  v_count integer;
  v_registration public.registrations;
  v_plan public.organizer_plans;
  v_request public.organizer_custom_plan_requests;
BEGIN
  v_overview := public.get_organizer_competition_result_overview(
    '44444444-4444-4444-8444-444444444441'::uuid, 20, 0
  );
  IF v_overview->'competition'->>'slug' IS DISTINCT FROM 'stage7-organizer-scope-probe' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_ADMIN_OVERVIEW_FAILED:%', v_overview;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.list_organizer_registrations('77777777-7777-4777-8777-777777777791'::uuid);
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_ADMIN_REGISTRATIONS_FAILED:%', v_count;
  END IF;

  SELECT * INTO v_registration
  FROM public.review_registration(
    '66666666-6666-4666-8666-666666666691'::uuid,
    'REJECTED',
    'Stage 7 Tranche 16 rollback-only Admin review'
  );
  IF v_registration.status::text IS DISTINCT FROM 'REJECTED'
     OR v_registration.approved_by IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
     OR v_registration.rejection_reason IS DISTINCT FROM 'Stage 7 Tranche 16 rollback-only Admin review' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_ADMIN_REVIEW_FAILED:%', row_to_json(v_registration);
  END IF;

  SELECT * INTO v_plan
  FROM public.choose_organizer_plan(
    '77777777-7777-4777-8777-777777777791'::uuid, 'FREE'
  );
  IF v_plan.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_plan.plan_code IS DISTINCT FROM 'FREE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_ADMIN_PLAN_FAILED:%', row_to_json(v_plan);
  END IF;

  SELECT * INTO v_request
  FROM public.request_custom_organizer_plan(
    '77777777-7777-4777-8777-777777777791'::uuid,
    '{"features":["competition_create"],"quantities":{"competition_create":1}}'::jsonb,
    'Stage 7 Tranche 16 Admin custom plan probe',
    '081234567891'
  );
  IF v_request.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_request.requester_user_id IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
     OR v_request.status IS DISTINCT FROM 'PENDING' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE16_ADMIN_CUSTOM_PLAN_FAILED:%', row_to_json(v_request);
  END IF;
END;
$stage7_tranche16_admin_positive$;

DO $stage7_transition_competition_caller_acceptance$
DECLARE
  v_comp public.competitions;
  v_error text;
BEGIN
  -- The established synthetic organizer owner may perform an allowed
  -- transition on their own competition under the exact Better Auth issuer.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);
  SELECT * INTO v_comp
  FROM public.transition_competition(
    '44444444-4444-4444-8444-444444444441'::uuid,
    'SUSPENDED'::public.competition_status,
    'Stage 7 owner transition authorization probe'
  );
  IF v_comp.id IS DISTINCT FROM '44444444-4444-4444-8444-444444444441'::uuid
     OR v_comp.status IS DISTINCT FROM 'SUSPENDED'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANSITION_COMPETITION_OWNER_FAILED:%',row_to_json(v_comp);
  END IF;

  -- A different Better Auth student has no membership and must not restore
  -- or otherwise transition the organizer's competition.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',TRUE);
  v_error := NULL;
  BEGIN
    PERFORM public.transition_competition(
      '44444444-4444-4444-8444-444444444441'::uuid,
      'RESULT_PUBLISHED'::public.competition_status,
      'Stage 7 outsider transition must be denied'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_TRANSITION_COMPETITION_OUTSIDER_NOT_DENIED:%',coalesce(v_error,'NO_ERROR');
  END IF;

  -- The same real organizer owner UUID is not trusted when the token issuer
  -- is Supabase Auth rather than the configured Better Auth issuer.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);
  v_error := NULL;
  BEGIN
    PERFORM public.transition_competition(
      '44444444-4444-4444-8444-444444444441'::uuid,
      'RESULT_PUBLISHED'::public.competition_status,
      'Stage 7 legacy issuer transition must be denied'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANSITION_COMPETITION_LEGACY_ISSUER_NOT_DENIED:%',coalesce(v_error,'NO_ERROR');
  END IF;

  -- An active Admin using Better Auth retains the documented override path.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);
  SELECT * INTO v_comp
  FROM public.transition_competition(
    '44444444-4444-4444-8444-444444444441'::uuid,
    'RESULT_PUBLISHED'::public.competition_status,
    'Stage 7 Admin transition authorization probe'
  );
  IF v_comp.status IS DISTINCT FROM 'RESULT_PUBLISHED'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANSITION_COMPETITION_ADMIN_FAILED:%',row_to_json(v_comp);
  END IF;
END;
$stage7_transition_competition_caller_acceptance$;

DO $stage7_payment_issuer_owner_scope_acceptance$
DECLARE
  v_error text;
  v_order public.orders;
BEGIN
  -- The manager of the private, published collective result can create their
  -- own certificate order using the exact Better Auth issuer.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'ffffffff-ffff-4fff-8fff-fffffffffff6',
    TRUE
  );

  BEGIN
    SELECT * INTO v_order
    FROM public.create_collective_certificate_order_with_proof(
      '88888888-8888-4888-8888-888888888894'::uuid,
      'BANK_TRANSFER',
      'https://proof.invalid/stage7-owner-scope',
      NULL, NULL, NULL, NULL, NULL, '081234567890'
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_OWNER_POSITIVE_FAILED:%', SQLERRM;
  END;

  IF v_order.id IS NULL
     OR v_order.user_id IS DISTINCT FROM 'ffffffff-ffff-4fff-8fff-fffffffffff6'::uuid THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_OWNER_SCOPE_RESULT_MISMATCH:%', row_to_json(v_order);
  END IF;

  -- A different valid Better Auth identity is denied at the certificate
  -- owner check, before the RPC reads payment methods or gateway settings.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_collective_certificate_order_with_proof(
      '88888888-8888-4888-8888-888888888894'::uuid,
      'BANK_TRANSFER',
      'https://proof.invalid/stage7-foreign-scope',
      NULL, NULL, NULL, NULL, NULL, '081234567890'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FORBIDDEN' THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_FOREIGN_OWNER_NOT_DENIED:%', coalesce(v_error,'<no error>');
  END IF;

  -- The actual manager UUID is still rejected when its issuer is legacy
  -- Supabase Auth rather than the configured Better Auth issuer.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff6","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'ffffffff-ffff-4fff-8fff-fffffffffff6',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_collective_certificate_order_with_proof(
      '88888888-8888-4888-8888-888888888894'::uuid,
      'BANK_TRANSFER',
      'https://proof.invalid/stage7-legacy-scope',
      NULL, NULL, NULL, NULL, NULL, '081234567890'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_CERTIFICATE_LEGACY_ISSUER_NOT_DENIED:%', coalesce(v_error,'<no error>');
  END IF;

  -- Organizer owner, foreign user, legacy issuer and Admin override all use
  -- a deliberately absent plan code: PLAN_NOT_AVAILABLE proves the relevant
  -- issuer/role/membership gate passed without inserting or activating an order.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_organizer_plan_order(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '__STAGE7_NO_SUCH_PLAN__',
      'MONTHLY',
      NULL, NULL, NULL, NULL, '{}'::jsonb,
      NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PLAN_NOT_AVAILABLE' THEN
    RAISE EXCEPTION 'STAGE7_ORGANIZER_OWNER_SCOPE_FAILED:%', coalesce(v_error,'<no error>');
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_organizer_plan_order(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '__STAGE7_NO_SUCH_PLAN__',
      'MONTHLY',
      NULL, NULL, NULL, NULL, '{}'::jsonb,
      NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
    RAISE EXCEPTION 'STAGE7_ORGANIZER_FOREIGN_MEMBER_NOT_DENIED:%', coalesce(v_error,'<no error>');
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_organizer_plan_order(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '__STAGE7_NO_SUCH_PLAN__',
      'MONTHLY',
      NULL, NULL, NULL, NULL, '{}'::jsonb,
      NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_ORGANIZER_LEGACY_ISSUER_NOT_DENIED:%', coalesce(v_error,'<no error>');
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    TRUE
  );
  v_error := NULL;
  BEGIN
    PERFORM public.create_organizer_plan_order(
      '77777777-7777-4777-8777-777777777791'::uuid,
      '__STAGE7_NO_SUCH_PLAN__',
      'MONTHLY',
      NULL, NULL, NULL, NULL, '{}'::jsonb,
      NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PLAN_NOT_AVAILABLE' THEN
    RAISE EXCEPTION 'STAGE7_ORGANIZER_ADMIN_OVERRIDE_FAILED:%', coalesce(v_error,'<no error>');
  END IF;
END;
$stage7_payment_issuer_owner_scope_acceptance$;

RESET ROLE;

-- Tranche 35 synthetic social/referral rows are added only after the generic
-- issuer matrix. This keeps the fixture isolated from earlier acceptance
-- counts and guarantees the final ROLLBACK removes every write.
DO $stage7_tranche35_referral_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.referral_events
    WHERE (referrer_user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
       AND referred_user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid)
       OR (referrer_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
       AND referred_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid)
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_REFERRAL_FIXTURE_COLLISION';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.follows
    WHERE follower_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
      AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
  ) OR NOT EXISTS (
    SELECT 1 FROM public.follows
    WHERE follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
      AND following_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  ) OR NOT EXISTS (
    SELECT 1 FROM public.follows
    WHERE follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
      AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_FOLLOW_FIXTURE_MISSING';
  END IF;
  IF (SELECT status FROM public.follows
      WHERE follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
        AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid)
      IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_INCOMING_FOLLOW_FIXTURE_DRIFT';
  END IF;
  IF (SELECT is_public FROM public.profiles
      WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid) IS DISTINCT FROM FALSE
     OR (SELECT is_public FROM public.profiles
      WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_PROFILE_VISIBILITY_FIXTURE_DRIFT';
  END IF;
END;
$stage7_tranche35_referral_fixture_preflight$;

DELETE FROM public.follows
WHERE follower_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
  AND following_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid;

UPDATE public.follows
SET status = 'pending'
WHERE follower_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
  AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;

UPDATE public.follows
SET status = 'pending'
WHERE follower_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
  AND following_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid;

-- Make incoming D -> B pending so B can accept it after testing that
-- remove_follow(D) did not delete another user's incoming edge.
UPDATE public.follows
SET status = 'pending'
WHERE follower_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  AND following_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid;

INSERT INTO public.referral_events (
  referrer_user_id, referred_user_id, reward_amount, status, verified_at
) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
   'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 5, 'VERIFIED', now()),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
   'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid, 5, 'CREDITED', now());

SET LOCAL ROLE authenticated;

DO $stage7_tranche35_social_referral_acceptance$
DECLARE
  v_follow public.follows;
  v_first_id uuid;
  v_code text;
  v_code_again text;
  v_count integer;
  v_null_login_count integer;
  v_referral_ids uuid[];
  v_error text;
BEGIN
  -- A private target produces a pending request owned by the caller.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

  v_follow := public.create_follow_request('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_follow.follower_id IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
     OR v_follow.following_id IS DISTINCT FROM 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
     OR v_follow.status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_PRIVATE_FOLLOW_REQUEST_SCOPE_FAILED:%', row_to_json(v_follow);
  END IF;
  v_first_id := v_follow.id;

  -- Repeating the same request returns the existing request, not a duplicate.
  v_follow := public.create_follow_request('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_follow.id IS DISTINCT FROM v_first_id THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_FOLLOW_REQUEST_NOT_IDEMPOTENT';
  END IF;

  -- A user cannot accept/reject a request addressed to a different recipient.
  v_error := NULL;
  BEGIN
    PERFORM public.respond_follow_request('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, FALSE);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FOLLOW_REQUEST_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_FOREIGN_FOLLOW_RESPONSE_ALLOWED:%', coalesce(v_error,'<no error>');
  END IF;

  -- Only the recipient (A) can accept B's pending request.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',TRUE);
  v_follow := public.respond_follow_request('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, TRUE);
  IF v_follow.status IS DISTINCT FROM 'approved'
     OR v_follow.follower_id IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
     OR v_follow.following_id IS DISTINCT FROM 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_FOLLOW_REQUEST_ACCEPT_FAILED:%', row_to_json(v_follow);
  END IF;

  -- A second pending request is rejected only by its recipient (D).
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);
  v_follow := public.respond_follow_request('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, FALSE);
  IF v_follow.status IS DISTINCT FROM 'rejected'
     OR v_follow.follower_id IS DISTINCT FROM 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
     OR v_follow.following_id IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_FOLLOW_REQUEST_REJECT_FAILED:%', row_to_json(v_follow);
  END IF;
  v_error := NULL;
  BEGIN
    PERFORM public.respond_follow_request('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, FALSE);
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FOLLOW_REQUEST_NOT_FOUND' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_REJECTED_REQUEST_NOT_REMOVED:%', coalesce(v_error,'<no error>');
  END IF;

  -- B removes only its own outgoing edge; it cannot remove D -> B.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);
  PERFORM public.remove_follow('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  v_follow := public.create_follow_request('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid);
  IF v_follow.id IS NOT DISTINCT FROM v_first_id OR v_follow.status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_REMOVE_FOLLOW_DID_NOT_DELETE_OWN_EDGE:%', row_to_json(v_follow);
  END IF;
  v_follow := public.respond_follow_request('dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid, TRUE);
  IF v_follow.status IS DISTINCT FROM 'approved'
     OR v_follow.follower_id IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
     OR v_follow.following_id IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_REMOVE_FOLLOW_INCOMING_EDGE_DAMAGED:%', row_to_json(v_follow);
  END IF;

  -- A public target becomes approved immediately; duplicate invocation is
  -- idempotent and remains constrained to the caller's outgoing edge.
  v_follow := public.create_follow_request('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_follow.status IS DISTINCT FROM 'approved'
     OR v_follow.follower_id IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_PUBLIC_FOLLOW_REQUEST_FAILED:%', row_to_json(v_follow);
  END IF;
  v_first_id := v_follow.id;
  v_follow := public.create_follow_request('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid);
  IF v_follow.id IS DISTINCT FROM v_first_id THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_PUBLIC_FOLLOW_REQUEST_NOT_IDEMPOTENT';
  END IF;

  -- Referral-code creation is bound to the current Better Auth subject and
  -- stable across retries.
  v_code := public.ensure_referral_code();
  v_code_again := public.ensure_referral_code();
  IF v_code IS NULL OR length(v_code) < 8 OR v_code_again IS DISTINCT FROM v_code THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_REFERRAL_CODE_IDEMPOTENCY_FAILED';
  END IF;

  -- Verified referral details include only the calling referrer's rows and
  -- deliberately return NULL for the legacy auth.users last-login field.
  SELECT array_agg(referred_user_id ORDER BY referred_user_id),
         count(*) FILTER (WHERE last_login_at IS NULL)
    INTO v_referral_ids, v_null_login_count
  FROM public.get_my_verified_referrals();
  IF coalesce(array_length(v_referral_ids,1),0) <> 1
     OR v_referral_ids[1] IS DISTINCT FROM 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
     OR v_null_login_count <> 1 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_VERIFIED_REFERRAL_OWNER_SCOPE_FAILED:%:%',
      v_referral_ids, v_null_login_count;
  END IF;

  -- A different referrer receives only its own referred-user projection.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',TRUE);
  SELECT array_agg(referred_user_id ORDER BY referred_user_id)
    INTO v_referral_ids
  FROM public.get_my_verified_referrals();
  IF coalesce(array_length(v_referral_ids,1),0) <> 1
     OR v_referral_ids[1] IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE35_VERIFIED_REFERRAL_CROSS_OWNER_LEAK:%', v_referral_ids;
  END IF;
END;
$stage7_tranche35_social_referral_acceptance$;

-- Stage 7 Tranche 36: organizer competition, certificate serial and invite-code boundaries.
-- All identities and business rows are synthetic; the outer transaction rolls back.
RESET ROLE;

DO $stage7_tranche36_fixture_preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id='77777777-7777-4777-8777-777777777791'::uuid
      AND owner_user_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
  ) OR NOT EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id='77777777-7777-4777-8777-777777777795'::uuid
      AND owner_user_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
  ) OR NOT EXISTS (
    SELECT 1 FROM public.organizer_plans
    WHERE organizer_id='77777777-7777-4777-8777-777777777791'::uuid
      AND plan_code='FREE' AND is_active=TRUE
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE slug IN ('stage7-tranche36-organizer-competition','stage7-tranche36-admin-competition')
  ) OR EXISTS (
    SELECT 1 FROM public.organizer_serials
    WHERE organizer_id IN (
      '77777777-7777-4777-8777-777777777791'::uuid,
      '77777777-7777-4777-8777-777777777795'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM private.organizer_access_codes
    WHERE organizer_id IN (
      '77777777-7777-4777-8777-777777777791'::uuid,
      '77777777-7777-4777-8777-777777777795'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_FIXTURE_COLLISION_OR_MISSING';
  END IF;
END;
$stage7_tranche36_fixture_preflight$;

INSERT INTO public.plan_entitlements AS pe (plan_code, capability, limit_value, config)
VALUES ('FREE', 'certificate_serials', 10, '{}'::jsonb)
ON CONFLICT (plan_code, capability) DO UPDATE
SET limit_value = GREATEST(COALESCE(pe.limit_value,0), EXCLUDED.limit_value);

INSERT INTO public.organizer_plans (
  organizer_id, plan_code, starts_at, ends_at, is_active
)
VALUES (
  '77777777-7777-4777-8777-777777777795',
  'FREE', now()-interval '1 minute', now()+interval '1 day', TRUE
);

SET LOCAL ROLE authenticated;

DO $stage7_tranche36_organizer_serial_acceptance$
DECLARE
  v_calls text[];
  v_expected text[];
  v_labels text[];
  v_sql text;
  v_error text;
  v_i integer;
  v_created public.competitions;
  v_saved public.competitions;
  v_transitioned public.competitions;
  v_revoked public.organizer_serials;
  v_owner_serial_id uuid;
  v_foreign_serial_id uuid;
  v_owner_access_code text;
  v_admin_access_code text;
  v_admin_competition public.competitions;
  v_admin_saved public.competitions;
  v_admin_transitioned public.competitions;
  v_admin_serial_id uuid;
  v_admin_revoked public.organizer_serials;
  v_admin_owner_access_code text;
BEGIN
  -- Legacy Supabase Auth is rejected before protected lookups or writes.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);

  v_labels := ARRAY['create','save','transition','generate','revoke','rotate'];
  v_calls := ARRAY[
    $q$SELECT public.create_organizer_competition(
      '77777777-7777-4777-8777-777777777791'::uuid,
      'Legacy issuer','stage7-tranche36-legacy-create-denied','Stage 7 Test',
      NULL,NULL,NULL,NULL,'PRIVATE',NULL,NULL,NULL,NULL,NULL,
      ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
      'external',NULL,NULL,NULL)$q$,
    $q$SELECT public.save_organizer_competition(
      '44444444-4444-4444-8444-444444444442'::uuid,
      'Legacy issuer','stage7-owner-preview-report-probe','Stage 7 Test',
      NULL,NULL,NULL,NULL,'PRIVATE',NULL,NULL,NULL,NULL,NULL,
      ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
      'external',NULL,NULL)$q$,
    $q$SELECT public.transition_competition(
      '44444444-4444-4444-8444-444444444442'::uuid,
      'SUSPENDED'::public.competition_status,'legacy probe')$q$,
    $q$SELECT * FROM public.generate_organizer_serials(
      '77777777-7777-4777-8777-777777777791'::uuid,1)$q$,
    $q$SELECT public.revoke_organizer_serial(
      '99999999-9999-4999-8999-999999999936'::uuid)$q$,
    $q$SELECT public.rotate_organizer_access_code(
      '77777777-7777-4777-8777-777777777791'::uuid)$q$
  ];
  FOR v_i IN 1..array_length(v_calls,1) LOOP
    v_error := NULL;
    BEGIN
      EXECUTE v_calls[v_i];
    EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
    END;
    IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_LEGACY_%_NOT_DENIED:%',
        upper(v_labels[v_i]),coalesce(v_error,'NO_ERROR');
    END IF;
  END LOOP;

  -- Better Auth owner positive controls: create, update, transition and issue.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);

  v_created := public.create_organizer_competition(
    '77777777-7777-4777-8777-777777777791'::uuid,
    'Stage 7 Tranche 36 Organizer Competition',
    'stage7-tranche36-organizer-competition',
    'Stage 7 Test','Disposable organizer competition',
    'Rollback-only Tranche 36 fixture',
    NULL,NULL,'PRIVATE',
    now(),now()+interval '1 day',
    now()+interval '2 days',now()+interval '3 days',NULL,
    ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
    'external',NULL,NULL,NULL
  );
  IF v_created.id IS NULL
     OR v_created.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_created.status IS DISTINCT FROM 'DRAFT'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_CREATE_FAILED:%',row_to_json(v_created);
  END IF;

  v_saved := public.save_organizer_competition(
    v_created.id,'Stage 7 Tranche 36 Organizer Competition Updated',
    'stage7-tranche36-organizer-competition','Stage 7 Test',
    'Updated disposable organizer competition','Rollback-only Tranche 36 update',
    NULL,NULL,'PRIVATE',
    now(),now()+interval '1 day',
    now()+interval '2 days',now()+interval '3 days',NULL,
    ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
    'external',NULL,NULL
  );
  IF v_saved.id IS DISTINCT FROM v_created.id
     OR v_saved.title IS DISTINCT FROM 'Stage 7 Tranche 36 Organizer Competition Updated'
     OR v_saved.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_SAVE_FAILED:%',row_to_json(v_saved);
  END IF;

  v_transitioned := public.transition_competition(
    v_created.id,'SUSPENDED'::public.competition_status,
    'Stage 7 Tranche 36 owner transition'
  );
  IF v_transitioned.id IS DISTINCT FROM v_created.id
     OR v_transitioned.status IS DISTINCT FROM 'SUSPENDED'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_TRANSITION_FAILED:%',row_to_json(v_transitioned);
  END IF;

  SELECT generated.id INTO v_owner_serial_id
  FROM public.generate_organizer_serials(
    '77777777-7777-4777-8777-777777777791'::uuid,1
  ) AS generated;
  IF v_owner_serial_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_SERIAL_GENERATION_FAILED';
  END IF;
  PERFORM set_config('stage7.tranche36.competition_id',v_created.id::text,TRUE);
  PERFORM set_config('stage7.tranche36.owner_serial_id',v_owner_serial_id::text,TRUE);

  -- A different Better Auth student has no organizer scope and must fail all
  -- six RPCs, including revoke/rotate when given a real owner's serial/org ID.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',TRUE);

  v_labels := ARRAY['create','save','transition','generate','revoke','rotate'];
  v_expected := ARRAY[
    'FORBIDDEN','FORBIDDEN','ACCESS_DENIED',
    'ACCESS_DENIED','ACCESS_DENIED','ACCESS_DENIED'
  ];
  v_calls := ARRAY[
    $q$SELECT public.create_organizer_competition(
      '77777777-7777-4777-8777-777777777791'::uuid,
      'Outsider','stage7-tranche36-outsider-must-not-insert','Stage 7 Test',
      NULL,NULL,NULL,NULL,'PRIVATE',NULL,NULL,NULL,NULL,NULL,
      ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
      'external',NULL,NULL,NULL)$q$,
    format($q$SELECT public.save_organizer_competition(
      %L::uuid,'Outsider overwrite','stage7-tranche36-organizer-competition',
      'Stage 7 Test',NULL,NULL,NULL,NULL,'PRIVATE',NULL,NULL,NULL,NULL,NULL,
      ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
      'external',NULL,NULL)$q$,v_created.id),
    format($q$SELECT public.transition_competition(
      %L::uuid,'CANCELLED'::public.competition_status,'outsider probe')$q$,v_created.id),
    $q$SELECT * FROM public.generate_organizer_serials(
      '77777777-7777-4777-8777-777777777791'::uuid,1)$q$,
    format($q$SELECT public.revoke_organizer_serial(%L::uuid)$q$,v_owner_serial_id),
    $q$SELECT public.rotate_organizer_access_code(
      '77777777-7777-4777-8777-777777777791'::uuid)$q$
  ];
  FOR v_i IN 1..array_length(v_calls,1) LOOP
    v_error := NULL;
    BEGIN
      EXECUTE v_calls[v_i];
    EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
    END;
    IF v_error IS DISTINCT FROM v_expected[v_i] THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_OUTSIDER_%_NOT_DENIED:%',
        upper(v_labels[v_i]),coalesce(v_error,'NO_ERROR');
    END IF;
  END LOOP;

  -- Admin positive controls on a different organizer.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

  -- Admin bbbb does not own organizer 791. Prove the explicit Admin path
  -- remains authorized for competition, serial, revoke and invite operations.
  v_admin_competition := public.create_organizer_competition(
    '77777777-7777-4777-8777-777777777791'::uuid,
    'Stage 7 Tranche 36 Admin Competition',
    'stage7-tranche36-admin-competition',
    'Stage 7 Test','Admin-created disposable competition',
    'Rollback-only Admin bypass control',
    NULL,NULL,'PRIVATE',
    now(),now()+interval '1 day',
    now()+interval '2 days',now()+interval '3 days',NULL,
    ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
    'external',NULL,NULL,NULL
  );
  IF v_admin_competition.id IS NULL
     OR v_admin_competition.organizer_id IS DISTINCT FROM '77777777-7777-4777-8777-777777777791'::uuid
     OR v_admin_competition.status IS DISTINCT FROM 'DRAFT'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_CREATE_FAILED:%',row_to_json(v_admin_competition);
  END IF;

  v_admin_saved := public.save_organizer_competition(
    v_admin_competition.id,'Stage 7 Tranche 36 Admin Competition Updated',
    'stage7-tranche36-admin-competition','Stage 7 Test',
    'Updated by Admin','Rollback-only Admin update',
    NULL,NULL,'PRIVATE',
    now(),now()+interval '1 day',
    now()+interval '2 days',now()+interval '3 days',NULL,
    ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],ARRAY[]::text[],
    'external',NULL,NULL
  );
  IF v_admin_saved.id IS DISTINCT FROM v_admin_competition.id
     OR v_admin_saved.title IS DISTINCT FROM 'Stage 7 Tranche 36 Admin Competition Updated' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_SAVE_FAILED:%',row_to_json(v_admin_saved);
  END IF;

  v_admin_transitioned := public.transition_competition(
    v_admin_competition.id,'SUSPENDED'::public.competition_status,
    'Stage 7 Tranche 36 Admin transition'
  );
  IF v_admin_transitioned.id IS DISTINCT FROM v_admin_competition.id
     OR v_admin_transitioned.status IS DISTINCT FROM 'SUSPENDED'::public.competition_status THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_TRANSITION_FAILED:%',row_to_json(v_admin_transitioned);
  END IF;

  SELECT generated.id INTO v_admin_serial_id
  FROM public.generate_organizer_serials(
    '77777777-7777-4777-8777-777777777791'::uuid,1
  ) AS generated;
  IF v_admin_serial_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_SERIAL_GENERATION_FAILED';
  END IF;

  v_admin_revoked := public.revoke_organizer_serial(v_admin_serial_id);
  IF v_admin_revoked.id IS DISTINCT FROM v_admin_serial_id
     OR v_admin_revoked.status IS DISTINCT FROM 'REVOKED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_SERIAL_REVOKE_FAILED:%',row_to_json(v_admin_revoked);
  END IF;

  v_admin_owner_access_code := public.rotate_organizer_access_code(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_admin_owner_access_code IS NULL
     OR v_admin_owner_access_code !~ '^[a-f0-9]{10}$' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_ACCESS_CODE_FORMAT_INVALID';
  END IF;

  SELECT generated.id INTO v_foreign_serial_id
  FROM public.generate_organizer_serials(
    '77777777-7777-4777-8777-777777777795'::uuid,1
  ) AS generated;
  IF v_foreign_serial_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_SERIAL_GENERATION_FAILED';
  END IF;

  v_admin_access_code := public.rotate_organizer_access_code(
    '77777777-7777-4777-8777-777777777795'::uuid
  );
  IF v_admin_access_code IS NULL OR v_admin_access_code !~ '^[a-f0-9]{10}$' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_ACCESS_CODE_FORMAT_INVALID';
  END IF;
  PERFORM set_config('stage7.tranche36.admin_access_code',v_admin_access_code,TRUE);
  PERFORM set_config('stage7.tranche36.admin_organizer_id',
    '77777777-7777-4777-8777-777777777795',TRUE);
  PERFORM set_config('stage7.tranche36.foreign_serial_id',v_foreign_serial_id::text,TRUE);

  -- Owner A cannot manage B's real serial or invite credential.
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',TRUE);

  v_labels := ARRAY['cross_organizer_revoke','cross_organizer_rotate','cross_organizer_generate'];
  v_calls := ARRAY[
    format($q$SELECT public.revoke_organizer_serial(%L::uuid)$q$,v_foreign_serial_id),
    $q$SELECT public.rotate_organizer_access_code(
      '77777777-7777-4777-8777-777777777795'::uuid)$q$,
    $q$SELECT * FROM public.generate_organizer_serials(
      '77777777-7777-4777-8777-777777777795'::uuid,1)$q$
  ];
  FOR v_i IN 1..array_length(v_calls,1) LOOP
    v_error := NULL;
    BEGIN
      EXECUTE v_calls[v_i];
    EXCEPTION WHEN OTHERS THEN v_error := SQLERRM;
    END;
    IF v_error IS DISTINCT FROM 'ACCESS_DENIED' THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_%_NOT_DENIED:%',
        upper(v_labels[v_i]),coalesce(v_error,'NO_ERROR');
    END IF;
  END LOOP;

  v_revoked := public.revoke_organizer_serial(v_owner_serial_id);
  IF v_revoked.id IS DISTINCT FROM v_owner_serial_id
     OR v_revoked.status IS DISTINCT FROM 'REVOKED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_SERIAL_REVOKE_FAILED:%',row_to_json(v_revoked);
  END IF;

  v_owner_access_code := public.rotate_organizer_access_code(
    '77777777-7777-4777-8777-777777777791'::uuid
  );
  IF v_owner_access_code IS NULL OR v_owner_access_code !~ '^[a-f0-9]{10}$' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_ACCESS_CODE_FORMAT_INVALID';
  END IF;
  PERFORM set_config('stage7.tranche36.owner_access_code',v_owner_access_code,TRUE);
  PERFORM set_config('stage7.tranche36.owner_organizer_id',
    '77777777-7777-4777-8777-777777777791',TRUE);

  IF EXISTS (
    SELECT 1 FROM public.competitions
    WHERE slug='stage7-tranche36-outsider-must-not-insert'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OUTSIDER_CREATE_LEFT_ROW';
  END IF;
END;
$stage7_tranche36_organizer_serial_acceptance$;

RESET ROLE;

DO $stage7_tranche36_invite_hash_and_serial_postflight$
DECLARE
  v_owner_code text := current_setting('stage7.tranche36.owner_access_code',TRUE);
  v_admin_code text := current_setting('stage7.tranche36.admin_access_code',TRUE);
  v_owner_org uuid := nullif(current_setting('stage7.tranche36.owner_organizer_id',TRUE),'')::uuid;
  v_admin_org uuid := nullif(current_setting('stage7.tranche36.admin_organizer_id',TRUE),'')::uuid;
  v_owner_serial_id uuid := nullif(current_setting('stage7.tranche36.owner_serial_id',TRUE),'')::uuid;
  v_foreign_serial_id uuid := nullif(current_setting('stage7.tranche36.foreign_serial_id',TRUE),'')::uuid;
  v_owner_hash text;
  v_admin_hash text;
  v_owner_rotated_by uuid;
  v_admin_rotated_by uuid;
  v_owner_public_code text;
  v_admin_public_code text;
  v_owner_serial_status text;
  v_foreign_serial_status text;
BEGIN
  IF v_owner_code IS NULL OR v_admin_code IS NULL
     OR v_owner_org IS NULL OR v_admin_org IS NULL
     OR v_owner_serial_id IS NULL OR v_foreign_serial_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_INVITE_POSTFLIGHT_SETTINGS_MISSING';
  END IF;

  SELECT code_hash,rotated_by INTO v_owner_hash,v_owner_rotated_by
  FROM private.organizer_access_codes WHERE organizer_id=v_owner_org;
  SELECT code_hash,rotated_by INTO v_admin_hash,v_admin_rotated_by
  FROM private.organizer_access_codes WHERE organizer_id=v_admin_org;

  IF v_owner_hash IS NULL OR v_owner_hash=v_owner_code
     OR extensions.crypt(v_owner_code,v_owner_hash) IS DISTINCT FROM v_owner_hash
     OR v_owner_rotated_by IS DISTINCT FROM 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_OWNER_INVITE_NOT_HASH_ONLY';
  END IF;
  IF v_admin_hash IS NULL OR v_admin_hash=v_admin_code
     OR extensions.crypt(v_admin_code,v_admin_hash) IS DISTINCT FROM v_admin_hash
     OR v_admin_rotated_by IS DISTINCT FROM 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_ADMIN_INVITE_NOT_HASH_ONLY';
  END IF;

  SELECT access_code INTO v_owner_public_code FROM public.organizers WHERE id=v_owner_org;
  SELECT access_code INTO v_admin_public_code FROM public.organizers WHERE id=v_admin_org;
  IF v_owner_public_code IS DISTINCT FROM 'DEPRECATED'
     OR v_admin_public_code IS DISTINCT FROM 'DEPRECATED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_LEGACY_PUBLIC_ACCESS_CODE_CHANGED';
  END IF;

  SELECT os.status INTO v_owner_serial_status
  FROM public.organizer_serials os
  WHERE os.id=v_owner_serial_id AND os.organizer_id=v_owner_org;
  SELECT os.status INTO v_foreign_serial_status
  FROM public.organizer_serials os
  WHERE os.id=v_foreign_serial_id AND os.organizer_id=v_admin_org;
  IF v_owner_serial_status IS DISTINCT FROM 'REVOKED'
     OR v_foreign_serial_status IS DISTINCT FROM 'AVAILABLE' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE36_SERIAL_OWNER_BOUNDARY_FAILED:owner=%:foreign=%',
      v_owner_serial_status,v_foreign_serial_status;
  END IF;
END;
$stage7_tranche36_invite_hash_and_serial_postflight$;
-- Stage 7 Tranche 38: registration referral attribution must use the
-- Better Auth identity projection, never auth.users shadow accounts.
-- Fresh identities, registrations, rewards and settings are rollback-only.
DO $stage7_tranche38_referral_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id IN (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM auth.users
    WHERE id IN (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.referral_codes
    WHERE code IN ('STAGE7-T38-VERIFIED','STAGE7-T38-UNVERIFIED')
  ) OR EXISTS (
    SELECT 1 FROM public.referral_events
    WHERE referred_user_id IN (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id='44444444-4444-4444-8444-444444444438'::uuid
       OR slug='stage7-tranche38-referral-registration-probe'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_REFERRAL_FIXTURE_COLLISION';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizers
    WHERE id='77777777-7777-4777-8777-777777777791'::uuid
      AND status='ACTIVE'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.organizer_plans
    WHERE organizer_id='77777777-7777-4777-8777-777777777791'::uuid
      AND plan_code='FREE' AND is_active=TRUE
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_ORGANIZER_FIXTURE_MISSING';
  END IF;
END;
$stage7_tranche38_referral_fixture_preflight$;

INSERT INTO private.app_users (id, email_verified_at, identity_origin)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid, clock_timestamp(), 'better_auth'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid, NULL, 'better_auth'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid, clock_timestamp(), 'better_auth'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid, clock_timestamp(), 'better_auth');

INSERT INTO public.profiles (
  id, username, full_name, is_public, institution, grade, total_xp, edu_coin
)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid, 'stage7_t38_referrer_verified', 'Tranche 38 Verified Referrer', false, 'Stage 7 Synthetic School', 'SMA 1', 0, 0),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid, 'stage7_t38_referrer_unverified', 'Tranche 38 Unverified Referrer', false, 'Stage 7 Synthetic School', 'SMA 1', 0, 0),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid, 'stage7_t38_actor_verified', 'Tranche 38 Verified Referral Actor', false, 'Stage 7 Synthetic School', 'SMA 1', 0, 0),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid, 'stage7_t38_actor_unverified', 'Tranche 38 Unverified Referral Actor', false, 'Stage 7 Synthetic School', 'SMA 1', 0, 0);

INSERT INTO public.referral_codes (user_id, code)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid, 'STAGE7-T38-VERIFIED'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid, 'STAGE7-T38-UNVERIFIED');

INSERT INTO private.referral_program_settings (
  id, is_active, base_reward_amount, event_reward_amount, starts_at, ends_at
)
VALUES (true, true, 5, NULL, NULL, NULL)
ON CONFLICT (id) DO UPDATE
SET is_active=TRUE,
    base_reward_amount=5,
    event_reward_amount=NULL,
    starts_at=NULL,
    ends_at=NULL;

INSERT INTO public.plan_entitlements AS pe (plan_code, capability, limit_value, config)
VALUES ('FREE', 'participant_limit', 100, '{}'::jsonb)
ON CONFLICT (plan_code, capability) DO UPDATE
SET limit_value=GREATEST(COALESCE(pe.limit_value,0), EXCLUDED.limit_value);

INSERT INTO public.competitions (
  id, slug, title, category, status, visibility, participant_mode, config,
  organizer_id, registration_starts_at, registration_ends_at
)
VALUES (
  '44444444-4444-4444-8444-444444444438'::uuid,
  'stage7-tranche38-referral-registration-probe',
  'Stage 7 Tranche 38 Referral Registration Probe',
  'Stage 7 Test',
  'REGISTRATION_OPEN'::public.competition_status,
  'PUBLIC',
  'INDIVIDUAL',
  '{"participant_modes":["INDIVIDUAL"]}'::jsonb,
  '77777777-7777-4777-8777-777777777791'::uuid,
  clock_timestamp()-interval '1 day',
  clock_timestamp()+interval '1 day'
);

SET LOCAL ROLE authenticated;
DO $stage7_tranche38_referral_registration_acceptance$
DECLARE
  v_registration public.registrations;
BEGIN
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40',
    TRUE
  );
  PERFORM set_config('app.registration_coin_bypass','false',TRUE);

  v_registration := public.register_for_competition(
    '44444444-4444-4444-8444-444444444438'::uuid,
    'stage7-t38-verified-referral',
    NULL,
    NULL,
    FALSE,
    NULL,
    NULL,
    'STAGE7-T38-VERIFIED'
  );
  IF v_registration.id IS NULL
     OR v_registration.user_id IS DISTINCT FROM 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_VERIFIED_REFERRAL_REGISTRATION_FAILED:%',
      row_to_json(v_registration);
  END IF;
  PERFORM set_config(
    'stage7.tranche38.verified_registration_id',
    v_registration.id::text,
    TRUE
  );

  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
    TRUE
  );
  PERFORM set_config(
    'request.jwt.claim.sub',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41',
    TRUE
  );

  v_registration := public.register_for_competition(
    '44444444-4444-4444-8444-444444444438'::uuid,
    'stage7-t38-unverified-referral',
    NULL,
    NULL,
    FALSE,
    NULL,
    NULL,
    'STAGE7-T38-UNVERIFIED'
  );
  IF v_registration.id IS NULL
     OR v_registration.user_id IS DISTINCT FROM 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_UNVERIFIED_REFERRER_REGISTRATION_FAILED:%',
      row_to_json(v_registration);
  END IF;
  PERFORM set_config(
    'stage7.tranche38.unverified_registration_id',
    v_registration.id::text,
    TRUE
  );
END;
$stage7_tranche38_referral_registration_acceptance$;

RESET ROLE;
DO $stage7_tranche38_referral_postflight$
DECLARE
  v_verified_registration uuid :=
    nullif(current_setting('stage7.tranche38.verified_registration_id',TRUE),'')::uuid;
  v_unverified_registration uuid :=
    nullif(current_setting('stage7.tranche38.unverified_registration_id',TRUE),'')::uuid;
BEGIN
  IF v_verified_registration IS NULL OR v_unverified_registration IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_REGISTRATION_POSTFLIGHT_SETTINGS_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.referral_events
    WHERE referrer_user_id='eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid
      AND referred_user_id='eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid
      AND registration_id=v_verified_registration
      AND competition_id='44444444-4444-4444-8444-444444444438'::uuid
      AND reward_amount=5
      AND status='PENDING'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_VERIFIED_REFERRAL_ATTRIBUTION_MISSING';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.referral_events
    WHERE referred_user_id='eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
       OR registration_id=v_unverified_registration
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_UNVERIFIED_REFERRER_WAS_ATTRIBUTED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id IN (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee38'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee39'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee40'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee41'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE38_BETTER_AUTH_SHADOW_USER_CREATED';
  END IF;
END;
$stage7_tranche38_referral_postflight$;
RESET ROLE;

-- Stage 7 Tranche 42: legacy issuer must be denied before identity resolution,
-- participant/competition reads, or Admin checks in four owner/Admin RPCs.
SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

DO $stage7_tranche42_legacy_issuer$
DECLARE
  v_denied boolean;
BEGIN
  v_denied:=false;
  BEGIN
    PERFORM public.prepare_collective_certificate('99999999-9999-4999-8999-999999999991'::uuid);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied:=true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:prepare_collective_certificate'; END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.quote_collective_registration(NULL::uuid,ARRAY[]::uuid[],NULL::text);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied:=true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:quote_collective_registration'; END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.save_organizer_competition(
      NULL::uuid,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,
      NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,
      NULL::text[],NULL::text[],NULL::text[],NULL::text[],NULL::text,NULL::text,NULL::text
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied:=true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:save_organizer_competition'; END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.set_profile_verification('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,'gold');
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='BETTER_AUTH_ISSUER_REQUIRED' THEN v_denied:=true; ELSE RAISE; END IF;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'STAGE7_TRANCHE42_LEGACY_ISSUER_ALLOWED:set_profile_verification'; END IF;
END;
$stage7_tranche42_legacy_issuer$;
RESET ROLE;

-- A valid Better Auth Admin remains authorized. The profile update is synthetic
-- and is rolled back with the enclosing transaction.
SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',TRUE);

DO $stage7_tranche42_better_auth_admin$
BEGIN
  PERFORM public.set_profile_verification(
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
    'gold'
  );

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
      AND verification_type='gold'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE42_BETTER_AUTH_ADMIN_PROFILE_UPDATE_FAILED';
  END IF;

  -- These domain-specific errors prove the Better Auth issuer check passed
  -- before either function reached its business lookup/validation path.
  BEGIN
    PERFORM public.prepare_collective_certificate('99999999-9999-4999-8999-999999999991'::uuid);
    RAISE EXCEPTION 'STAGE7_TRANCHE42_PREPARE_CERTIFICATE_PROBE_DID_NOT_REJECT';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT IN ('PARTICIPANT_NOT_FOUND') THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.quote_collective_registration(NULL::uuid,ARRAY[]::uuid[],NULL::text);
    RAISE EXCEPTION 'STAGE7_TRANCHE42_QUOTE_PROBE_DID_NOT_REJECT';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT IN ('COMPETITION_NOT_FOUND') THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.save_organizer_competition(
      NULL::uuid,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,NULL::text,
      NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,NULL::timestamptz,
      NULL::text[],NULL::text[],NULL::text[],NULL::text[],NULL::text,NULL::text,NULL::text
    );
    RAISE EXCEPTION 'STAGE7_TRANCHE42_SAVE_COMPETITION_PROBE_DID_NOT_REJECT';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT IN ('COMPETITION_ID_REQUIRED') THEN RAISE; END IF;
  END;
END;
$stage7_tranche42_better_auth_admin$;
RESET ROLE;


-- Tranche 44: Better Auth self-service organizer creation.
-- All users are provisioned through the same trusted identity-root function as
-- the Worker, and phone verification is projected only through the service-role
-- phone-verification RPC. The fixture uses hashes and Telegram subjects only;
-- no raw phone number or auth.users shadow row is written.
SELECT private.provision_better_auth_user(
  'a1444444-4444-4444-8444-444444444441'::uuid,
  'organizer','Stage 7 Tranche 44 Organizer Verified','stage7_tr44_org_ok',
  p_email_verified => true
);
SELECT private.provision_better_auth_user(
  'a1444444-4444-4444-8444-444444444442'::uuid,
  'organizer','Stage 7 Tranche 44 Organizer Duplicate','stage7_tr44_org_dup',
  p_email_verified => true
);
SELECT private.provision_better_auth_user(
  'a1444444-4444-4444-8444-444444444443'::uuid,
  'organizer','Stage 7 Tranche 44 Organizer No Phone','stage7_tr44_org_nophone',
  p_email_verified => true
);
SELECT private.provision_better_auth_user(
  'a1444444-4444-4444-8444-444444444444'::uuid,
  'organizer','Stage 7 Tranche 44 Organizer No Email','stage7_tr44_org_noemail',
  p_email_verified => false
);

-- The Worker callback invokes this service_role-only wrapper after Telegram
-- RS256/JWKS, issuer, audience, nonce and phone_number_verified checks succeed.
SET LOCAL ROLE service_role;
DO $stage7_tranche44_phone_projection$
BEGIN
  IF NOT public.better_auth_complete_phone_verification(
    'a1444444-4444-4444-8444-444444444441'::uuid,
    pg_catalog.clock_timestamp(),
    'dd752605096029a73495a91862983963e1947a834a4300808074185af10bb725',
    'telegram','987654321',13
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_PRIMARY_PHONE_PROJECTION_NOT_APPLIED';
  END IF;

  -- A second Better Auth identity may verify the same phone, but the global
  -- free-organizer claim must still prevent a second free workspace.
  IF NOT public.better_auth_complete_phone_verification(
    'a1444444-4444-4444-8444-444444444442'::uuid,
    pg_catalog.clock_timestamp(),
    'dd752605096029a73495a91862983963e1947a834a4300808074185af10bb725',
    'telegram','987654322',13
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_DUPLICATE_PHONE_FIXTURE_NOT_APPLIED';
  END IF;
END;
$stage7_tranche44_phone_projection$;
RESET ROLE;

CREATE TEMP TABLE stage7_tranche44_created_organizer (
  organizer_id uuid NOT NULL,
  access_code text NOT NULL
) ON COMMIT DROP;
GRANT INSERT ON stage7_tranche44_created_organizer TO authenticated;

SET LOCAL ROLE authenticated;
DO $stage7_tranche44_create_organizer_runtime$
DECLARE
  v_user_id uuid := 'a1444444-4444-4444-8444-444444444441'::uuid;
  v_duplicate_user_id uuid := 'a1444444-4444-4444-8444-444444444442'::uuid;
  v_no_phone_user_id uuid := 'a1444444-4444-4444-8444-444444444443'::uuid;
  v_no_email_user_id uuid := 'a1444444-4444-4444-8444-444444444444'::uuid;
  v_id uuid;
  v_name text;
  v_slug text;
  v_access_code text;
  v_error text;
  v_denied boolean;
BEGIN
  -- A legacy Supabase issuer with the exact same UUID and active role must
  -- still be rejected before auth.uid() is resolved.
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'iss','https://legacy-auth.sykabelajar.my.id/api/auth',
      'sub',v_user_id::text,
      'role','authenticated'
    )::text,
    true
  );
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_user_id::text,true);
  PERFORM pg_catalog.set_config('request.jwt.claim.role','authenticated',true);

  v_denied := false;
  BEGIN
    PERFORM * FROM public.create_organizer(
      'Legacy issuer must not create a workspace',
      'stage7-tranche44-legacy-denied'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='BETTER_AUTH_ISSUER_REQUIRED' THEN
      v_denied:=true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_LEGACY_ISSUER_CREATED_ORGANIZER';
  END IF;

  -- Valid Better Auth user: active organizer_member, verified email and
  -- Telegram-projected phone hash; no caller-supplied phone value exists.
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'iss','https://auth-prod.sykabelajar.my.id/api/auth',
      'sub',v_user_id::text,
      'role','authenticated'
    )::text,
    true
  );
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_user_id::text,true);
  PERFORM pg_catalog.set_config('request.jwt.claim.role','authenticated',true);

  SELECT o.id,o.name,o.slug,o.access_code
    INTO v_id,v_name,v_slug,v_access_code
  FROM public.create_organizer(
    'Stage 7 Tranche 44 Verified Organizer',
    'stage7-tranche44-organizer-ok'
  ) AS o;

  IF v_id IS NULL
     OR v_name IS DISTINCT FROM 'Stage 7 Tranche 44 Verified Organizer'
     OR v_slug IS DISTINCT FROM 'stage7-tranche44-organizer-ok'
     OR v_access_code !~ '^[a-f0-9]{10}$'
 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_BETTER_AUTH_ORGANIZER_RESULT_INVALID';
  END IF;

  INSERT INTO pg_temp.stage7_tranche44_created_organizer(organizer_id,access_code)
  VALUES(v_id,v_access_code);

  -- Duplicate phone hash owned by a different Better Auth identity must not
  -- claim a second FREE organizer workspace.
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'iss','https://auth-prod.sykabelajar.my.id/api/auth',
      'sub',v_duplicate_user_id::text,
      'role','authenticated'
    )::text,
    true
  );
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_duplicate_user_id::text,true);
  PERFORM pg_catalog.set_config('request.jwt.claim.role','authenticated',true);

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.create_organizer(
      'Duplicate verified phone must be denied',
      'stage7-tranche44-organizer-duplicate'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'FREE_ORGANIZER_ALREADY_CLAIMED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_DUPLICATE_FREE_IDENTITY_NOT_DENIED:%',coalesce(v_error,'<no error>');
  END IF;

  -- A valid Better Auth account with no trusted Telegram projection cannot
  -- substitute a client-supplied number or borrow another user's phone hash.
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'iss','https://auth-prod.sykabelajar.my.id/api/auth',
      'sub',v_no_phone_user_id::text,
      'role','authenticated'
    )::text,
    true
  );
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_no_phone_user_id::text,true);
  PERFORM pg_catalog.set_config('request.jwt.claim.role','authenticated',true);

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.create_organizer(
      'Unverified phone must be denied',
      'stage7-tranche44-organizer-no-phone'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'PHONE_VERIFICATION_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_UNVERIFIED_PHONE_NOT_DENIED:%',coalesce(v_error,'<no error>');
  END IF;

  -- Email verification remains mandatory independently of Telegram phone
  -- verification. The identity exists and has the organizer role, but has no
  -- trusted email_verified_at timestamp.
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'iss','https://auth-prod.sykabelajar.my.id/api/auth',
      'sub',v_no_email_user_id::text,
      'role','authenticated'
    )::text,
    true
  );
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_no_email_user_id::text,true);
  PERFORM pg_catalog.set_config('request.jwt.claim.role','authenticated',true);

  v_error := NULL;
  BEGIN
    PERFORM * FROM public.create_organizer(
      'Unverified email must be denied',
      'stage7-tranche44-organizer-no-email'
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;
  IF v_error IS DISTINCT FROM 'EMAIL_VERIFICATION_REQUIRED' THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_UNVERIFIED_EMAIL_NOT_DENIED:%',coalesce(v_error,'<no error>');
  END IF;
END;
$stage7_tranche44_create_organizer_runtime$;
RESET ROLE;

-- Verify owner, six-month FREE plan, one-time access-code hashing and global
-- identity claim from the privileged regression session, not from the browser.
DO $stage7_tranche44_create_organizer_post_runtime$
DECLARE
  v_created record;
BEGIN
  SELECT * INTO v_created FROM pg_temp.stage7_tranche44_created_organizer LIMIT 1;
  IF v_created.organizer_id IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ORGANIZER_FIXTURE_NOT_CAPTURED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizers o
    WHERE o.id=v_created.organizer_id
      AND o.owner_user_id='a1444444-4444-4444-8444-444444444441'::uuid
      AND o.slug='stage7-tranche44-organizer-ok'
      AND o.status='ACTIVE'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ORGANIZER_OWNER_OR_STATUS_INVALID';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizer_members m
    WHERE m.organizer_id=v_created.organizer_id
      AND m.user_id='a1444444-4444-4444-8444-444444444441'::uuid
      AND m.member_role='owner'
      AND m.is_active=true
      AND m.status='ACTIVE'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ORGANIZER_OWNER_MEMBERSHIP_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizer_plans p
    WHERE p.organizer_id=v_created.organizer_id
      AND p.plan_code='FREE'
      AND p.is_active=true
      AND p.ends_at > p.starts_at
      AND p.ends_at <= p.starts_at + interval '6 months 1 minute'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_FREE_PLAN_INVALID';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM private.organizer_access_codes c
    WHERE c.organizer_id=v_created.organizer_id
      AND c.code_hash IS NOT NULL
      AND extensions.crypt(v_created.access_code,c.code_hash)=c.code_hash
      AND c.code_hash IS DISTINCT FROM v_created.access_code
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_ACCESS_CODE_NOT_HASHED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM private.organizer_free_identity_claims c
    WHERE c.organizer_id=v_created.organizer_id
      AND c.owner_user_id='a1444444-4444-4444-8444-444444444441'::uuid
      AND c.identity_hash='dd752605096029a73495a91862983963e1947a834a4300808074185af10bb725'
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_GLOBAL_PHONE_IDENTITY_CLAIM_MISSING';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.organizers
    WHERE owner_user_id IN (
      'a1444444-4444-4444-8444-444444444442'::uuid,
      'a1444444-4444-4444-8444-444444444443'::uuid,
      'a1444444-4444-4444-8444-444444444444'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE44_DENIED_ORGANIZER_SIDE_EFFECT';
  END IF;
END;
$stage7_tranche44_create_organizer_post_runtime$;


RESET ROLE;
ROLLBACK;
