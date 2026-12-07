import type {
  CreateCategoryInput,
  CreateProductInput,
  Product,
  UpdateCategoryInput,
  UpdateProductInput,
} from '@ecommerce/schemas';
import { z } from 'zod';

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Form values stay as strings so partial typing (an empty price, "12.")
// does not turn into NaN. They are converted only on submit.
export const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  sku: z.string().trim().min(1, 'SKU is required').max(50),
  description: z.string().max(2000).optional(),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine((value) => PRICE_PATTERN.test(value), 'Use up to 2 decimal places')
    .refine((value) => Number(value) > 0, 'Price must be greater than zero'),
  stock: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Stock must be a whole number')
    .refine((value) => Number(value) <= 1_000_000, 'Stock is too large'),
  categoryId: z.string(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(120)
    .regex(SLUG_PATTERN, 'Use lowercase kebab-case, e.g. "home-office"'),
  parentId: z.string(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const NO_CATEGORY = 'none';

export function emptyProductForm(): ProductFormValues {
  return {
    name: '',
    sku: '',
    description: '',
    price: '',
    stock: '0',
    categoryId: NO_CATEGORY,
  };
}

export function productToFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    description: product.description ?? '',
    price: (product.priceCents / 100).toFixed(2),
    stock: String(product.stock),
    categoryId: product.categoryId ?? NO_CATEGORY,
  };
}

function categoryIdFromForm(value: string): string | null {
  return value === NO_CATEGORY || value === '' ? null : value;
}

export function toCreateProductInput(values: ProductFormValues): CreateProductInput {
  return {
    name: values.name.trim(),
    sku: values.sku.trim(),
    description: values.description?.trim() === '' ? undefined : values.description?.trim(),
    price: Number(values.price),
    stock: Number(values.stock),
    categoryId: categoryIdFromForm(values.categoryId),
  };
}

export function toUpdateProductInput(values: ProductFormValues): UpdateProductInput {
  return {
    name: values.name.trim(),
    sku: values.sku.trim(),
    description: values.description?.trim() === '' ? undefined : values.description?.trim(),
    priceCents: Math.round(Number(values.price) * 100),
    stock: Number(values.stock),
    categoryId: categoryIdFromForm(values.categoryId),
  };
}

export function emptyCategoryForm(): CategoryFormValues {
  return { name: '', slug: '', parentId: NO_CATEGORY };
}

export function categoryToFormValues(
  category: { name: string; slug: string; parentId: string | null },
): CategoryFormValues {
  return {
    name: category.name,
    slug: category.slug,
    parentId: category.parentId ?? NO_CATEGORY,
  };
}

export function toCreateCategoryInput(values: CategoryFormValues): CreateCategoryInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    parentId: categoryIdFromForm(values.parentId),
  };
}

export function toUpdateCategoryInput(values: CategoryFormValues): UpdateCategoryInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    parentId: categoryIdFromForm(values.parentId),
  };
}

/** Turns "Office & Desk Supplies" into "office-desk-supplies". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
