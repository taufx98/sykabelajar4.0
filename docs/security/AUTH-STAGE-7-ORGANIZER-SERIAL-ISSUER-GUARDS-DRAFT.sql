-- DRAFT ONLY — Stage 7 Tranche 36 organizer competition and serial SECURITY DEFINER guards.
-- Applied only to the schema-only PostgreSQL 17.6 disposable restore by
-- auth-schema-baseline.yml. Never execute this file against Production.
--
-- save_organizer_competition has already passed Stage 3 Tranche42 Production preflight/application
-- earlier in this same baseline. Pin the exact post-Stage-3 body here; its immutable
-- original Production hashes remain checked by stage7_tranche42_production_preflight.
-- Preserve the six Production function signatures, return types, ownership,
-- SECURITY DEFINER mode, search_path, and existing authenticated/service_role
-- ACLs. The fail-closed preflight pins both original source and definition
-- fingerprints before any replacement is applied.

DO $stage7_tranche36_organizer_serial_fingerprint_preflight$
DECLARE
  v_expected record;
  v_oid oid;
  v_source_md5 text;
  v_definition_md5 text;
  v_owner text;
  v_security_definer boolean;
  v_config text[];
  v_return_type text;
  v_language text;
  v_acl_count integer;
  v_acl_invalid integer;
  v_public_execute_count integer;
  v_anon_direct_execute_count integer;
