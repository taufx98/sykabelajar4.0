#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const PRODUCTION_PROJECT_REF = "mvdczyitbkxkldjughor";

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error("Unable to read JSON catalog " + path + ": " + error.message);
  }
}

export function extractChildFirstOrder(planText) {
  const start = planText.indexOf("public.xp_ledger");
  const end = planText.indexOf("\n\x60\x60\x60", start);
  if (start < 0 || end < 0) {
    throw new Error("ZERO_START_CHILD_FIRST_ORDER_MISSING");
  }
  const order = planText.slice(start, end)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (order.length !== 102 || new Set(order).size !== 102) {
    throw new Error("ZERO_START_CHILD_FIRST_ORDER_MUST_CONTAIN_102_UNIQUE_TABLES");
  }
  if (order.some((table) => !/^(public|private)\.[a-z_][a-z0-9_]*$/.test(table))) {
    throw new Error("ZERO_START_CHILD_FIRST_ORDER_CONTAINS_UNSAFE_TABLE_NAME");
  }
  return order;
}

export function summarizeForeignKeyGraph(edges, order) {
  if (!Array.isArray(edges)) throw new Error("LIVE_APPLICATION_FK_ARRAY_REQUIRED");
  const position = new Map(order.map((table, index) => [table, index]));
  const qualified = (schema, table) => schema + "." + table;
  const sourceIn = (edge) => position.has(qualified(edge.source_schema, edge.source_table));
  const targetIn = (edge) => position.has(qualified(edge.target_schema, edge.target_table));

  const seen = new Set();
  for (const edge of edges) {
    if (!["public", "private"].includes(edge.source_schema) ||
        !["public", "private"].includes(edge.target_schema)) {
      throw new Error("APP_FK_HAS_UNEXPECTED_SCHEMA: " + edge.name);
    }
    if (!edge.name || !Array.isArray(edge.source_columns) || !edge.source_columns.length ||
        !Array.isArray(edge.target_columns) || !edge.target_columns.length) {
      throw new Error("APP_FK_METADATA_INCOMPLETE");
    }
    const key = edge.source_schema + "." + edge.source_table + "." + edge.name;
    if (seen.has(key)) throw new Error("APP_FK_DUPLICATE_CONSTRAINT: " + key);
    seen.add(key);
  }

  const inside = edges.filter((edge) => sourceIn(edge) && targetIn(edge));
  const closureToOutside = edges.filter((edge) => sourceIn(edge) && !targetIn(edge));
  const outsideToClosure = edges.filter((edge) => !sourceIn(edge) && targetIn(edge));
  const outsideToOutside = edges.filter((edge) => !sourceIn(edge) && !targetIn(edge));

  const selfReferences = inside.filter((edge) => edge.self_reference);
  const orderViolations = inside.filter((edge) => {
    const source = qualified(edge.source_schema, edge.source_table);
    const target = qualified(edge.target_schema, edge.target_table);
    return source !== target && position.get(source) > position.get(target);
  });

  const unvalidated = edges.filter((edge) => edge.validated === false)
    .map((edge) => ({
      source: qualified(edge.source_schema, edge.source_table),
      target: qualified(edge.target_schema, edge.target_table),
      name: edge.name,
      on_delete: edge.on_delete,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    edge_count: edges.length,
    inside_closure: inside.length,
    closure_to_outside: closureToOutside.length,
    outside_to_closure: outsideToClosure.length,
    outside_to_outside: outsideToOutside.length,
    self_references: selfReferences.map((edge) => ({
      table: qualified(edge.source_schema, edge.source_table),
      name: edge.name,
      on_delete: edge.on_delete,
    })),
    order_violations: orderViolations.map((edge) => ({
      source: qualified(edge.source_schema, edge.source_table),
      target: qualified(edge.target_schema, edge.target_table),
      name: edge.name,
      on_delete: edge.on_delete,
    })),
    unvalidated,
  };
}

function sortForeignKeys(records) {
  return [...records].sort((a, b) => {
    const left = a.source_schema + "." + a.source_table + "." + a.name;
    const right = b.source_schema + "." + b.source_table + "." + b.name;
    return left.localeCompare(right);
  });
}

export function verifyLiveCatalog(live, expected, planText, identityRootExpected) {
  assert.equal(live?.project_ref, PRODUCTION_PROJECT_REF,
    "LIVE_APPLICATION_FK_PROJECT_REF_MISMATCH");
  assert.equal(expected?.project_ref, PRODUCTION_PROJECT_REF,
    "PINNED_APPLICATION_FK_PROJECT_REF_MISMATCH");
  assert.equal(expected?.snapshot_date, "2026-12-07",
    "PINNED_APPLICATION_FK_SNAPSHOT_DATE_MISMATCH");
  assert.equal(identityRootExpected?.project_ref, PRODUCTION_PROJECT_REF,
    "PINNED_IDENTITY_ROOT_FK_PROJECT_REF_MISMATCH");

  // The original 147-edge application graph remains independently pinned.
  // Stage 3 adds 69 identity-root relationships after moving them off auth.users.
  // Verify both sets separately so neither legacy graph drift nor identity-root
  // drift can be hidden by a matching aggregate count.
  const identityRootEdges = live.foreign_keys?.filter((edge) =>
    edge.target_schema === "private" && edge.target_table === "app_users") ?? [];
  const applicationGraphEdges = live.foreign_keys?.filter((edge) =>
    !(edge.target_schema === "private" && edge.target_table === "app_users")) ?? [];

  assert.equal(live.application_fk_count, 216, "LIVE_APPLICATION_FK_COUNT_DRIFT");
  assert.equal(live.foreign_keys?.length, 216, "LIVE_APPLICATION_FK_ARRAY_COUNT_DRIFT");
  assert.equal(expected.application_fk_count, 147, "PINNED_APPLICATION_FK_COUNT_INVALID");
  assert.equal(applicationGraphEdges.length, 147,
    "LIVE_APPLICATION_LEGACY_GRAPH_COUNT_DRIFT");
  assert.deepStrictEqual(
    sortForeignKeys(applicationGraphEdges),
    sortForeignKeys(expected.foreign_keys),
    "LIVE_APPLICATION_FK_METADATA_DRIFT: refresh/review the pinned catalog before using the dependency order",
  );

  assert.equal(identityRootExpected.foreign_keys?.length, 69,
    "PINNED_IDENTITY_ROOT_FK_COUNT_INVALID");
  assert.equal(identityRootEdges.length, 69,
    "LIVE_APPLICATION_APP_USERS_FK_COUNT_DRIFT");
  const expectedIdentityRootEdges = identityRootExpected.foreign_keys.map((edge) => ({
    ...edge,
    target_schema: "private",
    target_table: "app_users",
    self_reference: false,
  }));
  assert.deepStrictEqual(
    sortForeignKeys(identityRootEdges),
    sortForeignKeys(expectedIdentityRootEdges),
    "LIVE_APPLICATION_APP_USERS_FK_METADATA_DRIFT",
  );

  const order = extractChildFirstOrder(planText);
  const summary = summarizeForeignKeyGraph(live.foreign_keys, order);

  assert.deepStrictEqual({
    edge_count: summary.edge_count,
    inside_closure: summary.inside_closure,
    closure_to_outside: summary.closure_to_outside,
    outside_to_closure: summary.outside_to_closure,
    outside_to_outside: summary.outside_to_outside,
  }, {
    edge_count: 216,
    inside_closure: 130,
    closure_to_outside: 84,
    outside_to_closure: 0,
    outside_to_outside: 2,
  }, "LIVE_APPLICATION_FK_GRAPH_PARTITION_DRIFT");

  assert.deepStrictEqual(summary.self_references, [{
    table: "public.comments",
    name: "comments_parent_id_fkey",
    on_delete: "CASCADE",
  }], "LIVE_APPLICATION_FK_SELF_REFERENCE_DRIFT");
  assert.deepStrictEqual(summary.order_violations, [],
    "ZERO_START_CHILD_FIRST_ORDER_VIOLATION");
  assert.deepStrictEqual(summary.unvalidated, [
    {
      source: "public.attempts",
      target: "public.profiles",
      name: "attempts_participant_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.awards",
      target: "public.profiles",
      name: "awards_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.certificates",
      target: "public.profiles",
      name: "certificates_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
    {
      source: "public.registrations",
      target: "public.profiles",
      name: "registrations_user_id_profiles_fkey",
      on_delete: "CASCADE",
    },
  ], "LIVE_APPLICATION_FK_NOT_VALID_CONSTRAINT_SET_DRIFT");

  return { table_count: order.length, ...summary };
}

function main() {
  const [livePath, expectedPath, planPath] = process.argv.slice(2);
  if (!livePath || !expectedPath || !planPath) {
    throw new Error("Usage: verify-live-app-foreign-key-catalog.mjs <live.json> <pinned.json> <zero-start-plan.md>");
  }
  const live = readJson(livePath);
  const expected = readJson(expectedPath);
  const planText = readFileSync(planPath, "utf8");
  const identityRootExpected = readJson(new URL("./live-auth-users-fk-catalog.json", import.meta.url));
  const result = verifyLiveCatalog(live, expected, planText, identityRootExpected);
  console.log(
    "Live post-Stage-3 Production FK catalog matched both pinned snapshots: " +
    "147 application-graph edges + 69 private.app_users identity edges = " +
    result.edge_count + "; " + result.table_count +
    " child-first tables; " + result.order_violations.length +
    " ordering violations; " + result.unvalidated.length +
    " NOT VALID edges explicitly pinned.",
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
