import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const readJson = (relativePath) => JSON.parse(
  readFileSync(path.resolve(here, relativePath), "utf8"),
);

const manifest = readJson("../../docs/security/AUTH-STAGE-7-ROW-PROVENANCE-MANIFEST-TEMPLATE-2026-12-10.json");
const primaryKeys = readJson("./live-app-primary-key-catalog.json");
const selectorDag = readJson("../../docs/security/AUTH-STAGE-7-SELECTOR-DAG-DRAFT.json");
const disposition = readJson("../../docs/security/AUTH-STAGE-7-ZERO-START-TABLE-DISPOSITION-DRAFT.json");
const auditReview = readJson("../../docs/security/AUTH-STAGE-7-AUDIT-RETENTION-SOURCE-REVIEW-2026-12-09.json");
const seedReview = readJson("../../docs/security/AUTH-STAGE-7-SEED-CONFLICT-SEMANTICS-2026-12-09.json");

const sorted = (values) => [...values].sort();
const byTable = (entries) => new Map(entries.map((entry) => [entry.table, entry]));

assert.equal(manifest.format_version, 1);
assert.equal(manifest.id, "AUTH_STAGE_7_ROW_PROVENANCE_MANIFEST_TEMPLATE");
assert.equal(manifest.project_ref, primaryKeys.project_ref);
assert.equal(manifest.project_ref, selectorDag.project_ref);
assert.equal(manifest.project_ref, disposition.project_ref);
assert.equal(manifest.status, "TEMPLATE_ONLY_NO_LIVE_ROW_IDENTITIES_OR_VALUES");
assert.equal(manifest.coverage.schema_table_count, 125);
assert.equal(manifest.coverage.table_entries, 125);
assert.equal(manifest.coverage.selector_dag_table_count, 100);
assert.equal(manifest.coverage.selector_references_present, 100);
assert.equal(manifest.coverage.tables_without_selector_dag_reference, 25);
assert.equal(manifest.coverage.primary_key_metadata_complete, true);
assert.equal(manifest.coverage.exact_row_key_values_captured, 0);

for (const [label, source] of [
  ["primary-key catalog", primaryKeys],
  ["selector DAG", selectorDag],
  ["table disposition", disposition],
]) {
  assert.equal(source.project_ref, manifest.project_ref, label + " project reference drifted");
}

assert.equal(primaryKeys.tables.length, 125);
assert.equal(selectorDag.nodes.length, 100);
assert.equal(disposition.entries.length, 125);
assert.equal(new Set(manifest.entries.map((entry) => entry.table)).size, 125,
  "row-provenance manifest must contain each schema table exactly once");

const pkByTable = byTable(primaryKeys.tables);
const selectorByTable = byTable(selectorDag.nodes);
const dispositionByTable = byTable(disposition.entries);

const inertFlags = [
  "row_keys_captured",
  "row_provenance_complete",
  "retention_review_complete",
  "fk_trigger_review_complete",
  "execution_window_preflight_complete",
  "owner_operation_approval",
  "execution_allowed",
];

for (const entry of manifest.entries) {
  const pk = pkByTable.get(entry.table);
  const selector = selectorByTable.get(entry.table);
  const tableDecision = dispositionByTable.get(entry.table);

  assert.ok(pk, "missing primary-key catalog entry: " + entry.table);
  assert.ok(tableDecision, "missing owner table-disposition entry: " + entry.table);
  assert.deepEqual(entry.primary_key_columns, pk.primary_key_columns,
    "primary-key column order drifted: " + entry.table);
  assert.equal(entry.primary_key_column_count, pk.primary_key_column_count,
    "primary-key column count drifted: " + entry.table);
  assert.equal(entry.disposition, pk.disposition, "primary-key disposition drifted: " + entry.table);
  assert.equal(entry.disposition, tableDecision.disposition, "owner disposition drifted: " + entry.table);
  assert.equal(entry.action, tableDecision.action, "owner action drifted: " + entry.table);
  assert.equal(entry.row_keys_captured, false, "template must not contain row keys: " + entry.table);
  assert.deepEqual(entry.row_candidates, [], "template must not contain live row candidates: " + entry.table);
  assert.deepEqual(entry.row_candidate_contract.primary_key_values_required, entry.primary_key_columns);
  assert.deepEqual(entry.row_candidate_contract.candidate_class_allowed, ["DISPOSABLE_LEGACY_DEMO_TEST"]);
  for (const requirement of [
    "positive_provenance_required",
    "provenance_evidence_refs_required",
    "independent_review_required",
    "retention_decision_required",
    "fk_trigger_dependency_review_required",
    "execution_window_preflight_required",
    "operation_specific_owner_approval_required",
  ]) {
    assert.equal(entry.row_candidate_contract[requirement], true,
      requirement + " must remain mandatory: " + entry.table);
  }
  assert.equal(entry.direct_auth_fk_selector.test_data_classifier, false,
    "an Auth-FK predicate must never classify a row as disposable: " + entry.table);
  for (const flag of inertFlags) {
    assert.equal(entry[flag], false, flag + " must remain false in the template: " + entry.table);
  }
  assert.equal(pk.exact_row_key_values_captured, false);
  assert.equal(pk.selector_execution_allowed, false);
  assert.equal(pk.production_execution_allowed, false);

  if (selector) {
    assert.equal(entry.selector_reference.node_id, selector.node_id);
    assert.equal(entry.selector_reference.dependency_depth, selector.dependency_depth);
    assert.equal(entry.selector_reference.has_direct_auth_branch, Boolean(selector.selector.direct_auth_branch));
    assert.deepEqual(entry.selector_reference.direct_auth_predicate_columns,
      selector.selector.direct_auth_branch?.predicate_columns ?? []);
    const parentBranches = selector.selector.parent_dependency_branches ?? [];
    assert.equal(entry.selector_reference.parent_selector_branch_count, parentBranches.length);
    assert.deepEqual(sorted(entry.selector_reference.parent_constraints),
      sorted(parentBranches.map((branch) => branch.constraint)));
    assert.deepEqual(sorted(entry.selector_reference.external_parent_constraints),
      sorted((selector.external_parent_review ?? []).map((edge) => edge.constraint)));
    assert.deepEqual(entry.primary_key_columns, selector.row_identity.primary_key_columns);
    assert.equal(selector.row_identity.values_captured, false);
    assert.equal(selector.selector.executable_sql_generated, false);
    assert.equal(selector.selector_execution_allowed, false);
    assert.equal(selector.production_execution_allowed, false);
    assert.equal(selector.owner_approval_required_for_every_row_action, true);
    const direct = selector.selector.direct_auth_branch;
    if (direct) {
      assert.equal(entry.direct_auth_fk_selector.status, direct.selector_status);
      assert.deepEqual(entry.direct_auth_fk_selector.predicate_columns, direct.predicate_columns);
      assert.deepEqual(entry.direct_auth_fk_selector.constraint_names, direct.constraints);
      assert.equal(entry.direct_auth_fk_selector.predicate_template, direct.predicate_template);
    } else {
      assert.equal(entry.direct_auth_fk_selector.status, "NO_DIRECT_AUTH_FK_SELECTOR");
    }
  } else {
    assert.equal(entry.selector_reference, null,
      "tables outside the symbolic selector DAG must be explicitly unreferenced: " + entry.table);
  }
}

