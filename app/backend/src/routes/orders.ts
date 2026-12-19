import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { and, count, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import {
  CreateOrderSchema,
  ListOrdersQuerySchema,
  OrderIdSchema,
  paginationMeta,
  type AddressSnapshot,
  type ListOrdersQuery,
  type Order,
  type OrderItem,
  type OrderListItem,
  type SalesStats,
} from '@ecommerce/schemas';
import { db } from '../db/index.js';
import { mapAddressToSnapshot, mapCartItem, mapOrder, mapOrderItem } from '../db/mappers.js';
import { addresses, cartItems, carts, orderItems, orders, products, users } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { ownsResource } from '../lib/ownership.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { nowIso } from '../lib/time.js';
import validate from 'express-zod-safe';

export const ordersRouter = Router();

const REVENUE_STATUSES = ['paid', 'shipped', 'delivered'] as const;

ordersRouter.get(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ query: ListOrdersQuerySchema }),
  async (req, res, next) => {
    try {
      const { status, page = 1, pageSize = 20 } = req.query as unknown as ListOrdersQuery;

      const filters = [];
      if (status !== undefined) {
        filters.push(eq(orders.status, status));
      }

      const where = and(...filters);
      const offset = (page - 1) * pageSize;

      const [totalRow] = await db
        .select({ total: count() })
        .from(orders)
        .where(where);

      const rows = await db
        .select({
          order: orders,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
          itemCount: count(orderItems.id),
        })
        .from(orders)
        .innerJoin(users, eq(users.id, orders.userId))
        .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
        .where(where)
        .groupBy(orders.id, users.id)
        .orderBy(desc(orders.createdAt), desc(orders.id))
        .limit(pageSize)
        .offset(offset);

      const list: OrderListItem[] = rows.map((row) => ({
        ...mapOrder(row.order),
        customer: {
          firstName: row.firstName,
          lastName: row.lastName,
          email: row.email,
        },
        itemCount: Number(row.itemCount),
      }));

      const total = Number(totalRow?.total ?? 0);
      res.json({ orders: list, pagination: paginationMeta(total, { page, pageSize }) });
    } catch (error) {
      next(error);
    }
  },
);

ordersRouter.get(
  '/stats',
  requireAuth,
  requireRole('admin'),
  async (_req, res, next) => {
    try {
      const [totals] = await db
        .select({
          totalOrders: count(orders.id),
          totalRevenueCents: sql<number>`coalesce(sum(case when ${orders.status} in ('paid', 'shipped', 'delivered') then ${orders.subtotalCents} else 0 end), 0)`,
          revenueOrderCount: sql<number>`coalesce(sum(case when ${orders.status} in ('paid', 'shipped', 'delivered') then 1 else 0 end), 0)`,
          pending: sql<number>`coalesce(sum(case when ${orders.status} = 'pending' then 1 else 0 end), 0)`,
          paid: sql<number>`coalesce(sum(case when ${orders.status} = 'paid' then 1 else 0 end), 0)`,
          shipped: sql<number>`coalesce(sum(case when ${orders.status} = 'shipped' then 1 else 0 end), 0)`,
          delivered: sql<number>`coalesce(sum(case when ${orders.status} = 'delivered' then 1 else 0 end), 0)`,
          cancelled: sql<number>`coalesce(sum(case when ${orders.status} = 'cancelled' then 1 else 0 end), 0)`,
        })
        .from(orders);

      const since = new Date();
      since.setUTCHours(0, 0, 0, 0);
      since.setUTCDate(since.getUTCDate() - 29);

      const dailyRows = await db
        .select({
          date: sql<string>`to_char(date_trunc('day', coalesce(${orders.paidAt}, ${orders.createdAt}) at time zone 'UTC'), 'YYYY-MM-DD')`,
          revenueCents: sql<number>`coalesce(sum(${orders.subtotalCents}), 0)`,
          orderCount: count(orders.id),
        })
        .from(orders)
        .where(
          and(
            inArray(orders.status, [...REVENUE_STATUSES]),
            gte(sql`coalesce(${orders.paidAt}, ${orders.createdAt})`, since),
          ),
        )
        .groupBy(sql`date_trunc('day', coalesce(${orders.paidAt}, ${orders.createdAt}) at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', coalesce(${orders.paidAt}, ${orders.createdAt}) at time zone 'UTC')`);

      const totalRevenueCents = Number(totals?.totalRevenueCents ?? 0);
      const revenueOrderCount = Number(totals?.revenueOrderCount ?? 0);

      const stats: SalesStats = {
        totalOrders: Number(totals?.totalOrders ?? 0),
        totalRevenueCents,
        averageOrderValueCents:
          revenueOrderCount > 0 ? Math.round(totalRevenueCents / revenueOrderCount) : 0,
        ordersByStatus: {
          pending: Number(totals?.pending ?? 0),
          paid: Number(totals?.paid ?? 0),
          shipped: Number(totals?.shipped ?? 0),
          delivered: Number(totals?.delivered ?? 0),
          cancelled: Number(totals?.cancelled ?? 0),
        },
        revenueByDay: dailyRows.map((row) => ({
          date: row.date,
          revenueCents: Number(row.revenueCents),
          orderCount: Number(row.orderCount),
        })),
      };

      res.json({ stats });
    } catch (error) {
      next(error);
    }
  },
);

