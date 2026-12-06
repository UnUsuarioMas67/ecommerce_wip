import type {
  CheckoutSession,
  CreateOrderInput,
  Order,
  OrderItem,
} from '@ecommerce/schemas';

import { api } from '@/lib/api';

export type OrderWithItems = {
  order: Order;
  items: OrderItem[];
};

export async function createOrder(input: CreateOrderInput): Promise<OrderWithItems> {
  const { data } = await api.post<OrderWithItems>('/orders', input);
  return data;
}

export async function createCheckoutSession(orderId: string): Promise<CheckoutSession> {
  const { data } = await api.post<CheckoutSession>('/payments/checkout-sessions', { orderId });
  return data;
}

export async function fetchOrder(
  orderId: string,
  signal?: AbortSignal,
): Promise<OrderWithItems> {
  const { data } = await api.get<OrderWithItems>(`/orders/${orderId}`, { signal });
  return data;
}
