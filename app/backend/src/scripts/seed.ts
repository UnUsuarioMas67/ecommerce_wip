import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDb, db } from '../db/index.js';
import { sql } from 'drizzle-orm';
import { productImages } from '../db/schema.js';
import { randomUUID } from 'node:crypto';
import { nowIso } from '../lib/time.js';
import { EXTENSION_BY_MIME_TYPE } from '../lib/image-ext.js';
import { supabase } from '../lib/supabase.js';
import env from '../config/env.js';
import { createAdminUser } from '../db/admin.js';

const dir = dirname(fileURLToPath(import.meta.url));
const seedPath = join(dir, '..', '..', 'seed');

async function seedData() {
  console.log('[seed] Inserting mock data to the database');

  const filePath = join(seedPath, 'seed.sql');
  const seedSql = await readFile(filePath, { encoding: 'utf-8' });

  await db.execute(sql.raw(seedSql));

  console.log('[seed] Finished');
}

interface ImageData {
  file: string;
  mimeType: `${string}/${string}`;
}

interface ProductData {
  productId: string;
  images: { [key: string]: ImageData };
}

interface Manifest {
  products: ProductData[];
}

async function uploadImages() {
  // read manifest.json and parse it
  const imagesPath = join(seedPath, 'images');
  const manifestPath = join(imagesPath, 'manifest.json');
  const json = await readFile(manifestPath, { encoding: 'utf-8' });
  const { products } = JSON.parse(json) as Manifest;

  const bucket = env.SUPABASE_PRODUCT_IMAGES_BUCKET;
  console.log(bucket);
  const imageInserts: (typeof productImages.$inferInsert)[] = [];

  console.log('[seed] Uploading images to storage');

  for (const product of products) {
    const entries = Object.entries(product.images);
    for (const [key, value] of entries) {
      try {
        const file = await readFile(join(imagesPath, value.file));
        const id = randomUUID();
        const ext = EXTENSION_BY_MIME_TYPE[value.mimeType];
        const path = `${product.productId}/${id}.${ext}`;

        const storage = supabase().storage.from(bucket);

        const { error } = await storage.upload(path, file.buffer, { contentType: value.mimeType, upsert: false });

        if (error) {
          console.log('[seed] Image upload failed: ', { productId: product.productId, file: value.file });
          console.log(error);
          continue;
        }

        imageInserts.push({
          id: id,
          productId: product.productId,
          position: Number(key) || entries.length,
          storagePath: path,
          url: storage.getPublicUrl(path).data.publicUrl,
          isPrimary: key === 'thumb',
          createdAt: new Date(nowIso()),
        });

        console.log('[seed] Image upload succeeded: ', { productId: product.productId, file: value.file });
      } catch (error) {
        console.log('[seed] Failed to read image', { productId: product.productId, file: value.file });
        console.log(error);
      }
    }
  }

  await db.insert(productImages).values(imageInserts);
  console.log('[seed] All images uploaded');
}

await seedData();
await createAdminUser();
await uploadImages();
await closeDb();
