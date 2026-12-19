import { createFileRoute, redirect } from '@tanstack/react-router';

import { OrdersPage } from '@/pages/account/OrdersPage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/account/orders')({
  beforeLoad: () => {
    const session = useSessionStore.getState().session;
    if (session?.user.role === 'admin') {
      throw redirect({ to: '/account' });
    }
  },
  component: OrdersPage,
});
