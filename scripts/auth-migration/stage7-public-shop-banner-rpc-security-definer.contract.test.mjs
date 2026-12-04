import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");

const inventory = JSON.parse(read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-INVENTORY-2026-11-21.json"));
const migration = read("supabase/migrations/20261103074001_shop_vouchers_and_carousel_banners.sql");
const regression = read("scripts/auth-migration/stage7-public-shop-banner-rpc-regression.sql");
const report = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-REVIEW-TRANCHE-31-2026-11-29.md");
const gate = read("docs/security/AUTH-STAGE-7-SECURITY-DEFINER-AUDIT-GATE.md");
const prWorkflow = read(".github/workflows/auth-schema-pr-contracts.yml");
const baselineWorkflow = read(".github/workflows/auth-schema-baseline.yml");

const targets = [
  {
    signature: "list_active_shop_promo_banners()",
    sourceMd5: "a22d15036d8655ed84cc23abb1a74e72",
    definitionMd5: "bbab5a1ac6e792fa0b31182d7a34f59f",
    returns: "TABLE(id uuid, image_url text, target_url text, slide_duration_seconds integer, slide_position integer)",
    language: "sql",
  },
  {
    signature: "record_shop_promo_banner_event(uuid,text,text)",
    sourceMd5: "fb7c8de14a63c25bcdcb101cf704a122",
    definitionMd5: "3e1f86e175b34125b5dfcbfa7cd21bee",
    returns: "boolean",
    language: "plpgsql",
  },
];

assert.equal(inventory.functions.length, 202);
for (const target of targets) {
  const entry = inventory.functions.find((fn) => fn.signature === target.signature);
  assert.ok(entry, "immutable 21 November inventory missing " + target.signature);
  assert.equal(entry.source_md5, target.sourceMd5);
  assert.equal(entry.owner, "postgres");
  assert.equal(entry.returns, target.returns);
  assert.equal(entry.language, target.language);
  assert.deepEqual(entry.config, ['search_path=""']);
  assert.equal(entry.anon_execute, true);
  assert.equal(entry.authenticated_execute, true);
  assert.equal(entry.service_role_execute, true);
  assert.deepEqual(
    [...entry.acl].sort(),
    ["postgres=X/postgres", "anon=X/postgres", "authenticated=X/postgres", "service_role=X/postgres"].sort(),
  );
  assert.ok(report.includes(target.signature), "Tranche 31 report missing " + target.signature);
  assert.ok(report.includes(target.sourceMd5), "Tranche 31 report missing Production fingerprint " + target.signature);
  assert.ok(report.includes(target.definitionMd5), "Tranche 31 report missing definition fingerprint " + target.signature);
}

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, "missing function source marker: " + startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, "missing function end marker: " + endMarker);
  return source.slice(start, end);
}

const listing = extractBetween(
  migration,
  "create or replace function public.list_active_shop_promo_banners()",
  "create or replace function public.record_shop_promo_banner_event(",
);
assert.match(listing, /returns table \(\s*id uuid,\s*image_url text,\s*target_url text,\s*slide_duration_seconds integer,\s*slide_position integer\s*\)/i);
assert.match(listing, /language sql[\s\S]*?stable[\s\S]*?security definer[\s\S]*?set search_path = ''/i);
assert.match(listing, /select b\.id,b\.image_url,b\.target_url,b\.slide_duration_seconds,b\.slide_position/i);
assert.match(listing, /from public\.shop_promo_banners b\s+where b\.is_active=true/i);
assert.match(listing, /order by b\.slide_position asc,b\.created_at desc/i);
assert.doesNotMatch(listing, /auth\.uid\(\)|private\.current_user_is_better_auth|user_id|order_id|email|phone/i);

