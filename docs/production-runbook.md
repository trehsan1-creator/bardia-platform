# Production runbook

## Production services

- **Web:** Vercel project `bardia-platform` (`prj_1uU4vcmHT7WvYTLvjneoMYms11dt`) in team `team_Dipk1TzD2UjgcJ9yn3zZNW5W`.
- **Database/Auth/Storage:** Supabase project `bardia-platform-production`, ref `ulqyagdnmyaggzkygldu`, region `eu-central-1`.
- **Public URL configured in Supabase Auth:** `https://bardia-platform.vercel.app`.
- **Production source branch for this Arena session:** `arena/5ac69425-bardia-platform`; see final handover for the deployed commit and actual production status.

## Current configuration checklist

- [x] Supabase Auth, DB, REST, and Storage health checks report healthy.
- [x] Supabase migrations `bardia_core_20261128` and `bardia_admin_order_quotes` are recorded as applied.
- [x] Core schema contains 21 public tables, including admin, catalog, customer, order, file metadata, payment, production, and inquiry tables.
- [x] Three catalog entries exist as unpublished drafts with no invented prices.
- [x] `customer-originals` and `order-previews` are private; `product-gallery` is public.
- [x] RLS policies are installed for admin and public catalog access. Internal rate-limit/bootstrap state has no client policy.
- [x] Public Auth signup is disabled; email sign-in is enabled; phone sign-in and auto-confirm are disabled.
- [x] `bardia-api` Edge Function is active at version 4 with JWT verification disabled; it performs its own internal-secret verification.
- [x] The separate `BARDIA_INTERNAL_API_SECRET` exists only as an encrypted Vercel production variable and a Supabase Edge Function secret.
- [x] Vercel Production deployment `dpl_A26SEv7fFSoTDRinXWdzWEPFj5G5` is `READY` and promoted, with alias `https://bardia-platform.vercel.app` (commit `a9a0d267db81aa2d89bd5f226ab2d8e3608f617a`).
- [x] Read-only live page fetch returned the home, catalog, album product detail, album sample, checkout, orders, account, admin login, and admin setup pages. `/api/admin/bootstrap` reports `available: true`; the manifest declares `fa-IR`/RTL, and the service worker source excludes API, admin, checkout, orders, and account routes from caching.
- [x] Vercel `ADMIN_BOOTSTRAP_SECRET` and Supabase `BARDIA_ADMIN_BOOTSTRAP_SECRET` are configured with matching values. The one-time secret is not recorded in source control or this runbook.
- [ ] Owner receives the one-time bootstrap secret through a private channel and creates the owner account through `/admin/setup`; the bootstrap endpoint remains available and no owner has been created.
- [ ] Run interactive browser/mobile smoke tests. Live verification so far was read-only page fetching; no forms were submitted, no uploads were made, and no viewport-based test was run.
- [ ] Run the remaining production checklist below without placing real customer data in test orders.

## Required Vercel Production variables

- `NEXT_PUBLIC_SUPABASE_URL` — project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable key; legacy name is kept for app compatibility.
- `ADMIN_BOOTSTRAP_SECRET` — one-time owner bootstrap value. Store as sensitive, server-only.
- `BARDIA_INTERNAL_API_SECRET` — separate random server-to-server secret. Store as sensitive, server-only.

## Required Supabase Edge Function secrets

- `BARDIA_ADMIN_BOOTSTRAP_SECRET` — must match Vercel's `ADMIN_BOOTSTRAP_SECRET` before bootstrap is used.
- `BARDIA_INTERNAL_API_SECRET` — must match Vercel's same-named variable and must **not** equal the owner bootstrap secret.
- `BARDIA_SUPABASE_PUBLISHABLE_KEY` — publishable key used for the initial owner's sign-in.
- `BARDIA_ALLOWED_ORIGINS` — comma-separated exact origins. The function also allows only the Bardia Vercel hostname family and Arena preview host pattern.

Never copy the service-role key, database password, or the internal API secret into source control, a browser bundle, issue, or this document.

## First-admin setup

1. Verify that both providers contain the matching bootstrap secret and internal API secret, and that `bardia-api` is on the active version.
2. Confirm `/admin/setup` reports bootstrap is available.
3. Give the one-time bootstrap value to the owner through a private channel.
4. Owner submits full name, username (3–48 lowercase ASCII letters/numbers/dot/underscore/hyphen), and a password of at least 12 characters plus confirmation.
5. Confirm automatic sign-in and redirect to `/admin`; then verify a second setup attempt is rejected.
6. Remove/rotate `ADMIN_BOOTSTRAP_SECRET` and `BARDIA_ADMIN_BOOTSTRAP_SECRET` after setup. Keep `BARDIA_INTERNAL_API_SECRET` in place and unchanged until deliberately rotated on both sides.

The Edge Function uses a synthetic, non-deliverable `@example.com` identity for username/password Supabase Auth. It does not send SMS or email confirmation. This is an internal username mapping, not an email contact address.

## Production smoke-test checklist

Use only synthetic data; do not upload personal/customer originals during launch checks.

- [x] Read-only live page fetch returned the home page with Persian content; the exact document `lang`/`dir` attributes and header links still need browser verification.
- [x] `/manifest.webmanifest` returned `fa-IR`/RTL metadata and `/sw.js` returned the public-shell worker; its code bypasses API, admin, checkout, orders, and account routes. PWA icon responses still need checking.
- [x] Read-only live page fetch returned the product list and print, board, and album detail pages plus the album sample.
- [ ] Verify page layout and interactions at 360–430 px.
- [ ] Invalid order submission is rejected; a synthetic valid request creates `received` + `pending`, with no price/payment success.
- [ ] Upload authorization fails without the correct guest cookie; a synthetic image uploads directly to `customer-originals`, stays private, and can be read only with an admin signed URL.
- [x] `/api/admin/bootstrap` reports `available: true` before owner setup.
- [ ] After owner setup, verify setup is disabled and invalid credentials/non-admin sessions cannot access admin routes.
- [ ] Owner can access admin orders, update the workflow, add an internal note, and reconcile payment only after an explicitly confirmed quote.
- [x] Vercel deployment reports `READY` and promoted.
- [ ] Review sanitized runtime/build logs for failures.

Do not represent an unchecked item as verified. Avoid creating real customer records or deleting uploaded files during a smoke test; use a clearly synthetic record and follow an owner-approved retention process.

## Rollback and incident response

- Prefer a Vercel redeploy of the last known-good deployment. Avoid destructive database resets or dropping schema.
- Supabase migration is additive. Fix forward with a new migration unless an owner-approved rollback plan has been reviewed.
- If any secret is exposed, rotate it in Vercel and Supabase together, redeploy/restart the relevant services, and invalidate exposed sessions as appropriate.
- If private originals may have been exposed, pause uploads, preserve logs, restrict access, and notify the owner. Do not make the bucket public to troubleshoot.
- No customer-image retention period has been chosen; request owner direction before deletion.
