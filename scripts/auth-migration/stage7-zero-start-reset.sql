-- Stage 7 Production zero-start reset.
-- Owner-approved scope: empty all prior application rows, retain schema/infrastructure.
-- This file is tested on the schema-only disposable restore before Production execution.
-- It deliberately does NOT delete auth.users: Supabase-managed Auth users must be
-- removed through the supported Auth Admin API, never by direct SQL against auth.*.
-- Five protected system-configuration tables and their settings remain; only two
-- old Auth-user attribution columns (updated_by) are nulled to remove legacy UUID links.
-- No payment/config payloads are read or logged.
--
-- Cleared: 120/125 public/private application tables (all user data, transactions,
-- content/catalog, audit/diagnostic histories, lookup assignments and test fixtures).
-- Recreated from checked-in source defaults only:
--   6 badges; 3 plan-entitlement pairs; 1 referral-program singleton.
-- Preserved configuration: ad_banner_settings, organizer_payment_field_settings,
-- organizer_payment_methods, payment_gateway_configs, payment_gateway_state.
-- Nullified legacy Auth attribution only: payment_gateway_configs.updated_by,
-- payment_gateway_state.updated_by; settings/credentials themselves are untouched.
-- No schema objects, managed Auth/Storage schemas, buckets, DNS or Workers are dropped.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '5min';

CREATE TEMP TABLE stage7_zero_start_protected_snapshot
ON COMMIT DROP AS
SELECT 'public.ad_banner_settings'::text AS relation_name, count(*)::bigint AS row_count FROM public.ad_banner_settings
UNION ALL SELECT 'public.organizer_payment_field_settings', count(*) FROM public.organizer_payment_field_settings
UNION ALL SELECT 'public.organizer_payment_methods', count(*) FROM public.organizer_payment_methods
UNION ALL SELECT 'public.payment_gateway_configs', count(*) FROM public.payment_gateway_configs
UNION ALL SELECT 'public.payment_gateway_state', count(*) FROM public.payment_gateway_state;

CREATE TEMP TABLE stage7_zero_start_platform_snapshot
ON COMMIT DROP AS
SELECT 'auth.users'::text AS relation_name, count(*)::bigint AS row_count FROM auth.users
UNION ALL SELECT 'auth.identities', count(*) FROM auth.identities
UNION ALL SELECT 'auth.sessions', count(*) FROM auth.sessions
UNION ALL SELECT 'auth.refresh_tokens', count(*) FROM auth.refresh_tokens
UNION ALL SELECT 'auth.one_time_tokens', count(*) FROM auth.one_time_tokens
UNION ALL SELECT 'storage.objects', count(*) FROM storage.objects
UNION ALL SELECT 'storage.buckets', count(*) FROM storage.buckets;

DO $stage7_zero_start_preflight$
DECLARE
  v_actual_count integer;
  v_fk_count integer;
  v_auth_trigger_count integer;
  v_expected_trigger_count integer;
  v_unexpected_trigger_count integer;
  v_truncate_trigger_count integer;
  v_protected_fk_count integer;
  v_external_fk_count integer;
  v_identity_target regclass;
  v_other_identity_target regclass;
  v_expected_auth_trigger_count integer;
  v_actual_validated_fk_count integer;
