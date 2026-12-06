import { createFileRoute } from '@tanstack/react-router';

import { CheckoutSuccessPage } from '@/pages/shop/CheckoutSuccessPage';

export const Route = createFileRoute('/checkout/success')({
  // Stripe appends ?orderId=<id> to STRIPE_SUCCESS_URL.
  validateSearch: (search: Record<string, unknown>) => ({
    orderId:
      typeof search.orderId === 'string' && search.orderId.length > 0
        ? search.orderId
        : undefined,
  }),
  component: CheckoutSuccessRoute,
});

function CheckoutSuccessRoute() {
  const { orderId } = Route.useSearch();
  return <CheckoutSuccessPage orderId={orderId} />;
}
