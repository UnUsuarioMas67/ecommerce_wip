import { createFileRoute, redirect } from '@tanstack/react-router';

import { RegisterPage } from '@/pages/RegisterPage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/register')({
  beforeLoad: () => {
    if (useSessionStore.getState().session !== null) {
      throw redirect({ to: '/' });
    }
  },
  component: RegisterPage,
});
