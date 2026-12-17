import { z } from 'zod';
import { CartIdSchema } from './carts.js';
import { ProductIdSchema } from './products.js';
import { UserIdSchema, UserSchema } from './users.js';
import { AddressIdSchema, AddressSnapshotSchema } from './addresses.js';
import { MoneyCentsSchema } from './money.js';

export const OrderIdSchema = z.uuid();
export type OrderId = z.infer<typeof OrderIdSchema>;

export const OrderItemIdSchema = z.uuid();
export type OrderItemId = z.infer<typeof OrderItemIdSchema>;

export const OrderStatusSchema = z.enum([
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const OrderSchema = z.strictObject({
  id: OrderIdSchema,
  userId: UserIdSchema,
  status: OrderStatusSchema,
  subtotalCents: MoneyCentsSchema,
  shippingAddress: AddressSnapshotSchema,
  paymentRef: z.string().min(1).max(100).optional(),
  stripeCheckoutSessionId: z.string().min(1).max(255).optional(),
  stripePaymentIntentId: z.string().min(1).max(255).optional(),
  paidAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
  lastUpdated: z.iso.datetime(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderItemSchema = z.strictObject({
  id: OrderItemIdSchema,
  orderId: OrderIdSchema,
  productId: ProductIdSchema,
  name: z.string().min(1).max(100),
  quantity: z.number().int().positive(),
  unitPriceCents: MoneyCentsSchema,
  createdAt: z.iso.datetime(),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const ShippingAddressInputSchema = z.union([AddressSnapshotSchema, AddressIdSchema]);
export type ShippingAddressInput = z.infer<typeof ShippingAddressInputSchema>;

export const CreateOrderSchema = z.strictObject({
  cartId: CartIdSchema,
  shippingAddress: ShippingAddressInputSchema,
});
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

export const UpdateOrderSchema = z
  .strictObject({
    status: OrderStatusSchema,
    paymentRef: z.string().min(1).max(100),
  })
  .partial()
  .refine((val) => Object.values(val).some((v) => v !== undefined), {
    message: 'At least one field must be provided',
  });
export type UpdateOrderInput = z.infer<typeof UpdateOrderSchema>;

export const OrderCustomerSchema = UserSchema.pick({
  firstName: true,
  lastName: true,
  email: true,
});
export type OrderCustomer = z.infer<typeof OrderCustomerSchema>;

export const OrderListItemSchema = OrderSchema.extend({
  customer: OrderCustomerSchema,
  itemCount: z.number().int().nonnegative(),
});
export type OrderListItem = z.infer<typeof OrderListItemSchema>;

export const ListOrdersQuerySchema = z.strictObject({
  status: OrderStatusSchema.optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});
export type ListOrdersQuery = z.infer<typeof ListOrdersQuerySchema>;

export const SalesByDaySchema = z.strictObject({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  revenueCents: MoneyCentsSchema,
  orderCount: z.number().int().nonnegative(),
});
export type SalesByDay = z.infer<typeof SalesByDaySchema>;

export const SalesStatsSchema = z.strictObject({
  totalOrders: z.number().int().nonnegative(),
  totalRevenueCents: MoneyCentsSchema,
  averageOrderValueCents: MoneyCentsSchema,
  ordersByStatus: z.strictObject({
    pending: z.number().int().nonnegative(),
    paid: z.number().int().nonnegative(),
    shipped: z.number().int().nonnegative(),
    delivered: z.number().int().nonnegative(),
    cancelled: z.number().int().nonnegative(),
  }),
  revenueByDay: z.array(SalesByDaySchema),
});
export type SalesStats = z.infer<typeof SalesStatsSchema>;