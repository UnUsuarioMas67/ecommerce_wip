import { createFileRoute } from '@tanstack/react-router';

import { ProductDetailsPage } from '@/pages/shop/ProductDetailsPage';

export const Route = createFileRoute('/products/$productId')({
  component: ProductDetailsRoute,
});

function ProductDetailsRoute() {
  const { productId } = Route.useParams();

  // Keying by id resets the quantity and gallery selection when navigating
  // between products without leaving the route.
  return <ProductDetailsPage key={productId} productId={productId} />;
}
