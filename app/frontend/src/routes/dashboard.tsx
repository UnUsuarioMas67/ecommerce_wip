import { createFileRoute, redirect } from '@tanstack/react-router';

import { AdminLayout } from '@/pages/dashboard/AdminLayout';
import { useSessionStore } from '@/stores/session';

// The whole dashboard subtree is admin-only. Child routes inherit this guard,
// so a direct navigation to /dashboard/products cannot bypass it.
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
  component: AdminLayout,
});
