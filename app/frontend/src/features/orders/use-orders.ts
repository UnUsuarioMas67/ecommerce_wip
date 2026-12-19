import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addCartItem, createCart, fetchActiveCart, type ActiveCartResponse } from '@/features/cart/api';
import { cartKeys } from '@/features/cart/use-cart';

import { fetchMyOrder, fetchMyOrders } from './api';

export const orderKeys = {
  mine: ['orders', 'mine'] as const,
  detail: (orderId: string) => ['orders', 'mine', orderId] as const,
};

export function useMyOrders() {
  return useQuery({
    queryKey: orderKeys.mine,
    queryFn: ({ signal }) => fetchMyOrders(signal),
  });
}

export function useMyOrder(orderId: string | null) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ''),
    queryFn: ({ signal }) => fetchMyOrder(orderId!, signal),
    enabled: orderId !== null,
  });
}

export type RepeatOrderResult = {
  added: number;
  failed: string[];
};

/**
 * Adds every item from a previous order to the user's active cart.
 * Items whose products no longer exist are skipped and reported.
 */
export function useRepeatOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string): Promise<RepeatOrderResult> => {
      const { items } = await fetchMyOrder(orderId);

      const cached = queryClient.getQueryData<ActiveCartResponse>(cartKeys.active);
      const active = cached ?? (await fetchActiveCart());
      let cartId = active.cart?.id;
      if (cartId === undefined) {
        const cart = await createCart();
        cartId = cart.id;
        queryClient.setQueryData<ActiveCartResponse>(cartKeys.active, { cart, items: [] });
      }

      let added = 0;
      const failed: string[] = [];
      for (const item of items) {
        try {
          await addCartItem(cartId, { productId: item.productId, quantity: item.quantity });
          added += 1;
        } catch {
          failed.push(item.name);
        }
      }

      return { added, failed };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.active });
    },
  });
}
