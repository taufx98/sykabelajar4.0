# Stage 7 SECURITY DEFINER manual review — Tranche 22

Date: 28 November 2026  
Project: Production DB2 mvdczyitbkxkldjughor (PostgreSQL 17.6)  
Scope: eight user-bound payment and shop-voucher RPCs  
Decision: **accepted for partial unique-signature review count only; Production remains NO-GO**

## Exact signatures and read-only Production evidence

All eight current Production definitions were read using SELECT-only catalog queries on 28 November. Their source fingerprints match both the immutable 21 November triage inventory and the original Production fingerprints already pinned by the post-Stage-3 contract test. Every function is PL/pgSQL, owned by postgres, and SECURITY DEFINER. All eight have EXECUTE for postgres, authenticated and service_role; none has EXECUTE for PUBLIC or anon.

| Exact signature | Production md5(prosrc) | Production md5(pg_get_functiondef) | Post-Stage-3 body md5 | Return type | Original search_path |
|---|---|---|---|---|---|
| create_ad_banner_payment_order(uuid,uuid,text,text,integer,integer,text,text,integer) | 8efe8ac377bf4eb71698eee52c61d03c | 7e82c0603760e116c6b83445b7862382 | 98b2dd967c7fdd822604067d5f6569f2 | orders | public, private, pg_catalog |
| create_collective_registration_order(uuid,uuid[],uuid,text,uuid,text,text,text,uuid,text,text,integer,integer,text,text,uuid) | 55e3959c23dfc492155807f230ed16e4 | 4d136c13acf58d21231dbc74eec4cf8f | 6bd26dfc3c2ea74a5aeda234723dbbc4 | jsonb | empty |
| create_shop_collective_certificate_order_with_vouchers(uuid,uuid,text,text,text,integer,integer,text,text,text,uuid[]) | ed717139d1d9ec7053e25064b928bdf8 | 45b7da2e8d09275d72316312502e6308 | b6f489a29525d0c893aca3f047ca2795 | orders | empty |
| create_shop_product_order_with_edu_coin_vouchers(uuid,integer,text,uuid,uuid[]) | 01148b79df5aaa2556c80cbb63a71c68 | 64f9c2b4fff370ccfd5bb33ebdaea55b | 65fc84c1ca725a2746a66dc67a6299e3 | orders | empty |
| create_shop_product_order_with_vouchers(uuid,integer,text,text,text,text,integer,integer,text,text,uuid,uuid[]) | b3ff32e6f6ba86b371221a987ec9015a | 9c38156f5d9685154c2132cbc5f4dcb6 | ea2fdde9078f369313a6a7a6928223f5 | orders | empty |
| list_my_shop_vouchers() | 99e46c89ba9adf33447f2ba4bfc75cd5 | 2ba4ead3f27a322274bd18656a2d613b | 44f8d1c2a5765720dd5c68c69b26ed36 | TABLE(...) | empty |
| list_shop_checkout_vouchers(uuid,integer,numeric,numeric) | 2486c9c78abd60ada2c21fecec57fa81 | 218b47fcefc57e463a8f011a17f53f3b | 9b9fa2aafc79cde0ea5e16b81cebce62 | TABLE(...) | empty |
| mark_my_shop_vouchers_seen() | 0761d56bbfee9ad3932ed5ba06e90dba | ec5eb0eb10c9a92f4ec46d404db5e024 | c315de321fcd77bf43474254aa9509ee | integer | empty |

The eight original source hashes were independently matched against the immutable inventory. The Stage 3 replacement hashes above are pinned by the Stage 7 post-Stage-3 preflight and contract test. No original Production function definition, ACL, role, policy or row was changed.

## Manual source review

The shared issuer predicate used by the replacements is private.current_user_is_better_auth(). In the Stage 3 identity draft it requires a non-null auth.uid(), the exact issuer https://auth-prod.sykabelajar.my.id/api/auth, and a matching private.app_users row with identity_origin='better_auth'. Each of the eight replacement bodies calls this helper before its first protected table read or write.

