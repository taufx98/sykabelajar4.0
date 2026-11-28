-- Stage 7 disposable-only ACL correction for an internal reward helper.
-- This function is outside the 59-function Stage 3 ACL generator allowlist.
-- The schema-only restore therefore starts with PostgreSQL's default function ACL,
-- not the exact Production role grants. Reconstruct its pinned Production ACL here,
-- then remove only authenticated direct execution for the accepted Stage 7 boundary.
-- This file is applied only to the isolated schema restore by auth-schema-baseline.yml.
-- Do not apply to Production before the full Stage 7 GO decision.

DO $stage7_daily_reward_helper_acl_patch$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure('public.resolve_daily_checkin_reward(date,integer)');
  v_source_md5 text;
  v_definition_md5 text;
  v_owner text;
  v_security_definer boolean;
  v_settings text[];
  v_acl_entries integer;
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_MISSING';
  END IF;

  SELECT
    md5(p.prosrc),
    md5(pg_get_functiondef(p.oid)),
    pg_get_userbyid(p.proowner),
    p.prosecdef,
    p.proconfig
  INTO
    v_source_md5,
    v_definition_md5,
    v_owner,
    v_security_definer,
    v_settings
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  IF v_source_md5 IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'
     OR v_definition_md5 IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'
     OR v_owner IS DISTINCT FROM 'postgres'
     OR v_security_definer IS DISTINCT FROM TRUE
     OR v_settings IS DISTINCT FROM ARRAY['search_path=public, private']::text[] THEN
    RAISE EXCEPTION
      'STAGE7_DAILY_REWARD_HELPER_FINGERPRINT_OR_METADATA_DRIFT:source=%:definition=%:owner=%:security_definer=%:settings=%',
      v_source_md5, v_definition_md5, v_owner, v_security_definer, v_settings;
  END IF;

  -- Reconstruct the exact Production ACL in the disposable restore first.
  -- Production currently has postgres + authenticated + service_role; the
  -- accepted Stage 7 target keeps postgres + service_role only.
  EXECUTE 'REVOKE ALL PRIVILEGES ON FUNCTION public.resolve_daily_checkin_reward(date,integer) FROM PUBLIC, anon, authenticated, service_role';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.resolve_daily_checkin_reward(date,integer) TO service_role';
  EXECUTE 'REVOKE EXECUTE ON FUNCTION public.resolve_daily_checkin_reward(date,integer) FROM authenticated';

  SELECT count(*)
  INTO v_acl_entries
  FROM pg_catalog.pg_proc p
  CROSS JOIN LATERAL aclexplode(p.proacl) acl
  WHERE p.oid = v_oid;

  IF v_acl_entries IS DISTINCT FROM 2
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION
      'STAGE7_DAILY_REWARD_HELPER_POSTPATCH_ACL_FAILED:entries=%:postgres=%:anon=%:authenticated=%:service_role=%',
      v_acl_entries,
      pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE'),
      pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE'),
      pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE'),
      pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE');
  END IF;

  SELECT
    md5(p.prosrc),
    md5(pg_get_functiondef(p.oid)),
    pg_get_userbyid(p.proowner),
    p.prosecdef,
    p.proconfig
  INTO
    v_source_md5,
    v_definition_md5,
    v_owner,
    v_security_definer,
    v_settings
  FROM pg_catalog.pg_proc p
  WHERE p.oid = v_oid;

  IF v_source_md5 IS DISTINCT FROM 'e590061cb9b4e2e76a4727707296d752'
     OR v_definition_md5 IS DISTINCT FROM '686248cc5c5567eae783e88966a7136d'
     OR v_owner IS DISTINCT FROM 'postgres'
     OR v_security_definer IS DISTINCT FROM TRUE
     OR v_settings IS DISTINCT FROM ARRAY['search_path=public, private']::text[] THEN
    RAISE EXCEPTION 'STAGE7_DAILY_REWARD_HELPER_FUNCTION_METADATA_CHANGED';
  END IF;
END;
$stage7_daily_reward_helper_acl_patch$;
