-- Read-only Stage 7 Production postflight after the transactional zero-start reset.
-- This file makes no changes. It verifies the already-applied reset before the
-- owner-only Auth Admin API removes the twelve old Supabase Auth users.

DO $stage7_zero_start_production_postflight$
DECLARE
  v_table text;
  v_count bigint;
  v_fk record;
  v_has_reference boolean;
  v_fk_count integer;
BEGIN
  IF to_regclass('private.app_users') IS NOT NULL THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_IDENTITY_ROOT_ALREADY_EXISTS';
  END IF;

  FOREACH v_table IN ARRAY ARRAY[
    'private.collective_chat_realtime_sessions',
    'private.organizer_access_codes',
    'private.organizer_free_identity_claims',
    'private.referral_tier_awards',
    'public.academic_seasons',
    'public.achievements',
    'public.ad_banner_requests',
    'public.ad_banners',
    'public.addresses',
    'public.answers',
    'public.attempts',
    'public.audit_logs',
    'public.awards',
    'public.badge_audit_logs',
    'public.certificate_assets',
    'public.certificate_verifications',
    'public.certificates',
    'public.chat_blocks',
    'public.chat_group_collective_reads',
    'public.chat_group_invites',
    'public.chat_group_members',
    'public.chat_group_messages',
    'public.chat_group_reads',
    'public.chat_groups',
    'public.chat_media',
    'public.chat_messages',
    'public.chat_spam_controls',
    'public.chat_thread_hidden',
    'public.chat_thread_reads',
    'public.chat_threads',
    'public.chat_user_moderation',
    'public.collective_access_sessions',
    'public.collective_certificate_orders',
    'public.collective_certificates',
    'public.collective_chat_messages',
    'public.collective_participants',
    'public.collective_portal_credentials',
    'public.collective_portal_identities',
    'public.collective_portal_sessions',
    'public.collective_registrations',
    'public.comment_likes',
    'public.comment_reports',
    'public.comments',
    'public.commerce_product_benefits',
    'public.commerce_product_reviews',
    'public.commerce_product_wishlist',
    'public.commerce_products',
    'public.competition_levels',
    'public.competition_rewards',
    'public.competition_status_history',
    'public.competitions',
    'public.currency_adjustment_logs',
    'public.daily_checkin_events',
    'public.daily_checkin_overrides',
    'public.daily_checkin_settings',
    'public.daily_checkins',
    'public.daily_task_claims',
    'public.daily_tasks',
    'public.edu_coin_ledger',
    'public.exam_attempt_events',
    'public.exam_attempt_questions',
    'public.exam_attempt_runtime',
    'public.feature_flags',
    'public.follows',
    'public.global_settings',
    'public.grading_items',
    'public.home_slides',
    'public.job_runs',
    'public.notification_deliveries',
    'public.notification_preferences',
    'public.notification_settings',
    'public.notifications',
    'public.order_items',
    'public.orders',
    'public.organizer_custom_plan_requests',
    'public.organizer_members',
    'public.organizer_plans',
    'public.organizer_serials',
    'public.organizer_voucher_claims',
    'public.organizer_vouchers',
    'public.organizers',
    'public.participant_access_credentials',
    'public.participants',
    'public.payment_events',
    'public.payment_intents',
    'public.plan_catalog',
    'public.platform_settings',
    'public.post_likes',
    'public.posts',
    'public.profile_ui_settings',
    'public.profiles',
    'public.question_banks',
    'public.question_options',
    'public.questions',
    'public.referral_codes',
    'public.referral_events',
    'public.registration_rules',
    'public.registrations',
    'public.roles',
    'public.roster_students',
    'public.schools',
    'public.shipments',
    'public.shop_promo_banner_events',
    'public.shop_promo_banners',
    'public.shop_user_vouchers',
    'public.shop_voucher_definitions',
    'public.supabase_system_logs',
    'public.system_error_events',
    'public.teacher_rosters',
    'public.twibbon_templates',
    'public.user_achievements',
    'public.user_badges',
    'public.user_order_history_archives',
    'public.user_product_entitlements',
    'public.user_roles',
    'public.user_settings',
    'public.xp_ledger'
  ]::text[] LOOP
    EXECUTE format('SELECT count(*) FROM %s',to_regclass(v_table)) INTO v_count;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_TABLE_NOT_EMPTY:%:%',v_table,v_count;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM public.badges) <> 6
     OR (SELECT count(DISTINCT code) FROM public.badges) <> 6
     OR (SELECT count(DISTINCT slug) FROM public.badges) <> 6
     OR EXISTS (SELECT 1 FROM public.badges WHERE is_purchasable IS DISTINCT FROM false) THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_BADGES_INVALID';
  END IF;

  IF (SELECT count(*) FROM public.plan_entitlements) <> 3
     OR EXISTS (
       SELECT 1 FROM public.plan_entitlements
       WHERE (plan_code,capability,limit_value,config) NOT IN (
         ('PREMIUM','essay_ai_assessment',1,'{"enabled":true}'::jsonb),
         ('PRO','twibbon_canvas',1,'{"enabled":true}'::jsonb),
         ('PREMIUM','twibbon_canvas',1,'{"enabled":true}'::jsonb)
       )
     ) THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_PLAN_ENTITLEMENTS_INVALID';
  END IF;

  IF (SELECT count(*) FROM private.referral_program_settings) <> 1
     OR NOT EXISTS (
       SELECT 1 FROM private.referral_program_settings
       WHERE id=true AND is_active=true AND base_reward_amount=5 AND updated_by IS NULL
     ) THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_REFERRAL_SETTINGS_INVALID';
  END IF;

  IF (SELECT count(*) FROM public.ad_banner_settings) <> 1
     OR (SELECT count(*) FROM public.organizer_payment_field_settings) <> 3
     OR (SELECT count(*) FROM public.organizer_payment_methods) <> 1
     OR (SELECT count(*) FROM public.payment_gateway_configs) <> 2
     OR (SELECT count(*) FROM public.payment_gateway_state) <> 1 THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_PROTECTED_CONFIG_ROW_COUNT_CHANGED';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payment_gateway_configs WHERE updated_by IS NOT NULL)
     OR EXISTS (SELECT 1 FROM public.payment_gateway_state WHERE updated_by IS NOT NULL) THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_PROTECTED_AUTH_ATTRIBUTION_NOT_EMPTY';
  END IF;

  SELECT count(*) INTO v_fk_count
  FROM pg_constraint c
  JOIN pg_class src ON src.oid=c.conrelid
  JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
  WHERE c.contype='f' AND c.confrelid='auth.users'::regclass
    AND src_ns.nspname IN ('public','private');
  IF v_fk_count <> 69 THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_AUTH_FK_COUNT_DRIFT:%',v_fk_count;
  END IF;

  FOR v_fk IN
    SELECT src_ns.nspname AS schema_name,
           src.relname AS table_name,
           att.attname AS column_name
    FROM pg_constraint c
    JOIN pg_class src ON src.oid=c.conrelid
    JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
    JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS key(attnum,ordinality) ON TRUE
    JOIN pg_attribute att ON att.attrelid=src.oid AND att.attnum=key.attnum
    WHERE c.contype='f' AND c.confrelid='auth.users'::regclass
      AND src_ns.nspname IN ('public','private')
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.%I WHERE %I IS NOT NULL)',
      v_fk.schema_name,v_fk.table_name,v_fk.column_name) INTO v_has_reference;
    IF v_has_reference THEN
      RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_LEGACY_AUTH_REFERENCE:%.%.%',
        v_fk.schema_name,v_fk.table_name,v_fk.column_name;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM auth.users) <> 12
     OR (SELECT count(*) FROM auth.identities) <> 12 THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_AUTH_USER_COUNT_DRIFT';
  END IF;
  IF (SELECT count(*) FROM storage.objects) <> 0
     OR (SELECT count(*) FROM storage.buckets) <> 1 THEN
    RAISE EXCEPTION 'ZERO_START_PRODUCTION_POSTFLIGHT_STORAGE_STATE_DRIFT';
  END IF;
END;
$stage7_zero_start_production_postflight$;

SELECT 'PASS: zero-start Production postflight verified 117 empty tables, 3 approved seed groups, five preserved system configurations, zero of 69 legacy Auth FK references, and twelve Auth users awaiting Auth Admin deletion.' AS result;
