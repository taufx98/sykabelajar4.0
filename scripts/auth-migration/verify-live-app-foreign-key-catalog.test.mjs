import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";
import {
  extractChildFirstOrder,
  summarizeForeignKeyGraph,
  verifyLiveCatalog,
} from "./verify-live-app-foreign-key-catalog.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const snapshot = JSON.parse(readFileSync(path.join(here, "live-app-foreign-key-catalog.json"), "utf8"));
const identityRootCatalog = JSON.parse(readFileSync(path.join(here, "live-auth-users-fk-catalog.json"), "utf8"));
const postStage3Snapshot = {
  ...snapshot,
  application_fk_count: 216,
  foreign_keys: [
    ...snapshot.foreign_keys,
    ...identityRootCatalog.foreign_keys.map((fk) => ({
      ...fk,
      target_schema: "private",
      target_table: "app_users",
      self_reference: false,
    })),
  ],
};
const plan = readFileSync(path.resolve(here, "../../docs/security/AUTH-STAGE-7-ZERO-START-DATA-PLAN-DRAFT.md"), "utf8");
const sql = readFileSync(path.join(here, "live-app-foreign-key-catalog.sql"), "utf8");
const exporter = readFileSync(path.join(here, "export-schema-baseline.sh"), "utf8");

test("the pinned live Production application FK catalog matches the complete 102-table dependency graph", () => {
  const summary = verifyLiveCatalog(postStage3Snapshot, snapshot, plan, identityRootCatalog);
  assert.equal(summary.edge_count, 216);
  assert.equal(summary.table_count, 102);
  assert.equal(summary.inside_closure, 130);
  assert.equal(summary.closure_to_outside, 84);
  assert.equal(summary.outside_to_closure, 0);
  assert.equal(summary.outside_to_outside, 2);
  assert.equal(summary.order_violations.length, 0);
  assert.equal(summary.unvalidated.length, 4);
});

test("the live catalog verifier rejects any changed FK metadata", () => {
  const drifted = structuredClone(postStage3Snapshot);
  drifted.foreign_keys[0].on_delete =
    drifted.foreign_keys[0].on_delete === "CASCADE" ? "NO ACTION" : "CASCADE";
  assert.throws(
    () => verifyLiveCatalog(drifted, snapshot, plan, identityRootCatalog),
    /LIVE_APPLICATION_FK_METADATA_DRIFT/,
  );
});

test("the post-Stage-3 verifier requires the exact 69 identity-root FK metadata records", () => {
  const missingIdentityEdge = structuredClone(postStage3Snapshot);
  missingIdentityEdge.foreign_keys.pop();
  missingIdentityEdge.application_fk_count -= 1;
  assert.throws(
    () => verifyLiveCatalog(missingIdentityEdge, snapshot, plan, identityRootCatalog),
    /LIVE_APPLICATION_FK_COUNT_DRIFT|LIVE_APPLICATION_APP_USERS_FK_COUNT_DRIFT/,
  );

  const changedIdentityEdge = structuredClone(postStage3Snapshot);
  const identityEdge = changedIdentityEdge.foreign_keys.find((edge) =>
    edge.target_schema === "private" && edge.target_table === "app_users");
  identityEdge.on_delete = identityEdge.on_delete === "CASCADE" ? "SET NULL" : "CASCADE";
  assert.throws(
    () => verifyLiveCatalog(changedIdentityEdge, snapshot, plan, identityRootCatalog),
    /LIVE_APPLICATION_APP_USERS_FK_METADATA_DRIFT/,
  );
});

test("the graph validator detects a child placed after its parent", () => {
  const order = extractChildFirstOrder(plan);
  const position = new Map(order.map((table, index) => [table, index]));
  const edge = snapshot.foreign_keys.find((item) => {
    const source = item.source_schema + "." + item.source_table;
    const target = item.target_schema + "." + item.target_table;
    return source !== target && position.has(source) && position.has(target);
  });
  assert.ok(edge, "the app FK snapshot must contain a non-self edge");
  const source = edge.source_schema + "." + edge.source_table;
  const target = edge.target_schema + "." + edge.target_table;
  const sourceIndex = position.get(source);
  const targetIndex = position.get(target);
  assert.ok(sourceIndex !== undefined && targetIndex !== undefined);
  assert.ok(sourceIndex < targetIndex, "the selected fixture edge must be child-first in the pinned order");

  const broken = [...order];
  [broken[sourceIndex], broken[targetIndex]] = [broken[targetIndex], broken[sourceIndex]];
  const summary = summarizeForeignKeyGraph(snapshot.foreign_keys, broken);
  assert.ok(summary.order_violations.length > 0);
});

test("the SQL query reads only FK catalog metadata and is project-pinned by the exporter", () => {
  assert.match(sql, /FROM pg_catalog\.pg_constraint AS c/);
  assert.match(sql, /pg_catalog\.pg_class/);
  assert.match(sql, /pg_catalog\.pg_namespace/);
  assert.match(sql, /pg_catalog\.pg_attribute/);
  assert.ok(sql.includes("'__PROJECT_REF__'::text"));
  assert.doesNotMatch(sql, /:'project_ref'/);
  assert.doesNotMatch(sql, /INSERT\s+INTO|UPDATE\s+|DELETE\s+FROM|TRUNCATE|DROP\s+/i);
  assert.ok(exporter.includes("live-app-foreign-key-catalog.sql"));
  assert.ok(exporter.includes('APP_FK_CATALOG_SQL="${APP_FK_CATALOG_SQL//__PROJECT_REF__/$SUPABASE_PROJECT_REF}"'));
  assert.ok(exporter.includes("verify-live-app-foreign-key-catalog.mjs"));
  assert.ok(exporter.includes("live-app-foreign-key-catalog.json"));
});
