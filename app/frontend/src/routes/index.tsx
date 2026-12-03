import { createFileRoute } from '@tanstack/react-router';

import { categoriesQueryOptions, productsQueryOptions } from '@/features/shop/use-shop';
import { queryClient } from '@/lib/query-client';
import { ShopPage } from '@/pages/shop/ShopPage';

// Public storefront: no session guard, so anyone can browse the catalog.
// Prime the query cache before rendering so the page only renders once the
// catalog is ready. Failures are left in the cache for the page's error UI.
export const Route = createFileRoute('/')({
  loader: async () => {
    await Promise.allSettled([
      // `staleTime: 'static'` returns cached data when present and only fetches
      // on a miss, matching the old `ensureQueryData` behaviour.
      queryClient.query({ ...productsQueryOptions(), staleTime: 'static' }),
      queryClient.query({ ...categoriesQueryOptions(), staleTime: 'static' }),
    ]);
  },
  component: ShopPage,
});