BEGIN
  -- Support either the reviewed pre-Stage-3 Supabase Auth root or the
  -- completed post-Stage-3 Better Auth identity root. Never create, drop,
  -- backfill, or write either identity table in this reset.
  v_identity_target := COALESCE(
    to_regclass('private.app_users'),
    to_regclass('auth.users')
  );
  IF v_identity_target IS NULL THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_IDENTITY_ROOT_MISSING';
  END IF;
  v_other_identity_target := CASE
    WHEN v_identity_target = to_regclass('private.app_users')
      THEN to_regclass('auth.users')
    ELSE to_regclass('private.app_users')
  END;

  IF v_identity_target = to_regclass('private.app_users') THEN
    IF EXISTS (SELECT 1 FROM private.app_users) THEN
      RAISE EXCEPTION 'ZERO_START_ABORT_IDENTITY_ROOT_NOT_EMPTY';
    END IF;
    IF NOT (
      (SELECT relrowsecurity FROM pg_class WHERE oid='private.app_users'::regclass)
      AND (SELECT count(*) FROM pg_policy WHERE polrelid='private.app_users'::regclass) = 0
      AND NOT has_table_privilege('anon','private.app_users','SELECT')
      AND NOT has_table_privilege('authenticated','private.app_users','SELECT')
      AND NOT has_table_privilege('service_role','private.app_users','SELECT')
    ) THEN
      RAISE EXCEPTION 'ZERO_START_ABORT_IDENTITY_ROOT_SECURITY_DRIFT';
    END IF;
    v_expected_auth_trigger_count := 0;
  ELSE
    v_expected_auth_trigger_count := 3;
  END IF;

  SELECT count(*) INTO v_actual_count
  FROM pg_class c
  JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('public','private')
    AND c.relkind IN ('r','p')
    AND NOT (n.nspname='private' AND c.relname='app_users');
  IF v_actual_count <> 125 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_APPLICATION_TABLE_COUNT: expected 125, found %', v_actual_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (VALUES
    ('private','collective_chat_realtime_sessions'),
    ('private','organizer_access_codes'),
    ('private','organizer_free_identity_claims'),
    ('private','referral_program_settings'),
    ('private','referral_tier_awards'),
    ('public','academic_seasons'),
    ('public','achievements'),
    ('public','ad_banner_requests'),
    ('public','ad_banner_settings'),
    ('public','ad_banners'),
    ('public','addresses'),
    ('public','answers'),
    ('public','attempts'),
    ('public','audit_logs'),
    ('public','awards'),
    ('public','badge_audit_logs'),
    ('public','badges'),
    ('public','certificate_assets'),
    ('public','certificate_verifications'),
    ('public','certificates'),
    ('public','chat_blocks'),
    ('public','chat_group_collective_reads'),
    ('public','chat_group_invites'),
    ('public','chat_group_members'),
    ('public','chat_group_messages'),
    ('public','chat_group_reads'),
    ('public','chat_groups'),
    ('public','chat_media'),
    ('public','chat_messages'),
    ('public','chat_spam_controls'),
    ('public','chat_thread_hidden'),
    ('public','chat_thread_reads'),
    ('public','chat_threads'),
    ('public','chat_user_moderation'),
    ('public','collective_access_sessions'),
    ('public','collective_certificate_orders'),
    ('public','collective_certificates'),
    ('public','collective_chat_messages'),
    ('public','collective_participants'),
    ('public','collective_portal_credentials'),
    ('public','collective_portal_identities'),
    ('public','collective_portal_sessions'),
    ('public','collective_registrations'),
    ('public','comment_likes'),
    ('public','comment_reports'),
    ('public','comments'),
    ('public','commerce_product_benefits'),
    ('public','commerce_product_reviews'),
    ('public','commerce_product_wishlist'),
    ('public','commerce_products'),
    ('public','competition_levels'),
    ('public','competition_rewards'),
    ('public','competition_status_history'),
    ('public','competitions'),
    ('public','currency_adjustment_logs'),
    ('public','daily_checkin_events'),
    ('public','daily_checkin_overrides'),
    ('public','daily_checkin_settings'),
    ('public','daily_checkins'),
    ('public','daily_task_claims'),
    ('public','daily_tasks'),
    ('public','edu_coin_ledger'),
    ('public','exam_attempt_events'),
    ('public','exam_attempt_questions'),
    ('public','exam_attempt_runtime'),
    ('public','feature_flags'),
    ('public','follows'),
    ('public','global_settings'),
    ('public','grading_items'),
    ('public','home_slides'),
    ('public','job_runs'),
    ('public','notification_deliveries'),
    ('public','notification_preferences'),
    ('public','notification_settings'),
    ('public','notifications'),
    ('public','order_items'),
    ('public','orders'),
    ('public','organizer_custom_plan_requests'),
    ('public','organizer_members'),
    ('public','organizer_payment_field_settings'),
    ('public','organizer_payment_methods'),
    ('public','organizer_plans'),
    ('public','organizer_serials'),
    ('public','organizer_voucher_claims'),
    ('public','organizer_vouchers'),
    ('public','organizers'),
    ('public','participant_access_credentials'),
    ('public','participants'),
    ('public','payment_events'),
    ('public','payment_gateway_configs'),
    ('public','payment_gateway_state'),
    ('public','payment_intents'),
    ('public','plan_catalog'),
    ('public','plan_entitlements'),
    ('public','platform_settings'),
    ('public','post_likes'),
    ('public','posts'),
    ('public','profile_ui_settings'),
    ('public','profiles'),
    ('public','question_banks'),
    ('public','question_options'),
    ('public','questions'),
    ('public','referral_codes'),
    ('public','referral_events'),
    ('public','registration_rules'),
    ('public','registrations'),
    ('public','roles'),
    ('public','roster_students'),
    ('public','schools'),
    ('public','shipments'),
    ('public','shop_promo_banner_events'),
    ('public','shop_promo_banners'),
    ('public','shop_user_vouchers'),
    ('public','shop_voucher_definitions'),
    ('public','supabase_system_logs'),
    ('public','system_error_events'),
    ('public','teacher_rosters'),
    ('public','twibbon_templates'),
    ('public','user_achievements'),
    ('public','user_badges'),
    ('public','user_order_history_archives'),
    ('public','user_product_entitlements'),
    ('public','user_roles'),
    ('public','user_settings'),
    ('public','xp_ledger')
    ) AS expected(schema_name,table_name)
    WHERE to_regclass(expected.schema_name||'.'||expected.table_name) IS NULL
  ) THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_EXPECTED_TABLE_MISSING';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN ('public','private')
      AND c.relkind IN ('r','p')
      AND NOT (n.nspname='private' AND c.relname='app_users')
      AND (n.nspname||'.'||c.relname) <> ALL(ARRAY[
    'private.collective_chat_realtime_sessions',
    'private.organizer_access_codes',
    'private.organizer_free_identity_claims',
    'private.referral_program_settings',
    'private.referral_tier_awards',
    'public.academic_seasons',
    'public.achievements',
    'public.ad_banner_requests',
    'public.ad_banner_settings',
    'public.ad_banners',
    'public.addresses',
    'public.answers',
    'public.attempts',
    'public.audit_logs',
    'public.awards',
    'public.badge_audit_logs',
    'public.badges',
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
    'public.organizer_payment_field_settings',
    'public.organizer_payment_methods',
    'public.organizer_plans',
    'public.organizer_serials',
    'public.organizer_voucher_claims',
    'public.organizer_vouchers',
    'public.organizers',
    'public.participant_access_credentials',
    'public.participants',
    'public.payment_events',
    'public.payment_gateway_configs',
    'public.payment_gateway_state',
    'public.payment_intents',
    'public.plan_catalog',
    'public.plan_entitlements',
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
  ]::text[])
  ) THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_UNEXPECTED_APPLICATION_TABLE';
  END IF;

  SELECT count(*) INTO v_fk_count
  FROM pg_constraint c
  JOIN pg_class src ON src.oid=c.conrelid
  JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
  WHERE c.contype='f'
    AND c.confrelid=v_identity_target
    AND src_ns.nspname IN ('public','private');
  SELECT count(*) INTO v_actual_validated_fk_count
  FROM pg_constraint c
  JOIN pg_class src ON src.oid=c.conrelid
  JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
  WHERE c.contype='f'
    AND c.confrelid=v_identity_target
    AND c.convalidated
    AND src_ns.nspname IN ('public','private');
  IF v_fk_count <> 69 OR v_actual_validated_fk_count <> 69 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_IDENTITY_FK_DRIFT: expected 69 validated FKs to %, found % total / % validated',
      v_identity_target, v_fk_count, v_actual_validated_fk_count;
  END IF;

  IF v_other_identity_target IS NOT NULL AND EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class src ON src.oid=c.conrelid
    JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
    WHERE c.contype='f'
      AND c.confrelid=v_other_identity_target
      AND src_ns.nspname IN ('public','private')
  ) THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_LEGACY_IDENTITY_FK_REMAINS:%',v_other_identity_target;
  END IF;

  SELECT count(*) INTO v_auth_trigger_count
  FROM pg_trigger t
  WHERE t.tgrelid='auth.users'::regclass
    AND NOT t.tgisinternal;
  IF v_auth_trigger_count <> v_expected_auth_trigger_count THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_AUTH_TRIGGER_COUNT: expected %, found %',
      v_expected_auth_trigger_count, v_auth_trigger_count;
  END IF;

  IF v_identity_target = to_regclass('private.app_users') AND v_auth_trigger_count <> 0 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_LEGACY_AUTH_TRIGGER_REMAINS';
  END IF;

  SELECT count(*) INTO v_expected_trigger_count
  FROM (VALUES
    ('on_auth_user_created','public','handle_new_auth_user'),
    ('trg_referral_signup_attribution','private','capture_signup_referral'),
    ('trg_referral_email_confirmed','private','process_referral_email_confirmation')
  ) AS expected(trigger_name,function_schema,function_name)
  JOIN pg_trigger t ON t.tgname=expected.trigger_name
                  AND t.tgrelid='auth.users'::regclass
                  AND NOT t.tgisinternal
                  AND t.tgenabled='O'
  JOIN pg_proc p ON p.oid=t.tgfoid AND p.proname=expected.function_name
  JOIN pg_namespace pn ON pn.oid=p.pronamespace AND pn.nspname=expected.function_schema;
  IF v_identity_target = to_regclass('auth.users') AND v_expected_trigger_count <> 3 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_AUTH_TRIGGER_FINGERPRINT_DRIFT: %',v_expected_trigger_count;
  END IF;
  IF v_identity_target = to_regclass('private.app_users') AND v_expected_trigger_count <> 0 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_RETIRED_AUTH_TRIGGER_FINGERPRINT_DRIFT: %',v_expected_trigger_count;
  END IF;

  SELECT count(*) INTO v_truncate_trigger_count
  FROM pg_trigger t
  JOIN pg_class c ON c.oid=t.tgrelid
  JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('public','private')
    AND (t.tgtype & 32) <> 0
    AND NOT t.tgisinternal;
  IF v_truncate_trigger_count <> 0 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_UNREVIEWED_TRUNCATE_TRIGGER: %',v_truncate_trigger_count;
  END IF;

  SELECT count(*) INTO v_protected_fk_count
  FROM pg_constraint c
  JOIN pg_class src ON src.oid=c.conrelid
  JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
  JOIN pg_class dst ON dst.oid=c.confrelid
  JOIN pg_namespace dst_ns ON dst_ns.oid=dst.relnamespace
  WHERE c.contype='f'
    AND (src_ns.nspname||'.'||src.relname) = ANY(ARRAY[
    'public.ad_banner_settings',
    'public.organizer_payment_field_settings',
    'public.organizer_payment_methods',
    'public.payment_gateway_configs',
    'public.payment_gateway_state'
  ]::text[])
    AND (dst_ns.nspname||'.'||dst.relname) = ANY(ARRAY[
    'private.collective_chat_realtime_sessions',
    'private.organizer_access_codes',
    'private.organizer_free_identity_claims',
    'private.referral_program_settings',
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
    'public.badges',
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
    'public.plan_entitlements',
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
  ]::text[]);
  IF v_protected_fk_count <> 0 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_PROTECTED_TABLE_REFERENCES_RESET_TABLE: %',v_protected_fk_count;
  END IF;

  SELECT count(*) INTO v_external_fk_count
  FROM pg_constraint c
  JOIN pg_class src ON src.oid=c.conrelid
  JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
  JOIN pg_class dst ON dst.oid=c.confrelid
  JOIN pg_namespace dst_ns ON dst_ns.oid=dst.relnamespace
  WHERE c.contype='f'
    AND src_ns.nspname NOT IN ('public','private')
    AND (dst_ns.nspname||'.'||dst.relname) = ANY(ARRAY[
    'private.collective_chat_realtime_sessions',
    'private.organizer_access_codes',
    'private.organizer_free_identity_claims',
    'private.referral_program_settings',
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
    'public.badges',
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
    'public.plan_entitlements',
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
  ]::text[]);
  IF v_external_fk_count <> 0 THEN
    RAISE EXCEPTION 'ZERO_START_ABORT_EXTERNAL_SCHEMA_REFERENCES_RESET_TABLE: %',v_external_fk_count;
  END IF;
