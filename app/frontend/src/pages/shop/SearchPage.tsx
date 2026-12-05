import { Link, useNavigate } from '@tanstack/react-router';
import { AlertCircle, LoaderCircle, PackageSearch } from 'lucide-react';

import { ProductCard } from '@/components/store/ProductCard';
import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  parseSortOption,
  PRODUCT_SORT_OPTIONS,
  sortOptionValue,
  type ProductSearch,
} from '@/features/shop/search';
import { useCategories, useSearchProducts } from '@/features/shop/use-shop';
import { cn } from '@/lib/utils';

export function SearchPage({ search }: { search: ProductSearch }) {
  const navigate = useNavigate();
  const productsQuery = useSearchProducts({
    name: search.q,
    category: search.category,
    sort: search.sort,
    order: search.order,
  });
  const categoriesQuery = useCategories();

  const activeCategory =
    search.category === undefined
      ? undefined
      : categoriesQuery.data?.find((category) => category.slug === search.category);
  const categoryLabel = activeCategory?.name ?? search.category;
  const products = productsQuery.data ?? [];
  const isInitialLoad = productsQuery.isPending;
  const isRefreshing = productsQuery.isFetching && !productsQuery.isPending;
  const hasFilters = search.q !== undefined || search.category !== undefined;
  const heading =
    search.q !== undefined
      ? `Results for “${search.q}”`
      : categoryLabel !== undefined
        ? categoryLabel
        : 'All products';

  function changeSort(value: string) {
    const { sort, order } = parseSortOption(value);

    void navigate({
      to: '/search',
      search: { ...search, sort, order },
      replace: true,
    });
  }

  function retry() {
    void productsQuery.refetch();
    void categoriesQuery.refetch();
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        <section className="flex flex-col gap-5 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase">
              Search
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {heading}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {categoryLabel !== undefined && (
                <Badge variant="secondary">{categoryLabel}</Badge>
              )}
              {productsQuery.isSuccess && (
                <span>
                  {products.length} {products.length === 1 ? 'product' : 'products'}
                  {hasFilters ? ' found' : ''}
                </span>
              )}
              {isRefreshing && (
                <span className="flex items-center gap-1.5 text-xs" role="status">
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                  Updating…
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Label className="shrink-0 text-muted-foreground" htmlFor="sort">
              Sort by
            </Label>
            <Select
              onValueChange={changeSort}
              value={sortOptionValue(search.sort, search.order)}
            >
              <SelectTrigger aria-label="Sort results" className="w-48" id="sort">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {PRODUCT_SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        {isInitialLoad ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Searching products…
          </div>
        ) : productsQuery.isError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not load search results</AlertTitle>
            <AlertDescription>{productsQuery.error.message}</AlertDescription>
            <AlertAction>
              <Button onClick={retry} size="sm" variant="outline">
                Retry
              </Button>
            </AlertAction>
          </Alert>
        ) : products.length === 0 ? (
          <Card>
            <CardHeader className="justify-items-center text-center">
              <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <PackageSearch className="size-6" aria-hidden="true" />
              </span>
              <CardTitle>No products found</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center text-sm text-muted-foreground">
              <p>Try a different search term or choose another category.</p>
              <Button asChild variant="outline">
                <Link to="/">Browse the full catalog</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div
            className={cn(
              'grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
              isRefreshing && 'opacity-60',
            )}
          >
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
