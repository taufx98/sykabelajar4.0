-- Authenticated-only public-read acceptance for the global daily check-in reward helper.
-- Runs only on the isolated PostgreSQL 17.6 schema restore.
-- All checks are read-only and enclosed in a rollback transaction.
BEGIN;
SET LOCAL statement_timeout = '60s';

DO $stage7_daily_checkin_reward_helper_catalog$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure(
    'public.resolve_daily_checkin_reward(date,integer)'
  );
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_NOT_FOUND';
  END IF;

  IF NOT pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_EXECUTE_BOUNDARY_FAILED';
  END IF;

  IF md5((SELECT p.prosrc FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
     IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752' THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_SOURCE_CHANGED';
  END IF;
END;
$stage7_daily_checkin_reward_helper_catalog$;

-- This is intentionally an authenticated-only read of global reward configuration.
-- It has no auth.uid/issuer dependency and returns no user-specific state.
SET LOCAL ROLE authenticated;
DO $stage7_daily_checkin_reward_helper_authenticated_read$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.resolve_daily_checkin_reward(
    (now() AT TIME ZONE 'Asia/Jakarta')::date,
    1
  );

  IF v_result IS NULL
     OR NOT (v_result ? 'reward_type')
     OR NOT (v_result ? 'reward_amount')
     OR NOT (v_result ? 'event_name')
     OR NOT (v_result ? 'regular_xp') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_PUBLIC_READ_SHAPE_FAILED';
  END IF;

  IF v_result ? 'user_id' OR v_result ? 'participant_id' OR v_result ? 'order_id' THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_EXPOSED_USER_STATE';
  END IF;
END;
$stage7_daily_checkin_reward_helper_authenticated_read$;
RESET ROLE;

-- Anonymous callers must not receive the authenticated-only public projection.
SET LOCAL ROLE anon;
DO $stage7_daily_checkin_reward_helper_anon_denied$
DECLARE
  v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.resolve_daily_checkin_reward(
      (now() AT TIME ZONE 'Asia/Jakarta')::date,
      1
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;

  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_ANON_EXECUTE_ALLOWED';
  END IF;
END;
$stage7_daily_checkin_reward_helper_anon_denied$;
RESET ROLE;

ROLLBACK;
