import { AlertCircle } from 'lucide-react';

import { ProductCard } from '@/components/store/ProductCard';
import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { groupProductsByCategory } from '@/features/shop/catalog';
import { useCategories, useProducts } from '@/features/shop/use-shop';

export function ShopPage() {
  const productsQuery = useProducts();
  const categoriesQuery = useCategories();

  // The route loader primes both queries before this page renders, so data is
  // already available here; only failures still need handling.
  const error = productsQuery.error ?? categoriesQuery.error;
  const hasError = error !== null && error !== undefined;
  const sections = hasError
    ? []
    : groupProductsByCategory(productsQuery.data ?? [], categoriesQuery.data ?? []);

  function retry() {
    void productsQuery.refetch();
    void categoriesQuery.refetch();
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
        <section className="space-y-3">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Shop</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Computer accessories for every setup
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Browse our catalog by category — from peripherals for work to upgrades for your next
            gaming build.
          </p>
        </section>

        {hasError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not load the catalog</AlertTitle>
            <AlertDescription>
              <p>Please try again in a moment.</p>
            </AlertDescription>
            <AlertAction>
              <Button onClick={retry} size="sm" variant="outline">
                Retry
              </Button>
            </AlertAction>
          </Alert>
        )}

        {!hasError && sections.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No products yet</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              The catalog is empty. Check back soon.
            </CardContent>
          </Card>
        )}

        {sections.map((section) => (
          <section
            aria-labelledby={`heading-${section.id}`}
            className="space-y-4"
            key={section.id}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
              <h2
                className="font-heading text-2xl font-semibold tracking-tight"
                id={`heading-${section.id}`}
              >
                {section.name}
              </h2>
              <span className="text-sm text-muted-foreground">
                {section.products.length} {section.products.length === 1 ? 'product' : 'products'}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {section.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
