# Stage 7 SECURITY DEFINER manual review — Tranche 31

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: two public Shop promo-banner SECURITY DEFINER RPCs  
Decision: **accepted as explicit public storefront/event routes; Production remains NO-GO**

## Exact signatures and read-only Production evidence

SELECT-only Production DB2 catalog inspection confirmed the exact live fingerprints, metadata and ACLs:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Language | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|---|
| `list_active_shop_promo_banners()` | `a22d15036d8655ed84cc23abb1a74e72` | `bbab5a1ac6e792fa0b31182d7a34f59f` | `TABLE(id uuid, image_url text, target_url text, slide_duration_seconds integer, slide_position integer)` | SQL | postgres | yes | empty |
| `record_shop_promo_banner_event(uuid,text,text)` | `fb7c8de14a63c25bcdcb101cf704a122` | `3e1f86e175b34125b5dfcbfa7cd21bee` | `boolean` | PL/pgSQL | postgres | yes | empty |

Both exact `md5(prosrc)` values match the immutable 21 November inventory. Both functions have effective EXECUTE for `anon`, `authenticated`, `service_role` and `postgres`; neither grants EXECUTE to `PUBLIC`. Both use empty `search_path` and fully qualify their relations.

## Source review and classification

### `list_active_shop_promo_banners()`

The function is a deliberate public read. It returns only banner `id`, `image_url`, `target_url`, `slide_duration_seconds`, and `slide_position`, and it filters to `is_active = true`. It does not expose a user ID, order ID, profile, contact field, or other account data. No Better Auth issuer guard is required for this intentionally anonymous storefront projection.

### `record_shop_promo_banner_event(uuid,text,text)`

The function is a deliberate public event-write route with a narrow effect:
- accepts only `VIEW` or `CLICK`;
- validates the supplied visitor key against `^[a-zA-Z0-9_-]{16,80}$`;
- inserts only when the target banner exists and is active;
- uses the unique `(banner_id,event_type,visitor_key)` key with `ON CONFLICT DO NOTHING`;
- returns `false` for a duplicate without incrementing counters;
- increments only the corresponding view or click counter for a new event.

This route does not authenticate the caller or prove ownership of the visitor key. The visitor key is client-supplied, not an authenticated identity, cookie-verification proof, or tamper-resistant principal. Consequently, the counters are suitable only as indicative storefront analytics; they must not be treated as trusted billing, payout, identity, or fraud-proof metrics. This is a known limitation of the existing public design, not a newly claimed guarantee.

## Underlying table boundary

Production catalog inspection confirms RLS enabled on `shop_promo_banners` and `shop_promo_banner_events`, with no policies and no direct `anon` or `authenticated` SELECT/INSERT grants. Their event table enforces:
- `event_type IN ('VIEW','CLICK')`;
- visitor-key length from 16 to 80 characters;
- unique `(banner_id,event_type,visitor_key)`;
- banner FK with cascade delete.

Browsers must use the two RPC projections; they cannot read or write the underlying tables directly. The postgres-owned SECURITY DEFINER routes are the only browser-visible boundary.

## Existing disposable runtime evidence

The protected Auth Production Schema Baseline run [#46226225036](https://github.com/taufx98/sykabelajar4.0/actions/runs/46226225036) passed:
- step 56: the public Shop promo-banner RPC contract;
- step 57: the SQL acceptance on the PostgreSQL 17.6 disposable restore.

Step 57 exercised active-only listing, valid VIEW and CLICK events, duplicate VIEW idempotency, inactive/missing banner rejection, invalid event-type/visitor-key rejection, counter/ledger consistency, and direct browser-table default-deny. The fixture ends with `ROLLBACK`. That baseline run later failed at the separate step 58 Shop sales aggregate fixture; this report does not claim the overall run passed. The two banner steps themselves completed successfully.

## Deduplication and count

Both exact signatures were checked against Tranches 01–30 and were not previously accepted.

Previous accepted unique manual review: **137/202** (Tranche 30).  
New unique signatures accepted in this tranche: **2**.  
**Cumulative accepted unique manual review: 139/202 exact signatures (68.8%); 63 remain.**

The immutable 202-function inventory is not modified. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
