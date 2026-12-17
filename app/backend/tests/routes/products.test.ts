import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { z } from 'zod';
import { ProductSchema } from '@ecommerce/schemas';

import app from '../../src/app.js';
import { db } from '../../src/db/index.js';
import { products } from '../../src/db/schema.js';
import { eq } from 'drizzle-orm';
import {
  ValidationErrorResponseSchema,
  authHeader,
  createAdmin,
  createCategory,
  createOrder,
  createOrderItem,
  createProduct,
  createProductImage,
  createUser,
} from '../helpers.js';

const ProductResponseSchema = z.object({ product: ProductSchema });
const ProductListResponseSchema = z.object({ products: z.array(ProductSchema) });
const ErrorSchema = z.object({ error: z.string() });

const validProductBody = () => ({
  name: 'Keyboard',
  sku: `SKU-${randomUUID()}`,
  description: 'Mechanical keyboard',
  price: 49.99,
  stock: 7,
});

describe('GET /products', () => {
  it('should return 200 with an empty list', async () => {
    const response = await request(app).get('/products');

    expect(response.statusCode).toBe(200);
    expect(() => ProductListResponseSchema.parse(response.body)).not.toThrow();
    expect(response.body.products).toEqual([]);
  });

  it('should return 200 with every product', async () => {
    await createProduct();
    await createProduct();

    const response = await request(app).get('/products');

    expect(response.statusCode).toBe(200);
    expect(() => ProductListResponseSchema.parse(response.body)).not.toThrow();
    expect(response.body.products).toHaveLength(2);
  });
});

