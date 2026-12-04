import type { Cart, CartItem, Product } from '@ecommerce/schemas';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { useSession } from '@/features/auth/use-auth';
import { useProducts } from '@/features/shop/use-shop';

import {
  addCartItem,
  createCart,
  fetchActiveCart,
  removeCartItem,
  updateCartItem,
  type ActiveCartResponse,
} from './api';

export const cartKeys = {
  active: ['cart', 'active'] as const,
};

/** The signed-in user's active cart. Guests have no server-side cart. */
export function useActiveCart() {
  const session = useSession();

  return useQuery({
    queryKey: cartKeys.active,
    queryFn: ({ signal }) => fetchActiveCart(signal),
    enabled: session !== null,
    // The cart is shared with other tabs/devices, so always revalidate it.
    staleTime: 0,
    retry: false,
  });
}

export type CartLine = {
  item: CartItem;
  product: Product | undefined;
};

/**
 * Joins cart items with the public catalog so the sidebar can render names and
 * images. Deleted products cascade out of carts, so a missing product here only
 * means the catalog is still loading or failed to load.
 */
export function useCartDetails() {
  const cartQuery = useActiveCart();
  const productsQuery = useProducts();

  const items = cartQuery.data?.items ?? [];
  const productsById = new Map(
    (productsQuery.data ?? []).map((product) => [product.id, product]),
  );
  const lines: CartLine[] = items.map((item) => ({
    item,
    product: productsById.get(item.productId),
  }));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0,
  );

  return { cartQuery, productsQuery, lines, itemCount, subtotalCents };
}

async function resolveActiveCart(queryClient: QueryClient): Promise<Cart> {
  const cached = queryClient.getQueryData<ActiveCartResponse>(cartKeys.active);
  const active = cached ?? (await fetchActiveCart());

  if (active.cart !== null) {
    return active.cart;
  }

  const cart = await createCart();
  queryClient.setQueryData<ActiveCartResponse>(cartKeys.active, { cart, items: [] });
  return cart;
}

export type AddToCartInput = {
  productId: string;
  quantity: number;
};

/** Adds to the active cart, creating one on the first add of a session. */
export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, quantity }: AddToCartInput) => {
      const cart = await resolveActiveCart(queryClient);
      return addCartItem(cart.id, { productId, quantity });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cartKeys.active }),
  });
}

export type UpdateCartItemInput = {
  cartId: string;
  itemId: string;
  quantity: number;
};

export function optimisticallySetCartItemQuantity(
  queryClient: QueryClient,
  itemId: string,
  quantity: number,
): void {
  queryClient.setQueryData<ActiveCartResponse>(cartKeys.active, (previous) => {
    if (previous === undefined) {
      return previous;
    }

    return {
      ...previous,
      items: previous.items.map((item) =>
        item.id === itemId ? { ...item, quantity } : item,
      ),
    };
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cartId, itemId, quantity }: UpdateCartItemInput) =>
      updateCartItem(cartId, itemId, quantity),
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.active });
      const previous = queryClient.getQueryData<ActiveCartResponse>(cartKeys.active);
      optimisticallySetCartItemQuantity(queryClient, itemId, quantity);
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(cartKeys.active, context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.active }),
  });
}

export type RemoveCartItemInput = {
  cartId: string;
  itemId: string;
};

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cartId, itemId }: RemoveCartItemInput) =>
      removeCartItem(cartId, itemId),
    onMutate: async ({ itemId }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.active });
      const previous = queryClient.getQueryData<ActiveCartResponse>(cartKeys.active);

      if (previous !== undefined) {
        queryClient.setQueryData<ActiveCartResponse>(cartKeys.active, {
          ...previous,
          items: previous.items.filter((item) => item.id !== itemId),
        });
      }

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(cartKeys.active, context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.active }),
  });
}
