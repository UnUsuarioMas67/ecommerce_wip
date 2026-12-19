import type { Order, OrderItem } from '@ecommerce/schemas';

import { api } from '@/lib/api';

export type MyOrder = Order & { itemCount: number };

export async function fetchMyOrders(signal?: AbortSignal): Promise<MyOrder[]> {
  const { data } = await api.get<{ orders: MyOrder[] }>('/orders/mine', { signal });
  return data.orders;
}

export async function fetchMyOrder(
  orderId: string,
  signal?: AbortSignal,
): Promise<{ order: Order; items: OrderItem[] }> {
  const { data } = await api.get<{ order: Order; items: OrderItem[] }>(`/orders/${orderId}`, {
    signal,
  });
  return data;
}
