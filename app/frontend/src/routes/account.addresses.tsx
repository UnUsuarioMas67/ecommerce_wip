import { createFileRoute, redirect } from '@tanstack/react-router';

import { AddressesPage } from '@/pages/account/AddressesPage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/account/addresses')({
  beforeLoad: () => {
    const session = useSessionStore.getState().session;
    if (session?.user.role === 'admin') {
      throw redirect({ to: '/account' });
    }
  },
  component: AddressesPage,
});
