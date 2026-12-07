# AGENTS.md

Project memory for this repo. Loaded automatically at the start of every opencode
session — keep it accurate so agents do not have to re-explore the tree.

## Environment

- **OS: Windows.** The shell is **PowerShell 5.1**.
  - Use PowerShell syntax, not bash. Use `;` or `cmd1; if ($?) { cmd2 }` to chain
    commands. Do **not** use `&&`.
  - Prefer cmdlets (`Get-ChildItem`, `Test-Path`, `Remove-Item -LiteralPath ...`).
  - Quote paths with spaces and use the call operator `& "path\to\exe" args`.
- Node.js >= 20 (uses `process.loadEnvFile`).
- Package manager: **npm** (npm workspaces).
- Everything is **ESM** (`"type": "module"`). Relative imports must use the
  `.js` extension (NodeNext resolution) in `packages/schemas` and
  `app/backend`. The Vite app (`app/frontend`) is the exception: it overrides
  `moduleResolution` to `bundler`, so its imports are extensionless.

## Layout

```
ecommerce/                 npm workspace root
  package.json             workspaces: app/*, packages/*
  tsconfig.base.json       shared strict TS config (ES2022, NodeNext, verbatimModuleSyntax)
  packages/schemas/        @ecommerce/schemas  — shared Zod schemas (see below)
  app/backend/             @ecommerce/backend  — Express 5 API
  app/frontend/            @ecommerce/frontend — React 19 + Vite + React Query + Tailwind 4
```

### packages/schemas (`@ecommerce/schemas`)

Shared Zod v4 validation schemas consumed by the backend and (eventually) the
frontend. Source in `src/`: `money.ts`, `users.ts`, `categories.ts`,
`addresses.ts`, `products.ts`, `carts.ts`, `orders.ts`, `payments.ts`; barrel
is `src/index.ts` (also exports `treeifyError`). `products.ts` also defines the
product image schemas (`ProductImageSchema`, `ProductImagesSchema`,
`UpdateProductImageSchema`, `UploadProductImagesSchema`),
`MAX_PRODUCT_IMAGES` (6), and the `GET /products` query contract
(`ListProductsQuerySchema`). Built with `tsc` to `dist/`.

**Build this package before the backend** — the backend imports schemas from
`schema`'s `dist/`.

### app/backend (`@ecommerce/backend`)

Express 5 + Drizzle ORM + PostgreSQL API.

- `src/index.ts` — entrypoint: listens on `env.PORT`. It does no database work at
  import time, so a serverless host can load the app without touching Postgres.
