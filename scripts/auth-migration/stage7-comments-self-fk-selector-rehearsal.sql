-- Stage 7 comments self-FK selector rehearsal.
-- Runs only against the isolated disposable schema restore.
-- It reads live catalog metadata, then exercises the predicate/cascade behavior
-- in a TEMP table. It never inserts, updates, or deletes rows in public.comments.

\set ON_ERROR_STOP on
BEGIN;

DO $comments_self_fk_rehearsal$
DECLARE
  v_user_id_not_null boolean;
  v_parent_id_nullable boolean;
  v_auth_fk_count integer;
  v_self_fk_count integer;
  v_delete_trigger_count integer;
  v_owner_id uuid := gen_random_uuid();
  v_root_id uuid := gen_random_uuid();
  v_child_id uuid := gen_random_uuid();
  v_grandchild_id uuid := gen_random_uuid();
  v_other_root_id uuid := gen_random_uuid();
  v_total_count integer;
  v_selected_count integer;
  v_remaining_count integer;
BEGIN
  SELECT a.attnotnull
  INTO v_user_id_not_null
  FROM pg_attribute a
  WHERE a.attrelid = 'public.comments'::regclass
    AND a.attname = 'user_id'
    AND a.attnum > 0
    AND NOT a.attisdropped;

  IF v_user_id_not_null IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'COMMENTS_USER_ID_MUST_BE_NOT_NULL_FOR_DIRECT_AUTH_SELECTOR';
  END IF;

  SELECT NOT a.attnotnull
  INTO v_parent_id_nullable
  FROM pg_attribute a
  WHERE a.attrelid = 'public.comments'::regclass
    AND a.attname = 'parent_id'
    AND a.attnum > 0
    AND NOT a.attisdropped;

  IF v_parent_id_nullable IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'COMMENTS_PARENT_ID_EXPECTED_NULLABLE';
  END IF;

  SELECT count(*)
  INTO v_auth_fk_count
  FROM pg_constraint c
  WHERE c.conrelid = 'public.comments'::regclass
    AND c.confrelid = 'auth.users'::regclass
    AND c.conname = 'comments_user_id_fkey'
    AND c.contype = 'f'
    AND c.confdeltype = 'c'
    AND c.conkey = ARRAY[
      (SELECT a.attnum FROM pg_attribute a
       WHERE a.attrelid = 'public.comments'::regclass
         AND a.attname = 'user_id' AND NOT a.attisdropped)
    ]::smallint[]
    AND c.confkey = ARRAY[
      (SELECT a.attnum FROM pg_attribute a
       WHERE a.attrelid = 'auth.users'::regclass
         AND a.attname = 'id' AND NOT a.attisdropped)
    ]::smallint[];

  IF v_auth_fk_count <> 1 THEN
    RAISE EXCEPTION 'COMMENTS_DIRECT_AUTH_FK_MISMATCH';
  END IF;

  SELECT count(*)
  INTO v_self_fk_count
  FROM pg_constraint c
  WHERE c.conrelid = 'public.comments'::regclass
    AND c.confrelid = 'public.comments'::regclass
    AND c.conname = 'comments_parent_id_fkey'
    AND c.contype = 'f'
    AND c.confdeltype = 'c'
    AND c.conkey = ARRAY[
      (SELECT a.attnum FROM pg_attribute a
       WHERE a.attrelid = 'public.comments'::regclass
         AND a.attname = 'parent_id' AND NOT a.attisdropped)
    ]::smallint[]
    AND c.confkey = ARRAY[
      (SELECT a.attnum FROM pg_attribute a
       WHERE a.attrelid = 'public.comments'::regclass
         AND a.attname = 'id' AND NOT a.attisdropped)
    ]::smallint[];

  IF v_self_fk_count <> 1 THEN
    RAISE EXCEPTION 'COMMENTS_SELF_FK_PARENT_ID_TO_ID_CASCADE_MISMATCH';
  END IF;

  SELECT count(*)
  INTO v_delete_trigger_count
  FROM pg_trigger t
  WHERE t.tgrelid = 'public.comments'::regclass
    AND NOT t.tgisinternal
    AND (t.tgtype::integer & 8) <> 0;

  IF v_delete_trigger_count <> 0 THEN
    RAISE EXCEPTION 'COMMENTS_DELETE_TRIGGER_INVENTORY_CHANGED: %', v_delete_trigger_count;
  END IF;

  CREATE TEMP TABLE stage7_comments_self_fk_fixture (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL,
    parent_id uuid NULL,
    CONSTRAINT stage7_comments_self_fk_fixture_parent_fkey
      FOREIGN KEY (parent_id)
      REFERENCES stage7_comments_self_fk_fixture(id)
      ON DELETE CASCADE
  ) ON COMMIT DROP;

  INSERT INTO stage7_comments_self_fk_fixture (id, user_id, parent_id)
  VALUES
    (v_root_id, v_owner_id, NULL),
    (v_child_id, v_owner_id, v_root_id),
    (v_grandchild_id, v_owner_id, v_child_id),
    (v_other_root_id, gen_random_uuid(), NULL);

  SELECT count(*) INTO v_total_count
  FROM stage7_comments_self_fk_fixture;

  SELECT count(*) INTO v_selected_count
  FROM stage7_comments_self_fk_fixture AS source_row
  WHERE source_row.user_id IS NOT NULL;

  IF v_total_count <> 4 OR v_selected_count <> v_total_count THEN
    RAISE EXCEPTION 'COMMENTS_DIRECT_AUTH_SELECTOR_DID_NOT_COVER_EVERY_FIXTURE_ROW: total %, selected %',
      v_total_count, v_selected_count;
  END IF;

  -- Removing only the root must cascade through child and grandchild.
  DELETE FROM stage7_comments_self_fk_fixture
  WHERE id = v_root_id;

  SELECT count(*) INTO v_remaining_count
  FROM stage7_comments_self_fk_fixture;

  IF v_remaining_count <> 1 THEN
    RAISE EXCEPTION 'COMMENTS_SELF_CASCADE_DID_NOT_REMOVE_DESCENDANTS: remaining %',
      v_remaining_count;
  END IF;

  -- The remaining independent root is also in the direct Auth selector.
  DELETE FROM stage7_comments_self_fk_fixture AS source_row
  WHERE source_row.user_id IS NOT NULL;

  SELECT count(*) INTO v_remaining_count
  FROM stage7_comments_self_fk_fixture;

  IF v_remaining_count <> 0 THEN
    RAISE EXCEPTION 'COMMENTS_DIRECT_AUTH_SET_DELETE_LEFT_ROWS: remaining %',
      v_remaining_count;
  END IF;

  RAISE NOTICE 'comments direct Auth root covers every row; self-CASCADE fixture passed';
END
$comments_self_fk_rehearsal$;

ROLLBACK;
