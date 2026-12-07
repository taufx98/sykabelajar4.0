-- Read-only application-to-application FK catalog snapshot.
-- This query reads PostgreSQL catalog metadata only; it never reads application rows.
-- The exporter injects the project ref only after validating it against the verified DB2 host.
SELECT jsonb_build_object(
  'project_ref', '__PROJECT_REF__'::text,
  'application_fk_count', count(*)::integer,
  'foreign_keys', COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'name', c.conname,
        'source_schema', sn.nspname,
        'source_table', s.relname,
        'source_columns', (
          SELECT jsonb_agg(a.attname ORDER BY k.ord)
          FROM unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord)
          JOIN pg_catalog.pg_attribute AS a
            ON a.attrelid = s.oid AND a.attnum = k.attnum
        ),
        'target_schema', tn.nspname,
        'target_table', t.relname,
        'target_columns', (
          SELECT jsonb_agg(a.attname ORDER BY k.ord)
          FROM unnest(c.confkey) WITH ORDINALITY AS k(attnum, ord)
          JOIN pg_catalog.pg_attribute AS a
            ON a.attrelid = t.oid AND a.attnum = k.attnum
        ),
        'on_delete', CASE c.confdeltype
          WHEN 'a' THEN 'NO ACTION'
          WHEN 'r' THEN 'RESTRICT'
          WHEN 'c' THEN 'CASCADE'
          WHEN 'n' THEN 'SET NULL'
          WHEN 'd' THEN 'SET DEFAULT'
        END,
        'on_update', CASE c.confupdtype
          WHEN 'a' THEN 'NO ACTION'
          WHEN 'r' THEN 'RESTRICT'
          WHEN 'c' THEN 'CASCADE'
          WHEN 'n' THEN 'SET NULL'
          WHEN 'd' THEN 'SET DEFAULT'
        END,
        'match_type', CASE c.confmatchtype
          WHEN 's' THEN 'SIMPLE'
          WHEN 'f' THEN 'FULL'
          WHEN 'p' THEN 'PARTIAL'
        END,
        'validated', c.convalidated,
        'deferrable', c.condeferrable,
        'initially_deferred', c.condeferred,
        'self_reference', c.conrelid = c.confrelid
      )
      ORDER BY sn.nspname, s.relname, c.conname
    ),
    '[]'::jsonb
  )
)::text AS live_application_fk_catalog
FROM pg_catalog.pg_constraint AS c
JOIN pg_catalog.pg_class AS s ON s.oid = c.conrelid
JOIN pg_catalog.pg_namespace AS sn ON sn.oid = s.relnamespace
JOIN pg_catalog.pg_class AS t ON t.oid = c.confrelid
JOIN pg_catalog.pg_namespace AS tn ON tn.oid = t.relnamespace
WHERE c.contype = 'f'
  AND sn.nspname IN ('public', 'private')
  AND tn.nspname IN ('public', 'private')
  AND s.relkind IN ('r', 'p')
  AND t.relkind IN ('r', 'p');