END;
$stage7_zero_start_preflight$;

-- No CASCADE: every application table that can reference a reset relation is
-- in this explicit list. Protected parents have no FK references into this set.
TRUNCATE TABLE
  private.collective_chat_realtime_sessions,
  private.organizer_access_codes,
  private.organizer_free_identity_claims,
  private.referral_program_settings,
  private.referral_tier_awards,
  public.academic_seasons,
  public.achievements,
  public.ad_banner_requests,
  public.ad_banners,
  public.addresses,
  public.answers,
  public.attempts,
  public.audit_logs,
  public.awards,
  public.badge_audit_logs,
  public.badges,
  public.certificate_assets,
  public.certificate_verifications,
  public.certificates,
  public.chat_blocks,
  public.chat_group_collective_reads,
  public.chat_group_invites,
  public.chat_group_members,
  public.chat_group_messages,
  public.chat_group_reads,
  public.chat_groups,
  public.chat_media,
  public.chat_messages,
  public.chat_spam_controls,
  public.chat_thread_hidden,
  public.chat_thread_reads,
  public.chat_threads,
  public.chat_user_moderation,
  public.collective_access_sessions,
  public.collective_certificate_orders,
  public.collective_certificates,
  public.collective_chat_messages,
  public.collective_participants,
  public.collective_portal_credentials,
  public.collective_portal_identities,
  public.collective_portal_sessions,
  public.collective_registrations,
  public.comment_likes,
  public.comment_reports,
  public.comments,
  public.commerce_product_benefits,
  public.commerce_product_reviews,
  public.commerce_product_wishlist,
  public.commerce_products,
  public.competition_levels,
  public.competition_rewards,
  public.competition_status_history,
  public.competitions,
  public.currency_adjustment_logs,
  public.daily_checkin_events,
  public.daily_checkin_overrides,
  public.daily_checkin_settings,
  public.daily_checkins,
  public.daily_task_claims,
  public.daily_tasks,
  public.edu_coin_ledger,
  public.exam_attempt_events,
  public.exam_attempt_questions,
  public.exam_attempt_runtime,
  public.feature_flags,
  public.follows,
  public.global_settings,
  public.grading_items,
  public.home_slides,
  public.job_runs,
  public.notification_deliveries,
  public.notification_preferences,
  public.notification_settings,
  public.notifications,
  public.order_items,
  public.orders,
  public.organizer_custom_plan_requests,
  public.organizer_members,
  public.organizer_plans,
  public.organizer_serials,
  public.organizer_voucher_claims,
  public.organizer_vouchers,
  public.organizers,
  public.participant_access_credentials,
  public.participants,
  public.payment_events,
  public.payment_intents,
  public.plan_catalog,
  public.plan_entitlements,
  public.platform_settings,
  public.post_likes,
  public.posts,
  public.profile_ui_settings,
  public.profiles,
  public.question_banks,
  public.question_options,
  public.questions,
  public.referral_codes,
  public.referral_events,
  public.registration_rules,
  public.registrations,
  public.roles,
  public.roster_students,
  public.schools,
  public.shipments,
  public.shop_promo_banner_events,
  public.shop_promo_banners,
  public.shop_user_vouchers,
  public.shop_voucher_definitions,
  public.supabase_system_logs,
  public.system_error_events,
  public.teacher_rosters,
  public.twibbon_templates,
  public.user_achievements,
  public.user_badges,
  public.user_order_history_archives,
  public.user_product_entitlements,
  public.user_roles,
  public.user_settings,
  public.xp_ledger
