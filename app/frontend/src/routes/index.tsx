import { createFileRoute } from '@tanstack/react-router';

import { ShopPage } from '@/pages/shop/ShopPage';

// Public storefront: no session guard, so anyone can browse the catalog.
export const Route = createFileRoute('/')({
  component: ShopPage,
});
