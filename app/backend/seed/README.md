# Mock seed data

Local/dev-only dataset for the e-commerce API. Apply it with:

```powershell
psql $env:DATABASE_URL -f app/backend/seed/seed.sql
```

The split files (`01-users.sql`, `02-addresses.sql`, `03-categories.sql`,
`04-products.sql`) are the same statements, one per table, and are ordered so
foreign keys resolve. `seed.sql` is the combined, ready-to-run version.

## What is included

| Table | Rows | Notes |
| --- | --- | --- |
| `users` | 12 | 10 clients + 2 admins |
| `addresses` | 15 | 1–2 per client; admins have none |
| `categories` | 8 | Flat, no parent categories |
| `products` | 48 | 6 per category, integer-cent prices |
| `product_images` | 0 | **Intentionally omitted** — see below |

### Users

Every user has the exact same password: **`12345678`**.

All 12 rows share one valid `scrypt$32768$8$3$...` hash, so `verifyPassword`
accepts that password for every seeded account. This is deliberately a direct
database insert and does not go through the API's registration validation (the
app's password policy normally requires upper/lower/digit/special characters).

The two admin accounts are `alex.morgan@example.com` and
`priya.patel@example.com`.

### Identifiers

IDs are deterministic, valid UUIDs, so re-seeding produces the same dataset.
Prefixes: `10000000-…` clients, `20000000-…` admins, `30000000-…` categories,
`40000000-…` products, `50000000-…` addresses.

## Images

Image files live in [`images/`](./images), grouped by category slug:

```
images/
  mouses/
    MOU-001-thumb.jpg      # primary / thumbnail
    MOU-001-1.jpg          # gallery 1
    MOU-001-2.jpg          # gallery 2
    MOU-001-3.jpg          # gallery 3
    ...
  keyboards/ ...
  ...
  manifest.json            # machine-readable file -> product mapping
  ATTRIBUTION.md           # source + licence for each downloaded image
```

Each product has exactly four files: one `thumb` and three numbered gallery
images. Files use the product `sku` as their base name, so the future seed
script can join them to `products` with `WHERE sku = :sku`. `images/manifest.json`
records each product's `productId`, `sku`, the four relative file paths, their
mime types and the attribution metadata.

Images were found through the Openverse API (commercial-use, non-mature
results) using the exact product model and brand as search terms, so most are
photos of the real products. Some gallery shots are broader category photos
from the same searches. A locally generated labelled PNG was the fallback for
any image that could not be downloaded; none were needed for this dataset.

### How `product_images` should be created

The SQL deliberately contains **no `product_images` INSERTs**. The seed script
should, for each product:

1. Read the four files from `images/manifest.json`.
2. Upload each to the `SUPABASE_PRODUCT_IMAGES_BUCKET` bucket at
   `<productId>/<imageId>.<ext>`, where `imageId` is a fresh UUID per image
   (this matches `objectPath()` in `src/services/product-images.ts`).
3. Use `getPublicUrl(storagePath).data.publicUrl` for the `url` column and the
   storage path itself for `storage_path`.
4. Insert four rows: `position = 1` for the `thumb` file with
   `is_primary = true`, and `position = 2, 3, 4` for gallery files `1, 2, 3`
   with `is_primary = false`.

A partial unique index enforces one primary image per product, so the `thumb`
row must be the only one with `is_primary = true`.
