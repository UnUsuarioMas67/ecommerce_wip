import type { Cart, CartItem, CreateCartItemInput } from '@ecommerce/schemas';

import { api } from '@/lib/api';

export type ActiveCartResponse = {
  cart: Cart | null;
  items: CartItem[];
};

export async function fetchActiveCart(signal?: AbortSignal): Promise<ActiveCartResponse> {
  const { data } = await api.get<ActiveCartResponse>('/carts/active', { signal });
  return data;
}

export async function createCart(): Promise<Cart> {
  // The endpoint validates a strict object, so send an explicit empty body.
  const { data } = await api.post<{ cart: Cart }>('/carts', {});
  return data.cart;
}

export async function addCartItem(
  cartId: string,
  input: CreateCartItemInput,
): Promise<CartItem> {
  const { data } = await api.post<{ item: CartItem }>(`/carts/${cartId}/items`, input);
  return data.item;
}

export async function updateCartItem(
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<CartItem> {
  const { data } = await api.patch<{ item: CartItem }>(`/carts/${cartId}/items/${itemId}`, {
    quantity,
  });
  return data.item;
}

export async function removeCartItem(cartId: string, itemId: string): Promise<void> {
  await api.delete(`/carts/${cartId}/items/${itemId}`);
}