- `src/scripts/seed-admin.ts` — one-off `seed:admin` / `seed:admin:prod` CLI:
  upserts the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` through `src/seed.ts`,
  then closes the pool.
- `src/app.ts` — builds the Express app, mounts routers, JSON error handler.
- `src/config/env.ts` — Zod-validated env; loads
  `app/backend/.env.<NODE_ENV>` (`development` when unset) via
  `process.loadEnvFile`, walking up from the module until the file is found so it
  works both from `src/config/` and from the compiled `dist/src/config/`. The
  file cannot override `NODE_ENV`, which is set by the npm scripts via
  `cross-env`. `JWT_SECRET` is required in every environment (min 32 chars).
  `DB_POOL_MAX` (default 10) sizes the connection pool.
- `src/db/` — `schema.ts` (Drizzle tables), `index.ts` (`pg` Pool + Drizzle
  client, 10s connect timeout), `mappers.ts`.
- `src/routes/` — `auth`, `products`, `categories`, `addresses`, `carts`,
  `orders`, `payments`, all mounted in `app.ts`. `GET /carts/active` (declared
  before `/:id`) returns the caller's most recently updated cart with status
  `active`, or `{ cart: null, items: [] }` when there is none; nothing enforces
  a single active cart per user, and the storefront creates one on the first
  add. Product images live in `product-images.ts`, mounted under
  `/products/:productId/images`. Products and categories are publicly readable;
  create/update/delete require an admin (`DELETE /products/:id` cascades images,
  removes their Storage objects, and returns `409` when an order item still
  references the product; `DELETE /categories/:id` leaves affected products
  uncategorized). `GET /products` accepts `name` (case-insensitive
  substring), `category` (slug), `sort` (`name` | `price` | `createdAt`) and `order`
  (`asc` | `desc`) query parameters; `sort` defaults to `createdAt` and `order` to
  `asc`. Unknown query parameters are rejected. The Stripe
  webhook (`POST /payments/webhook`) is mounted with `express.raw({ type:
  'application/json' })` **before** the global `express.json()` so the raw body
  survives signature verification.
- `src/middleware/auth.ts` — auth middleware. `src/middleware/cors.ts` —
  allowlist-based CORS (`CORS_ORIGINS`) mounted first in `app.ts`, before the
  body parsers and routes. `src/middleware/upload.ts` — multer memory upload
  (`images` field, up to 6 files, 512 KB each, JPEG/PNG/WebP — capped so a
  multipart upload stays below Vercel's 4.5 MB function body limit).
- `src/lib/stripe.ts` — Stripe client, Checkout Session builder, webhook
  signature verification (pinned API version). Checkout is `mode: 'payment'`;
  line items itemize the order products (subtotal only, no tax/shipping).
- `src/lib/supabase.ts` — lazy Supabase client (secret key) for Storage.
- `src/services/auth.ts`, `src/services/product-images.ts` (upload/remove
  Storage objects, product image queries), `lib/` (`errors`, `ownership`,
  `password`, `time`, `tokens`), `types/express.d.ts`.
- `drizzle.config.ts` — dialect postgresql, schema `./src/db/schema.ts`, out
  `./drizzle/`. Loads `.env.<NODE_ENV>` itself, throws when `DATABASE_URL` is
  unset, and logs the target host/database so a migration cannot silently hit the
  wrong DB.
- `tests/` — Vitest. `vitest.config.ts` loads `.env.test` and points
  `DATABASE_URL` at it, runs `global-setup.ts` + `setup.ts`,
  `fileParallelism: false`. Tests live under `tests/routes/` and `tests/lib/`.
  `global-setup.ts` applies `drizzle/` to the test database idempotently instead
  of creating it — hosted Postgres (Supabase) offers no `CREATE DATABASE`.
  `tests/test-db.ts` refuses to run when `DATABASE_URL` is missing or matches
  the one in `.env.development`, because `setup.ts` truncates every table before
  each test.

Key dependencies: `express@5`, `express-zod-safe`, `drizzle-orm`, `pg`, `zod@4`,
`jose` (JWT), `dayjs`, `express-rate-limit`, `stripe`. Tests: `vitest`,
`supertest`.

### app/frontend (`@ecommerce/frontend`)

React 19 + Vite 8 + TanStack React Query 5 + TanStack Router 1 (file-based) +
Tailwind CSS 4 (`@tailwindcss/vite` plugin, no `tailwind.config.js` — theme lives
in `src/index.css` under `@theme`). UI is built from shadcn components
(radix-nova preset) generated into `src/components/ui/`; `components.json`
tracks the registry config and `@/*` maps to `src/*` in both `tsconfig.json`
and `vite.config.ts`. Forms use `react-hook-form` with a Zod schema via
`zodResolver`, and client state uses Zustand. Not started by `npm run dev`; run
it separately.

- `src/routes/` — file-based routes: `__root.tsx` provides the React Query
  provider. `index.tsx` is the public shop; `dashboard.tsx` is the admin-only
  layout (a `beforeLoad` redirect to `/login` when signed out or `/` for a
  non-admin, inherited by its children) and renders the sidebar shell.
  `dashboard.index.tsx` is the overview, `dashboard.products.tsx` and
  `dashboard.categories.tsx` are the catalog management pages; `login.tsx` and
  `register.tsx` redirect signed-in users to `/`. `checkout.tsx` is the
  authenticated `/checkout` layout (`<Outlet />`); `checkout.index.tsx` is the
  confirmation page, and `checkout.success.tsx` / `checkout.cancel.tsx` are the
  Stripe return pages.
  `@tanstack/router-plugin` generates
  `src/routeTree.gen.ts` during dev/build; `main.tsx` creates the router and
  registers its type. Run a build (or the dev server) after adding a route so the
  generated tree picks it up before typechecking.
- `src/stores/session.ts` — the signed-in session (`user` + token pair) in a
  Zustand store persisted to `localStorage` under `ecommerce.session`. Tokens
  are rotated in place so the cached user survives a refresh. **Not** httpOnly
  cookies — a deliberate placeholder trade-off; the refresh token is readable
  by JS.
- `src/lib/api.ts` — axios instance (`VITE_API_BASE_URL`; when unset it defaults
  to `http://localhost:3000` in dev and the same-origin `/api` path in
  production). A request interceptor adds the bearer token; a response
  interceptor refreshes once on `401` (single-flight, via plain axios so it
  cannot re-enter the interceptors) and replays the request. A failed refresh
  clears the session, which returns the UI to the login page. Throws `ApiError`
  (`status`, `code`, and `message` taken from the API's `{ error, code }` body).
- `src/features/auth/` — `schemas.ts` (login and registration Zod schemas),
  `api.ts` (`login`, `register`, `fetchCurrentUser`, `logout`) and `use-auth.ts`
  (`useSession`, `useMe`, `useLogin`, `useRegister`, `useLogout`). Login seeds
  the `['auth','me']` cache with the response user, so the name renders before
  the background `GET /auth/me` revalidation finishes.
- `src/features/shop/` — `api.ts` (`GET /products`, `GET /products/:id` and
  `GET /categories` with `skipAuth: true`, so browsing never depends on a
  session; `searchProducts` forwards `name`, `category`, `sort` and `order` to
  `GET /products`), `use-shop.ts` (React Query hooks; product detail query key is
  `['shop','product', id]`, search results are keyed by their query object and
  keep previous data while a new sort loads), `search.ts` (the `ProductSearch`
  URL contract, sort options and normalization used by `validateSearch`), and
  `catalog.ts` (groups products into category sections; uncategorized products
  go in a final "Other products" section, and prices are formatted from integer
  cents).
- `src/features/cart/` — `api.ts` (`GET /carts/active` plus cart and cart-item
  mutations), `use-cart.ts` (`useActiveCart`, `useCartDetails` joins cart items
  with the public catalog, and add/update/remove mutations; the first add
  creates a cart when the user has no active one), and `components/`
  (`CartSidebar` and `CartButton`). `CartSidebar` is mounted once by
  `__root.tsx`, renders as a right-hand shadcn Sheet (from the new
  `src/components/ui/sheet.tsx`), and hides itself on `/login`, `/register` and
  `/dashboard`. Its open state lives in `src/stores/cart.ts` (not persisted).
  Guests see a sign-in prompt because the cart API is authenticated. Its
  Checkout button links to `/checkout`.
- `src/features/addresses/` — `api.ts` (`GET /addresses`, `POST /addresses`),
  `use-addresses.ts` (`useAddresses`, `useCreateAddress`; a new address is added
  to the `['addresses','list']` cache immediately), `schemas.ts` (a local Zod
  mirror of the backend's `CreateAddressSchema`; the form normalizes the country
  to uppercase and drops empty optional fields), `format.ts` (address lines) and
  `components/AddressForm.tsx` (react-hook-form form that saves an address).
- `src/features/admin/` — the admin dashboard's data layer. `api.ts` covers
  product create/update/delete, category create/update/delete, and image
  list/upload/set-primary/delete; `use-admin.ts` mirrors those as React Query
  mutations that invalidate every `['shop']` query (catalog, search, product
  detail, categories) so the storefront reflects admin edits. `schemas.ts`
  holds the local product/category form schemas (string inputs converted to
  cents/ids on submit) and slug generation. `components/` contains
  `ProductFormDialog`, `ProductImagesDialog` (upload up to 6 JPEG/PNG/WebP
  files at 512 KB each, set primary, delete), `CategoryFormDialog` and a shared
  `ConfirmDeleteDialog`.
- `src/features/checkout/` — `api.ts` (`POST /orders`, `POST
  /payments/checkout-sessions`, `GET /orders/:id`), and `use-checkout.ts`
  (`useStartCheckout` chains order creation then Stripe session creation and
  reuses the created order on retry via `existingOrderId`; `useResumeCheckout`
  reopens Stripe for a pending order; `useOrder` polls a pending order, bounded,
  until the webhook flips it to `paid`). The order detail cache key is
  `['order', id]`.
- `src/pages/shop/CheckoutPage.tsx` — authenticated `/checkout` confirmation
  page: order summary from the active cart, saved-address picker plus the inline
  add-address form, and "Continue to payment", which creates the order and
  redirects the browser to the Stripe Checkout URL. The backend's
  `STRIPE_SUCCESS_URL` / `STRIPE_CANCEL_URL` point at the SPA
  `/checkout/success` and `/checkout/cancel` routes; Stripe appends `?orderId=`.
- `src/pages/shop/CheckoutSuccessPage.tsx` / `CheckoutCancelPage.tsx` —
  Stripe return pages. Success reads the order by `orderId`, polls while
  `pending`, shows the paid confirmation and refreshes the cart badge; cancel
  offers to reopen Stripe for the same still-pending order.
- `src/components/store/StoreHeader.tsx` — shared storefront header (logo,
  search form, cart button with a unit-count badge, sign-in/register links or the
  account dropdown) used by the catalog, product detail and search pages.
- `src/components/store/SearchBar.tsx` — header search form: a product query
  input plus a category combo box. It reads `q`/`category` from the URL and
  submits to `/search` with the default sort (`createdAt` desc); it remounts when
  the URL changes so back/forward keeps the fields in sync.
- `src/components/store/ProductCard.tsx` — catalog card shared by the shop home
  page and search results (image, name, description, price and stock).
- `src/pages/shop/ShopPage.tsx` — public storefront at `/`: shared header, hero,
  and one section per category. Product cards link to `/products/$productId`
  and show image, name, description, price and stock; the page handles loading,
  error/retry and empty states.
- `src/pages/shop/SearchPage.tsx` + `src/routes/search.tsx` — public search
  results page at `/search?q=&category=&sort=&order=`. The route's
  `validateSearch` normalizes the URL through `parseSearchParams`; the page
  fetches `GET /products` with the same filters, shows the result count, and
  offers a shadcn Select for sorting (newest/oldest, name A–Z/Z–A, price
  low/high). Empty, loading, fetching and error states are handled.
- `src/pages/shop/ProductDetailsPage.tsx` + `src/routes/products/$productId.tsx`
  — public product detail page: image gallery (primary + gallery thumbnails),
  name, price, description, category, SKU, stock, a quantity input with
  stepper, and an add-to-cart button (guests are sent to `/login`; success
  opens the cart sidebar). The route keys the page by product id so quantity
  and gallery selection reset when switching products.
- `src/pages/` — `LoginPage` / `RegisterPage` (shadcn Card/Field/Input/Button/
  Alert forms driven by `react-hook-form`), the shop/checkout pages above, and
  the admin dashboard under `pages/dashboard/`: `AdminLayout` (sidebar + mobile
  nav + account menu, renders `<Outlet />`), `OverviewPage` (product/category
  counts, low-stock and out-of-stock warnings, inventory value, recently
  updated products and a category breakdown), `ProductsPage` (searchable,
  filterable table with create/edit, image management and delete) and
  `CategoriesPage` (table with product counts, parent selection and delete).
  The router picks them by path.
- `vite.config.ts` — dev server on `:5173`. There is no dev proxy: the browser
  calls the backend directly (`http://localhost:3000` by default), and the
  backend's CORS allowlist (`CORS_ORIGINS`) admits any localhost port outside
  production. Production is expected to serve the SPA and API from one origin
  behind a reverse proxy; if they differ, set `CORS_ORIGINS` on the backend.
- API types are imported **type-only** from `@ecommerce/schemas`, so the frontend
  tracks the backend contract without bundling the shared schemas. The browser's
  own login validation uses Zod directly, so Zod is a runtime dependency while
  `@ecommerce/schemas` stays a dev dependency — which means `packages/schemas`
  must be built before typechecking/building the frontend.

## Commands (run from repo root unless noted)

```powershell
npm run build          # builds schemas, then backend, then frontend
npm run dev            # cross-env NODE_ENV=development, tsx watch backend
npm run dev:frontend   # vite dev server on :5173 (run alongside `npm run dev`)

# per-package (use -w)
npm run test -w @ecommerce/backend   # cross-env NODE_ENV=test, loads .env.test
npm run db:generate -w @ecommerce/backend
npm run db:migrate -w @ecommerce/backend
npm run db:studio -w @ecommerce/backend
npm run seed:admin -w @ecommerce/backend       # NODE_ENV=development, upserts the admin
npm run seed:admin:prod -w @ecommerce/backend  # NODE_ENV=production, loads .env.production
npm run typecheck -w @ecommerce/frontend
npm run lint -w @ecommerce/frontend     # oxlint (from the Vite template)
```

`packages/schemas` and `app/backend` have no typecheck or lint script: run
`npx tsc --noEmit` inside the workspace using its own `tsconfig.json`.
`app/frontend` has `npm run typecheck -w @ecommerce/frontend` (its build runs
the same check first) and `npm run lint -w @ecommerce/frontend`. Oxlint reports
a few fast-refresh warnings for the generated shadcn variants and the router's
`Route` exports; they are expected.

The backend build cleans `dist/` first and emits into `dist/src/` (its
`tsconfig.json` includes `tests` and `drizzle.config.ts`), so `main` and
`npm start` point at `dist/src/index.js` — not `dist/index.js`.

`npm test` loads `.env.test`; its `DATABASE_URL` must point at the dedicated test
database and does not fall back to `.env.development`. `db:generate` /
`db:migrate` / `db:studio` load `.env.<NODE_ENV>` (default `.env.development`)
and operate on that file's `DATABASE_URL` (the log line printed by
`drizzle.config.ts` shows which host).

`seed:admin` / `seed:admin:prod` likewise load `.env.<NODE_ENV>` and upsert the
admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`; re-running resets that user's
password and role. `seed:admin:prod` needs the full `.env.production` (not just
`DATABASE_URL`) because `env.ts` validates every production-only variable.

## Database (Supabase Postgres)

The database is hosted on Supabase; Drizzle + `pg` are the only access path.
The Supabase Data API (PostgREST) is **not** used by the backend and is disabled
in both projects; the grants revoked by `0006` are defense in depth.

- **Connection:** use the project's **Session pooler** URI
  (`...pooler.supabase.com:5432`, user `postgres.<ref>`), not the direct
  `db.<ref>.supabase.co` host — the direct host is IPv6-only and fails on many
  networks. Keep `?uselibpqcompat=true&sslmode=require`: `pg@8` otherwise treats
  `sslmode=require` as `verify-full` and rejects the Supabase certificate chain.
  (Alternative: pin the project CA with `sslmode=verify-full&sslrootcert=...`.)
- **Migrations:** only `drizzle-kit` (`drizzle/` + `__drizzle_migrations`). Do
  not also run `supabase db push`; never create migrations by hand except with
  `drizzle-kit generate --custom`.
- **Privileges:** `drizzle/0006_public_schema_hardening.sql` enables RLS on all
  app tables and revokes `anon` / `authenticated` grants in `public` (including
  default privileges for future tables). Every new public table needs its own
  `ENABLE ROW LEVEL SECURITY` statement — Drizzle cannot model it, so add a
  custom migration. The app connects as `postgres` (table owner), which bypasses
  RLS; revoking the Data API roles is what protects `users.password_hash`,
  `refresh_tokens` and address PII.
- **Foreign keys:** every relation is a real FK (`drizzle/0007_*`). Deleting a
  user cascades to `carts`, `cart_items`, `addresses` and `refresh_tokens` but is
  blocked by `orders` (`restrict`). Deleting a product cascades to
  `product_images` and `cart_items` (it disappears from live carts) but is blocked
  by `order_items` (`restrict`), which keeps `name`/`unit_price_cents` history
  intact. `products.category_id` and `categories.parent_id` are `set null`;
  `refresh_tokens.replaced_by_id` is a self-FK with `set null`. Keep an index on
  any new FK column, and note that `DELETE /products/:id` reads the image
  storage paths and calls `removeProductImageObjects` after the row is deleted;
  deleting a product directly in SQL would orphan those Storage objects.
  `app.ts` maps Postgres `23503` to `409`.
- **Tests:** `.env.test`'s `DATABASE_URL` points at a second Supabase project (or
  a local Postgres offline). The suite truncates every table, hence the guard in
  `tests/test-db.ts`. `global-setup.ts` provisions the schema there on the first
  run. Free-tier projects pause after a week of inactivity, so the first test run
  after a pause needs the project resumed in the dashboard. Expect ~3 minutes
  against the remote test project (us-west-2) versus ~40 s against local Postgres.
- Free-tier projects also cap pooler clients: keep `DB_POOL_MAX` below the
  limit shown in the dashboard's connection settings.

## Environment variables

See `app/backend/.env.example`; copy it to `.env.development` for the app and
`.env.test` for Vitest. Notable: `DATABASE_URL` (Supabase session pooler; the
`.env.test` copy must target the dedicated test database), `DB_POOL_MAX`
(default 10), `CORS_ORIGINS` (comma-separated browser origins; empty in
production means same-origin only, and dev/test default to the local Vite
origins plus any localhost port), `JWT_SECRET` (required in every environment,
min 32 chars),
`ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL_DAYS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY` (default `usd`),
`STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`, `SUPABASE_URL`,
`SUPABASE_SECRET_KEY`, `SUPABASE_PRODUCT_IMAGES_BUCKET` (default
`product-images`). In `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`SUPABASE_URL`, and `SUPABASE_SECRET_KEY` are all required (enforced in
`env.ts`). The default admin password policy: 8–64 chars with upper, lower,
digit, and special character.

The frontend reads `app/frontend/.env.example`: `VITE_API_BASE_URL` overrides
the API base URL (unset means `http://localhost:3000` in dev and `/api` in
production). Only `VITE_`-prefixed vars reach the browser bundle —
never put a secret there.

Product images: `product_images` stores `productId`, public `url`, the Supabase
`storagePath`, 1-based `position`, and `isPrimary` (partial unique index
enforces one primary per product). Files are uploaded to the public Supabase
bucket under `<productId>/<imageId>.<ext>`; uploads/deletes use
`SUPABASE_SECRET_KEY` (bucket RLS can stay closed to clients) and cleanups use
`storagePath` directly. `ProductSchema.images` is optional and derived
at read time: `thumbnailUrl` is the primary image, `galleryUrls` are the rest
ordered by position. Image endpoints require an admin: `GET /products/:productId/images`
(full image records with ids and positions), `POST /products/:productId/images`
(multipart `images`, optional `primaryIndex`), `PATCH .../images/:imageId`
(`position` and/or `isPrimary: true`), `DELETE .../images/:imageId` (promotes the
next image if the primary is removed).

Payments: creating an order (`POST /orders`) leaves it `pending` and checks out
the cart. The client then POSTs `{ orderId }` to `/payments/checkout-sessions`
to obtain a Stripe Checkout `url`. Stripe's signed `checkout.session.completed`
webhook is the only thing that flips an order to `paid` (idempotent; verifies
`amount_total === subtotalCents`). `paymentRef`/`stripePaymentIntentId` are
Stripe-managed and never accepted from clients.

## Conventions

- Strict TypeScript; `verbatimModuleSyntax` means type-only imports must use
  `import type`.
- Money is handled as integer cents (`MoneyCentsSchema`, `centsToDecimal`,
  `formatMoney` in `packages/schemas`).
- Validation is shared via `@ecommerce/schemas`; the backend uses
  `express-zod-safe` (`setGlobalOptions({ missingSchemaBehavior: 'any' })`).
- `.env` files are gitignored; never commit secrets. `.env.example` is tracked.
- Do not edit `dist/` or `node_modules/` outputs.

## Git

- Create a new branch when working on new features.
- When committing your work, split it into smaller, meaningful commits.
- Do **not** commit directly into `main` unless explicitly ordered to.
- Do **not** push to GitHub unless explicitly ordered to.