ordersRouter.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const rows = await db
      .select({
        order: orders,
        itemCount: count(orderItems.id),
      })
      .from(orders)
      .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(eq(orders.userId, req.auth.userId))
      .groupBy(orders.id)
      .orderBy(desc(orders.createdAt), desc(orders.id));

    res.json({
      orders: rows.map((row) => ({
        ...mapOrder(row.order),
        itemCount: Number(row.itemCount),
      })),
    });
  } catch (error) {
    next(error);
  }
});

ordersRouter.get(
  '/:id',
  requireAuth,
  validate({ params: { id: OrderIdSchema } }),
  async (req, res, next) => {
    try {
      const [orderRow] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, req.params.id))
        .limit(1);
      const order = orderRow === undefined ? undefined : mapOrder(orderRow);
      if (!order || !ownsResource(req.auth, order.userId)) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      const itemRows = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id))
        .orderBy(orderItems.createdAt);
      res.json({ order, items: itemRows.map(mapOrderItem) });
    } catch (error) {
      next(error);
    }
  },
);

ordersRouter.post(
  '/',
  requireAuth,
  validate({ body: CreateOrderSchema }),
  async (req, res, next) => {
    try {
      const result = await db.transaction(async (tx) => {
        const [cart] = await tx
          .select()
          .from(carts)
          .where(eq(carts.id, req.body.cartId))
          .for('update')
          .limit(1);
        if (cart === undefined || !ownsResource(req.auth, cart.userId)) {
          throw new HttpError(404, 'Cart not found');
        }
        if (cart.status !== 'active') {
          throw new HttpError(409, 'Cart is already checked out');
        }

        const itemRows = await tx
          .select()
          .from(cartItems)
          .where(eq(cartItems.cartId, cart.id))
          .orderBy(cartItems.createdAt);
        if (itemRows.length === 0) {
          throw new HttpError(400, 'Cart is empty');
        }

        const productNames = new Map<string, string>();
        for (const item of itemRows) {
          const [product] = await tx
            .select({ name: products.name })
            .from(products)
            .where(eq(products.id, item.productId))
            .limit(1);
          if (product === undefined) {
            throw new HttpError(409, `Product ${item.productId} no longer exists`);
          }
          productNames.set(item.productId, product.name);
        }

        const cartItemsList = itemRows.map(mapCartItem);
        const orderId = randomUUID();
        const subtotalCents = cartItemsList.reduce(
          (sum, item) => sum + item.unitPriceCents * item.quantity,
          0,
        );

        let shippingAddress: AddressSnapshot;
        if (typeof req.body.shippingAddress === 'string') {
          const [addressRow] = await tx
            .select()
            .from(addresses)
            .where(eq(addresses.id, req.body.shippingAddress))
            .limit(1);
          if (addressRow === undefined || !ownsResource(req.auth, addressRow.userId)) {
            throw new HttpError(404, 'Address not found');
          }
          shippingAddress = mapAddressToSnapshot(addressRow);
        } else {
          shippingAddress = req.body.shippingAddress;
        }

        const now = nowIso();

        const order: Order = {
          id: orderId,
          userId: req.auth.userId,
          status: 'pending',
          subtotalCents,
          shippingAddress,
          createdAt: now,
          lastUpdated: now,
        };

        const items: OrderItem[] = cartItemsList.map((item) => ({
          id: randomUUID(),
          orderId,
          productId: item.productId,
          name: productNames.get(item.productId) ?? 'Unknown product',
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
          createdAt: now,
        }));

        const [orderRow] = await tx.insert(orders).values({
          id: order.id,
          userId: order.userId,
          status: order.status,
          subtotalCents: order.subtotalCents,
          shippingAddress: order.shippingAddress,
          paymentRef: null,
          createdAt: new Date(order.createdAt),
          lastUpdated: new Date(order.lastUpdated),
        }).returning();
        const inserted: typeof orderItems.$inferSelect[] = [];
        for (const item of items) {
          const [row] = await tx.insert(orderItems).values({
            id: item.id,
            orderId: item.orderId,
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
            createdAt: new Date(item.createdAt),
          }).returning();
          inserted.push(row);
        }
        await tx
          .update(carts)
          .set({ status: 'checkedOut', lastUpdated: new Date() })
          .where(eq(carts.id, cart.id));

        return { orderRow, inserted };
      });

      res.status(201).json({
        order: mapOrder(result.orderRow),
        items: result.inserted.map(mapOrderItem),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      next(error);
    }
  },
);