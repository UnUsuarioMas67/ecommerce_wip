import type { CreateOrderInput } from '@ecommerce/schemas';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createCheckoutSession,
  createOrder,
  fetchOrder,
  type OrderWithItems,
} from './api';

export const orderKeys = {
  detail: (orderId: string) => ['order', orderId] as const,
};

export type StartCheckoutInput = {
  cartId: string;
  addressId: string;
  /** Reuse an order created by a previous failed attempt instead of a new one. */
  existingOrderId?: string;
  /** Lets the caller remember the order id when only the Stripe call fails. */
  onOrderCreated?: (orderId: string) => void;
};

/**
 * Creates the order (when needed) and opens a Stripe Checkout session. The two
 * calls are chained here so a retry can reuse the already-created order rather
 * than checking out the cart twice.
 */
export function useStartCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      cartId,
      addressId,
      existingOrderId,
      onOrderCreated,
    }: StartCheckoutInput) => {
      let orderId = existingOrderId;

      if (orderId === undefined) {
        const input: CreateOrderInput = { cartId, shippingAddress: addressId };
        const created = await createOrder(input);
        orderId = created.order.id;
        queryClient.setQueryData<OrderWithItems>(orderKeys.detail(orderId), created);
        onOrderCreated?.(orderId);
      }

      return createCheckoutSession(orderId);
    },
  });
}

/** Re-opens Stripe Checkout for an order that is still pending payment. */
export function useResumeCheckout() {
  return useMutation({
    mutationFn: (orderId: string) => createCheckoutSession(orderId),
  });
}

/**
 * Reads an order and keeps polling while the Stripe webhook has not flipped it
 * to `paid` yet (bounded so an unconfigured webhook cannot poll forever).
 */
export function useOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ''),
    queryFn: ({ signal }) => fetchOrder(orderId ?? '', signal),
    enabled: orderId !== undefined && orderId.length > 0,
    refetchInterval: (query) => {
      const order = query.state.data?.order;
      if (order === undefined || order.status !== 'pending') {
        return false;
      }
      return query.state.dataUpdateCount < 20 ? 2500 : false;
    },
  });
}
