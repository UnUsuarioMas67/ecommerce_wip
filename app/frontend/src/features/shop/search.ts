import type { ProductSortField, SortDirection } from '@ecommerce/schemas';

/** URL search shape for the `/search` page. */
export type ProductSearch = {
  q?: string;
  category?: string;
  sort: ProductSortField;
  order: SortDirection;
};

export const DEFAULT_SORT: ProductSortField = 'createdAt';
export const DEFAULT_ORDER: SortDirection = 'desc';

const SORT_FIELDS = ['name', 'price', 'createdAt'] as const;
const SORT_DIRECTIONS = ['asc', 'desc'] as const;

export const PRODUCT_SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'name:asc', label: 'Name: A to Z' },
  { value: 'name:desc', label: 'Name: Z to A' },
  { value: 'price:asc', label: 'Price: low to high' },
  { value: 'price:desc', label: 'Price: high to low' },
] as const;

function isSortField(value: unknown): value is ProductSortField {
  return SORT_FIELDS.some((field) => field === value);
}

function isSortDirection(value: unknown): value is SortDirection {
  return SORT_DIRECTIONS.some((direction) => direction === value);
}

function cleanString(value: unknown, maxLength: number): string | undefined {
  // TanStack Router's default search parser JSON-parses values, so a query
  // like `q=123` arrives as a number instead of a string.
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    return undefined;
  }

  const trimmed = String(value).trim().slice(0, maxLength);
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Normalizes the loose URL query into the typed search state. Invalid or
 * missing values fall back to the defaults the API uses for the catalog.
 */
export function parseSearchParams(search: Record<string, unknown>): ProductSearch {
  const sort = isSortField(search.sort) ? search.sort : DEFAULT_SORT;
  const order = isSortDirection(search.order)
    ? search.order
    : sort === 'createdAt'
      ? DEFAULT_ORDER
      : 'asc';

  return {
    q: cleanString(search.q, 100),
    category: cleanString(search.category, 120),
    sort,
    order,
  };
}

export function sortOptionValue(sort: ProductSortField, order: SortDirection): string {
  return `${sort}:${order}`;
}

export function parseSortOption(value: string): {
  sort: ProductSortField;
  order: SortDirection;
} {
  const [sort, order] = value.split(':');

  return {
    sort: isSortField(sort) ? sort : DEFAULT_SORT,
    order: isSortDirection(order) ? order : DEFAULT_ORDER,
  };
}