RESTART IDENTITY;

-- Preserve all protected payment/system configuration, but do not retain a
-- pointer to any legacy Supabase Auth UUID. These are the only protected-table
-- values changed; both columns are optional audit attribution FKs with SET NULL.
UPDATE public.payment_gateway_configs
SET updated_by = NULL
WHERE updated_by IS NOT NULL;

UPDATE public.payment_gateway_state
SET updated_by = NULL
WHERE updated_by IS NOT NULL;

-- Fresh source-controlled defaults; never copy old row payloads or identifiers.
INSERT INTO public.plan_entitlements(plan_code,capability,limit_value,config)
VALUES
  ('PREMIUM','essay_ai_assessment',1,'{"enabled":true}'::jsonb),
  ('PRO','twibbon_canvas',1,'{"enabled":true}'::jsonb),
  ('PREMIUM','twibbon_canvas',1,'{"enabled":true}'::jsonb);

INSERT INTO public.badges
  (code,name,slug,description,icon_emoji,category,rarity,status,award_type,rule_config)
VALUES
  ('COMPETITION_MASTER','Competition Master','competition-master','Menang minimal 5 kompetisi.','🏆','Kompetisi','Epic','ACTIVE','AUTOMATIC','{"conditions":[{"field":"competition_wins","operator":">=","value":5}]}'::jsonb),
  ('SEVEN_DAY_STREAK','7 Day Streak','7-day-streak','Check-in harian selama minimal 7 hari berturut-turut.','🔥','Aktivitas','Uncommon','ACTIVE','AUTOMATIC','{"conditions":[{"field":"daily_checkin_streak","operator":">=","value":7}]}'::jsonb),
  ('PREMIUM_MEMBER','Premium Member','premium-member','Badge khusus untuk anggota Premium.','💎','Membership','Rare','ACTIVE','MANUAL','{"conditions":[]}'::jsonb),
  ('CERTIFIED_STUDENT','Certified Student','certified-student','Menyelesaikan pembelajaran atau program yang ditentukan.','🎓','Pembelajaran','Rare','DRAFT','MANUAL','{"conditions":[]}'::jsonb),
  ('COMMUNITY_CONTRIBUTOR','Community Contributor','community-contributor','Kontribusi aktif yang diakui komunitas.','👥','Komunitas','Uncommon','DRAFT','MANUAL','{"conditions":[]}'::jsonb),
  ('EVENT_SPECIAL','Event Special','event-special','Badge khusus untuk event tertentu.','⭐','Khusus','Legendary','DRAFT','EVENT','{"conditions":[]}'::jsonb);

