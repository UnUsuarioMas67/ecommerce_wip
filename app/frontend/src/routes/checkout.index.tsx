import { createFileRoute } from '@tanstack/react-router';

import { CheckoutPage } from '@/pages/shop/CheckoutPage';

export const Route = createFileRoute('/checkout/')({
  component: CheckoutPage,
});
