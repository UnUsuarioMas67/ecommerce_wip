import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';

import {
  fetchCategories,
  fetchProduct,
  fetchProducts,
  searchProducts,
  type SearchProductsParams,
} from './api';

const shopKeys = {
  products: ['shop', 'products'] as const,
  search: (params: SearchProductsParams) => ['shop', 'search', params] as const,
  product: (productId: string) => ['shop', 'product', productId] as const,
  categories: ['shop', 'categories'] as const,
};

export function productsQueryOptions() {
  return queryOptions({
    queryKey: shopKeys.products,
    queryFn: ({ signal }) => fetchProducts(signal),
  });
}

export function searchProductsQueryOptions(params: SearchProductsParams) {
  return queryOptions({
    queryKey: shopKeys.search(params),
    queryFn: ({ signal }) => searchProducts(params, signal),
    // Keep the previous page of results visible while the next sort/filter
    // combination loads, so the grid does not flash empty.
    placeholderData: keepPreviousData,
  });
}

export function productQueryOptions(productId: string) {
  return queryOptions({
    queryKey: shopKeys.product(productId),
    queryFn: ({ signal }) => fetchProduct(productId, signal),
  });
}

export function categoriesQueryOptions() {
  return queryOptions({
    queryKey: shopKeys.categories,
    queryFn: ({ signal }) => fetchCategories(signal),
  });
}

export function useProducts() {
  return useQuery(productsQueryOptions());
}

export function useSearchProducts(params: SearchProductsParams) {
  return useQuery(searchProductsQueryOptions(params));
}

export function useProduct(productId: string) {
  return useQuery({
    ...productQueryOptions(productId),
    enabled: productId.length > 0,
  });
}

export function useCategories() {
  return useQuery(categoriesQueryOptions());
}
