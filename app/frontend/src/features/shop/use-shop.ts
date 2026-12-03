import { useQuery } from '@tanstack/react-query';

import { fetchCategories, fetchProduct, fetchProducts } from './api';

const shopKeys = {
  products: ['shop', 'products'] as const,
  product: (productId: string) => ['shop', 'product', productId] as const,
  categories: ['shop', 'categories'] as const,
};

export function useProducts() {
  return useQuery({
    queryKey: shopKeys.products,
    queryFn: ({ signal }) => fetchProducts(signal),
  });
}

export function useProduct(productId: string) {
  return useQuery({
    queryKey: shopKeys.product(productId),
    queryFn: ({ signal }) => fetchProduct(productId, signal),
    enabled: productId.length > 0,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: shopKeys.categories,
    queryFn: ({ signal }) => fetchCategories(signal),
  });
}
