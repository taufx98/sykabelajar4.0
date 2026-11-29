# Stage 7 SECURITY DEFINER manual review — Tranche 29

Date: 29 November 2026  
Project: Production DB2 `mvdczyitbkxkldjughor` (PostgreSQL 17.6)  
Scope: one authenticated Shop product-review SECURITY DEFINER RPC  
Decision: **accepted for partial unique-signature manual review only; Production remains NO-GO**

## Exact signature and read-only Production evidence

Production catalog inspection on 29 November used SELECT-only `pg_proc` and ACL queries:

| Exact signature | `md5(prosrc)` | `md5(pg_get_functiondef)` | Return | Owner | SECURITY DEFINER | `search_path` |
|---|---|---|---|---|---|---|
| `save_my_commerce_product_review(uuid,smallint,text)` | `058ad19a173958ce742414f62ad9371c` | `37497dfb4282989e3cbbcee3852d92ae` | `void` | `postgres` | yes | empty |

The source fingerprint matches the immutable 21 November 202-function triage inventory. Effective EXECUTE is present only for `postgres`, `authenticated` and `service_role`; `anon` and `PUBLIC` do not have EXECUTE. The function is PL/pgSQL, postgres-owned, and retains its empty search path. No Production definition, ACL, role, row, policy or grant was changed.

The Production `commerce_product_reviews` table has RLS enabled, a unique constraint on `(user_id, product_id)`, and a public-read policy. Its authenticated INSERT and UPDATE policies additionally require `user_id = auth.uid()` and a matching PAID/COMPLETED order. `order_items` and `orders` also have RLS enabled. These catalog queries read metadata only; no order, profile, product or review rows were read.

## Manual source review

- The Production function derives its actor only from `auth.uid()`; it does not accept a client-supplied reviewer/user UUID.
- It rejects a missing actor, ratings outside 1–5, and review text longer than 1,200 characters after trimming.
- Before writing, it requires an `order_items` row whose `product_ref` equals the supplied product UUID and whose parent order belongs to the same actor and has status `PAID` or `COMPLETED`.
- The insert uses `v_user_id` as `user_id`; the upsert key is `(user_id, product_id)`. The Production unique constraint on that same pair prevents one user from replacing another user's review.
- The original Production definition is the pre-Stage-3 body and therefore has no Better Auth issuer check. The Stage 3 replacement adds `private.current_user_is_better_auth()` as the first executable guard before the protected order lookup and review write. It retains the same arguments, return type, actor predicate, paid-purchase boundary, upsert key, SECURITY DEFINER attribute and empty search path.
- Every relation in the SECURITY DEFINER body is schema-qualified. The explicit purchase predicate is important because the postgres-owned definer function runs with elevated privileges and does not rely on the caller's table RLS policies.

## Runtime evidence and limits

The exact signature is included in `stage3-issuer-guard-regression.sql`'s 68-function legacy-issuer test list. The protected Auth Production Schema Baseline [#46214037157](https://github.com/taufx98/sykabelajar4.0/actions/runs/46214037157) passed **80/80 steps** on merge commit `9517c8c0b53cb2d2a65abc3be128aac4f78cec55`:
- Step 15 verified the all-68 user-bound SECURITY DEFINER issuer-guard contract.
- Step 43 applied the reviewed Stage 3 user-RPC issuer draft to the disposable restore only.
- Step 50 ran the trusted-issuer/RLS acceptance after the draft was applied; all synthetic fixtures were rolled back.
- The baseline also completed the Stage 7 individual linear-exam owner-boundary acceptance and all restore/rollback/cleanup steps.

This tranche does **not** claim a new dedicated two-buyer positive/negative purchase fixture for this specific review RPC. The owner and verified-purchase boundary are source-reviewed against the exact live Production body and existing RLS predicates; the existing runtime evidence proves its legacy-issuer rejection as part of the 68-function regression. The new static contract pins the inventory fingerprint, ACL classification, issuer-first replacement, purchase-owner predicate and user/product upsert key.

## Count and remaining gate

Previous accepted unique manual review: **135/202** (Tranche 27).  
New unique signature accepted in this tranche: **1**.  
**Cumulative accepted unique manual review: 136/202 exact signatures (67.3%); 66 remain.**

The exact signature was not accepted in Tranches 01–27. The immutable 202-function inventory remains unchanged; this report records only the later manual review. The all-202 activation/classification manifest remains blocked. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts, application data, Worker, DNS or secrets changed.
