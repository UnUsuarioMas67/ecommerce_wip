import type { Category, Product } from '@ecommerce/schemas';

export type ProductSection = {
  id: string;
  name: string;
  products: Product[];
};

/**
 * Groups catalog products into sections in category order. Products with no
 * category (or a category missing from the catalog response) go last, so a
 * dangling reference never hides a product from the shop.
 */
export function groupProductsByCategory(
  products: Product[],
  categories: Category[],
): ProductSection[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const byCategory = new Map<string, Product[]>();
  const uncategorized: Product[] = [];

  for (const product of products) {
    if (product.categoryId === null || !categoryNames.has(product.categoryId)) {
      uncategorized.push(product);
      continue;
    }

    const section = byCategory.get(product.categoryId) ?? [];
    section.push(product);
    byCategory.set(product.categoryId, section);
  }

  const sections: ProductSection[] = [];
  for (const category of categories) {
    const categoryProducts = byCategory.get(category.id);
    if (categoryProducts !== undefined) {
      sections.push({ id: category.id, name: category.name, products: categoryProducts });
    }
  }

  if (uncategorized.length > 0) {
    sections.push({ id: 'uncategorized', name: 'Other products', products: uncategorized });
  }

  return sections;
}

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** The API stores prices as integer cents. */
export function formatPrice(cents: number): string {
  return priceFormatter.format(cents / 100);
}
