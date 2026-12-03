import { ShoppingCart } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/auth/use-auth';
import { useCartUiStore } from '@/stores/cart';

import { useActiveCart } from '../use-cart';

/** Opens the cart sidebar and shows how many units the cart holds. */
export function CartButton() {
  const openCart = useCartUiStore((state) => state.openCart);
  const session = useSession();
  const { data } = useActiveCart();
  const count =
    session === null ? 0 : (data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0);

  return (
    <Button
      aria-label={
        count === 0 ? 'Open cart' : `Open cart, ${count} ${count === 1 ? 'item' : 'items'}`
      }
      className="relative"
      onClick={openCart}
      size="icon"
      variant="ghost"
    >
      <ShoppingCart />
      {count > 0 && (
        <Badge
          aria-hidden="true"
          className="absolute -top-1 -right-1 min-w-5 justify-center rounded-full px-1 text-[10px] tabular-nums"
        >
          {count > 99 ? '99+' : count}
        </Badge>
      )}
    </Button>
  );
}
