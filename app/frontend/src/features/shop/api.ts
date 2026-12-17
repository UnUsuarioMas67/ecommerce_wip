import type {
  Category,
  Product,
  ProductSortField,
  SortDirection,
} from '@ecommerce/schemas';

import { api } from '@/lib/api';

export type SearchProductsParams = {
  name?: string;
  category?: string;
  sort?: ProductSortField;
  order?: SortDirection;
};

// Both catalog endpoints are public. Skipping auth avoids attaching a stale
// token (and the 401 refresh flow) to a page that anyone can browse.
export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const { data } = await api.get<{ products: Product[] }>('/products', {
    params: { pageSize: 100 },
    signal,
    skipAuth: true,
  });
  return data.products;
}

export async function searchProducts(
  params: SearchProductsParams,
  signal?: AbortSignal,
): Promise<Product[]> {
  const { data } = await api.get<{ products: Product[] }>('/products', {
    params: {
      name: params.name,
      category: params.category,
      sort: params.sort,
      order: params.order,
      pageSize: 100,
    },
    signal,
    skipAuth: true,
  });
  return data.products;
}

export async function fetchProduct(
  productId: string,
  signal?: AbortSignal,
): Promise<Product> {
  const { data } = await api.get<{ product: Product }>(`/products/${productId}`, {
    signal,
    skipAuth: true,
  });
  return data.product;
}

export async function fetchCategories(signal?: AbortSignal): Promise<Category[]> {
  const { data } = await api.get<{ categories: Category[] }>('/categories', {
    params: { pageSize: 100 },
    signal,
    skipAuth: true,
  });
  return data.categories;
}
