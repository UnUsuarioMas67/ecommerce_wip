import { createFileRoute, redirect } from '@tanstack/react-router';

import { HomePage } from '@/pages/HomePage';
import { useSessionStore } from '@/stores/session';

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    if (useSessionStore.getState().session === null) {
      throw redirect({ to: '/login' });
    }
  },
  component: HomePage,
});
