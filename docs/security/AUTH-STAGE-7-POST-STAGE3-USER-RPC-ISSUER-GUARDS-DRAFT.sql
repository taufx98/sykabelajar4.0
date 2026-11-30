-- Stage 7 post-Stage-3 user-bound RPC issuer hardening.
-- Stage 3's user-RPC issuer draft runs before this file and replaces eight
-- existing definitions. This file additionally installs five Tranche 37
-- issuer-first replacements after pinning their exact Production fingerprints.
-- This file is only mounted into the isolated PostgreSQL 17.6 schema restore.
-- Never execute this draft against a Production database.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

CREATE TEMP TABLE stage7_post_stage3_user_rpc_before ON COMMIT DROP AS
SELECT
  p.oid,
  p.proowner,
  p.prosecdef,
  p.proconfig,
  p.proacl,
  p.prorettype,
  p.proargtypes::oid[] AS proargtypes,
  p.oid::regprocedure::text AS signature,
  md5(p.prosrc) AS source_md5
FROM pg_catalog.pg_proc p
WHERE p.oid IN (
  pg_catalog.to_regprocedure('create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)'),
  pg_catalog.to_regprocedure('create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)'),
  pg_catalog.to_regprocedure('create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])'),
  pg_catalog.to_regprocedure('create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])'),
  pg_catalog.to_regprocedure('create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])'),
  pg_catalog.to_regprocedure('list_my_shop_vouchers()'),
  pg_catalog.to_regprocedure('list_shop_checkout_vouchers(uuid,integer,numeric,numeric)'),
  pg_catalog.to_regprocedure('mark_my_shop_vouchers_seen()'),
  pg_catalog.to_regprocedure('check_registration_eligibility(uuid,text)'),
  pg_catalog.to_regprocedure('get_organizer_payment_config()'),
  pg_catalog.to_regprocedure('list_claimable_organizer_vouchers()'),
  pg_catalog.to_regprocedure('validate_organizer_voucher(text,text,text)'),
  pg_catalog.to_regprocedure('validate_organizer_voucher(text)')
);

CREATE TEMP TABLE stage7_voucher_trigger_before ON COMMIT DROP AS
SELECT
  p.oid,
  p.proowner,
  p.prosecdef,
  p.proconfig,
  p.proacl,
  p.prorettype,
  p.proargtypes::oid[] AS proargtypes,
  p.oid::regprocedure::text AS signature,
  md5(p.prosrc) AS source_md5
FROM pg_catalog.pg_proc p
WHERE p.oid = pg_catalog.to_regprocedure('private.sync_shop_voucher_order_status()');

DO $stage7_post_stage3_user_rpc_preflight$
DECLARE
  v_expected record;
  v_oid oid;
  v_owner text;
  v_security_definer boolean;
  v_search_path text;
  v_source_md5 text;
