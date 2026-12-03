import { QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, Outlet } from '@tanstack/react-router';

import { CartSidebar } from '@/features/cart/components/CartSidebar';
import { queryClient } from '@/lib/query-client';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <CartSidebar />
    </QueryClientProvider>
  );
}
