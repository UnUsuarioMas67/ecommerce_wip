import type {
  Category,
  CreateCategoryInput,
  CreateProductInput,
  OrderListItem,
  OrderStatus,
  Product,
  ProductImage,
  SalesStats,
  UpdateCategoryInput,
  UpdateProductInput,
} from '@ecommerce/schemas';

import { api } from '@/lib/api';

export async function fetchProductImages(
  productId: string,
  signal?: AbortSignal,
): Promise<ProductImage[]> {
  const { data } = await api.get<{ images: ProductImage[] }>(
    `/products/${productId}/images`,
    { signal },
  );
  return data.images;
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const { data } = await api.post<{ product: Product }>('/products', input);
  return data.product;
}

export async function updateProduct(
  productId: string,
  input: UpdateProductInput,
): Promise<Product> {
  const { data } = await api.patch<{ product: Product }>(`/products/${productId}`, input);
  return data.product;
}

export async function deleteProduct(productId: string): Promise<void> {
  await api.delete(`/products/${productId}`);
}

export type UploadProductImagesInput = {
  productId: string;
  files: File[];
  primaryIndex?: number;
};

export async function uploadProductImages({
  productId,
  files,
  primaryIndex,
}: UploadProductImagesInput): Promise<ProductImage[]> {
  const body = new FormData();
  for (const file of files) {
    body.append('images', file);
  }
  if (primaryIndex !== undefined) {
    body.append('primaryIndex', String(primaryIndex));
  }

  const { data } = await api.post<{ images: ProductImage[] }>(
    `/products/${productId}/images`,
    body,
  );
  return data.images;
}

export async function setPrimaryProductImage(
  productId: string,
  imageId: string,
): Promise<ProductImage> {
  const { data } = await api.patch<{ image: ProductImage }>(
    `/products/${productId}/images/${imageId}`,
    { isPrimary: true },
  );
  return data.image;
}

export async function deleteProductImage(
  productId: string,
  imageId: string,
): Promise<void> {
  await api.delete(`/products/${productId}/images/${imageId}`);
}

export async function createCategory(input: CreateCategoryInput): Promise<Category> {
  const { data } = await api.post<{ category: Category }>('/categories', input);
  return data.category;
}

export async function updateCategory(
  categoryId: string,
  input: UpdateCategoryInput,
): Promise<Category> {
  const { data } = await api.patch<{ category: Category }>(
    `/categories/${categoryId}`,
    input,
  );
  return data.category;
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await api.delete(`/categories/${categoryId}`);
}

export type ListOrdersParams = {
  status?: OrderStatus;
  page?: number;
  pageSize?: number;
};

export async function fetchOrders(
  params: ListOrdersParams = {},
  signal?: AbortSignal,
): Promise<OrderListItem[]> {
  const { data } = await api.get<{ orders: OrderListItem[] }>('/orders', {
    params: {
      status: params.status,
      page: params.page,
      pageSize: params.pageSize,
    },
    signal,
  });
  return data.orders;
}

export async function fetchSalesStats(signal?: AbortSignal): Promise<SalesStats> {
  const { data } = await api.get<{ stats: SalesStats }>('/orders/stats', { signal });
  return data.stats;
}
