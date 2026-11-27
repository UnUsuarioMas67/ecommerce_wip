import { createFileRoute, redirect } from '@tanstack/react-router';

import { LoginPage } from '@/pages/LoginPage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/login')({
  beforeLoad: () => {
    if (useSessionStore.getState().session !== null) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginPage,
});
