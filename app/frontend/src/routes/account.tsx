import { createFileRoute, redirect } from '@tanstack/react-router';

import { AccountLayout } from '@/pages/account/AccountLayout';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/account')({
  beforeLoad: () => {
    if (useSessionStore.getState().session === null) {
      throw redirect({ to: '/login' });
    }
  },
  component: AccountLayout,
});
