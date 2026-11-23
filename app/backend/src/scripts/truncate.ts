import { sql } from 'drizzle-orm';
import { closeDb, db } from '../db/index.js';

export async function truncateAll(): Promise<void> {
  await db.execute(sql`
    TRUNCATE TABLE
      users,
      categories,
      products,
      product_images,
      cart_items,
      carts,
      addresses,
      order_items,
      orders,
      refresh_tokens
    RESTART IDENTITY CASCADE
  `);
}

await truncateAll();
await closeDb();
