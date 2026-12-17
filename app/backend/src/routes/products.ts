import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { and, asc, count, desc, eq, ilike, inArray, sql } from 'drizzle-orm';
import {
  CreateProductSchema,
  ListProductsQuerySchema,
  ProductIdSchema,
  UpdateProductSchema,
  paginationMeta,
  type ListProductsQuery,
  type Product,
} from '@ecommerce/schemas';
import { db } from '../db/index.js';
import { mapProduct } from '../db/mappers.js';
import { categories, productImages, products } from '../db/schema.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { nowIso } from '../lib/time.js';
import { productImagesRouter } from './product-images.js';
import {
  productImagesByProductIds,
  removeProductImageObjects,
} from '../services/product-images.js';
import validate from 'express-zod-safe';

export const productsRouter = Router();

// PostgreSQL treats backslash, `%` and `_` as pattern syntax. Escaping them
// makes the caller's input a literal substring search.
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

productsRouter.get(
  '/',
  validate({ query: ListProductsQuerySchema }),
  async (req, res, next) => {
    try {
      const { name, category, sort, order, page, pageSize } =
        req.query as unknown as ListProductsQuery;

      const filters = [];
      if (name !== undefined) {
        filters.push(ilike(products.name, `%${escapeLikePattern(name)}%`));
      }
      if (category !== undefined) {
        filters.push(
          inArray(
            products.categoryId,
            db
              .select({ id: categories.id })
              .from(categories)
              .where(eq(categories.slug, category)),
          ),
        );
      }

      const where = and(...filters);
      const sortColumn =
        sort === 'name'
          ? sql`lower(${products.name})`
          : sort === 'price'
            ? products.priceCents
            : products.createdAt;
      const sortDirection = order === 'desc' ? desc : asc;
      const offset = (page - 1) * pageSize;

      const [totalRow] = await db
        .select({ total: count() })
        .from(products)
        .where(where);

      const rows = await db
        .select()
        .from(products)
        .where(where)
        .orderBy(sortDirection(sortColumn), asc(products.id))
        .limit(pageSize)
        .offset(offset);
      const imagesByProduct = await productImagesByProductIds(rows.map((row) => row.id));
      const total = Number(totalRow?.total ?? 0);

      res.json({
        products: rows.map((row) => mapProduct(row, imagesByProduct.get(row.id))),
        pagination: paginationMeta(total, { page, pageSize }),
      });
    } catch (error) {
      next(error);
    }
  },
);

productsRouter.get(
  '/:id',
  validate({ params: { id: ProductIdSchema } }),
  async (req, res, next) => {
    try {
      const [row] = await db
        .select()
        .from(products)
        .where(eq(products.id, req.params.id))
        .limit(1);
      if (row === undefined) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      const imagesByProduct = await productImagesByProductIds([row.id]);
      res.json({ product: mapProduct(row, imagesByProduct.get(row.id)) });
    } catch (error) {
      next(error);
    }
  },
);

productsRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: CreateProductSchema }),
  async (req, res, next) => {
    try {
      const now = nowIso();
      const body = req.body as Product & { priceCents: number };
      const product: Product = {
        id: randomUUID(),
        name: body.name,
        sku: body.sku,
        description: body.description,
        priceCents: body.priceCents,
        stock: body.stock ?? 0,
        categoryId: body.categoryId ?? null,
        createdAt: now,
        lastUpdated: now,
      };
      const [row] = await db
        .insert(products)
        .values({
          id: product.id,
          name: product.name,
          sku: product.sku,
          description: product.description ?? null,
          priceCents: product.priceCents,
          stock: product.stock,
          categoryId: product.categoryId ?? null,
          createdAt: new Date(product.createdAt),
          lastUpdated: new Date(product.lastUpdated),
        })
        .returning();
      res.status(201).json({ product: mapProduct(row) });
    } catch (error) {
      next(error);
    }
  },
);

productsRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: { id: ProductIdSchema }, body: UpdateProductSchema }),
  async (req, res, next) => {
    try {
      const [existing] = await db
        .select()
        .from(products)
        .where(eq(products.id, req.params.id))
        .limit(1);
      if (existing === undefined) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      const existingMapped = mapProduct(existing);
      const body = req.body as Partial<Product>;
      const updated: Product = {
        ...existingMapped,
        ...body,
        description:
          body.description === undefined
            ? existing.description ?? undefined
            : body.description ?? undefined,
        categoryId:
          body.categoryId === undefined
            ? existingMapped.categoryId
            : body.categoryId === null
              ? null
              : body.categoryId ?? undefined,
        lastUpdated: nowIso(),
      };
      const [row] = await db
        .update(products)
        .set({
          name: updated.name,
          sku: updated.sku,
          description: updated.description ?? null,
          priceCents: updated.priceCents,
          stock: updated.stock,
          categoryId: updated.categoryId === null ? null : updated.categoryId ?? null,
          lastUpdated: new Date(updated.lastUpdated),
        })
        .where(eq(products.id, existing.id))
        .returning();
      const imagesByProduct = await productImagesByProductIds([row.id]);
      res.json({ product: mapProduct(row, imagesByProduct.get(row.id)) });
    } catch (error) {
      next(error);
    }
  },
);

productsRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: { id: ProductIdSchema } }),
  async (req, res, next) => {
    try {
      // Read the storage paths before the delete: once the row is gone the
      // cascade removes the image records and the objects would be orphaned.
      const imageRows = await db
        .select({ storagePath: productImages.storagePath })
        .from(productImages)
        .where(eq(productImages.productId, req.params.id));

      const [row] = await db
        .delete(products)
        .where(eq(products.id, req.params.id))
        .returning({ id: products.id });
      if (row === undefined) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      // Best effort: the product row is already gone, so a storage failure
      // must not turn a successful delete into an error response.
      await removeProductImageObjects(imageRows.map((image) => image.storagePath));
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  },
);

productsRouter.use('/:productId/images', productImagesRouter);