INSERT INTO private.referral_program_settings(id,is_active,base_reward_amount,updated_by)
VALUES(true,true,5,NULL);

DO $stage7_zero_start_postflight$
DECLARE
  v_table text;
  v_count bigint;
  v_fk record;
  v_has_rows boolean;
  v_expected integer;
  v_identity_target regclass;
  v_other_identity_target regclass;
BEGIN
  v_identity_target := COALESCE(
    to_regclass('private.app_users'),
    to_regclass('auth.users')
  );
  IF v_identity_target IS NULL THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_IDENTITY_ROOT_MISSING';
  END IF;
  v_other_identity_target := CASE
    WHEN v_identity_target = to_regclass('private.app_users')
      THEN to_regclass('auth.users')
    ELSE to_regclass('private.app_users')
  END;
  FOREACH v_table IN ARRAY ARRAY[
    'private.collective_chat_realtime_sessions',
    'private.organizer_access_codes',
    'private.organizer_free_identity_claims',
    'private.referral_program_settings',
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
    'public.badges',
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
    'public.plan_entitlements',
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
    IF v_table NOT IN (
      'public.badges',
      'public.plan_entitlements',
      'private.referral_program_settings'
    ) THEN
      EXECUTE format('SELECT count(*) FROM %s',to_regclass(v_table)) INTO v_count;
      IF v_count <> 0 THEN
        RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_TABLE_NOT_EMPTY:%:%',v_table,v_count;
      END IF;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM public.badges) <> 6
     OR (SELECT count(DISTINCT code) FROM public.badges) <> 6
     OR (SELECT count(DISTINCT slug) FROM public.badges) <> 6
     OR EXISTS (
       SELECT 1 FROM public.badges WHERE is_purchasable IS DISTINCT FROM false
     ) THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_BADGE_SEEDS_INVALID';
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
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_PLAN_ENTITLEMENTS_INVALID';
  END IF;

  IF (SELECT count(*) FROM private.referral_program_settings) <> 1
     OR NOT EXISTS (
       SELECT 1 FROM private.referral_program_settings
       WHERE id=true AND is_active=true AND base_reward_amount=5 AND updated_by IS NULL
     ) THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_REFERRAL_DEFAULT_INVALID';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payment_gateway_configs WHERE updated_by IS NOT NULL)
     OR EXISTS (SELECT 1 FROM public.payment_gateway_state WHERE updated_by IS NOT NULL) THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_PROTECTED_AUTH_ATTRIBUTION_NOT_EMPTY';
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
    WHERE c.contype='f'
      AND c.confrelid=v_identity_target
      AND src_ns.nspname IN ('public','private')
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.%I WHERE %I IS NOT NULL)',
      v_fk.schema_name,v_fk.table_name,v_fk.column_name) INTO v_has_rows;
    IF v_has_rows THEN
      RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_IDENTITY_FK_COLUMN_NOT_EMPTY:%.%.%',
        v_fk.schema_name,v_fk.table_name,v_fk.column_name;
    END IF;
  END LOOP;

  FOR v_table IN
    SELECT relation_name FROM pg_temp.stage7_zero_start_protected_snapshot
  LOOP
    EXECUTE format('SELECT count(*) FROM %s',to_regclass(v_table)) INTO v_count;
    SELECT row_count INTO v_expected
    FROM pg_temp.stage7_zero_start_protected_snapshot
    WHERE relation_name=v_table;
    IF v_count <> v_expected THEN
      RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_PROTECTED_CONFIG_CHANGED:%:%:%',
        v_table,v_expected,v_count;
    END IF;
  END LOOP;

  FOR v_table IN
    SELECT relation_name FROM pg_temp.stage7_zero_start_platform_snapshot
  LOOP
    EXECUTE format('SELECT count(*) FROM %s',to_regclass(v_table)) INTO v_count;
    SELECT row_count INTO v_expected
    FROM pg_temp.stage7_zero_start_platform_snapshot
    WHERE relation_name=v_table;
    IF v_count <> v_expected THEN
      RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_PLATFORM_DATA_CHANGED:%:%:%',
        v_table,v_expected,v_count;
    END IF;
  END LOOP;

  IF v_identity_target = to_regclass('private.app_users') THEN
    IF EXISTS (SELECT 1 FROM private.app_users) THEN
      RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_IDENTITY_ROOT_NOT_EMPTY';
    END IF;
    IF NOT (
      (SELECT relrowsecurity FROM pg_class WHERE oid='private.app_users'::regclass)
      AND (SELECT count(*) FROM pg_policy WHERE polrelid='private.app_users'::regclass) = 0
      AND NOT has_table_privilege('anon','private.app_users','SELECT')
      AND NOT has_table_privilege('authenticated','private.app_users','SELECT')
      AND NOT has_table_privilege('service_role','private.app_users','SELECT')
    ) THEN
      RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_IDENTITY_ROOT_SECURITY_DRIFT';
    END IF;
  END IF;

  IF v_other_identity_target IS NOT NULL AND EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class src ON src.oid=c.conrelid
    JOIN pg_namespace src_ns ON src_ns.oid=src.relnamespace
    WHERE c.contype='f'
      AND c.confrelid=v_other_identity_target
      AND src_ns.nspname IN ('public','private')
  ) THEN
    RAISE EXCEPTION 'ZERO_START_POSTFLIGHT_LEGACY_IDENTITY_FK_REMAINS:%',
      v_other_identity_target;
  END IF;
END;
$stage7_zero_start_postflight$;

COMMIT;
