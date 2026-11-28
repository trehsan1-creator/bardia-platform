# Bardia Photo Lab

A Persian-first, mobile-first B2C storefront and private operations console for Bardia Photo Lab. The MVP is intentionally quote-first: photo prints, photo boards, and photo albums are editable draft categories until the lab confirms real specifications and prices. No payment is marked successful by this app.

## What is included

- RTL Persian storefront, responsive catalog and product requests, conceptual album viewer, guest order capture, and PWA manifest/service worker.
- Guest orders with an opaque HttpOnly order-access cookie, private original-image storage, signed direct uploads (up to 25 MB per image), and retry for failed uploads.
- First-admin bootstrap, username/password sign-in through Supabase Auth, protected admin pages, catalog/content/inquiry operations, order workflow and payment reconciliation controls.
- Additive Supabase SQL migration, RLS policies, rate-limit/bootstrap/order RPCs, private `customer-originals` and `order-previews` buckets, and public `product-gallery` bucket.
- Automated validation, catalog, and security utility tests.

Generated editorial images in `public/images/generated/` are conceptual UI assets—not evidence of Bardia's actual machinery, materials, or product finish. Replace them with approved lab photography when available.

## Prerequisites

- Node.js 22 or newer and npm.
- A Supabase project with the migration applied.
- A Vercel project configured with the server and public Supabase settings below.

## Local setup

```sh
npm ci
cp .env.example .env.local
# Set the public Supabase project URL/key and server-only secrets in .env.local.
npm run dev
```

Never put a Supabase service-role/secret key in `NEXT_PUBLIC_*`, browser code, or Git. The Edge Function reads Supabase's server-injected `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; the Next.js app does not need that key.

### Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Next.js server and browser | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Next.js server and browser | Supabase publishable key (the legacy env name is retained for compatibility) |
| `ADMIN_BOOTSTRAP_SECRET` | Next.js server only | One-time setup form secret; never expose in client code |
| `BARDIA_INTERNAL_API_SECRET` | Next.js server only | Separate server-to-server Edge Function authorization secret |
| `BARDIA_ADMIN_BOOTSTRAP_SECRET` | Supabase Edge Function only | Verifies the one-time administrator bootstrap submission |
| `BARDIA_SUPABASE_PUBLISHABLE_KEY` | Supabase Edge Function only | Signs the initial owner in after bootstrap |
| `BARDIA_ALLOWED_ORIGINS` | Supabase Edge Function only | Comma-separated exact origins; Vercel/Arena preview origins are also constrained by an allow-list pattern |

Set `ADMIN_BOOTSTRAP_SECRET` and `BARDIA_ADMIN_BOOTSTRAP_SECRET` to the same high-entropy, owner-only bootstrap value. Set `BARDIA_INTERNAL_API_SECRET` to a different random value. Do not commit `.env.local` or share the server-to-server secret. For production, both server-only values belong in the respective provider's encrypted/sensitive environment settings. Rotating the bootstrap secret after one-time setup is recommended; the internal API secret must remain configured for guest API routes.

See [`.env.example`](.env.example) for variable names without credentials.

## Database and Supabase setup

Apply migrations in order from `supabase/migrations/` using the Supabase CLI or SQL migration workflow. The current migration is additive and creates the core tables, constraints, indexes, functions, RLS policies, and storage buckets. It seeds only unpublished draft categories/products with no price.

Verify after applying:

1. Migration history includes `bardia_core_20261128`.
2. There are 21 core public tables and RLS is enabled for customer, order, admin, catalog, and operational data.
3. `customer-originals` and `order-previews` are private; `product-gallery` is public.
4. Auth public signups are disabled; email sign-in is enabled; phone/SMS sign-in is disabled unless a real provider is configured.
5. `admin_bootstrap_state` is unused before first-admin creation.

Do not disable RLS or make customer-originals public. Signed upload URLs are issued only after the guest order token is validated. Customer access tokens are returned to the browser only through HttpOnly cookies; the database stores their SHA-256 hashes.

## First administrator

1. Configure `ADMIN_BOOTSTRAP_SECRET` in Vercel Production (and `BARDIA_ADMIN_BOOTSTRAP_SECRET` in Supabase Edge Function secrets) before deployment. Values must match.
2. Visit `/admin/setup` while bootstrap is available.
3. Enter full name, username, a password of at least 12 characters, matching confirmation, and the one-time secret delivered separately to the owner.
4. On success, the first administrator is authenticated and redirected to `/admin`. The database transaction consumes the one-time bootstrap under a row lock; subsequent attempts are rejected.
5. Public signup remains disabled. Staff accounts must be created only through a future authorized admin operation.

Do not put the bootstrap value in this README, Git, an issue, or a public screenshot.

## Orders, images, and payment

- Orders are created as `received` with payment `pending`; there is no checkout charge or fabricated success state.
- Order totals remain `NULL` until a real lab quote is confirmed. The owner/operator can record a quote and reconcile manually confirmed payment in the admin UI.
- Files upload directly from the browser to private Supabase Storage using short-lived signed upload credentials. The Next.js server never receives the image bytes. The MVP accepts JPEG, PNG, WebP, AVIF, and HEIC up to 25 MB per file; multiple files can be selected, failed transfers can be retried, and each transfer reports progress.
- Order access cookies are HttpOnly/SameSite and same-origin mutation routes validate the request origin. Private images are served through admin-authorized signed reads.
- Configure a real payment processor and SMS provider before offering automated payment or phone verification. Neither is simulated.

## Commands and verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` uses Node's built-in test runner and Node 22 TypeScript type stripping; it has no extra test framework dependency. The tests cover digit/phone normalization, order input constraints, draft catalog guardrails, same-origin checks, one-way token hashes, request fingerprints, and rate-limit behavior. They do not replace live auth, storage, payment, mobile-device, or browser end-to-end verification.

## Deployment

Production is served by Vercel from the `bardia-platform` project. The live Supabase project is `bardia-platform-production` (`ulqyagdnmyaggzkygldu`, `eu-central-1`). Configure Production env variables, apply/verify the SQL migration, deploy the `bardia-api` Edge Function, and deploy the current release to Vercel Production. The Auth Site URL and allowed redirects should match the deployed hostname. See [`docs/production-runbook.md`](docs/production-runbook.md) for the verified infrastructure state and release checks.

## Operational notes and limitations

- The actual product variant, paper, dimensions, finish, price, shipping price, and production lead time need confirmation from the lab before product publication.
- The album interaction is a lightweight CSS page-turn prototype using sample imagery, not a physically exact 3D/PBR manufacturing preview.
- SMS verification/notifications, online payment gateway, TUS/resumable uploads, image preflight/processing, and mobile-browser end-to-end tests are not represented as complete.
- Admin pages support core operations; detailed customer CRM, staff-role provisioning, full price-rule configuration, and a complete production analytics suite remain follow-on work.
- Define a retention/deletion policy for customer originals and test restore/export operations before accepting production volume.

Customer originals are sensitive personal data. Limit staff access, use the private buckets, avoid copying files to public locations, and delete them only under an owner-approved retention policy.
