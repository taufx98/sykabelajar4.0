-- Rollback-only proof for the Stage 7 internal daily reward helper ACL.
-- Run only after AUTH-STAGE-7-DAILY-REWARD-HELPER-ACL-DRAFT.sql on a disposable restore.
\set ON_ERROR_STOP on
BEGIN;

DO $stage7_daily_reward_helper_acl_metadata$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure('public.resolve_daily_checkin_reward(date,integer)');
  v_acl text;
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_MISSING';
  END IF;

  SELECT p.proacl::text INTO v_acl
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  IF pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_AUTHENTICATED_EXECUTE_STILL_GRANTED:%', v_acl;
  END IF;
  IF pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_ANON_EXECUTE_STILL_GRANTED:%', v_acl;
  END IF;
  IF NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_OWNER_EXECUTE_MISSING:%', v_acl;
  END IF;
  IF NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_SERVICE_ROLE_EXECUTE_MISSING:%', v_acl;
  END IF;
END;
$stage7_daily_reward_helper_acl_metadata$;

SET LOCAL ROLE authenticated;
DO $stage7_daily_reward_helper_authenticated_denied$
DECLARE
  v_denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.resolve_daily_checkin_reward(
      (pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date,
      1
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_AUTHENTICATED_DIRECT_CALL_ALLOWED';
  END IF;
END;
$stage7_daily_reward_helper_authenticated_denied$;
RESET ROLE;

SET LOCAL ROLE service_role;
DO $stage7_daily_reward_helper_service_role_allowed$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.resolve_daily_checkin_reward(
    (pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date,
    1
  );
  IF v_result IS NULL OR jsonb_typeof(v_result) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_SERVICE_ROLE_CALL_FAILED:%', v_result;
  END IF;
END;
$stage7_daily_reward_helper_service_role_allowed$;
RESET ROLE;

ROLLBACK;
