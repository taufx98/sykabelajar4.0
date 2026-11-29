import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const stage3Draft = read("docs/security/AUTH-STAGE-3-USER-RPC-ISSUER-GUARDS-DRAFT.sql");
const stage3Regression = read("scripts/auth-migration/stage3-issuer-guard-regression.sql");
const originalMigration = read("supabase/migrations/20261103031139_shop_wishlist_ratings_and_banner.sql");

const signature = "save_my_commerce_product_review(uuid,smallint,text)";
const target = inventory.functions.find((fn) => fn.signature === signature);
assert.ok(target, `immutable Stage 7 inventory must include ${signature}`);
assert.equal(target.source_md5, "058ad19a173958ce742414f62ad9371c");
assert.equal(target.owner, "postgres");
assert.equal(target.returns, "void");
assert.equal(target.language, "plpgsql");
assert.deepEqual(target.config, ['search_path=""']);
assert.equal(target.anon_execute, false);
assert.equal(target.authenticated_execute, true);
assert.equal(target.service_role_execute, true);
assert.deepEqual(
  [...target.acl].sort(),
  ["postgres=X/postgres", "authenticated=X/postgres", "service_role=X/postgres"].sort(),
);

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `missing marker: ${startMarker}`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, `missing end marker: ${endMarker}`);
  return source.slice(start, end);
}

const original = extractBetween(
  originalMigration,
  "create or replace function public.save_my_commerce_product_review",
  "revoke all on function public.save_my_commerce_product_review",
);
assert.match(original, /returns void[\s\S]*?security definer[\s\S]*?set search_path = ''/i);
assert.match(original, /v_user_id uuid := auth\.uid\(\)/i);
assert.match(original, /oi\.product_ref = p_product_id::text[\s\S]*?o\.user_id = v_user_id[\s\S]*?o\.status::text in \('PAID', 'COMPLETED'\)/i);
assert.match(original, /values\s*\(\s*p_product_id,\s*v_user_id,\s*p_rating,\s*v_review/i);
assert.match(original, /on conflict \(user_id, product_id\) do update/i);
assert.doesNotMatch(original, /p_user_id|p_reviewer_id/i);

const replacement = extractBetween(
  stage3Draft,
  "-- save_my_commerce_product_review(uuid,smallint,text)",
  "-- set_collective_participant_password(uuid,text)",
);
assert.match(replacement, /CREATE OR REPLACE FUNCTION public\.save_my_commerce_product_review\(p_product_id uuid, p_rating smallint, p_review text DEFAULT ''::text\)/i);
assert.match(replacement, /SET search_path TO ''/i);

const issuerGuard = replacement.indexOf("private.current_user_is_better_auth()");
const firstPurchaseRead = replacement.indexOf("from public.order_items");
const firstReviewWrite = replacement.indexOf("insert into public.commerce_product_reviews");
assert.ok(issuerGuard >= 0, "Better Auth issuer guard must exist in the Stage 3 replacement");
assert.ok(firstPurchaseRead > issuerGuard, "issuer guard must precede the protected paid-order lookup");
assert.ok(firstReviewWrite > issuerGuard, "issuer guard must precede the review write");
assert.match(replacement, /IF NOT private\.current_user_is_better_auth\(\) THEN[\s\S]*?RAISE EXCEPTION 'BETTER_AUTH_ISSUER_REQUIRED'/i);
assert.match(replacement, /where oi\.product_ref = p_product_id::text\s+and o\.user_id = v_user_id\s+and o\.status::text in \('PAID', 'COMPLETED'\)/i);
assert.match(replacement, /values\s*\(\s*p_product_id,\s*v_user_id,\s*p_rating,\s*v_review/i);
assert.match(replacement, /on conflict \(user_id, product_id\) do update/i);
assert.doesNotMatch(replacement, /p_user_id|p_reviewer_id/i);

assert.ok(
  stage3Regression.includes(`'public.${signature}'`),
  "the exact RPC must remain in the Stage 3 legacy-issuer rejection regression",
);
assert.match(stage3Regression, /v_count <> 68/);
assert.match(stage3Regression, /BETTER_AUTH_ISSUER_REQUIRED/);

console.log("Stage 7 Shop product-review owner/verified-purchase contract passed.");
