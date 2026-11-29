-- Stage 7 internal-only ACL hardening for the daily-check-in reward resolver.
-- Exact live Production source/metadata/ACL are pinned before any change.
-- This file is mounted ONLY into the isolated PostgreSQL 17.6 schema restore.
-- Production DB2 must remain untouched.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

CREATE TEMP TABLE stage7_daily_checkin_reward_helper_before ON COMMIT DROP AS
SELECT
  p.oid,
  p.proowner,
  p.prosecdef,
  p.proconfig,
  p.proacl,
  p.prorettype,
  p.proargtypes::oid[] AS proargtypes,
  p.provolatile,
  p.prolang,
  md5(p.prosrc) AS source_md5,
  md5(pg_catalog.pg_get_functiondef(p.oid)) AS definition_md5
FROM pg_catalog.pg_proc p
WHERE p.oid = pg_catalog.to_regprocedure(
  'public.resolve_daily_checkin_reward(date,integer)'
);

DO $stage7_daily_checkin_reward_helper_preflight$
DECLARE
  v_oid oid;
  v_owner text;
  v_search_path text;
  v_acl_count integer;
  v_owner_acl integer;
  v_authenticated_acl integer;
  v_service_acl integer;
  v_unexpected_acl integer;
BEGIN
  IF (SELECT count(*) FROM stage7_daily_checkin_reward_helper_before) <> 1 THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_MISSING_OR_DUPLICATE';
  END IF;

  SELECT oid INTO v_oid FROM stage7_daily_checkin_reward_helper_before;
  SELECT
    pg_catalog.pg_get_userbyid(p.proowner),
    coalesce(array_to_string(p.proconfig, ', '), '')
  INTO v_owner, v_search_path
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  IF v_owner IS DISTINCT FROM 'postgres'
     OR (SELECT prosecdef FROM stage7_daily_checkin_reward_helper_before) IS DISTINCT FROM TRUE
     OR v_search_path IS DISTINCT FROM 'search_path=public, private'
     OR (SELECT source_md5 FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'
     OR (SELECT definition_md5 FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'
     OR (SELECT prorettype FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM 'jsonb'::regtype
     OR (SELECT proargtypes FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM ARRAY['date'::regtype::oid, 'integer'::regtype::oid]::oid[]
     OR (SELECT provolatile FROM stage7_daily_checkin_reward_helper_before) IS DISTINCT FROM 's'
     OR (SELECT prolang FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM (SELECT oid FROM pg_catalog.pg_language WHERE lanname = 'plpgsql') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_SOURCE_OR_METADATA_DRIFT';
  END IF;

  SELECT
    count(*),
    count(*) FILTER (
      WHERE grantee.rolname = 'postgres'
        AND grantor.rolname = 'postgres'
        AND acl.privilege_type = 'EXECUTE'
        AND NOT acl.is_grantable
    ),
    count(*) FILTER (
      WHERE grantee.rolname = 'authenticated'
        AND grantor.rolname = 'postgres'
        AND acl.privilege_type = 'EXECUTE'
        AND NOT acl.is_grantable
    ),
    count(*) FILTER (
      WHERE grantee.rolname = 'service_role'
        AND grantor.rolname = 'postgres'
        AND acl.privilege_type = 'EXECUTE'
        AND NOT acl.is_grantable
    ),
    count(*) FILTER (
      WHERE acl.grantee = 0::oid
         OR grantee.rolname IS NULL
         OR grantee.rolname NOT IN ('postgres', 'authenticated', 'service_role')
         OR grantor.rolname IS DISTINCT FROM 'postgres'
         OR acl.privilege_type IS DISTINCT FROM 'EXECUTE'
         OR acl.is_grantable
    )
  INTO v_acl_count, v_owner_acl, v_authenticated_acl, v_service_acl, v_unexpected_acl
  FROM pg_catalog.pg_proc p
  CROSS JOIN LATERAL pg_catalog.aclexplode(
    coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
  ) acl
  LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
  LEFT JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
  WHERE p.oid = v_oid;

  IF v_acl_count <> 3
     OR v_owner_acl <> 1
     OR v_authenticated_acl <> 1
     OR v_service_acl <> 1
     OR v_unexpected_acl <> 0
     OR NOT pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_PRODUCTION_ACL_DRIFT';
  END IF;
END;
$stage7_daily_checkin_reward_helper_preflight$;

-- The helper returns a broader configuration projection than the public
-- seven-day wrapper. The two intended callers are SECURITY DEFINER wrappers,
-- so they call this function as its postgres owner and need no browser grant.
REVOKE ALL PRIVILEGES ON FUNCTION public.resolve_daily_checkin_reward(date,integer)
  FROM PUBLIC, anon, authenticated, service_role;

DO $stage7_daily_checkin_reward_helper_postflight$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure(
    'public.resolve_daily_checkin_reward(date,integer)'
  );
  v_acl_count integer;
  v_owner_acl integer;
BEGIN
  SELECT count(*) INTO v_acl_count
  FROM pg_catalog.pg_proc p
  CROSS JOIN LATERAL pg_catalog.aclexplode(
    coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
  ) acl
  WHERE p.oid = v_oid;

  SELECT count(*) INTO v_owner_acl
  FROM pg_catalog.pg_proc p
  CROSS JOIN LATERAL pg_catalog.aclexplode(
    coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
  ) acl
  JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
  JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
  WHERE p.oid = v_oid
    AND grantee.rolname = 'postgres'
    AND grantor.rolname = 'postgres'
    AND acl.privilege_type = 'EXECUTE'
    AND NOT acl.is_grantable;

  IF v_acl_count <> 1
     OR v_owner_acl <> 1
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_INTERNAL_ACL_POSTCONDITION_FAILED';
  END IF;

  IF md5((SELECT p.prosrc FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
       IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'
     OR md5((SELECT pg_catalog.pg_get_functiondef(p.oid)
             FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
       IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'
     OR (SELECT p.proconfig FROM pg_catalog.pg_proc p WHERE p.oid = v_oid)
       IS DISTINCT FROM (SELECT proconfig FROM stage7_daily_checkin_reward_helper_before)
     OR (SELECT p.proowner FROM pg_catalog.pg_proc p WHERE p.oid = v_oid)
       IS DISTINCT FROM (SELECT proowner FROM stage7_daily_checkin_reward_helper_before) THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_BODY_OR_METADATA_MUTATED';
  END IF;
END;
$stage7_daily_checkin_reward_helper_postflight$;

COMMIT;
