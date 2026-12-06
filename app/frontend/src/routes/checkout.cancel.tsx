import { createFileRoute } from '@tanstack/react-router';

import { CheckoutCancelPage } from '@/pages/shop/CheckoutCancelPage';

export const Route = createFileRoute('/checkout/cancel')({
  // Stripe appends ?orderId=<id> to STRIPE_CANCEL_URL.
  validateSearch: (search: Record<string, unknown>) => ({
    orderId:
      typeof search.orderId === 'string' && search.orderId.length > 0
        ? search.orderId
        : undefined,
  }),
  component: CheckoutCancelRoute,
});

function CheckoutCancelRoute() {
  const { orderId } = Route.useSearch();
  return <CheckoutCancelPage orderId={orderId} />;
}
