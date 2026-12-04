import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const migration = read("supabase/migrations/20261103031139_shop_wishlist_ratings_and_banner.sql");
const grants = read("supabase/migrations/20261103031422_shop_engagement_minimal_grants.sql");
const shopService = read("src/services/shopEngagement.service.ts");
const regression = read("scripts/auth-migration/stage7-shop-product-sales-public-aggregate.regression.sql");
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-30-2026-11-29.md");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");

const signature = "list_public_commerce_product_sales_counts()";
const target = inventory.functions.find((fn) => fn.signature === signature);
assert.ok(target, "immutable Stage 7 inventory must include " + signature);
assert.equal(target.source_md5, "4f2e3209727507e0c8f892617e48061b");
assert.equal(target.owner, "postgres");
assert.equal(target.returns, "TABLE(product_id uuid, sales_count bigint)");
assert.equal(target.language, "sql");
assert.deepEqual(target.config, ['search_path=""']);
assert.equal(target.anon_execute, true);
assert.equal(target.authenticated_execute, true);
assert.equal(target.service_role_execute, true);
assert.deepEqual(
  [...target.acl].sort(),
  ["postgres=X/postgres", "anon=X/postgres", "authenticated=X/postgres", "service_role=X/postgres"].sort(),
);

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, "missing marker: " + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, "missing end marker: " + endMarker);
  return source.slice(start, end);
}

const definition = extractBetween(
  migration,
  "create or replace function public.list_public_commerce_product_sales_counts()",
  "revoke all on function public.list_public_commerce_product_sales_counts()",
);
assert.match(definition, /returns table \(product_id uuid, sales_count bigint\)/i);
assert.match(definition, /language sql[\s\S]*?stable[\s\S]*?security definer[\s\S]*?set search_path = ''/i);
assert.match(definition, /coalesce\(sum\(oi\.quantity\), 0\)::bigint/i);
assert.match(definition, /oi\.product_ref = p\.id::text/i);
assert.match(definition, /oi\.product_type::text = p\.product_type::text/i);
assert.match(definition, /p\.is_active = true/i);
assert.match(definition, /o\.status::text in \('PAID', 'COMPLETED'\)/i);
assert.match(definition, /on o\.id = oi\.order_id/i);
assert.doesNotMatch(definition, /auth\.uid\(\)|private\.current_user_is_better_auth|user_id|buyer|email|phone/i);

assert.match(grants, /revoke all on function public\.list_public_commerce_product_sales_counts\(\)\s+from public/i);
assert.match(grants, /grant execute on function public\.list_public_commerce_product_sales_counts\(\)\s+to anon, authenticated/i);
assert.doesNotMatch(grants, /grant execute on function public\.list_public_commerce_product_sales_counts\(\)\s+to public/i);

assert.match(shopService, /supabase\.rpc\('list_public_commerce_product_sales_counts'\)/);
assert.match(shopService, /product_id: String\(row\.product_id/);
assert.match(shopService, /sales_count: Number\(row\.sales_count/);

assert.match(regression, /INSERT INTO private\.app_users \(id, identity_origin\)/i);
assert.match(regression, /INSERT INTO public\.profiles \(id, username, full_name, is_public\)/i);
assert.doesNotMatch(regression, /INSERT INTO auth\.users/i);
assert.match(regression, /SET LOCAL ROLE anon/i);
assert.match(regression, /STAGE7_PUBLIC_SHOP_SALES_AGGREGATE_WRONG_PROJECTION/);
assert.match(regression, /STAGE7_ANON_CAN_READ_RAW_ORDER_DATA/);
assert.match(regression, /iss":"https:\/\/auth-prod\.sykabelajar\.my\.id\/api\/auth/i);
assert.match(regression, /SET LOCAL ROLE authenticated/i);
assert.match(regression, /STAGE7_AUTHENTICATED_ORDER_RLS_SCOPE_FAILED/);
assert.match(regression, /STAGE7_AUTHENTICATED_PUBLIC_AGGREGATE_MISSING_OTHER_BUYER/);
assert.match(regression, /ROLLBACK;/);
assert.match(regression, /wrong product type/);
assert.match(regression, /pending must not count/);
assert.match(regression, /cancelled must not count/);
assert.match(regression, /inactive product must not count/);

assert.match(report, /Tranche 30/);
assert.match(report, /4f2e3209727507e0c8f892617e48061b/);
assert.match(report, /4e64b0211308f92a4a8b11b3ce060112/);
assert.match(report, /137\/202/);
assert.ok(gate.includes("202/202 exact signatures accepted (100%)"),
  "Shop public sales aggregate contract must track completed Stage 7 manual review.");
assert.match(prWorkflow, /stage7-shop-product-sales-public-aggregate\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /stage7-shop-product-sales-public-aggregate\.regression\.sql/);
assert.match(baselineWorkflow, /Test Stage 7 Shop public sales aggregate boundary/);
assert.match(baselineWorkflow, /Run Stage 7 public Shop sales aggregate acceptance on disposable restore/);

console.log("Stage 7 Shop public sales aggregate boundary contract passed.");
