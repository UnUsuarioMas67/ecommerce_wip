import { createFileRoute } from '@tanstack/react-router';

import { categoriesQueryOptions, productQueryOptions } from '@/features/shop/use-shop';
import { queryClient } from '@/lib/query-client';
import { ProductDetailsPage } from '@/pages/shop/ProductDetailsPage';

export const Route = createFileRoute('/products/$productId')({
  // Wait for the product before rendering the details page. Failures stay in
  // the cache so the page can show its own not-found / retry UI.
  loader: async ({ params: { productId } }) => {
    await Promise.allSettled([
      // `staleTime: 'static'` returns cached data when present and only fetches
      // on a miss, matching the old `ensureQueryData` behaviour.
      queryClient.query({ ...productQueryOptions(productId), staleTime: 'static' }),
      queryClient.query({ ...categoriesQueryOptions(), staleTime: 'static' }),
    ]);
  },
  component: ProductDetailsRoute,
});

function ProductDetailsRoute() {
  const { productId } = Route.useParams();

  // Keying by id resets the quantity and gallery selection when navigating
  // between products without leaving the route.
  return <ProductDetailsPage key={productId} productId={productId} />;
}
