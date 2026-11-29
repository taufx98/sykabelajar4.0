# Stage 7 SECURITY DEFINER manual review — Tranche 30

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: one public Shop sales-count aggregate SECURITY DEFINER RPC  
Decision: **accepted as an intentional public aggregate projection; Production remains NO-GO**

## Exact signature and read-only Production evidence

A SELECT-only Production DB2 catalog query on 29 November confirmed:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Owner | Language | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|---|
| `list_public_commerce_product_sales_counts()` | `4f2e3209727507e0c8f892617e48061b` | `4e64b0211308f92a4a8b11b3ce060112` | `TABLE(product_id uuid, sales_count bigint)` | `postgres` | SQL | yes | empty |

The exact source fingerprint matches the immutable 21 November 202-function inventory. Effective EXECUTE is granted to `anon`, `authenticated`, `service_role` and `postgres`; `PUBLIC` does not have EXECUTE. The inventory's anon/authenticated/service-role flags and exact ACL agree with the live Production catalog.

The function returns only two columns: product UUID and aggregate item quantity. It joins products to order items and orders, requires the product to be active, requires exact product UUID and product-type matching, and counts only PAID/COMPLETED orders. It does not return buyer IDs, order IDs, names, contact fields, metadata or payment details. It has an empty search path and uses fully qualified relation names.

The Shop client calls this RPC to display public sold counts. This is intentionally public functionality, not a user identity or owner-scoped route; adding a Better Auth issuer guard would break anonymous storefront reads without improving the privacy boundary.

## Underlying row-access boundary

Production catalog inspection confirms RLS is enabled on `commerce_products`, `order_items` and `orders`. Anonymous SELECT table grants exist, but the latter two tables have no anon SELECT policy, so anonymous direct reads return zero rows. Authenticated orders are scoped to the caller (or Admin), and order items are scoped through their parent order (or Admin). The function owner is `postgres`, so the SECURITY DEFINER body bypasses those row policies; its explicit projection and filters therefore form the public disclosure boundary.

The aggregate does intentionally combine quantities across buyers. A single product's sales quantity can be a small aggregate; that is the public storefront field already consumed by the Shop UI. No user-level or order-level record is disclosed.

## Disposable regression added

The rollback-only fixture seeds two synthetic Better Auth identity-root rows in `private.app_users` plus their `public.profiles` rows (not legacy `auth.users`, because the Stage 3 69-FK cutover has moved the order owner FK to `private.app_users`). It tests an active product and an inactive product, and these cases:

- Active product, buyer A: PAID quantity 2 and COMPLETED quantity 3.
- Active product, buyer B: PAID quantity 5.
- Excluded cases: PENDING_PAYMENT quantity 7, CANCELLED quantity 11, inactive product quantity 13, and a product-type mismatch quantity 17.

Expected public aggregate: exactly one row for the active product with `sales_count = 10`. Anonymous callers must see zero raw rows in `orders` and `order_items`; they can see only the aggregate result. Authenticated Better Auth buyer A (with the exact Stage 3 production issuer claim) sees only their own four orders and matching order lines, while the same public aggregate remains 10 because it intentionally includes buyer B's paid sale. Every fixture is wrapped in a transaction and rolled back.

The static contract pins the immutable Production fingerprint, owner, language, return shape, search path, SECURITY DEFINER flag, effective ACL, projection filters, Shop caller, and identity-root-only fixture seeding. The disposable regression is added to Auth Schema PR Contracts and the protected Production Schema Baseline. It will run only on the schema-only PostgreSQL 17.6 restore.

## Count and remaining gate

Previous accepted unique manual review: **136/202** (Tranche 29).  
New unique signature accepted in this tranche: **1**.  
**Cumulative accepted unique manual review: 137/202 exact signatures (67.8%); 65 remain.**

This is a public aggregate classification with a dedicated anonymous/authenticated disposable fixture. The immutable inventory is not modified. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