describe('GET /products query parameters', () => {
  it('should filter by a case-insensitive name substring', async () => {
    const keyboard = await createProduct({ name: 'Wireless Keyboard' });
    const cover = await createProduct({ name: 'keyboard cover' });
    await createProduct({ name: 'Wireless Mouse' });

    const response = await request(app).get('/products').query({ name: 'KEYBOARD' });

    expect(response.statusCode).toBe(200);
    expect(() => ProductListResponseSchema.parse(response.body)).not.toThrow();
    expect(response.body.products.map((product: { id: string }) => product.id).sort()).toEqual(
      [keyboard.id, cover.id].sort(),
    );
  });

  it('should treat LIKE wildcards in the name filter literally', async () => {
    const cotton = await createProduct({ name: '100% Cotton' });
    await createProduct({ name: '100 Cotton' });

    const response = await request(app).get('/products').query({ name: '%' });

    expect(response.statusCode).toBe(200);
    expect(response.body.products.map((product: { id: string }) => product.id)).toEqual([
      cotton.id,
    ]);
  });

  it('should filter by category slug', async () => {
    const category = await createCategory();
    const otherCategory = await createCategory();
    const matching = await createProduct({ categoryId: category.id });
    await createProduct({ categoryId: otherCategory.id });
    await createProduct();

    const response = await request(app)
      .get('/products')
      .query({ category: category.slug });

    expect(response.statusCode).toBe(200);
    expect(response.body.products.map((product: { id: string }) => product.id)).toEqual([
      matching.id,
    ]);
  });

  it('should combine the name and category slug filters', async () => {
    const category = await createCategory();
    const matching = await createProduct({ name: 'Blue Mug', categoryId: category.id });
    await createProduct({ name: 'Blue Plate', categoryId: category.id });
    await createProduct({ name: 'Blue Mug' });

    const response = await request(app)
      .get('/products')
      .query({ name: 'mug', category: category.slug });

    expect(response.statusCode).toBe(200);
    expect(response.body.products.map((product: { id: string }) => product.id)).toEqual([
      matching.id,
    ]);
  });

  it('should sort by name ascending and descending, ignoring case', async () => {
    const banana = await createProduct({ name: 'banana' });
    const apple = await createProduct({ name: 'Apple' });
    const cherry = await createProduct({ name: 'cherry' });

    const ascending = await request(app)
      .get('/products')
      .query({ sort: 'name', order: 'asc' });
    expect(
      ascending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([apple.id, banana.id, cherry.id]);

    const descending = await request(app)
      .get('/products')
      .query({ sort: 'name', order: 'desc' });
    expect(
      descending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([cherry.id, banana.id, apple.id]);
  });

  it('should sort by price ascending and descending', async () => {
    const expensive = await createProduct({ priceCents: 3000 });
    const cheap = await createProduct({ priceCents: 1000 });
    const middle = await createProduct({ priceCents: 2000 });

    const ascending = await request(app)
      .get('/products')
      .query({ sort: 'price', order: 'asc' });
    expect(
      ascending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([cheap.id, middle.id, expensive.id]);

    const descending = await request(app)
      .get('/products')
      .query({ sort: 'price', order: 'desc' });
    expect(
      descending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([expensive.id, middle.id, cheap.id]);
  });

  it('should sort by creation date ascending and descending', async () => {
    const newest = await createProduct({ createdAt: '2024-03-01T00:00:00.000Z' });
    const oldest = await createProduct({ createdAt: '2024-01-01T00:00:00.000Z' });
    const middle = await createProduct({ createdAt: '2024-02-01T00:00:00.000Z' });

    const ascending = await request(app)
      .get('/products')
      .query({ sort: 'createdAt', order: 'asc' });
    expect(
      ascending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([oldest.id, middle.id, newest.id]);

    const descending = await request(app)
      .get('/products')
      .query({ sort: 'createdAt', order: 'desc' });
    expect(
      descending.body.products.map((product: { id: string }) => product.id),
    ).toEqual([newest.id, middle.id, oldest.id]);
  });

  it('should default to createdAt ascending', async () => {
    const newest = await createProduct({ createdAt: '2024-02-01T00:00:00.000Z' });
    const oldest = await createProduct({ createdAt: '2024-01-01T00:00:00.000Z' });

    const response = await request(app).get('/products');

    expect(response.statusCode).toBe(200);
    expect(response.body.products.map((product: { id: string }) => product.id)).toEqual([
      oldest.id,
      newest.id,
    ]);
  });

  it('should return 400 for an unsupported sort field or direction', async () => {
    const badField = await request(app).get('/products').query({ sort: 'sku' });
    expect(badField.statusCode).toBe(400);
    expect(() => ValidationErrorResponseSchema.parse(badField.body)).not.toThrow();

    const badDirection = await request(app).get('/products').query({ order: 'sideways' });
    expect(badDirection.statusCode).toBe(400);
    expect(() => ValidationErrorResponseSchema.parse(badDirection.body)).not.toThrow();
  });

  it('should return 400 for an unknown query parameter', async () => {
    const response = await request(app).get('/products').query({ unknown: 'value' });

    expect(response.statusCode).toBe(400);
    expect(() => ValidationErrorResponseSchema.parse(response.body)).not.toThrow();
  });
});

describe('GET /products pagination', () => {
  it('should return pagination metadata with defaults', async () => {
    await createProduct();
    await createProduct();

    const response = await request(app).get('/products');

    expect(response.statusCode).toBe(200);
    expect(response.body.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 2,
      totalPages: 1,
    });
  });

  it('should paginate results and report total pages', async () => {
    const p1 = await createProduct({ name: 'A', createdAt: '2024-01-01T00:00:00.000Z' });
    const p2 = await createProduct({ name: 'B', createdAt: '2024-02-01T00:00:00.000Z' });
    const p3 = await createProduct({ name: 'C', createdAt: '2024-03-01T00:00:00.000Z' });

    const page1 = await request(app).get('/products').query({ page: 1, pageSize: 2 });
    expect(page1.statusCode).toBe(200);
    expect(page1.body.products.map((p: { id: string }) => p.id)).toEqual([p1.id, p2.id]);
    expect(page1.body.pagination).toEqual({ page: 1, pageSize: 2, total: 3, totalPages: 2 });

    const page2 = await request(app).get('/products').query({ page: 2, pageSize: 2 });
    expect(page2.statusCode).toBe(200);
    expect(page2.body.products.map((p: { id: string }) => p.id)).toEqual([p3.id]);
    expect(page2.body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  it('should return an empty page when offset is beyond total', async () => {
    await createProduct();

    const response = await request(app).get('/products').query({ page: 3, pageSize: 10 });

    expect(response.statusCode).toBe(200);
    expect(response.body.products).toEqual([]);
    expect(response.body.pagination).toEqual({
      page: 3,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    });
  });

  it('should apply pagination after filters', async () => {
    const category = await createCategory();
    await createProduct({ name: 'Match One', categoryId: category.id, createdAt: '2024-01-01T00:00:00.000Z' });
    const matchTwo = await createProduct({ name: 'Match Two', categoryId: category.id, createdAt: '2024-02-01T00:00:00.000Z' });
    await createProduct({ name: 'Match Three', categoryId: category.id, createdAt: '2024-03-01T00:00:00.000Z' });
    await createProduct({ name: 'Other', createdAt: '2024-01-01T00:00:00.000Z' });

    const response = await request(app)
      .get('/products')
      .query({ name: 'match', category: category.slug, sort: 'createdAt', order: 'asc', page: 2, pageSize: 1 });

    expect(response.statusCode).toBe(200);
    expect(response.body.products.map((p: { id: string }) => p.id)).toEqual([matchTwo.id]);
    expect(response.body.pagination).toEqual({ page: 2, pageSize: 1, total: 3, totalPages: 3 });
  });

  it('should return 400 for invalid pagination parameters', async () => {
    const zeroPage = await request(app).get('/products').query({ page: 0 });
    expect(zeroPage.statusCode).toBe(400);
    expect(() => ValidationErrorResponseSchema.parse(zeroPage.body)).not.toThrow();

    const negativePageSize = await request(app).get('/products').query({ pageSize: -1 });
    expect(negativePageSize.statusCode).toBe(400);

    const tooLarge = await request(app).get('/products').query({ pageSize: 101 });
    expect(tooLarge.statusCode).toBe(400);

    const notAnInt = await request(app).get('/products').query({ page: 'abc' });
    expect(notAnInt.statusCode).toBe(400);
  });
});

describe('GET /products/:id', () => {
  it('should return 200 with the product', async () => {
    const product = await createProduct();

    const response = await request(app).get(`/products/${product.id}`);

    expect(response.statusCode).toBe(200);
    expect(() => ProductResponseSchema.parse(response.body)).not.toThrow();
    expect(response.body.product.id).toBe(product.id);
  });

  it('should return 404 when the product does not exist', async () => {
    const response = await request(app).get(`/products/${randomUUID()}`);

    expect(response.statusCode).toBe(404);
    expect(() => ErrorSchema.parse(response.body)).not.toThrow();
  });

  it('should return 400 when the id is not a uuid', async () => {
    const response = await request(app).get('/products/not-a-uuid');

    expect(response.statusCode).toBe(400);
  });
});

describe('POST /products', () => {
  it('should return 401 without authentication', async () => {
    const response = await request(app).post('/products').send(validProductBody());

    expect(response.statusCode).toBe(401);
    expect(response.body.code).toBe('NO_TOKEN');
  });

  it('should return 403 for a non-admin user', async () => {
    const user = await createUser();

    const response = await request(app)
      .post('/products')
      .set('Authorization', await authHeader(user))
      .send(validProductBody());

    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe('FORBIDDEN');
  });

  it('should return 400 when the body is invalid', async () => {
    const admin = await createAdmin();

    const response = await request(app)
      .post('/products')
      .set('Authorization', await authHeader(admin))
      .send({ name: 'Missing everything else' });

    expect(response.statusCode).toBe(400);
    expect(() => ValidationErrorResponseSchema.parse(response.body)).not.toThrow();
  });

  it('should return 201 and create the product for an admin', async () => {
    const admin = await createAdmin();
    const category = await createCategory();
    const body = { ...validProductBody(), categoryId: category.id };

    const response = await request(app)
      .post('/products')
      .set('Authorization', await authHeader(admin))
      .send(body);

    expect(response.statusCode).toBe(201);
    expect(() => ProductResponseSchema.parse(response.body)).not.toThrow();
    expect(response.body.product.name).toBe(body.name);
    expect(response.body.product.priceCents).toBe(4999);
    expect(response.body.product.stock).toBe(7);
    expect(response.body.product.categoryId).toBe(category.id);

    const [row] = await db
      .select()
      .from(products)
      .where(eq(products.id, response.body.product.id))
      .limit(1);
    expect(row).toBeDefined();
    expect(row.priceCents).toBe(4999);
  });

  it('should default the stock to 0 when omitted', async () => {
    const admin = await createAdmin();
    const { stock, ...body } = validProductBody();

    const response = await request(app)
      .post('/products')
      .set('Authorization', await authHeader(admin))
      .send(body);

    expect(response.statusCode).toBe(201);
    expect(response.body.product.stock).toBe(0);
  });

  it('should reject a directly supplied priceCents field', async () => {
    const admin = await createAdmin();
    const { price, ...body } = validProductBody();

    const response = await request(app)
      .post('/products')
      .set('Authorization', await authHeader(admin))
      .send({ ...body, priceCents: 1000 });

    expect(response.statusCode).toBe(400);
  });
});

describe('DELETE /products/:id', () => {
  it('should return 401 without authentication', async () => {
    const product = await createProduct();

    const response = await request(app).delete(`/products/${product.id}`);

    expect(response.statusCode).toBe(401);
  });

  it('should return 403 for a non-admin user', async () => {
    const user = await createUser();
    const product = await createProduct();

    const response = await request(app)
      .delete(`/products/${product.id}`)
      .set('Authorization', await authHeader(user));

    expect(response.statusCode).toBe(403);
  });

  it('should return 400 when the id is not a uuid', async () => {
    const admin = await createAdmin();

    const response = await request(app)
      .delete('/products/not-a-uuid')
      .set('Authorization', await authHeader(admin));

    expect(response.statusCode).toBe(400);
  });

  it('should return 404 when the product does not exist', async () => {
    const admin = await createAdmin();

    const response = await request(app)
      .delete(`/products/${randomUUID()}`)
      .set('Authorization', await authHeader(admin));

    expect(response.statusCode).toBe(404);
  });

  it('should delete the product and cascade its images', async () => {
    const admin = await createAdmin();
    const product = await createProduct();
    const image = await createProductImage(product.id);

    const response = await request(app)
      .delete(`/products/${product.id}`)
      .set('Authorization', await authHeader(admin));

    expect(response.statusCode).toBe(204);

    const [productRow] = await db
      .select()
      .from(products)
      .where(eq(products.id, product.id))
      .limit(1);
    expect(productRow).toBeUndefined();

    const imageResponse = await request(app)
      .delete(`/products/${product.id}/images/${image.id}`)
      .set('Authorization', await authHeader(admin));
    expect(imageResponse.statusCode).toBe(404);
  });

  it('should return 409 when an order item references the product', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const product = await createProduct();
    const order = await createOrder(user.id);
    await createOrderItem(order.id, product.id);

    const response = await request(app)
      .delete(`/products/${product.id}`)
      .set('Authorization', await authHeader(admin));

    expect(response.statusCode).toBe(409);
    expect(() => ErrorSchema.parse(response.body)).not.toThrow();
  });
});