BEGIN
  IF (SELECT count(*) FROM stage7_post_stage3_user_rpc_before) <> 13 THEN
    RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_COUNT_MISMATCH';
  END IF;

  FOR v_expected IN
    SELECT * FROM (VALUES
      ('create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer)', '846e2104e70e2ac3cc4c39003f4dc5aa', 'search_path=public, private, pg_catalog'),
      ('create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid)', 'b6854e75a8f23404f42179ebfb99a412', 'search_path=""'),
      ('create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[])', 'b6f489a29525d0c893aca3f047ca2795', 'search_path=""'),
      ('create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[])', '65fc84c1ca725a2746a66dc67a6299e3', 'search_path=""'),
      ('create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[])', 'ea2fdde9078f369313a6a7a6928223f5', 'search_path=""'),
      ('list_my_shop_vouchers()', '44f8d1c2a5765720dd5c68c69b26ed36', 'search_path=""'),
      ('list_shop_checkout_vouchers(uuid,integer,numeric,numeric)', '9b9fa2aafc79cde0ea5e16b81cebce62', 'search_path=""'),
      ('mark_my_shop_vouchers_seen()', 'c315de321fcd77bf43474254aa9509ee', 'search_path=""'),
      ('check_registration_eligibility(uuid,text)', '7349b86c555079f55d6dc560e4dde55a', 'search_path=public'),
      ('get_organizer_payment_config()', '2464eaafdd9fcd534886a2336161b608', 'search_path=public, private'),
      ('list_claimable_organizer_vouchers()', '319c92afd67f36e7ba574fbe8f592aa4', 'search_path=public, private'),
      ('validate_organizer_voucher(text,text,text)', 'a1f9ce863fa59858022cfa4a2fcebfe8', 'search_path=public, private'),
      ('validate_organizer_voucher(text)', 'e84c0154c453c3a61932847bf9921a2d', 'search_path=public, private')
    ) AS expected(signature, source_md5, search_path_config)
  LOOP
    v_oid := pg_catalog.to_regprocedure(v_expected.signature);
    IF v_oid IS NULL THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_MISSING:%', v_expected.signature;
    END IF;

    SELECT
      pg_catalog.pg_get_userbyid(p.proowner),
      p.prosecdef,
      coalesce(array_to_string(p.proconfig, ', '), ''),
      md5(p.prosrc)
    INTO v_owner, v_security_definer, v_search_path, v_source_md5
    FROM pg_catalog.pg_proc p
    WHERE p.oid = v_oid;

    IF v_source_md5 IS DISTINCT FROM v_expected.source_md5
       OR v_owner IS DISTINCT FROM 'postgres'
       OR v_security_definer IS DISTINCT FROM TRUE
       OR v_search_path IS DISTINCT FROM v_expected.search_path_config THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_SOURCE_OR_METADATA_DRIFT:%:actual_md5=%:expected_md5=%:actual_owner=%:actual_security_definer=%:actual_search_path=%:expected_search_path=%',
        v_expected.signature, v_source_md5, v_expected.source_md5,
        v_owner, v_security_definer, v_search_path, v_expected.search_path_config;
    END IF;

  END LOOP;

  IF (SELECT count(*) FROM stage7_voucher_trigger_before) <> 1 THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_FUNCTION_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM stage7_voucher_trigger_before b
    JOIN pg_catalog.pg_proc p ON p.oid = b.oid
    JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    -- Do not compare regprocedure::text: its qualification depends on the
    -- restore session search_path. Pin the stable catalog identity instead.
    WHERE n.nspname = 'private'
      AND p.proname = 'sync_shop_voucher_order_status'
      AND b.source_md5 = '70302d030b5cae3af7f978afdae3cea3'
      AND pg_catalog.pg_get_userbyid(p.proowner) = 'postgres'
      AND p.prosecdef
      AND coalesce(array_to_string(p.proconfig, ', '), '') = 'search_path=""'
      AND p.prorettype = 'trigger'::regtype
      AND pg_catalog.cardinality(p.proargtypes::oid[]) = 0
      -- The schema-only dump may preserve the Production default PUBLIC ACL
      -- (PUBLIC + owner) or restore an explicit owner-only ACL. Both are safe
      -- inputs here because this helper is private-schema-only and is revoked
      -- below before any user/runtime acceptance; reject every other grantee.
      AND (
        SELECT count(*)
        FROM pg_catalog.aclexplode(
          coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
        )
      ) IN (1, 2)
      AND EXISTS (
        SELECT 1
        FROM pg_catalog.aclexplode(
          coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
        ) acl
        JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
        JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
        WHERE grantee.rolname = 'postgres'
          AND grantor.rolname = 'postgres'
          AND acl.privilege_type = 'EXECUTE'
          AND NOT acl.is_grantable
      )
      AND NOT EXISTS (
        SELECT 1
        FROM pg_catalog.aclexplode(
          coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
        ) acl
        LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
        LEFT JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
        WHERE NOT (
          (acl.grantee = 0
            AND grantor.rolname = 'postgres'
            AND acl.privilege_type = 'EXECUTE'
            AND NOT acl.is_grantable)
          OR
          (grantee.rolname = 'postgres'
            AND grantor.rolname = 'postgres'
            AND acl.privilege_type = 'EXECUTE'
            AND NOT acl.is_grantable)
        )
      )
  ) THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_FUNCTION_FINGERPRINT_OR_ACL_DRIFT:expected_md5=%:actual_md5=%:owner=%:security_definer=%:search_path=%:return_type=%:raw_acl=%:effective_acl_count=%',
      '70302d030b5cae3af7f978afdae3cea3',
      (SELECT md5(p.prosrc) FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT pg_catalog.pg_get_userbyid(p.proowner) FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT p.prosecdef FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT coalesce(array_to_string(p.proconfig, ', '), '') FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT p.prorettype::regtype::text FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT p.proacl::text FROM pg_catalog.pg_proc p WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before)),
      (SELECT count(*) FROM pg_catalog.pg_proc p CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f',p.proowner))) acl WHERE p.oid = (SELECT oid FROM stage7_voucher_trigger_before));
  END IF;

  IF (
    SELECT count(*)
    FROM pg_catalog.pg_trigger t
    WHERE NOT t.tgisinternal
      AND t.tgname = 'trg_sync_shop_voucher_order_status'
      AND t.tgrelid = 'public.orders'::regclass
      AND t.tgfoid = 'private.sync_shop_voucher_order_status()'::regprocedure
      AND t.tgenabled = 'O'
  ) <> 1 THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_ATTACHMENT_DRIFT';
  END IF;
END;
$stage7_post_stage3_user_rpc_preflight$;

DO $stage7_tranche37_definition_preflight$
DECLARE
  v_expected record;
  v_actual_md5 text;
  v_oid oid;
BEGIN
  FOR v_expected IN
    SELECT * FROM (VALUES
      ('check_registration_eligibility(uuid,text)', '908ea59eb3d78f774c9eef79f6d0a729'),
      ('get_organizer_payment_config()', '3ad292b0288832e81800a7a76006eb99'),
      ('list_claimable_organizer_vouchers()', '961380d59195411262b062088a0e6be1'),
      ('validate_organizer_voucher(text,text,text)', 'b60bd63227c4f950c2c31ba31aa50532'),
      ('validate_organizer_voucher(text)', '3717e0851ce9195ff32fa26a1b4f0fa2')
    ) AS expected(signature, definition_md5)
  LOOP
    v_oid := pg_catalog.to_regprocedure(v_expected.signature);
    IF v_oid IS NULL THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE37_DEFINITION_TARGET_MISSING:%',v_expected.signature;
    END IF;
    SELECT md5(pg_catalog.pg_get_functiondef(p.oid))
    INTO v_actual_md5
    FROM pg_catalog.pg_proc p
    WHERE p.oid=v_oid;
    IF v_actual_md5 IS DISTINCT FROM v_expected.definition_md5 THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE37_DEFINITION_FINGERPRINT_DRIFT:%:actual=%:expected=%',
        v_expected.signature,v_actual_md5,v_expected.definition_md5;
    END IF;
  END LOOP;
END;
$stage7_tranche37_definition_preflight$;

-- Tranche 37: five user-bound RPCs not rewritten by Stage 3.
CREATE OR REPLACE FUNCTION public.check_registration_eligibility(p_competition_id uuid, p_grade text DEFAULT NULL::text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  c public.competitions; r public.registration_rules; current_count integer := 0;
  v_effective_maximum integer; u uuid;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'; END IF;
  u := auth.uid();
  IF u IS NULL THEN RETURN jsonb_build_object('eligible',false,'reason','LOGIN_REQUIRED'); END IF;
  PERFORM public.sync_competition_registration_status(p_competition_id);
  SELECT * INTO c FROM public.competitions WHERE id=p_competition_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('eligible',false,'reason','COMPETITION_NOT_FOUND'); END IF;
  IF c.status <> 'REGISTRATION_OPEN' THEN RETURN jsonb_build_object('eligible',false,'reason','REGISTRATION_NOT_OPEN'); END IF;
  IF c.registration_starts_at IS NOT NULL AND now()<c.registration_starts_at THEN
    RETURN jsonb_build_object('eligible',false,'reason','REGISTRATION_NOT_OPEN');
  END IF;
  IF c.registration_ends_at IS NOT NULL AND now()>c.registration_ends_at THEN
    RETURN jsonb_build_object('eligible',false,'reason','REGISTRATION_CLOSED');
  END IF;
  IF EXISTS (SELECT 1 FROM public.registrations WHERE competition_id=p_competition_id
    AND user_id=u AND status<>'CANCELLED') THEN
    RETURN jsonb_build_object('eligible',false,'reason','ALREADY_REGISTERED');
  END IF;
  SELECT * INTO r FROM public.registration_rules WHERE competition_id=p_competition_id;
  IF coalesce(cardinality(r.allowed_grades),0)>0 THEN
    IF p_grade IS NULL OR NOT EXISTS (
      SELECT 1 FROM unnest(r.allowed_grades) allowed(grade_code)
      WHERE private.normalize_registration_grade(allowed.grade_code)=private.normalize_registration_grade(p_grade)
    ) THEN
      RETURN jsonb_build_object('eligible',false,'reason','ELIGIBILITY_FAILED','allowed_grades',to_jsonb(r.allowed_grades));
    END IF;
  END IF;
  current_count:=private.competition_reserved_participant_count(p_competition_id);
  IF private.current_user_is_admin() THEN v_effective_maximum:=r.max_participants;
  ELSE v_effective_maximum:=private.competition_effective_participant_limit(p_competition_id); END IF;
  IF v_effective_maximum IS NOT NULL AND current_count>=v_effective_maximum THEN
    RETURN jsonb_build_object('eligible',false,'reason','PARTICIPANT_LIMIT_REACHED');
  END IF;
  RETURN jsonb_build_object('eligible',true,'reason',NULL);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_organizer_payment_config()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
DECLARE v jsonb; v_uid uuid;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'; END IF;
  v_uid:=auth.uid();
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  SELECT value INTO v FROM public.global_settings WHERE key='organizer_payment_config';
  RETURN coalesce(v,jsonb_build_object('mode','MANUAL_TRANSFER',
    'manual',jsonb_build_object('bank_name','','account_number','','account_name','','instructions',''),
    'midtrans',jsonb_build_object('environment','sandbox','client_key','')));
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_claimable_organizer_vouchers()
RETURNS TABLE(id uuid,code text,title text,description text,benefit_type text,discount_percent numeric,
  free_plan_code text,free_duration_days integer,target_plan_codes text[],target_billing_periods text[],
  starts_at timestamptz,ends_at timestamptz,max_uses integer,claim_count integer,used_count integer,claimed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
DECLARE v_org uuid; v_uid uuid;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'; END IF;
  v_uid:=auth.uid();
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  SELECT o.id INTO v_org FROM public.organizers o
  WHERE o.owner_user_id=v_uid OR EXISTS(SELECT 1 FROM public.organizer_members m
    WHERE m.organizer_id=o.id AND m.user_id=v_uid AND m.is_active=true)
  ORDER BY o.created_at LIMIT 1;
  IF v_org IS NULL THEN RETURN; END IF;
  RETURN QUERY SELECT v.id,v.code,v.title,v.description,v.benefit_type,v.discount_percent,
    v.free_plan_code,v.free_duration_days,v.target_plan_codes,v.target_billing_periods,
    v.starts_at,v.ends_at,v.max_uses,v.claim_count,v.used_count,
    EXISTS(SELECT 1 FROM public.organizer_voucher_claims c WHERE c.voucher_id=v.id
      AND c.organizer_id=v_org AND c.status IN ('CLAIMED','USED'))
  FROM public.organizer_vouchers v
  WHERE v.is_active=true AND (v.starts_at IS NULL OR v.starts_at<=now())
    AND (v.ends_at IS NULL OR v.ends_at>=now())
    AND (v.claim_count<v.max_uses OR EXISTS(SELECT 1 FROM public.organizer_voucher_claims c2
      WHERE c2.voucher_id=v.id AND c2.organizer_id=v_org AND c2.status='CLAIMED'));
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(
  p_code text,p_plan_code text DEFAULT NULL::text,p_billing_period text DEFAULT NULL::text
)
RETURNS TABLE(is_valid boolean,discount_percent numeric,benefit_type text,free_plan_code text,
  free_duration_days integer,voucher_id uuid,message text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
DECLARE v public.organizer_vouchers; v_plan text:=upper(trim(p_plan_code)); v_period text:=upper(trim(p_billing_period));
BEGIN
  IF NOT private.current_user_is_better_auth() THEN RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'; END IF;
  IF auth.uid() IS NULL THEN
    RETURN QUERY SELECT false,0::numeric,NULL::text,NULL::text,NULL::integer,NULL::uuid,'Login diperlukan.'; RETURN;
  END IF;
  SELECT ov.* INTO v FROM public.organizer_vouchers ov WHERE ov.code=upper(trim(p_code));
  IF v.id IS NULL THEN
    RETURN QUERY SELECT false,0::numeric,NULL::text,NULL::text,NULL::integer,NULL::uuid,'Voucher tidak ditemukan.'; RETURN;
  END IF;
  IF NOT v.is_active OR (v.starts_at IS NOT NULL AND v.starts_at>now())
     OR (v.ends_at IS NOT NULL AND v.ends_at<now()) THEN
    RETURN QUERY SELECT false,0::numeric,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,'Voucher sedang tidak berlaku.'; RETURN;
  END IF;
  IF v.used_count>=v.max_uses THEN
    RETURN QUERY SELECT false,0::numeric,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,'Voucher sudah habis digunakan.'; RETURN;
  END IF;
  IF coalesce(array_length(v.target_plan_codes,1),0)>0 AND (v_plan IS NULL OR NOT v_plan=ANY(v.target_plan_codes)) THEN
    RETURN QUERY SELECT false,0::numeric,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,
      format('Voucher hanya bisa digunakan untuk paket %s.',array_to_string(v.target_plan_codes,' atau ')); RETURN;
  END IF;
  IF coalesce(array_length(v.target_billing_periods,1),0)>0 AND p_billing_period IS NOT NULL
     AND NOT v_period=ANY(v.target_billing_periods) THEN
    RETURN QUERY SELECT false,0::numeric,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,
      format('Voucher hanya bisa digunakan untuk periode %s.',array_to_string(v.target_billing_periods,' atau ')); RETURN;
  END IF;
  IF v.benefit_type='FREE_PLAN' AND v.free_plan_code IS NOT NULL AND v_plan IS NOT NULL
     AND upper(v.free_plan_code)<>v_plan THEN
    RETURN QUERY SELECT false,0::numeric,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,
      format('Voucher hanya bisa digunakan untuk paket %s.',upper(v.free_plan_code)); RETURN;
  END IF;
  RETURN QUERY SELECT true,v.discount_percent,v.benefit_type,v.free_plan_code,v.free_duration_days,v.id,'Voucher bisa digunakan.';
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_organizer_voucher(p_code text)
RETURNS TABLE(is_valid boolean,discount_percent numeric,message text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
DECLARE v_voucher public.organizer_vouchers; v_code text:=upper(trim(coalesce(p_code,'')));
BEGIN
  IF NOT private.current_user_is_better_auth() THEN RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'; END IF;
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_code='' THEN RETURN QUERY SELECT false,0::numeric,'Kode voucher wajib diisi.'::text; RETURN; END IF;
  IF v_code !~ '^SYKA[A-Z0-9]{11}$' THEN RETURN QUERY SELECT false,0::numeric,'Format voucher tidak valid.'::text; RETURN; END IF;
  SELECT * INTO v_voucher FROM public.organizer_vouchers WHERE code=v_code;
  IF NOT FOUND OR NOT v_voucher.is_active THEN
    RETURN QUERY SELECT false,0::numeric,'Voucher tidak ditemukan atau sudah tidak aktif.'::text; RETURN;
  END IF;
  IF v_voucher.used_count>=v_voucher.max_uses THEN
    RETURN QUERY SELECT false,0::numeric,'Voucher sudah digunakan.'::text; RETURN;
  END IF;
  RETURN QUERY SELECT true,v_voucher.discount_percent,'Voucher valid.'::text;
END;
$function$;

UPDATE stage7_post_stage3_user_rpc_before b
SET source_md5=md5(p.prosrc)
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
WHERE p.oid=b.oid AND n.nspname='public'
  AND p.proname=ANY(ARRAY['check_registration_eligibility','get_organizer_payment_config',
    'list_claimable_organizer_vouchers','validate_organizer_voucher']);

-- Schema-only export omits grants for these functions because they are
-- outside the original Stage 3 ACL allowlist. A read-only Production catalog
-- check verified: postgres owner + EXECUTE for authenticated/service_role;
-- no PUBLIC or anon EXECUTE. Rebuild that exact boundary on disposable restore.
REVOKE ALL PRIVILEGES ON FUNCTION public.create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[]) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[]) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[]) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.list_my_shop_vouchers() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_my_shop_vouchers() TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.list_shop_checkout_vouchers(uuid,integer,numeric,numeric) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_shop_checkout_vouchers(uuid,integer,numeric,numeric) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mark_my_shop_vouchers_seen() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_my_shop_vouchers_seen() TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.check_registration_eligibility(uuid,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.check_registration_eligibility(uuid,text) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_organizer_payment_config() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_organizer_payment_config() TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.list_claimable_organizer_vouchers() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_claimable_organizer_vouchers() TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.validate_organizer_voucher(text,text,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_organizer_voucher(text,text,text) TO authenticated, service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.validate_organizer_voucher(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_organizer_voucher(text) TO authenticated, service_role;

UPDATE stage7_post_stage3_user_rpc_before b
SET proacl = p.proacl
FROM pg_catalog.pg_proc p
WHERE p.oid = b.oid;

DO $stage7_post_stage3_user_rpc_acl_postflight$
DECLARE
  v_expected record;
  v_acl_count integer;
  v_public_execute boolean;
  v_anon_execute boolean;
  v_authenticated_execute boolean;
  v_service_role_execute boolean;
  v_postgres_execute boolean;
BEGIN
  FOR v_expected IN SELECT oid, signature FROM stage7_post_stage3_user_rpc_before
  LOOP
    SELECT
      (SELECT count(*) FROM pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f',p.proowner)))),
      EXISTS (SELECT 1 FROM pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) acl WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE'),
      pg_catalog.has_function_privilege('anon',p.oid,'EXECUTE'),
      pg_catalog.has_function_privilege('authenticated',p.oid,'EXECUTE'),
      pg_catalog.has_function_privilege('service_role',p.oid,'EXECUTE'),
      pg_catalog.has_function_privilege('postgres',p.oid,'EXECUTE')
    INTO v_acl_count,v_public_execute,v_anon_execute,v_authenticated_execute,v_service_role_execute,v_postgres_execute
    FROM pg_catalog.pg_proc p WHERE p.oid=v_expected.oid;

    IF v_acl_count <> 3 OR v_public_execute OR v_anon_execute
       OR NOT v_authenticated_execute OR NOT v_service_role_execute OR NOT v_postgres_execute THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_ACL_RESTORE_POSTCONDITION_FAILED:%',v_expected.signature;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM pg_catalog.pg_proc p
      CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) acl
      LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid=acl.grantee
      LEFT JOIN pg_catalog.pg_roles grantor ON grantor.oid=acl.grantor
      WHERE p.oid=v_expected.oid
        AND (grantee.rolname NOT IN ('postgres','authenticated','service_role')
          OR grantor.rolname IS DISTINCT FROM 'postgres'
          OR acl.privilege_type IS DISTINCT FROM 'EXECUTE'
          OR acl.is_grantable)
    ) THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_ACL_GRANTEE_SET_DRIFT:%',v_expected.signature;
    END IF;
  END LOOP;
END;
$stage7_post_stage3_user_rpc_acl_postflight$;

-- Stage 3 has already installed Better Auth issuer guards in all eight
-- user-bound RPC bodies. The exact post-Stage-3 source hashes were pinned
-- and verified in the preflight above. Do not rewrite those bodies here:
-- Stage 7 restores their exact reviewed ACLs and verifies the guard/hash again.



-- The private voucher status trigger is created already and is invoked by
-- PostgreSQL as a trigger, not as a user-callable RPC. Remove the default
-- PUBLIC EXECUTE grant without changing the enabled trigger attachment.
REVOKE ALL PRIVILEGES ON FUNCTION private.sync_shop_voucher_order_status()
  FROM PUBLIC, anon, authenticated, service_role;

DO $stage7_post_stage3_user_rpc_postflight$
DECLARE
  v_expected record;
  v_source text;
  v_owner text;
  v_security_definer boolean;
  v_search_path text[];
  v_acl aclitem[];
  v_argtypes oid[];
  v_return_type oid;
  v_oid oid;
BEGIN
  FOR v_expected IN SELECT * FROM stage7_post_stage3_user_rpc_before
  LOOP
    SELECT
      p.prosrc,
      pg_catalog.pg_get_userbyid(p.proowner),
      p.prosecdef,
      p.proconfig,
      p.proacl,
      p.proargtypes::oid[],
      p.prorettype
    INTO
      v_source,
      v_owner,
      v_security_definer,
      v_search_path,
      v_acl,
      v_argtypes,
      v_return_type
    FROM pg_catalog.pg_proc p
    WHERE p.oid = v_expected.oid;

    IF md5(v_source) IS DISTINCT FROM v_expected.source_md5
       OR v_owner IS DISTINCT FROM 'postgres'
       OR v_security_definer IS DISTINCT FROM TRUE
       OR v_search_path IS DISTINCT FROM v_expected.proconfig
       OR v_acl IS DISTINCT FROM v_expected.proacl
       OR v_argtypes IS DISTINCT FROM v_expected.proargtypes
       OR v_return_type IS DISTINCT FROM v_expected.prorettype THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_METADATA_OR_ACL_MUTATED:%', v_expected.signature;
    END IF;

    IF pg_catalog.strpos(v_source, 'private.current_user_is_better_auth()') = 0
       OR pg_catalog.strpos(v_source, 'private.current_user_is_better_auth()')
          > pg_catalog.strpos(v_source, 'AUTH_REQUIRED') THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_ISSUER_GUARD_MISSING:%', v_expected.signature;
    END IF;

    IF pg_catalog.has_function_privilege('anon', v_expected.oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('authenticated', v_expected.oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('service_role', v_expected.oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('postgres', v_expected.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'STAGE7_POST_STAGE3_RPC_EXECUTE_BOUNDARY_MUTATED:%', v_expected.signature;
    END IF;
  END LOOP;

  SELECT b.oid INTO v_oid FROM stage7_voucher_trigger_before b;
  IF (
    SELECT count(*)
    FROM pg_catalog.aclexplode(
      coalesce(
        (SELECT p.proacl FROM pg_catalog.pg_proc p WHERE p.oid = v_oid),
        pg_catalog.acldefault('f', (SELECT p.proowner FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
      )
    )
  ) <> 1
     OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
     OR pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('postgres', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_ACL_NOT_RESTRICTED';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger t
    WHERE NOT t.tgisinternal
      AND t.tgname = 'trg_sync_shop_voucher_order_status'
      AND t.tgrelid = 'public.orders'::regclass
      AND t.tgfoid = v_oid
      AND t.tgenabled = 'O'
  ) THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_DISABLED_OR_DETACHED';
  END IF;

  IF md5((SELECT p.prosrc FROM pg_catalog.pg_proc p WHERE p.oid = v_oid))
     IS DISTINCT FROM '70302d030b5cae3af7f978afdae3cea3' THEN
    RAISE EXCEPTION 'STAGE7_VOUCHER_TRIGGER_BODY_MUTATED';
  END IF;
END;
$stage7_post_stage3_user_rpc_postflight$;

COMMIT;
