-- Stage 7 read-only preflight for the authenticated-only daily-check-in reward helper.
-- This file changes no function body, metadata, grants, policies, roles, or application data.
-- It is mounted only into the isolated PostgreSQL 17.6 schema restore.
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
  p.oid::regprocedure::text AS signature,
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
  v_security_definer boolean;
  v_search_path text;
  v_source_md5 text;
  v_definition_md5 text;
  v_acl_count integer;
BEGIN
  IF (SELECT count(*) FROM stage7_daily_checkin_reward_helper_before) <> 1 THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_MISSING_OR_DUPLICATE';
  END IF;

  SELECT oid INTO v_oid FROM stage7_daily_checkin_reward_helper_before;

  SELECT
    pg_catalog.pg_get_userbyid(p.proowner),
    p.prosecdef,
    coalesce(array_to_string(p.proconfig, ', '), ''),
    md5(p.prosrc),
    md5(pg_catalog.pg_get_functiondef(p.oid))
  INTO v_owner, v_security_definer, v_search_path, v_source_md5, v_definition_md5
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  IF v_owner IS DISTINCT FROM 'postgres'
     OR v_security_definer IS DISTINCT FROM TRUE
     OR v_search_path IS DISTINCT FROM 'search_path=public, private'
     OR v_source_md5 IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'
     OR v_definition_md5 IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'
     OR (SELECT prorettype FROM stage7_daily_checkin_reward_helper_before) IS DISTINCT FROM 'jsonb'::regtype
     OR (SELECT proargtypes FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM ARRAY['date'::regtype::oid, 'integer'::regtype::oid]::oid[]
     OR (SELECT provolatile FROM stage7_daily_checkin_reward_helper_before) IS DISTINCT FROM 's'
     OR (SELECT prolang FROM stage7_daily_checkin_reward_helper_before)
          IS DISTINCT FROM (SELECT oid FROM pg_catalog.pg_language WHERE lanname = 'plpgsql') THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_SOURCE_OR_METADATA_DRIFT';
  END IF;

  SELECT count(*) INTO v_acl_count
  FROM pg_catalog.pg_proc p
  CROSS JOIN LATERAL pg_catalog.aclexplode(
    coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
  ) acl
  WHERE p.oid = v_oid;

  IF v_acl_count <> 3
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR EXISTS (
       SELECT 1
       FROM pg_catalog.pg_proc p
       CROSS JOIN LATERAL pg_catalog.aclexplode(
         coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
       ) acl
       LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
       LEFT JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
       WHERE p.oid = v_oid
         AND (
           grantee.rolname NOT IN ('postgres', 'authenticated', 'service_role')
           OR grantor.rolname IS DISTINCT FROM 'postgres'
           OR acl.privilege_type IS DISTINCT FROM 'EXECUTE'
           OR acl.is_grantable
         )
     ) THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_ACL_DRIFT';
  END IF;
END;
$stage7_daily_checkin_reward_helper_preflight$;

-- No ACL change is made here. This is a metadata pin and disposable-only preflight.

DO $stage7_daily_checkin_reward_helper_postflight$
DECLARE
  v_before record;
  v_after record;
BEGIN
  SELECT * INTO v_before FROM stage7_daily_checkin_reward_helper_before;

  SELECT p.proowner, p.prosecdef, p.proconfig, p.proacl, p.prorettype,
         p.proargtypes::oid[] AS proargtypes, p.provolatile, p.prolang,
         md5(p.prosrc) AS source_md5,
         md5(pg_catalog.pg_get_functiondef(p.oid)) AS definition_md5
  INTO v_after
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_before.oid;

  IF v_after.proowner IS DISTINCT FROM v_before.proowner
     OR v_after.prosecdef IS DISTINCT FROM v_before.prosecdef
     OR v_after.proconfig IS DISTINCT FROM v_before.proconfig
     OR v_after.proacl IS DISTINCT FROM v_before.proacl
     OR v_after.prorettype IS DISTINCT FROM v_before.prorettype
     OR v_after.proargtypes IS DISTINCT FROM v_before.proargtypes
     OR v_after.provolatile IS DISTINCT FROM v_before.provolatile
     OR v_after.prolang IS DISTINCT FROM v_before.prolang
     OR v_after.source_md5 IS DISTINCT FROM v_before.source_md5
     OR v_after.definition_md5 IS DISTINCT FROM v_before.definition_md5 THEN
    RAISE EXCEPTION 'STAGE7_DAILY_CHECKIN_HELPER_PREFLIGHT_MUTATED_METADATA';
  END IF;
END;
$stage7_daily_checkin_reward_helper_postflight$;

COMMIT;
