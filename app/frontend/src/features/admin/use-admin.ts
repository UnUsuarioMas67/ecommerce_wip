import type {
  CreateCategoryInput,
  CreateProductInput,
  ProductImage,
  UpdateCategoryInput,
  UpdateProductInput,
} from '@ecommerce/schemas';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  deleteProductImage,
  fetchProductImages,
  setPrimaryProductImage,
  updateCategory,
  updateProduct,
  uploadProductImages,
  type UploadProductImagesInput,
} from './api';

export const adminKeys = {
  productImages: (productId: string) => ['admin', 'product-images', productId] as const,
};

/** Invalidate every cached catalog view that depends on products or categories. */
function useInvalidateCatalog() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'product-images'] }),
    ]);
}

export function useProductImages(productId: string | null, enabled = true) {
  return useQuery({
    queryKey: adminKeys.productImages(productId ?? ''),
    queryFn: ({ signal }) => fetchProductImages(productId!, signal),
    enabled: enabled && productId !== null,
  });
}

export function useCreateProduct() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: (input: CreateProductInput) => createProduct(input),
    onSuccess: invalidate,
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: ({ productId, input }: { productId: string; input: UpdateProductInput }) =>
      updateProduct(productId, input),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: (productId: string) => deleteProduct(productId),
    onSuccess: invalidate,
  });
}

export function useUploadProductImages() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: (input: UploadProductImagesInput) => uploadProductImages(input),
    onSuccess: invalidate,
  });
}

export function useSetPrimaryProductImage() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      setPrimaryProductImage(productId, imageId),
    onSuccess: (image) => {
      queryClient.setQueryData<ProductImage[]>(
        adminKeys.productImages(image.productId),
        (previous) =>
          previous?.map((candidate) => ({
            ...candidate,
            isPrimary: candidate.id === image.id,
          })),
      );
      void invalidate();
    },
  });
}

export function useDeleteProductImage() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      deleteProductImage(productId, imageId),
    onSuccess: invalidate,
  });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: (input: CreateCategoryInput) => createCategory(input),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: ({ categoryId, input }: { categoryId: string; input: UpdateCategoryInput }) =>
      updateCategory(categoryId, input),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCatalog();

  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(categoryId),
    onSuccess: invalidate,
  });
}
