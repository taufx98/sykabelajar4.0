-- Stage 7 Tranche 30: public Shop sales-count aggregate boundary.
-- Rollback-only synthetic fixtures; this file runs only on the schema-only
-- PostgreSQL 17.6 disposable restore, never against Production.

\set ON_ERROR_STOP on
BEGIN;
SET LOCAL statement_timeout = '120s';

DO $stage7_shop_sales_fixture_preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.app_users
    WHERE id IN (
      'f3300000-0000-4330-8330-000000000001'::uuid,
      'f3300000-0000-4330-8330-000000000002'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id IN (
      'f3300000-0000-4330-8330-000000000001'::uuid,
      'f3300000-0000-4330-8330-000000000002'::uuid
    )
       OR username IN ('stage7t30_sales_buyer_a','stage7t30_sales_buyer_b')
  ) OR EXISTS (
    SELECT 1 FROM public.commerce_products
    WHERE id IN (
      'f3310000-0000-4331-8331-000000000001'::uuid,
      'f3310000-0000-4331-8331-000000000002'::uuid
    )
       OR code IN ('STAGE7-SALES-ACTIVE','STAGE7-SALES-INACTIVE')
       OR slug IN ('stage7-sales-active','stage7-sales-inactive')
  ) THEN
    RAISE EXCEPTION 'STAGE7_SHOP_SALES_FIXTURE_UUID_COLLISION';
  END IF;
END;
$stage7_shop_sales_fixture_preflight$;

-- Stage 3 rehomes application ownership FKs to private.app_users. Seed the
-- disposable identity root directly (not legacy auth.users) and its profile.
INSERT INTO private.app_users (id, identity_origin)
VALUES
  ('f3300000-0000-4330-8330-000000000001'::uuid, 'better_auth'),
  ('f3300000-0000-4330-8330-000000000002'::uuid, 'better_auth');

INSERT INTO public.profiles (id, username, full_name, is_public)
VALUES
  ('f3300000-0000-4330-8330-000000000001'::uuid, 'stage7t30_sales_buyer_a', 'Stage 7 T30 Sales Buyer A', false),
  ('f3300000-0000-4330-8330-000000000002'::uuid, 'stage7t30_sales_buyer_b', 'Stage 7 T30 Sales Buyer B', false);

DO $seed$
DECLARE
  v_buyer_a uuid := 'f3300000-0000-4330-8330-000000000001';
  v_buyer_b uuid := 'f3300000-0000-4330-8330-000000000002';
  v_active_product uuid := 'f3310000-0000-4331-8331-000000000001';
  v_inactive_product uuid := 'f3310000-0000-4331-8331-000000000002';
  v_order_a_paid uuid;
  v_order_a_completed uuid;
  v_order_a_pending uuid;
  v_order_a_cancelled uuid;
  v_order_b_paid uuid;
  v_order_inactive_paid uuid;
BEGIN
  INSERT INTO public.commerce_products (
    id, code, slug, name, product_type, audiences, price, currency, is_active, metadata
  ) VALUES
    (
      v_active_product, 'STAGE7-SALES-ACTIVE', 'stage7-sales-active',
      'Stage 7 Active Aggregate Probe', 'DIGITAL_ITEM', ARRAY['student']::text[],
      1000, 'IDR', true, '{}'::jsonb
    ),
    (
      v_inactive_product, 'STAGE7-SALES-INACTIVE', 'stage7-sales-inactive',
      'Stage 7 Inactive Aggregate Probe', 'DIGITAL_ITEM', ARRAY['student']::text[],
      1000, 'IDR', false, '{}'::jsonb
    );

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_a, 'PAID', 19000, 0, 0, 19000, 'IDR')
  RETURNING id INTO v_order_a_paid;

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_a, 'COMPLETED', 3000, 0, 0, 3000, 'IDR')
  RETURNING id INTO v_order_a_completed;

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_a, 'PENDING_PAYMENT', 7000, 0, 0, 7000, 'IDR')
  RETURNING id INTO v_order_a_pending;

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_a, 'CANCELLED', 11000, 0, 0, 11000, 'IDR')
  RETURNING id INTO v_order_a_cancelled;

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_b, 'PAID', 5000, 0, 0, 5000, 'IDR')
  RETURNING id INTO v_order_b_paid;

  INSERT INTO public.orders (user_id, status, subtotal, discount, shipping_cost, total, currency)
  VALUES (v_buyer_b, 'PAID', 13000, 0, 0, 13000, 'IDR')
  RETURNING id INTO v_order_inactive_paid;

  INSERT INTO public.order_items (
    order_id, product_type, product_ref, name, quantity, unit_price, line_total, metadata
  ) VALUES
    (v_order_a_paid, 'DIGITAL_ITEM', v_active_product::text, 'active paid buyer A', 2, 1000, 2000, '{}'::jsonb),
    -- A matching product UUID with the wrong product_type must not count.
    (v_order_a_paid, 'DONATION', v_active_product::text, 'wrong product type', 17, 1000, 17000, '{}'::jsonb),
    (v_order_a_completed, 'DIGITAL_ITEM', v_active_product::text, 'active completed buyer A', 3, 1000, 3000, '{}'::jsonb),
    (v_order_a_pending, 'DIGITAL_ITEM', v_active_product::text, 'pending must not count', 7, 1000, 7000, '{}'::jsonb),
    (v_order_a_cancelled, 'DIGITAL_ITEM', v_active_product::text, 'cancelled must not count', 11, 1000, 11000, '{}'::jsonb),
    (v_order_b_paid, 'DIGITAL_ITEM', v_active_product::text, 'active paid buyer B', 5, 1000, 5000, '{}'::jsonb),
    (v_order_inactive_paid, 'DIGITAL_ITEM', v_inactive_product::text, 'inactive product must not count', 13, 1000, 13000, '{}'::jsonb);
