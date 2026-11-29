-- Stage 7 Tranche 28: rollback-only individual linear-exam ownership regression.
-- Run after Stage 3 identity-root, issuer restriction, SECURITY DEFINER issuer,
-- and user-RPC issuer drafts have been applied to the disposable PostgreSQL 17.6 restore.
-- No Production database is contacted by this file.

\set ON_ERROR_STOP on
BEGIN;
SET LOCAL statement_timeout = '120s';

DO $stage7_tranche28_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id IN (
      'f2800000-0000-4280-8280-000000000001'::uuid,
      'f2800000-0000-4280-8280-000000000002'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      'f2800000-0000-4280-8280-000000000001'::uuid,
      'f2800000-0000-4280-8280-000000000002'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id = 'f2800000-0000-4280-8280-000000000010'::uuid
       OR slug = 'stage7-tranche28-individual-exam-owner-probe'
  ) OR EXISTS (
    SELECT 1 FROM public.attempts
    WHERE id IN (
      'f2800000-0000-4280-8280-000000000011'::uuid,
      'f2800000-0000-4280-8280-000000000012'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_FIXTURE_UUID_COLLISION';
  END IF;
END;
$stage7_tranche28_fixture_preflight$;

INSERT INTO private.app_users (id, identity_origin)
VALUES
  ('f2800000-0000-4280-8280-000000000001'::uuid, 'better_auth'),
  ('f2800000-0000-4280-8280-000000000002'::uuid, 'better_auth');

INSERT INTO public.profiles (id, username, full_name, is_public)
VALUES
  ('f2800000-0000-4280-8280-000000000001'::uuid, 'stage7t28_exam_attacker', 'Stage 7 T28 Attacker', false),
  ('f2800000-0000-4280-8280-000000000002'::uuid, 'stage7t28_exam_owner', 'Stage 7 T28 Attempt Owner', false);

INSERT INTO public.competitions (
  id, slug, title, category, status, visibility, participant_mode, config
)
VALUES (
  'f2800000-0000-4280-8280-000000000010'::uuid,
  'stage7-tranche28-individual-exam-owner-probe',
  'Stage 7 Tranche 28 Individual Exam Owner Probe',
  'Stage 7 Security Test',
  'DRAFT'::public.competition_status,
  'PRIVATE',
  'INDIVIDUAL',
  '{}'::jsonb
);

-- One ordinary attempt and one organizer-preview attempt belong to user B.
-- Both intentionally lack runtime/question rows so owner-positive calls reach
-- the deeper EXAM_RUNTIME_NOT_FOUND boundary after passing owner authorization.
INSERT INTO public.attempts (
  id, competition_id, participant_id, status, is_preview
)
VALUES (
  'f2800000-0000-4280-8280-000000000011'::uuid,
  'f2800000-0000-4280-8280-000000000010'::uuid,
  'f2800000-0000-4280-8280-000000000002'::uuid,
  'IN_PROGRESS'::public.attempt_status,
  false
);

INSERT INTO public.attempts (
  id, competition_id, participant_id, preview_owner_id, is_preview, status
)
VALUES (
  'f2800000-0000-4280-8280-000000000012'::uuid,
  'f2800000-0000-4280-8280-000000000010'::uuid,
  NULL,
  'f2800000-0000-4280-8280-000000000002'::uuid,
  true,
  'IN_PROGRESS'::public.attempt_status
);

DO $stage7_tranche28_helper_metadata$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure(
    'private.assert_individual_linear_exam_access(uuid)'
  );
  v_owner text;
  v_security_definer boolean;
  v_settings text[];
  v_source text;
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_MISSING';
  END IF;

  SELECT
    pg_catalog.pg_get_userbyid(p.proowner),
    p.prosecdef,
    p.proconfig,
    p.prosrc
  INTO v_owner, v_security_definer, v_settings, v_source
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  -- Stage 3 has already replaced the Production helper with its issuer-aware
  -- definition before this runtime acceptance. Pin post-Stage-3 invariants,
  -- not the original Production body hash that is expected to change.
  IF v_owner IS DISTINCT FROM 'postgres'
     OR v_security_definer IS DISTINCT FROM TRUE
     OR v_settings IS DISTINCT FROM ARRAY['search_path=""']::text[] THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_METADATA_FAILED';
  END IF;

  IF pg_catalog.strpos(pg_catalog.lower(v_source), 'private.current_user_is_better_auth()') = 0
     OR pg_catalog.strpos(pg_catalog.lower(v_source), 'v_attempt.is_preview') = 0
     OR pg_catalog.strpos(pg_catalog.lower(v_source), 'v_attempt.preview_owner_id is distinct from v_uid') = 0
     OR pg_catalog.strpos(pg_catalog.lower(v_source), 'v_attempt.participant_id is distinct from v_uid') = 0 THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_GUARDS_FAILED';
  END IF;

  IF NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_PRIVATE_ATTEMPT_HELPER_ACL_FAILED';
  END IF;
END;
$stage7_tranche28_helper_metadata$;

-- Build a caller that supplies the synthetic attempt ID as argument 1 and
-- typed NULLs for the other arguments. Every reviewed attempt RPC checks
-- ownership before reading those other inputs.
CREATE FUNCTION pg_temp.stage7_tranche28_attempt_rpc_error(
  p_signature text,
  p_attempt_id uuid
)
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
    RAISE EXCEPTION 'STAGE7_TRANCHE28_RPC_SIGNATURE_MISSING:%', p_signature;
  END IF;

  SELECT n.nspname, p.proname, p.proretset,
         coalesce((
           SELECT string_agg(
             CASE
               WHEN arg.ordinality = 1
                 THEN pg_catalog.quote_literal(p_attempt_id::text) || '::uuid'
               ELSE pg_catalog.format(
                 'NULL::%s',
                 pg_catalog.format_type(arg.type_oid, NULL)
               )
             END,
             ', ' ORDER BY arg.ordinality
           )
           FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY
             AS arg(type_oid, ordinality)
         ), '')
    INTO v_schema, v_name, v_returns_set, v_args
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE p.oid = v_oid;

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

SET LOCAL ROLE authenticated;

-- Attacker A presents a valid Better Auth issuer and identity, but attempts
-- belonging to owner B must remain indistinguishable from missing attempts.
SELECT pg_catalog.set_config(
  'request.jwt.claims',
  '{"sub":"f2800000-0000-4280-8280-000000000001","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  'f2800000-0000-4280-8280-000000000001',
  TRUE
);

DO $stage7_tranche28_foreign_attempts_denied$
DECLARE
  v_signature text;
  v_attempt_id uuid;
  v_error text;
  v_signatures text[] := ARRAY[
    'public.answer_linear_exam_question(uuid,uuid,jsonb,boolean)',
    'public.get_linear_exam_state(uuid)',
    'public.resolve_linear_exam_timeout(uuid)',
    'public.save_linear_exam_draft(uuid,uuid,jsonb)',
    'public.skip_linear_exam_question(uuid)'
  ];
  v_attempts uuid[] := ARRAY[
    'f2800000-0000-4280-8280-000000000011'::uuid,
    'f2800000-0000-4280-8280-000000000012'::uuid
  ];
BEGIN
  FOREACH v_attempt_id IN ARRAY v_attempts LOOP
    FOREACH v_signature IN ARRAY v_signatures LOOP
      v_error := pg_temp.stage7_tranche28_attempt_rpc_error(
        v_signature,
        v_attempt_id
      );
      IF v_error IS DISTINCT FROM 'ATTEMPT_NOT_FOUND' THEN
        RAISE EXCEPTION
          'STAGE7_TRANCHE28_FOREIGN_ATTEMPT_NOT_DENIED:%:%:%',
          v_signature, v_attempt_id, coalesce(v_error, '<no error>');
      END IF;
    END LOOP;
  END LOOP;
END;
$stage7_tranche28_foreign_attempts_denied$;

-- The start RPC must not resume owner B's active attempt for attacker A.
-- With no registration for A, the expected boundary is the existing
-- REGISTRATION_NOT_APPROVED result, not an owner B state or a new A attempt.
DO $stage7_tranche28_foreign_start_attempt_denied$
DECLARE
  v_error text;
BEGIN
  BEGIN
    PERFORM public.start_linear_exam_attempt(
      'f2800000-0000-4280-8280-000000000010'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;

  IF v_error IS DISTINCT FROM 'REGISTRATION_NOT_APPROVED' THEN
    RAISE EXCEPTION
      'STAGE7_TRANCHE28_FOREIGN_START_ATTEMPT_BOUNDARY_FAILED:%',
      coalesce(v_error, '<no error>');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.attempts
    WHERE competition_id = 'f2800000-0000-4280-8280-000000000010'::uuid
      AND participant_id = 'f2800000-0000-4280-8280-000000000001'::uuid
  ) THEN
    RAISE EXCEPTION 'STAGE7_TRANCHE28_FOREIGN_START_CREATED_ATTEMPT';
  END IF;
END;
$stage7_tranche28_foreign_start_attempt_denied$;

-- A real owner B may reach the next internal boundary for both normal and
-- preview attempts. EXAM_RUNTIME_NOT_FOUND proves the owner check passed;
-- it is intentionally distinct from ATTEMPT_NOT_FOUND.
SELECT pg_catalog.set_config(
  'request.jwt.claims',
  '{"sub":"f2800000-0000-4280-8280-000000000002","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  'f2800000-0000-4280-8280-000000000002',
  TRUE
);

DO $stage7_tranche28_owner_positive_controls$
DECLARE
  v_error text;
  v_attempt_id uuid;
  v_attempts uuid[] := ARRAY[
    'f2800000-0000-4280-8280-000000000011'::uuid,
    'f2800000-0000-4280-8280-000000000012'::uuid
  ];
BEGIN
  FOREACH v_attempt_id IN ARRAY v_attempts LOOP
    v_error := pg_temp.stage7_tranche28_attempt_rpc_error(
      'public.get_linear_exam_state(uuid)',
      v_attempt_id
    );
    IF v_error IS DISTINCT FROM 'EXAM_RUNTIME_NOT_FOUND' THEN
      RAISE EXCEPTION
        'STAGE7_TRANCHE28_OWNER_POSITIVE_CONTROL_FAILED:%:%',
        v_attempt_id, coalesce(v_error, '<no error>');
    END IF;
  END LOOP;

  v_error := NULL;
  BEGIN
    PERFORM public.start_linear_exam_attempt(
      'f2800000-0000-4280-8280-000000000010'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;

  IF v_error IS DISTINCT FROM 'EXAM_HAS_NO_PUBLISHED_QUESTIONS' THEN
    RAISE EXCEPTION
      'STAGE7_TRANCHE28_OWNER_START_ATTEMPT_POSITIVE_CONTROL_FAILED:%',
      coalesce(v_error, '<no error>');
  END IF;
END;
$stage7_tranche28_owner_positive_controls$;

-- Legacy Supabase Auth must be denied at the issuer boundary before the
-- attempt-owner helper is reached, even when the subject owns the attempt.
SELECT pg_catalog.set_config(
  'request.jwt.claims',
  '{"sub":"f2800000-0000-4280-8280-000000000002","role":"authenticated","iss":"https://mvdczyitbkxkldjughor.supabase.co/auth/v1"}',
  TRUE
);
SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  'f2800000-0000-4280-8280-000000000002',
  TRUE
);
DO $stage7_tranche28_legacy_issuer_rejected$
DECLARE
  v_error text;
BEGIN
  BEGIN
    PERFORM public.get_linear_exam_state(
      'f2800000-0000-4280-8280-000000000011'::uuid
    );
  EXCEPTION WHEN OTHERS THEN
    v_error := SQLERRM;
  END;

  IF v_error IS DISTINCT FROM 'BETTER_AUTH_ISSUER_REQUIRED' THEN
    RAISE EXCEPTION
      'STAGE7_TRANCHE28_LEGACY_ISSUER_NOT_DENIED:%',
      coalesce(v_error, '<no error>');
  END IF;
END;
$stage7_tranche28_legacy_issuer_rejected$;

RESET ROLE;
ROLLBACK;