const event = extractBetween(
  migration,
  "create or replace function public.record_shop_promo_banner_event(",
  "create or replace function public.admin_list_shop_promo_banners()",
);
assert.match(event, /returns boolean[\s\S]*?language plpgsql[\s\S]*?security definer[\s\S]*?set search_path = ''/i);
assert.match(event, /upper\(coalesce\(p_event_type,''\)\) not in \('VIEW','CLICK'\)/i);
assert.match(event, /coalesce\(p_visitor_key,''\) !~ '\^\[a-zA-Z0-9_-\]\{16,80\}\$'/i);
assert.match(event, /insert into public\.shop_promo_banner_events\(banner_id,event_type,visitor_key\)/i);
assert.match(event, /from public\.shop_promo_banners b where b\.id=p_banner_id and b\.is_active=true/i);
assert.match(event, /on conflict \(banner_id,event_type,visitor_key\) do nothing/i);
assert.match(event, /if v_event_id is null then return false; end if;/i);
assert.match(event, /if upper\(p_event_type\)='VIEW' then[\s\S]*?views_count=views_count\+1[\s\S]*?else[\s\S]*?clicks_count=clicks_count\+1/i);
assert.doesNotMatch(event, /auth\.uid\(\)|auth\.jwt\(\)|private\.current_user_is_better_auth|user_id|order_id|email|phone/i);

assert.match(migration, /alter table public\.shop_promo_banners enable row level security/i);
assert.match(migration, /alter table public\.shop_promo_banner_events enable row level security/i);
assert.match(migration, /revoke all on table public\.shop_promo_banners from public,anon,authenticated/i);
assert.match(migration, /revoke all on table public\.shop_promo_banner_events from public,anon,authenticated/i);
assert.match(migration, /revoke all on function public\.list_active_shop_promo_banners\(\) from public,\s*anon,\s*authenticated/i);
assert.match(migration, /grant execute on function public\.list_active_shop_promo_banners\(\) to anon,authenticated/i);
assert.match(migration, /revoke all on function public\.record_shop_promo_banner_event\(uuid,text,text\) from public,\s*anon,\s*authenticated/i);
assert.match(migration, /grant execute on function public\.record_shop_promo_banner_event\(uuid,text,text\) to anon,authenticated/i);

for (const marker of [
  "STAGE7_BANNER_FIXTURE_UUID_COLLISION",
  "STAGE7_BANNER_PUBLIC_RPC_EXECUTE_MISSING",
  "STAGE7_BANNER_DIRECT_BROWSER_TABLE_ACCESS_REMAINS",
  "STAGE7_BANNER_ACTIVE_ONLY_LIST_FAILED",
  "STAGE7_BANNER_VALID_VIEW_NOT_RECORDED",
  "STAGE7_BANNER_DUPLICATE_VIEW_NOT_IDEMPOTENT",
  "STAGE7_BANNER_VALID_CLICK_NOT_RECORDED",
  "STAGE7_BANNER_INACTIVE_EVENT_ACCEPTED",
  "STAGE7_BANNER_MISSING_EVENT_TARGET_ACCEPTED",
  "STAGE7_BANNER_INVALID_EVENT_TYPE_ACCEPTED",
  "STAGE7_BANNER_INVALID_VISITOR_KEY_ACCEPTED",
  "STAGE7_BANNER_EVENT_LEDGER_OR_COUNTER_DRIFT",
  "ROLLBACK;",
]) assert.ok(regression.includes(marker), "existing disposable banner regression missing " + marker);

assert.match(prWorkflow, /stage7-public-shop-banner-rpc-security-definer\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /stage7-public-shop-banner-rpc-security-definer\.contract\.test\.mjs/);
assert.match(baselineWorkflow, /Test Stage 7 public shop-promo banner RPC contract/);
assert.match(baselineWorkflow, /Run Stage 7 public shop-promo banner RPC acceptance on disposable restore/);
assert.ok(gate.includes("202/202 exact signatures accepted (100%)"),
  "Contract must reflect completed Tranche 44 manual review.");
assert.match(report, /visitor key is client-supplied/i);
assert.match(report, /not an authenticated identity/i);
assert.match(report, /step 57/);

console.log("Stage 7 public Shop promo-banner RPC manual review contract passed.");
