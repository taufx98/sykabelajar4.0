import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyRestoredAuthFkCatalog } from "./verify-restored-auth-fk-catalog.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(path.join(here, "live-auth-users-fk-catalog.json"), "utf8"));

const baseline = verifyRestoredAuthFkCatalog(catalog.foreign_keys, catalog);
assert.equal(baseline.foreignKeys, 69);
assert.equal(baseline.sourceTables, 62);
assert.deepEqual(baseline.deleteActions, {
  CASCADE: 42,
  "NO ACTION": 8,
  "SET NULL": 18,
  RESTRICT: 1,
});

// Row ordering is not semantically meaningful.
assert.equal(
  verifyRestoredAuthFkCatalog([...catalog.foreign_keys].reverse(), catalog).foreignKeys,
  69,
);

// Changes to names, target, columns, null-action semantics, or validation state must stop the plan.
const changedAction = catalog.foreign_keys.map((fk, index) =>
  index === 0 ? { ...fk, on_delete: "SET NULL" } : fk
);
assert.throws(() => verifyRestoredAuthFkCatalog(changedAction, catalog), /delete-action distribution changed|differs from the reviewed production snapshot/);

assert.throws(() =>
  verifyRestoredAuthFkCatalog(catalog.foreign_keys.slice(1), catalog),
  /exactly 69/
);

const changedTarget = catalog.foreign_keys.map((fk, index) =>
  index === 0 ? { ...fk, target_table: "profiles" } : fk
);
assert.throws(() => verifyRestoredAuthFkCatalog(changedTarget, catalog), /differs from the reviewed production snapshot/);

assert.throws(() =>
  verifyRestoredAuthFkCatalog(catalog.foreign_keys.map((fk, index) =>
    index === 0 ? { ...fk, validated: false } : fk
  ), catalog),
  /differs from the reviewed production snapshot/
);

assert.throws(() =>
  verifyRestoredAuthFkCatalog(catalog.foreign_keys, { ...catalog, project_ref: "ydamszdfsxqisanazdkb" }),
  /reviewed production project/
);
const postStage3Records = catalog.foreign_keys.map((fk) => ({
  ...fk,
  target_schema: "private",
  target_table: "app_users",
}));
const postStage3 = verifyRestoredAuthFkCatalog(postStage3Records, catalog, "private.app_users");
assert.equal(postStage3.foreignKeys, 69);
assert.equal(postStage3.sourceTables, 62);
assert.deepEqual(postStage3.deleteActions, {
  CASCADE: 42,
  "NO ACTION": 8,
  "SET NULL": 18,
  RESTRICT: 1,
});
assert.equal(
  verifyRestoredAuthFkCatalog([...postStage3Records].reverse(), catalog, "private.app_users").foreignKeys,
  69,
);
assert.throws(
  () => verifyRestoredAuthFkCatalog(postStage3Records.slice(1), catalog, "private.app_users"),
  /exactly 69/,
);
assert.throws(
  () => verifyRestoredAuthFkCatalog(postStage3Records, catalog, "auth.identities"),
  /target must be auth.users or private.app_users/,
);
assert.throws(
  () => verifyRestoredAuthFkCatalog(postStage3Records, { ...catalog, project_ref: "ydamszdfsxqisanazdkb" }, "private.app_users"),
  /reviewed production project/,
);


console.log("Restored identity FK catalog verifier tests passed for pre-Stage-3 auth.users and post-Stage-3 private.app_users targets.");
