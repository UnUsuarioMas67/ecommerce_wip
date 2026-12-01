import { createFileRoute, redirect } from '@tanstack/react-router';

import { HomePage } from '@/pages/dashboard/HomePage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    const session = useSessionStore.getState().session;
    if (session === null) {
      throw redirect({ to: '/login' });
    }
    if (session.user.role !== 'admin') {
      throw redirect({ to: '/' });
    }
  },
  component: HomePage,
});