END;
$seed$;

-- Anonymous callers can execute only the aggregate projection. They cannot
-- directly see the underlying order or order-item rows through RLS.
SET LOCAL ROLE anon;
SELECT pg_catalog.set_config('request.jwt.claims','{"role":"anon"}',true);
SELECT pg_catalog.set_config('request.jwt.claim.role','anon',true);
DO $anon_boundary$
DECLARE
  v_expected_product uuid := 'f3310000-0000-4331-8331-000000000001';
  v_rows bigint;
  v_matches bigint;
  v_raw_orders bigint;
  v_raw_items bigint;
BEGIN
  SELECT count(*) INTO v_rows
  FROM public.list_public_commerce_product_sales_counts();

  SELECT count(*) INTO v_matches
  FROM public.list_public_commerce_product_sales_counts()
  WHERE product_id = v_expected_product AND sales_count = 10;

  SELECT count(*) INTO v_raw_orders FROM public.orders;
  SELECT count(*) INTO v_raw_items FROM public.order_items;

  IF v_rows <> 1 OR v_matches <> 1 THEN
    RAISE EXCEPTION 'STAGE7_PUBLIC_SHOP_SALES_AGGREGATE_WRONG_PROJECTION:%:%', v_rows, v_matches;
  END IF;
  IF v_raw_orders <> 0 OR v_raw_items <> 0 THEN
    RAISE EXCEPTION 'STAGE7_ANON_CAN_READ_RAW_ORDER_DATA:%:%', v_raw_orders, v_raw_items;
  END IF;
END;
$anon_boundary$;
RESET ROLE;

-- An authenticated Better Auth buyer sees only their own order rows, while the
-- explicitly public aggregate includes paid/completed quantities from both buyers.
-- Include the production Better Auth issuer required by Stage 3 restrictive RLS.
SET LOCAL ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claims','{"sub":"f3300000-0000-4330-8330-000000000001","role":"authenticated","iss":"https://auth-prod.sykabelajar.my.id/api/auth"}',true);
SELECT pg_catalog.set_config('request.jwt.claim.sub','f3300000-0000-4330-8330-000000000001',true);
SELECT pg_catalog.set_config('request.jwt.claim.role','authenticated',true);
DO $authenticated_boundary$
DECLARE
  v_expected_product uuid := 'f3310000-0000-4331-8331-000000000001';
  v_owned_orders bigint;
  v_owned_paid_quantity bigint;
  v_aggregate_quantity bigint;
BEGIN
  SELECT count(*) INTO v_owned_orders FROM public.orders;
  SELECT coalesce(sum(oi.quantity), 0) INTO v_owned_paid_quantity
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  WHERE o.status::text IN ('PAID', 'COMPLETED')
    AND oi.product_ref = v_expected_product::text
    AND oi.product_type::text = 'DIGITAL_ITEM';

  SELECT coalesce(max(sales_count), 0) INTO v_aggregate_quantity
  FROM public.list_public_commerce_product_sales_counts()
  WHERE product_id = v_expected_product;

  IF v_owned_orders <> 4 THEN
    RAISE EXCEPTION 'STAGE7_AUTHENTICATED_ORDER_RLS_SCOPE_FAILED:%', v_owned_orders;
  END IF;
  IF v_owned_paid_quantity <> 5 THEN
    RAISE EXCEPTION 'STAGE7_AUTHENTICATED_PAID_ORDER_ROWS_SCOPE_FAILED:%', v_owned_paid_quantity;
  END IF;
  IF v_aggregate_quantity <> 10 THEN
    RAISE EXCEPTION 'STAGE7_AUTHENTICATED_PUBLIC_AGGREGATE_MISSING_OTHER_BUYER:%', v_aggregate_quantity;
  END IF;
END;
$authenticated_boundary$;
RESET ROLE;

ROLLBACK;