assert.equal(manifest.entries.filter((entry) => entry.selector_reference !== null).length, 100);
assert.equal(manifest.entries.filter((entry) => entry.selector_reference === null).length, 25);

// The three operational/audit tables are intentionally held even though they
// have Auth-linked selector metadata. Source review is not row approval.
for (const table of [
  "public.currency_adjustment_logs",
  "public.badge_audit_logs",
  "public.system_error_events",
]) {
  const entry = manifest.entries.find((candidate) => candidate.table === table);
  assert.ok(entry, "missing audit-retention table: " + table);
  const review = auditReview.tables[table];
  assert.ok(review, "missing audit-retention source review: " + table);
  assert.match(review.current_disposition, /^HOLD_/);
  assert.equal(entry.retention_review_complete, false,
    "source review must not be mistaken for row-level retention clearance: " + table);
  assert.equal(entry.row_provenance_complete, false,
    "source review must not be mistaken for positive exact-row provenance: " + table);
  assert.deepEqual(entry.row_candidates, []);
  assert.equal(entry.execution_allowed, false);
  assert.equal(review.execution_allowed, false);
}
assert.match(manifest.entries.find((entry) => entry.table === "public.currency_adjustment_logs").selector_scope_warning,
  /admin_id IS NOT NULL matches every row/i);
assert.equal(auditReview.global_rules.row_may_be_cleared_only_with_positive_row_specific_proof_of_legacy_demo_or_test_provenance, true);
assert.equal(auditReview.global_rules.legal_financial_operational_and_incident_retention_signoff_required, true);

// Selected seed tables are source-only instructions, never row-copy instructions.
for (const table of [
  "public.badges",
  "private.referral_program_settings",
]) {
  const entry = manifest.entries.find((candidate) => candidate.table === table);
  assert.ok(entry, "missing source-seed table: " + table);
  assert.deepEqual(entry.row_candidates, []);
  assert.equal(entry.execution_allowed, false);
}
assert.equal(seedReview.global_rules.existing_key_conflict_is_a_hard_stop, true);
assert.equal(seedReview.global_rules.separate_operation_approval_required_for_any_replacement, true);
assert.equal(seedReview.global_rules.production_execution_allowed, false);

assert.equal(disposition.sql_generation_allowed, false);
assert.equal(disposition.production_execution_allowed, false);
assert.equal(disposition.requires_explicit_owner_approval_for_every_row_action, true);
assert.equal(disposition.row_level_manifest_complete, false);
assert.deepEqual(manifest.outstanding, {
  exact_row_key_values: "NOT_CAPTURED",
  positive_provenance_evidence: "NOT_CAPTURED",
  retention_authority_signoff: "NOT_CAPTURED",
  exact_external_parent_and_content_allowlist: "NOT_COMPLETE",
  execution_window_preflight: "NOT_RUN",
  production_operation_approval: "NOT_GRANTED",
});
assert.deepEqual(manifest.guardrails, {
  live_row_values_read: false,
  live_row_counts_read: false,
  account_or_application_rows_exported: false,
  sql_generated: false,
  selector_execution_allowed: false,
  production_ddl_or_dml_executed: false,
  production_execution_allowed: false,
  staging_changed: false,
  worker_deployed: false,
  secrets_dns_or_pages_changed: false,
  backup_or_restore_performed: false,
});

console.log("PASS: 125-table row-provenance template matches primary-key, selector-DAG and owner-disposition sources.");
console.log("PASS: 100 selector references and 25 explicit no-selector tables are consistent.");
console.log("PASS: all 125 entries remain key-free, candidate-free and execution-disabled; audit and seed holds remain fail-closed.");
