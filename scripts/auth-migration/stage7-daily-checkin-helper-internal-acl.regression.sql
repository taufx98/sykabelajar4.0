-- Rollback-only acceptance for the internal daily-check-in reward helper boundary.
-- Run after Stage 3 issuer guards and the Stage 7 helper ACL draft on a disposable restore.
BEGIN;
SET LOCAL statement_timeout = '60s';

DO $stage7_daily_checkin_helper_catalog$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure(
    'public.resolve_daily_checkin_reward(date,integer)'
  );
BEGIN
  IF v_oid IS NULL
     OR pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE')
     OR md5((SELECT p.prosrc FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
          IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752' THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_INTERNAL_ACL_NOT_ENFORCED';
  END IF;
END;
$stage7_daily_checkin_helper_catalog$;

-- Refuse a reused fixture UUID rather than mutating an earlier test identity.
DO $stage7_daily_checkin_helper_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id = 'f2600000-0000-4260-8260-000000000026'::uuid
  ) THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_FIXTURE_UUID_COLLISION';
  END IF;
END;
$stage7_daily_checkin_helper_fixture_preflight$;

-- Use a fresh synthetic Better Auth identity; all writes roll back below.
INSERT INTO private.app_users (id, identity_origin)
VALUES ('f2600000-0000-4260-8260-000000000026'::uuid, 'better_auth')
ON CONFLICT (id) DO NOTHING;

SELECT pg_catalog.set_config(
  'request.jwt.claims',
  '{"sub":"f2600000-0000-4260-8260-000000000026","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',
  TRUE
);
SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  'f2600000-0000-4260-8260-000000000026',
  TRUE
);

-- The raw helper is no longer an authenticated RPC.
SET LOCAL ROLE authenticated;
DO $stage7_daily_checkin_helper_authenticated_direct_denied$
DECLARE
  v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.resolve_daily_checkin_reward(
      (pg_catalog.now() AT TIME ZONE 'Asia/Jakarta')::date,
      1
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_AUTHENTICATED_DIRECT_EXECUTE_ALLOWED';
  END IF;
END;
$stage7_daily_checkin_helper_authenticated_direct_denied$;

-- The documented browser path remains the narrowly projected, issuer-gated wrapper.
DO $stage7_daily_checkin_public_wrapper_still_works$
DECLARE
  v_result jsonb;
  v_item jsonb;
BEGIN
  v_result := public.get_daily_checkin_streak_rewards(
    (pg_catalog.now() AT TIME ZONE 'Asia/Jakarta')::date
  );

  IF pg_catalog.jsonb_typeof(v_result) IS DISTINCT FROM 'array'
     OR pg_catalog.jsonb_array_length(v_result) <> 7 THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_PUBLIC_WRAPPER_RESULT_SHAPE_FAILED';
  END IF;

  FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(v_result)
  LOOP
    IF NOT (v_item ? 'day_number')
       OR NOT (v_item ? 'reward_type')
       OR NOT (v_item ? 'reward_amount')
       OR NOT (v_item ? 'coin_amount')
       OR NOT (v_item ? 'sparkle')
       OR v_item ? 'event_name'
       OR v_item ? 'event_description'
       OR v_item ? 'icon_url'
       OR v_item ? 'frame_style'
       OR v_item ? 'regular_xp'
       OR v_item ? 'regular_coin' THEN
      RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_PUBLIC_WRAPPER_PROJECTION_TOO_BROAD';
    END IF;
  END LOOP;
END;
$stage7_daily_checkin_public_wrapper_still_works$;
RESET ROLE;

SET LOCAL ROLE anon;
DO $stage7_daily_checkin_helper_anon_direct_denied$
DECLARE
  v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.resolve_daily_checkin_reward(
      (pg_catalog.now() AT TIME ZONE 'Asia/Jakarta')::date,
      1
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_ANON_EXECUTE_ALLOWED';
  END IF;
END;
$stage7_daily_checkin_helper_anon_direct_denied$;
RESET ROLE;

SET LOCAL ROLE service_role;
DO $stage7_daily_checkin_helper_service_direct_denied$
DECLARE
  v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.resolve_daily_checkin_reward(
      (pg_catalog.now() AT TIME ZONE 'Asia/Jakarta')::date,
      1
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_SERVICE_DIRECT_EXECUTE_ALLOWED';
  END IF;
END;
$stage7_daily_checkin_helper_service_direct_denied$;
RESET ROLE;

ROLLBACK;
