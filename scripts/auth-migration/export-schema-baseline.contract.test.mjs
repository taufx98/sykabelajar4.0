import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = readFileSync(path.join(here, 'export-schema-baseline.sh'), 'utf8');
const workflow = readFileSync(
  path.join(here, '../../.github/workflows/auth-schema-baseline.yml'),
  'utf8',
);


assert.ok(script.includes('supabase db dump -f "$OUTPUT_DIR/schema.sql" --remote="$SUPABASE_DB_URL"'));
assert.ok(script.includes('SHADOW_MIGRATIONS_DIR="$SUPABASE_CLI_WORKDIR/supabase/migrations"'));
assert.ok(script.includes('cp "$OUTPUT_DIR/schema.sql" "$SHADOW_MIGRATIONS_DIR/20261110000000_production_schema_shadow_baseline.sql"'));
assert.ok(script.includes('full, data-free public schema in its'));
assert.ok(script.includes('diff remains restricted to auth,storage'));
assert.ok(script.includes('refusing to seed the disposable diff baseline'));
assert.ok(script.includes('SUPABASE_CLI_WORKDIR="${SUPABASE_CLI_WORKDIR:-$REPO_ROOT}"'));
assert.ok(script.includes('SCHEMA_BASELINE_OUTPUT_DIR'));
assert.ok(script.includes('PGPASSFILE="$OUTPUT_DIR/.schema-baseline.pgpass"'));
assert.ok(script.includes('source "$PG_ENV"'));
assert.ok(script.includes('stage3-baseline-metadata.sql'));
assert.ok(script.includes('production-catalog-metadata.json'));
assert.ok(script.includes('live-app-foreign-key-catalog.sql'));
assert.ok(script.includes('live-app-foreign-key-catalog.json'));
assert.ok(script.includes('The project ref was already regex-validated and matched against the remote DB host above'));
assert.ok(script.includes('unresolved project-ref placeholder'));
assert.ok(script.includes('APP_FK_CATALOG_SQL="$(cat "$REPO_ROOT/scripts/auth-migration/live-app-foreign-key-catalog.sql")"'));
assert.ok(script.includes('APP_FK_CATALOG_SQL="${APP_FK_CATALOG_SQL//__PROJECT_REF__/$SUPABASE_PROJECT_REF}"'));
assert.ok(script.includes('[[ "$SUPABASE_PROJECT_REF" =~ ^[a-z0-9]{20}$ ]]'));
assert.ok(script.includes('verify-live-app-foreign-key-catalog.mjs'));
assert.ok(script.includes('live-app-foreign-key-catalog.json'));
assert.ok(script.includes('Re-read the live public/private FK graph using catalog metadata only'));
assert.ok(script.includes('CATALOG_METADATA_SQL="$(cat "$REPO_ROOT/scripts/auth-migration/stage3-baseline-metadata.sql")"'));
assert.ok(script.includes('--command "$CATALOG_METADATA_SQL"'));
assert.ok(script.includes('Stage 3 production catalog metadata snapshot is empty'));
assert.ok(script.includes('production-catalog-metadata.json live-app-foreign-key-catalog.json manifest.txt > SHA256SUMS'));
assert.doesNotMatch(script, /psql\s+["']?\$SUPABASE_DB_URL/);
assert.doesNotMatch(script, /supabase link|supabase login/);
// A zero-diff Auth/Storage result is valid: the full schema-only dump is already
// loaded into the shadow baseline, so the filtered diff file may be empty.
assert.ok(workflow.includes('test -f "$SCHEMA_BASELINE_OUTPUT_DIR/auth-storage-custom.sql"'));
assert.equal(
  workflow.includes('test -s "$SCHEMA_BASELINE_OUTPUT_DIR/auth-storage-custom.sql"'),
  false,
  'An empty Auth/Storage diff must not fail the schema-only baseline.',
);
assert.ok(workflow.includes('test -s "$SCHEMA_BASELINE_OUTPUT_DIR/schema.sql"'));
assert.ok(workflow.includes('test -s "$SCHEMA_BASELINE_OUTPUT_DIR/production-catalog-metadata.json"'));

assert.ok(script.includes('need_cmd node'));
assert.ok(script.includes('const directMatch = host === `db.${ref}.supabase.co`'));
assert.ok(script.includes('const poolerMatch = host.endsWith(".pooler.supabase.com") && username === `postgres.${ref}`'));
assert.ok(script.includes('Connection string does not match SUPABASE_PROJECT_REF'));
assert.ok(script.includes('env -u PGSSLMODE supabase db diff --use-pg-delta --schema auth,storage --remote="$SUPABASE_DB_URL"'));
assert.ok(script.includes('keep TLS in the remote URL and remove only the inherited env override'));
assert.doesNotMatch(script, /supabase db diff --to=remote/);
assert.ok(script.includes('select extname, extversion from pg_extension order by extname'));
assert.ok(script.includes('role-metadata.txt'));
assert.ok(script.includes('select rolname, rolsuper, rolinherit, rolcreaterole, rolcreatedb, rolcanlogin, rolbypassrls from pg_roles'));
assert.ok(script.includes('select n.nspname, d.defaclobjtype, r.rolname'));
assert.ok(script.includes("printf '%s\\n'"));
assert.ok(script.includes('shasum -a 256 schema.sql auth-storage-custom.sql postgres-version.txt extensions.txt role-metadata.txt production-catalog-metadata.json live-app-foreign-key-catalog.json manifest.txt > SHA256SUMS'));
assert.ok(script.includes('sha256sum schema.sql auth-storage-custom.sql postgres-version.txt extensions.txt role-metadata.txt production-catalog-metadata.json live-app-foreign-key-catalog.json manifest.txt > SHA256SUMS'));
assert.doesNotMatch(script, /select[^\\n]*rolpassword/i);
assert.ok(script.includes('mktemp -d'));
assert.ok(script.includes('Refusing to write a schema dump inside the Git repository'));
assert.ok(script.includes("COPY[[:space:]].*[[:space:]]FROM stdin;"));
assert.doesNotMatch(script, /--data-only|--role-only|supabase db restore|supabase db push|supabase functions deploy/);
assert.equal(script.split(/\\r?\\n/).some((line) =>
  line.includes('psql ') && /(?:--file(?:=|\\s)|(?:^|\\s)-f(?:\\s|$))/.test(line)
), false, 'psql must never restore a SQL file');
assert.ok(script.includes('remote_restore_or_deploy=not-performed'));

console.log('Schema baseline exporter contract passed: schema-only, no data/roles export, no restore/deploy.');