- **create_ad_banner_payment_order:** rejects a non-Better-Auth issuer before reading the ad request. The request is then selected by both request ID and user_id=auth.uid() under FOR UPDATE. Payment method, gateway state and provider configuration are read only after the owner-scoped request is found and validated.
- **create_collective_registration_order:** rejects the legacy issuer before the idempotency lookup, competition read or registration quote. Registration rows are keyed by teacher_user_id=auth.uid(); the request is also checked through the collective registration quote path before payment-state handling.
- **create_shop_collective_certificate_order_with_vouchers:** checks the issuer before product/certificate/voucher access. The wrapper delegates to the certificate checkout path and computes/applies voucher effects for auth.uid(), not a client-supplied user identity.
- **create_shop_product_order_with_edu_coin_vouchers:** checks the issuer before invoking the order path or touching profile, edu-coin ledger and voucher state. Voucher effects and writes are scoped to auth.uid().
- **create_shop_product_order_with_vouchers:** checks the issuer before product and voucher-definition reads, then delegates to the product-order path and applies only the current user's voucher IDs.
- **list_my_shop_vouchers:** checks the issuer before returning rows and filters them by uv.user_id=auth.uid().
- **list_shop_checkout_vouchers:** checks the issuer before product/voucher reads and returns only voucher rows belonging to auth.uid().
- **mark_my_shop_vouchers_seen:** checks the issuer before the update and changes only rows where user_id=auth.uid() and viewed_at IS NULL.

The replacements retain the original argument and return contracts, postgres ownership, SECURITY DEFINER status and original function search_path. The post-Stage-3 Stage 7 draft reconstructs the original three-entry ACL exactly on the disposable restore: postgres, authenticated and service_role. It verifies there is no PUBLIC or anon EXECUTE and fails on source, owner, signature, return-type, search_path or ACL drift.

## Runtime evidence

The rollback-only Stage 7 post-Stage-3 regression exercises all eight RPCs under a valid UUID with the legacy Supabase Auth issuer and requires BETTER_AUTH_ISSUER_REQUIRED for each. It then repeats the calls with the exact Better Auth issuer and checks that each reaches the expected business validation result (or completes the harmless empty list/seen path). The negative/positive probes do not create a paid order merely to prove the issuer gate.

The two-actor owner-scope section additionally verifies that:
- each of two synthetic users sees and marks only their own shop vouchers; reads and updates cannot cross the other user's voucher boundary;
- each ad-banner owner can use their own request while the other user's request is rejected;
- voucher reservation, payment and cancellation transitions affect only the voucher reserved for the matching order;
- the private voucher trigger remains enabled and its helper EXECUTE privilege is not exposed to anon, authenticated or service_role.

All fixtures run inside a transaction that ends with ROLLBACK. The protected baseline log confirms the Stage 7 post-Stage-3 static contract passed and the disposable PostgreSQL regression step completed successfully.

## Protected baseline and CI

Protected Auth Production Schema Baseline [#46134092233](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092233) passed **78/78 steps** on commit 05b2ff5d33534b2e9f3bd5061c5523a103edadd7. The Stage 7 post-Stage-3 contract step (step 17) passed; the disposable post-Stage-3 issuer/ACL application (step 45) and rollback-only payment/voucher runtime acceptance (step 46) both completed successfully. The job log explicitly records that the legacy issuer rejection and Better Auth scope behavior for all eight RPCs were verified and all fixtures rolled back.

Supporting checks on the same baseline set:
- Supabase Local Auth Claims [#46134092348](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092348): **23/23**.
- Cloudflare staging preflight [#46134092242](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092242): **9/9**, read-only.
- Auth Worker/frontend checks [#46134092208](https://github.com/taufx98/sykabelajar4.0/actions/runs/46134092208): **10/10**.

## Cumulative result and remaining work

**Cumulative accepted unique manual review: 114/202 exact signatures; 88 remain (56.4%).** This tranche adds eight signatures to the 106/202 accepted at Tranche 21. A scan of every prior Tranche 01–21 accepted-review report found no duplicate acceptance for these eight signatures. The immutable 21 November inventory remains unchanged.

This tranche advances user-bound call-path review for payment_gateway_state, payment_gateway_configs, shop_user_vouchers and shop_voucher_definitions; it does not exhaust every function that touches those tables. The full machine-readable classification/activation manifest remains blocked and is a separate completion gate. Production DB2 remains **NO-GO**. No Production DDL/DML, grants, policies, roles, accounts or application data were changed. No Worker deployment, DNS change or secret update occurred.


## Post-Stage-3 issuer-before-identity recheck — 1 December 2026

The protected baseline on 1 December exposed that the two checkout RPC replacements evaluated `auth.uid()` in PL/pgSQL declaration initializers before the executable Better Auth issuer guard. The Stage 3 draft now resolves caller UID only after the issuer guard. The revised post-Stage-3 body hashes are `98b2dd967c7fdd822604067d5f6569f2` for `create_ad_banner_payment_order(...)` and `6bd26dfc3c2ea74a5aeda234723dbbc4` for `create_collective_registration_order(...)`. The original Production source and `pg_get_functiondef` fingerprints above are unchanged. This is a security-ordering correction to already reviewed signatures, not two new unique audit entries; cumulative accepted Stage 7 review count remains **163/202** pending the exact-merge protected baseline steps 55 and 56. Production DB2 remains **NO-GO**.
