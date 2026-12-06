import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { useSessionStore } from '@/stores/session';

// Checkout, payment success and cancellation all require a signed-in session:
// orders are owned by the account and the success page reads the order back.
export const Route = createFileRoute('/checkout')({
  beforeLoad: () => {
    if (useSessionStore.getState().session === null) {
      throw redirect({ to: '/login' });
    }
  },
  component: CheckoutLayout,
});

function CheckoutLayout() {
  return <Outlet />;
}
