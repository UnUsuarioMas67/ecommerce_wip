import { useQuery } from '@tanstack/react-query';

import { fetchCategories, fetchProducts } from './api';

const shopKeys = {
  products: ['shop', 'products'] as const,
  categories: ['shop', 'categories'] as const,
};

export function useProducts() {
  return useQuery({
    queryKey: shopKeys.products,
    queryFn: ({ signal }) => fetchProducts(signal),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: shopKeys.categories,
    queryFn: ({ signal }) => fetchCategories(signal),
  });
}