BEGIN
  FOR v_expected IN
    SELECT * FROM (VALUES
      (
        'public.create_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text,text)',
        '602772e251e3c627f544a4ef0fa01c01',
        '5a51a37aae2f7598574e80fc0f6e43dc',
        'competitions',
        ARRAY['search_path=public, private']::text[]
      ),
      (
        'public.save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)',
        'cb54294642b431237d14a987b89bc643',
        'dc7028b1f99b6b1a2b185822b159d849',
        'competitions',
        ARRAY['search_path=public, private']::text[]
      ),
      (
        'public.transition_competition(uuid,public.competition_status,text)',
        '07906f81bc8e7877c9bc6dc122671504',
        '3f965b121c645ebee613b4e6967d5135',
        'competitions',
        ARRAY['search_path=public, private']::text[]
      ),
      (
        'public.generate_organizer_serials(uuid,integer)',
        'dc3a028026f50cc15dae2031bd9f3e8b',
        '0df4f741b787282adaeccd594b89f2b5',
        'TABLE(id uuid, serial_code text, qr_payload text, status text)',
        ARRAY['search_path=public, private']::text[]
      ),
      (
        'public.revoke_organizer_serial(uuid)',
        '51e70f8049bf8e562925bcb1178df7fb',
        '4ef44db3ee3af1b2e5ca0af217c1e1e3',
        'organizer_serials',
        ARRAY['search_path=public, private']::text[]
      ),
      (
        'public.rotate_organizer_access_code(uuid)',
        '91187cc8afefb4ec656e93e464c0987a',
        'd695f3e028223e5a399f1dad94595388',
        'text',
        ARRAY['search_path=""']::text[]
      )
    ) AS expected(signature, source_md5, definition_md5, return_type, function_config)
  LOOP
    v_oid := pg_catalog.to_regprocedure(v_expected.signature);
    IF v_oid IS NULL THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_FUNCTION_MISSING:%', v_expected.signature;
    END IF;

    SELECT
      md5(p.prosrc),
      md5(pg_catalog.pg_get_functiondef(p.oid)),
      pg_catalog.pg_get_userbyid(p.proowner),
      p.prosecdef,
      p.proconfig,
      pg_catalog.pg_get_function_result(p.oid),
      l.lanname
    INTO
      v_source_md5,
      v_definition_md5,
      v_owner,
      v_security_definer,
      v_config,
      v_return_type,
      v_language
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_language l ON l.oid = p.prolang
    WHERE p.oid = v_oid;

    IF v_source_md5 IS DISTINCT FROM v_expected.source_md5
       OR v_definition_md5 IS DISTINCT FROM v_expected.definition_md5
       OR v_owner IS DISTINCT FROM 'postgres'
       OR v_security_definer IS DISTINCT FROM TRUE
       OR v_config IS DISTINCT FROM v_expected.function_config
       OR v_return_type IS DISTINCT FROM v_expected.return_type
       OR v_language IS DISTINCT FROM 'plpgsql' THEN
      RAISE EXCEPTION
        'STAGE7_TRANCHE36_FINGERPRINT_METADATA_DRIFT:%:source=%:definition=%:owner=%:definer=%:config=%:return=%:language=%',
        v_expected.signature, v_source_md5, v_definition_md5, v_owner,
        v_security_definer, v_config, v_return_type, v_language;
    END IF;

    SELECT
      count(*)::integer,
      count(*) FILTER (
        WHERE coalesce(grantee.rolname, 'PUBLIC') NOT IN ('postgres', 'authenticated', 'service_role')
           OR acl.privilege_type <> 'EXECUTE'
           OR grantor.rolname <> 'postgres'
      )::integer,
      count(*) FILTER (
        WHERE acl.grantee = 0
          AND acl.privilege_type = 'EXECUTE'
          AND NOT acl.is_grantable
          AND grantor.rolname = 'postgres'
      )::integer,
      count(*) FILTER (
        WHERE grantee.rolname = 'anon'
          AND acl.privilege_type = 'EXECUTE'
          AND NOT acl.is_grantable
          AND grantor.rolname = 'postgres'
      )::integer
    INTO v_acl_count, v_acl_invalid, v_public_execute_count,
         v_anon_direct_execute_count
    FROM pg_catalog.pg_proc p
    CROSS JOIN LATERAL pg_catalog.aclexplode(
      coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) AS acl
    LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
    JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
    WHERE p.oid = v_oid;

    -- The schema-only restore may add one default browser EXECUTE entry.
    -- Accept only the exact Production ACL or one postgres-granted,
    -- non-grantable EXECUTE entry for PUBLIC or anon. Both are revoked below.
    IF NOT (
         (v_acl_count = 3 AND v_acl_invalid = 0
          AND v_public_execute_count = 0
          AND v_anon_direct_execute_count = 0
          AND NOT pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE'))
         OR
         (v_acl_count = 4 AND v_acl_invalid = 1
          AND v_public_execute_count + v_anon_direct_execute_count = 1
          AND (v_public_execute_count = 1 OR v_anon_direct_execute_count = 1)
          AND pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE'))
       )
       OR NOT pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
      RAISE EXCEPTION
        'STAGE7_TRANCHE36_FUNCTION_ACL_DRIFT:%:count=%:invalid=%:public=%:anon_direct=%:anon_effective=%:authenticated=%:service_role=%',
        v_expected.signature, v_acl_count, v_acl_invalid, v_public_execute_count,
        v_anon_direct_execute_count,
        pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE'),
        pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE'),
        pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE');
    END IF;
  END LOOP;
END;
$stage7_tranche36_organizer_serial_fingerprint_preflight$;

-- Normalize only the known PUBLIC EXECUTE entry that the schema-only
-- disposable restore adds by default. Production's pinned ACL is exactly
-- postgres, authenticated and service_role; the postflight below enforces
-- that final state and rejects anon/PUBLIC access.
REVOKE EXECUTE ON FUNCTION public.create_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.transition_competition(uuid,public.competition_status,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_organizer_serials(uuid,integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.revoke_organizer_serial(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.rotate_organizer_access_code(uuid) FROM PUBLIC, anon;

-- Issuer-first competition creation. Organizer/plan checks and writes happen
-- only after the exact Better Auth issuer and UUID identity are established.
CREATE OR REPLACE FUNCTION public.create_organizer_competition(
  p_organizer_id uuid,
  p_title text,
  p_slug text,
  p_category text,
  p_short_description text,
  p_description text,
  p_poster_url text,
  p_poster_public_id text,
  p_visibility text,
  p_registration_starts_at timestamp with time zone,
  p_registration_ends_at timestamp with time zone,
  p_starts_at timestamp with time zone,
  p_ends_at timestamp with time zone,
  p_announcement_at timestamp with time zone,
  p_category_codes text[],
  p_excluded_category_codes text[],
  p_target_grades text[],
  p_excluded_grades text[],
  p_twibbon_mode text,
  p_twibbon_external_url text,
  p_twibbon_frame_url text,
  p_twibbon_frame_public_id text
)
RETURNS competitions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_uid uuid;
  v_plan text;
  v_competition public.competitions;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF NOT private.current_user_is_admin()
     AND NOT private.current_user_is_organizer_for(p_organizer_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT effective.plan_code
    INTO v_plan
  FROM private.get_effective_organizer_plan(p_organizer_id) effective
  LIMIT 1;

  IF v_plan IS NULL THEN
    RAISE EXCEPTION 'PLAN_EXPIRED';
  END IF;

  IF p_twibbon_mode = 'canvas'
     AND NOT EXISTS (
       SELECT 1
       FROM public.plan_entitlements pe
       WHERE pe.plan_code = v_plan
         AND pe.capability = 'twibbon_canvas'
         AND coalesce(pe.limit_value, 0) > 0
     ) THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  INSERT INTO public.competitions (
    organizer_id, title, slug, category, short_description, description,
    poster_url, poster_public_id, visibility, status, registration_starts_at,
    registration_ends_at, starts_at, ends_at, announcement_at, category_codes,
    excluded_category_codes, target_grades, excluded_grades, twibbon_mode,
    twibbon_external_url, twibbon_frame_url, twibbon_frame_public_id
  )
  VALUES (
    p_organizer_id, p_title, p_slug, p_category, p_short_description, p_description,
    p_poster_url, p_poster_public_id, coalesce(p_visibility, 'PUBLIC'), 'DRAFT',
    p_registration_starts_at, p_registration_ends_at, p_starts_at, p_ends_at,
    p_announcement_at, p_category_codes, p_excluded_category_codes, p_target_grades,
    p_excluded_grades, coalesce(p_twibbon_mode, 'external'), p_twibbon_external_url,
    p_twibbon_frame_url, p_twibbon_frame_public_id
  )
  RETURNING * INTO v_competition;

  RETURN v_competition;
END;
$function$;

-- Update only an organizer-owned competition. Read and lock are separated
-- so membership and organizer ownership are checked again after the row lock.
CREATE OR REPLACE FUNCTION public.save_organizer_competition(
  p_competition_id uuid,
  p_title text,
  p_slug text,
  p_category text,
  p_short_description text,
  p_description text,
  p_poster_url text,
  p_poster_public_id text,
  p_visibility text,
  p_registration_starts_at timestamp with time zone,
  p_registration_ends_at timestamp with time zone,
  p_starts_at timestamp with time zone,
  p_ends_at timestamp with time zone,
  p_announcement_at timestamp with time zone,
  p_category_codes text[],
  p_excluded_category_codes text[],
  p_target_grades text[],
  p_excluded_grades text[],
  p_twibbon_mode text,
  p_twibbon_frame_url text,
  p_twibbon_frame_public_id text
)
RETURNS competitions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_uid uuid;
  v_org uuid;
  v_locked_org uuid;
  v_plan text;
  v_competition public.competitions;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;
  IF p_competition_id IS NULL THEN
    RAISE EXCEPTION 'COMPETITION_ID_REQUIRED';
  END IF;

  SELECT c.organizer_id
    INTO v_org
  FROM public.competitions c
  WHERE c.id = p_competition_id;

  IF NOT FOUND OR v_org IS NULL THEN
    RAISE EXCEPTION 'COMPETITION_NOT_FOUND';
  END IF;

  IF NOT private.current_user_is_admin()
     AND NOT private.current_user_is_organizer_for(v_org) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT c.*
    INTO v_competition
  FROM public.competitions c
  WHERE c.id = p_competition_id
  FOR UPDATE OF c;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMPETITION_NOT_FOUND';
  END IF;

  v_locked_org := v_competition.organizer_id;
  IF v_locked_org IS DISTINCT FROM v_org THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF NOT private.current_user_is_admin()
     AND (v_locked_org IS NULL OR NOT private.current_user_is_organizer_for(v_locked_org)) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF p_twibbon_mode = 'canvas' THEN
    SELECT op.plan_code
      INTO v_plan
    FROM public.organizer_plans op
    WHERE op.organizer_id = v_locked_org
      AND op.is_active = TRUE
      AND op.starts_at <= now()
      AND (op.ends_at IS NULL OR op.ends_at > now())
    ORDER BY op.starts_at DESC
    LIMIT 1;

    IF NOT EXISTS (
      SELECT 1
      FROM public.plan_entitlements pe
      WHERE pe.plan_code = v_plan
        AND pe.capability = 'twibbon_canvas'
        AND coalesce(pe.limit_value, 0) > 0
    ) THEN
      RAISE EXCEPTION 'PREMIUM_REQUIRED';
    END IF;
  END IF;

  UPDATE public.competitions
  SET title = p_title,
      slug = p_slug,
      category = p_category,
      short_description = p_short_description,
      description = p_description,
      poster_url = p_poster_url,
      poster_public_id = p_poster_public_id,
      visibility = coalesce(p_visibility, 'PUBLIC'),
      registration_starts_at = p_registration_starts_at,
      registration_ends_at = p_registration_ends_at,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      announcement_at = p_announcement_at,
      category_codes = p_category_codes,
      excluded_category_codes = p_excluded_category_codes,
      target_grades = p_target_grades,
      excluded_grades = p_excluded_grades,
      twibbon_mode = coalesce(p_twibbon_mode, 'external'),
      twibbon_frame_url = p_twibbon_frame_url,
      twibbon_frame_public_id = p_twibbon_frame_public_id,
      updated_at = now()
  WHERE id = p_competition_id
  RETURNING * INTO v_competition;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMPETITION_NOT_FOUND';
  END IF;

  RETURN v_competition;
END;
$function$;

-- Keep the existing legal state transitions, publication quota lock, audit
-- log and status-history write. The Admin decision is deferred until after
-- the Better Auth issuer guard (never evaluated in DECLARE initializers).
CREATE OR REPLACE FUNCTION public.transition_competition(
  p_competition_id uuid,
  p_to_status public.competition_status,
  p_reason text DEFAULT NULL::text
)
RETURNS competitions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_before public.competitions;
  v_after public.competitions;
  v_organizer_id uuid;
  v_is_admin boolean := FALSE;
  v_already_published boolean := FALSE;
  v_quota record;
  v_allowed boolean := FALSE;
  v_uid uuid;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;
  v_is_admin := coalesce(private.current_user_is_admin(), FALSE);

  SELECT c.organizer_id
    INTO v_organizer_id
  FROM public.competitions c
  WHERE c.id = p_competition_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMPETITION_NOT_FOUND';
  END IF;

  IF NOT v_is_admin
     AND (v_organizer_id IS NULL OR NOT private.current_user_can_edit_competition(v_organizer_id)) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  IF p_to_status = 'PUBLISHED'::public.competition_status
     AND v_organizer_id IS NOT NULL
     AND NOT v_is_admin THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_organizer_id::text || ':monthly_competition_publication', 0)
    );
  END IF;

  SELECT *
    INTO v_before
  FROM public.competitions
  WHERE id = p_competition_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMPETITION_NOT_FOUND';
  END IF;

  IF v_before.organizer_id IS DISTINCT FROM v_organizer_id THEN
    RAISE EXCEPTION 'COMPETITION_SCOPE_CHANGED';
  END IF;

  IF NOT v_is_admin
     AND (v_before.organizer_id IS NULL OR NOT private.current_user_can_edit_competition(v_before.organizer_id)) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  IF p_to_status = 'PUBLISHED'::public.competition_status
     AND v_before.organizer_id IS NOT NULL
     AND NOT v_is_admin THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.competition_status_history h
      WHERE h.competition_id = p_competition_id
        AND h.to_status::text = 'PUBLISHED'
    )
    INTO v_already_published;

    IF NOT v_already_published THEN
      SELECT *
        INTO v_quota
      FROM private.monthly_organizer_competition_quota(v_before.organizer_id);

      IF coalesce(v_quota.used_count, 0) >= coalesce(v_quota.quota_limit, 0) THEN
        RAISE EXCEPTION 'COMPETITION_QUOTA_EXCEEDED'
          USING detail = jsonb_build_object(
            'plan_code', coalesce(v_quota.plan_code, 'NONE'),
            'used', coalesce(v_quota.used_count, 0),
            'limit', coalesce(v_quota.quota_limit, 0),
            'reset_at', v_quota.reset_at
          )::text;
      END IF;
    END IF;
  END IF;

  v_allowed := CASE v_before.status
    WHEN 'DRAFT' THEN p_to_status IN ('PUBLISHED', 'CANCELLED', 'SUSPENDED')
    WHEN 'PUBLISHED' THEN p_to_status IN ('REGISTRATION_OPEN', 'CANCELLED', 'SUSPENDED')
    WHEN 'REGISTRATION_OPEN' THEN p_to_status IN ('REGISTRATION_CLOSED', 'CANCELLED', 'SUSPENDED')
    WHEN 'REGISTRATION_CLOSED' THEN p_to_status IN ('LIVE', 'CANCELLED', 'SUSPENDED')
    WHEN 'LIVE' THEN p_to_status IN ('SUBMISSION_CLOSED', 'CANCELLED', 'SUSPENDED')
    WHEN 'SUBMISSION_CLOSED' THEN p_to_status IN ('GRADING', 'CANCELLED', 'SUSPENDED')
    WHEN 'GRADING' THEN p_to_status IN ('RESULT_PUBLISHED', 'SUSPENDED')
    WHEN 'RESULT_PUBLISHED' THEN p_to_status IN ('ARCHIVED', 'SUSPENDED')
    WHEN 'ARCHIVED' THEN FALSE
    WHEN 'CANCELLED' THEN FALSE
    WHEN 'SUSPENDED' THEN p_to_status <> 'ARCHIVED'
    ELSE FALSE
  END;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'INVALID_COMPETITION_TRANSITION:%:%', v_before.status, p_to_status;
  END IF;

  PERFORM pg_catalog.set_config('syka.allow_competition_transition', '1', TRUE);

  UPDATE public.competitions
  SET status = p_to_status,
      updated_at = now()
  WHERE id = p_competition_id
  RETURNING * INTO v_after;

  INSERT INTO public.competition_status_history (
    competition_id, from_status, to_status, changed_by, reason
  )
  VALUES (
    p_competition_id, v_before.status, p_to_status, v_uid, p_reason
  );

  PERFORM private.write_audit(
    'competition.status_transition',
    'competition',
    p_competition_id::text,
    p_reason,
    to_jsonb(v_before),
    to_jsonb(v_after),
    NULL
  );

  RETURN v_after;
END;
$function$;

-- Only an issuer-authenticated owner/manager or Admin may issue serials.
-- Keep existing quantity/quota limits, advisory lock, random generation,
-- duplicate retry, and returned serial contract unchanged.
CREATE OR REPLACE FUNCTION public.generate_organizer_serials(
  p_organizer_id uuid,
  p_quantity integer
)
RETURNS TABLE(id uuid, serial_code text, qr_payload text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_plan text;
  v_limit numeric;
  v_used bigint;
  v_qty integer := greatest(coalesce(p_quantity, 0), 0);
  v_id uuid;
  v_serial_code text;
  v_qr_payload text;
  v_status text;
  v_org_name text;
  v_org_words text[];
  v_org_suffix text;
  v_middle text;
  v_health jsonb;
  v_health_status text;
  v_is_admin boolean;
  v_uid uuid;
  i integer;
  j integer;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  v_is_admin := coalesce(private.current_user_is_admin(), FALSE);
  IF NOT (v_is_admin OR private.current_user_can_manage_organizer(p_organizer_id)) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  IF v_qty < 1 OR v_qty > 100 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY';
  END IF;

  SELECT gs.value
    INTO v_health
  FROM public.global_settings gs
  WHERE gs.key = '__rpc_health:generate_organizer_serials';

  v_health_status := v_health->>'status';
  IF v_health_status = 'BLOCKED' THEN
    RAISE EXCEPTION 'RPC_BLOCKED:generate_organizer_serials';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_organizer_id::text || ':serials', 0)
  );

  SELECT e.plan_code
    INTO v_plan
  FROM private.get_effective_organizer_plan(p_organizer_id) e;

  IF v_plan IS NULL THEN
    RAISE EXCEPTION 'PLAN_EXPIRED';
  END IF;

  SELECT pe.limit_value
    INTO v_limit
  FROM public.plan_entitlements pe
  WHERE pe.plan_code = v_plan
    AND pe.capability = 'certificate_serials';

  IF v_limit IS NULL OR v_limit <= 0 THEN
    RAISE EXCEPTION 'PLAN_ENTITLEMENT_REQUIRED';
  END IF;

  SELECT count(*)
    INTO v_used
  FROM public.organizer_serials os
  WHERE os.organizer_id = p_organizer_id
    AND os.source_order_id IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.organizer_plans op
      WHERE op.organizer_id = p_organizer_id
        AND op.plan_code = v_plan
        AND op.is_active = TRUE
        AND os.created_at >= op.starts_at
        AND (op.ends_at IS NULL OR os.created_at < op.ends_at)
    );

  IF v_used + v_qty > v_limit AND NOT v_is_admin THEN
    RAISE EXCEPTION 'SERIAL_QUOTA_EXCEEDED';
  END IF;

  SELECT o.name
    INTO v_org_name
  FROM public.organizers o
  WHERE o.id = p_organizer_id;

  v_org_name := regexp_replace(upper(coalesce(v_org_name, '')), '[^A-Z0-9 ]', '', 'g');
  v_org_words := regexp_split_to_array(
    trim(regexp_replace(v_org_name, '[[:space:]]+', ' ', 'g')),
    ' '
  );
  v_org_words := ARRAY(
    SELECT w FROM unnest(v_org_words) AS words(w) WHERE w <> ''
  );

  IF coalesce(array_length(v_org_words, 1), 0) = 0 THEN
    v_org_suffix := 'ORG';
  ELSIF array_length(v_org_words, 1) = 1 THEN
    v_org_suffix := substr(v_org_words[1], 1, 1);
  ELSE
    v_org_suffix := '';
    FOR j IN 1..array_length(v_org_words, 1) LOOP
      v_org_suffix := v_org_suffix || substr(v_org_words[j], 1, 1);
    END LOOP;
  END IF;

  FOR i IN 1..v_qty LOOP
    LOOP
      v_middle := '';
      FOR j IN 1..13 LOOP
        v_middle := v_middle || substr(
          'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
          1 + floor(random() * 36)::integer,
          1
        );
      END LOOP;

      v_serial_code := 'SYKA' || v_middle || v_org_suffix;
      BEGIN
        INSERT INTO public.organizer_serials AS os (
          organizer_id, serial_code, qr_payload, status, source_order_id
        )
        VALUES (
          p_organizer_id, v_serial_code, v_serial_code, 'AVAILABLE', NULL
        )
        RETURNING os.id, os.serial_code, os.qr_payload, os.status
          INTO v_id, v_serial_code, v_qr_payload, v_status;
        EXIT;
      EXCEPTION WHEN unique_violation THEN
        NULL;
      END;
    END LOOP;

    id := v_id;
    serial_code := v_serial_code;
    qr_payload := v_qr_payload;
    status := v_status;
    RETURN NEXT;
  END LOOP;
END;
$function$;

-- Resolve the serial's organizer before locking it, authorize that scope,
-- then lock and re-check. This prevents an unauthorized caller from holding
-- a row lock on another organizer's serial.
CREATE OR REPLACE FUNCTION public.revoke_organizer_serial(p_serial_id uuid)
RETURNS organizer_serials
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_serial public.organizer_serials;
  v_organizer_id uuid;
  v_uid uuid;
  v_is_admin boolean;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT os.organizer_id
    INTO v_organizer_id
  FROM public.organizer_serials os
  WHERE os.id = p_serial_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SERIAL_NOT_FOUND';
  END IF;

  v_is_admin := coalesce(private.current_user_is_admin(), FALSE);
  IF NOT (v_is_admin OR private.current_user_can_manage_organizer(v_organizer_id)) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  SELECT os.*
    INTO v_serial
  FROM public.organizer_serials os
  WHERE os.id = p_serial_id
  FOR UPDATE OF os;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SERIAL_NOT_FOUND';
  END IF;

  IF v_serial.organizer_id IS DISTINCT FROM v_organizer_id THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  IF NOT v_is_admin
     AND NOT private.current_user_can_manage_organizer(v_serial.organizer_id) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  IF v_serial.status = 'REVOKED' THEN
    RETURN v_serial;
  END IF;

  UPDATE public.organizer_serials
  SET status = 'REVOKED',
      revoked_at = now()
  WHERE id = p_serial_id
  RETURNING * INTO v_serial;

  RETURN v_serial;
END;
$function$;

-- Keep the empty search_path and qualify every non-pg_catalog object. The
-- one-time raw access code is returned to the authorized owner/Admin; only
-- bcrypt hash, actor UUID and timestamp are persisted in the private table.
CREATE OR REPLACE FUNCTION public.rotate_organizer_access_code(p_organizer_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid;
  v_code text;
BEGIN
  IF NOT private.current_user_is_better_auth() THEN
    RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED';
  END IF;

  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  IF NOT (
    private.current_user_is_admin()
    OR private.current_user_can_manage_organizer(p_organizer_id)
  ) THEN
    RAISE EXCEPTION 'ACCESS_DENIED';
  END IF;

  v_code := pg_catalog.encode(extensions.gen_random_bytes(5), 'hex');

  INSERT INTO private.organizer_access_codes (
    organizer_id, code_hash, rotated_by
  )
  VALUES (
    p_organizer_id,
    extensions.crypt(v_code, extensions.gen_salt('bf', 10)),
    v_uid
  )
  ON CONFLICT (organizer_id) DO UPDATE
    SET code_hash = EXCLUDED.code_hash,
        rotated_at = pg_catalog.now(),
        rotated_by = v_uid;

  RETURN v_code;
END;
$function$;

-- Postflight: replacement must preserve all six original signatures,
-- types, ownership, search_path, SECURITY DEFINER mode, and ACLs exactly.
DO $stage7_tranche36_organizer_serial_postflight$
DECLARE
  v_expected record;
  v_oid oid;
  v_owner text;
  v_security_definer boolean;
  v_config text[];
  v_return_type text;
  v_language text;
  v_acl_count integer;
  v_acl_invalid integer;
BEGIN
  FOR v_expected IN
    SELECT * FROM (VALUES
      ('public.create_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text,text)', 'competitions', ARRAY['search_path=public, private']::text[]),
      ('public.save_organizer_competition(uuid,text,text,text,text,text,text,text,text,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text[],text[],text[],text[],text,text,text)', 'competitions', ARRAY['search_path=public, private']::text[]),
      ('public.transition_competition(uuid,public.competition_status,text)', 'competitions', ARRAY['search_path=public, private']::text[]),
      ('public.generate_organizer_serials(uuid,integer)', 'TABLE(id uuid, serial_code text, qr_payload text, status text)', ARRAY['search_path=public, private']::text[]),
      ('public.revoke_organizer_serial(uuid)', 'organizer_serials', ARRAY['search_path=public, private']::text[]),
      ('public.rotate_organizer_access_code(uuid)', 'text', ARRAY['search_path=""']::text[])
    ) AS expected(signature, return_type, function_config)
  LOOP
    v_oid := pg_catalog.to_regprocedure(v_expected.signature);
    IF v_oid IS NULL THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_POSTFLIGHT_FUNCTION_MISSING:%', v_expected.signature;
    END IF;

    SELECT
      pg_catalog.pg_get_userbyid(p.proowner),
      p.prosecdef,
      p.proconfig,
      pg_catalog.pg_get_function_result(p.oid),
      l.lanname
    INTO v_owner, v_security_definer, v_config, v_return_type, v_language
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_language l ON l.oid = p.prolang
    WHERE p.oid = v_oid;

    IF v_owner IS DISTINCT FROM 'postgres'
       OR v_security_definer IS DISTINCT FROM TRUE
       OR v_config IS DISTINCT FROM v_expected.function_config
       OR v_return_type IS DISTINCT FROM v_expected.return_type
       OR v_language IS DISTINCT FROM 'plpgsql' THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_POSTFLIGHT_METADATA_DRIFT:%', v_expected.signature;
    END IF;

    SELECT
      count(*)::integer,
      count(*) FILTER (
        WHERE coalesce(grantee.rolname, 'PUBLIC') NOT IN ('postgres', 'authenticated', 'service_role')
           OR acl.privilege_type <> 'EXECUTE'
           OR grantor.rolname <> 'postgres'
      )::integer
    INTO v_acl_count, v_acl_invalid
    FROM pg_catalog.pg_proc p
    CROSS JOIN LATERAL pg_catalog.aclexplode(
      coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) AS acl
    LEFT JOIN pg_catalog.pg_roles grantee ON grantee.oid = acl.grantee
    JOIN pg_catalog.pg_roles grantor ON grantor.oid = acl.grantor
    WHERE p.oid = v_oid;

    IF v_acl_count <> 3
       OR v_acl_invalid <> 0
       OR pg_catalog.has_function_privilege('anon', v_oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('authenticated', v_oid, 'EXECUTE')
       OR NOT pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'STAGE7_TRANCHE36_POSTFLIGHT_ACL_DRIFT:%', v_expected.signature;
    END IF;
  END LOOP;
END;
$stage7_tranche36_organizer_serial_postflight$;
