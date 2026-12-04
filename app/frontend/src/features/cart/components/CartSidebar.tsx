import { Link, useRouterState } from '@tanstack/react-router';
import {
  AlertCircle,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSession } from '@/features/auth/use-auth';
import { formatPrice } from '@/features/shop/catalog';
import { useCartUiStore } from '@/stores/cart';

import { useQueryClient } from '@tanstack/react-query';

import {
  optimisticallySetCartItemQuantity,
  useCartDetails,
  useRemoveCartItem,
  useUpdateCartItem,
  type CartLine,
} from '../use-cart';

// The cart belongs to the storefront; auth screens and the admin dashboard
// should not surface it.
const HIDDEN_PATHS = new Set(['/login', '/register', '/dashboard']);

function isHiddenPath(pathname: string): boolean {
  return HIDDEN_PATHS.has(pathname) || pathname.startsWith('/dashboard/');
}

/** Mounted once by the root layout and shown on every storefront page. */
export function CartSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const closeCart = useCartUiStore((state) => state.closeCart);
  const hidden = isHiddenPath(pathname);

  useEffect(() => {
    if (hidden) {
      closeCart();
    }
  }, [hidden, closeCart]);

  if (hidden) {
    return null;
  }

  return <CartSheet />;
}

function CartSheet() {
  const isOpen = useCartUiStore((state) => state.isOpen);
  const setCartOpen = useCartUiStore((state) => state.setCartOpen);
  const closeCart = useCartUiStore((state) => state.closeCart);
  const session = useSession();
  const { cartQuery, productsQuery, lines, itemCount, subtotalCents } = useCartDetails();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const cartId = cartQuery.data?.cart?.id;
  const removingItemId = removeItem.isPending ? removeItem.variables?.itemId : undefined;
  const mutationError = updateItem.error ?? removeItem.error;
  const hasItems = lines.length > 0;

  const description =
    session === null
      ? 'Sign in to keep your picks across visits.'
      : itemCount === 0
        ? 'Your cart is empty.'
        : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} ready to go.`;

  function changeQuantity(line: CartLine, quantity: number) {
    if (cartId === undefined) {
      return;
    }
    updateItem.mutate({ cartId, itemId: line.item.id, quantity });
  }

  function removeLine(line: CartLine) {
    if (cartId === undefined) {
      return;
    }
    removeItem.mutate({ cartId, itemId: line.item.id });
  }

  return (
    <Sheet onOpenChange={setCartOpen} open={isOpen}>
      <SheetContent className="gap-0 p-0 sm:max-w-md" side="right">
        <SheetHeader className="border-b pr-14">
          <SheetTitle>Your cart</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>

        {session === null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <p className="font-heading text-lg font-semibold">Sign in to start your cart</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Your cart is saved to your account, so it follows you across devices.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Button asChild onClick={closeCart}>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild onClick={closeCart} variant="outline">
                <Link to="/register">Create account</Link>
              </Button>
            </div>
          </div>
        ) : cartQuery.isPending ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading your cart…
          </div>
        ) : cartQuery.isError ? (
          <div className="p-6">
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Could not load your cart</AlertTitle>
              <AlertDescription>{cartQuery.error.message}</AlertDescription>
              <AlertAction>
                <Button onClick={() => void cartQuery.refetch()} size="sm" variant="outline">
                  Retry
                </Button>
              </AlertAction>
            </Alert>
          </div>
        ) : !hasItems ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <p className="font-heading text-lg font-semibold">Your cart is empty</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Browse the shop and add products you would like to buy.
            </p>
            <Button className="mt-2" onClick={closeCart} variant="outline">
              Continue shopping
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              {productsQuery.isPending && itemCount > 0 ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Loading products…
                </div>
              ) : (
                <ul className="divide-y">
                  {lines.map((line) => (
                    <CartLineItem
                      cartId={cartId}
                      isRemoving={removingItemId === line.item.id}
                      key={line.item.id}
                      line={line}
                      onCommitQuantity={(quantity) => changeQuantity(line, quantity)}
                      onNavigate={closeCart}
                      onRemove={() => removeLine(line)}
                    />
                  ))}
                </ul>
              )}
            </div>

            <SheetFooter className="border-t">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-heading text-lg font-semibold tabular-nums">
                  {formatPrice(subtotalCents)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Shipping and taxes are calculated at checkout.
              </p>
              {mutationError !== null && mutationError !== undefined && (
                <p className="text-xs text-destructive" role="alert">
                  {mutationError.message}
                </p>
              )}
              <Button className="w-full" disabled size="lg">
                Checkout
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Checkout becomes available once ordering ships.
              </p>
              <Button className="w-full" onClick={closeCart} variant="outline">
                Continue shopping
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

const QUANTITY_DEBOUNCE_MS = 400;

type CartLineItemProps = {
  cartId: string | undefined;
  line: CartLine;
  isRemoving: boolean;
  onCommitQuantity: (quantity: number) => void;
  onNavigate: () => void;
  onRemove: () => void;
};

function CartLineItem({
  cartId,
  line,
  isRemoving,
  onCommitQuantity,
  onNavigate,
  onRemove,
}: CartLineItemProps) {
  const queryClient = useQueryClient();
  const { item, product } = line;
  const [draftQuantity, setDraftQuantity] = useState(item.quantity);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCommitRef = useRef(false);

  useEffect(() => {
    if (pendingCommitRef.current) {
      if (item.quantity !== draftQuantity) {
        optimisticallySetCartItemQuantity(queryClient, item.id, draftQuantity);
      }
      return;
    }

    setDraftQuantity(item.quantity);
  }, [draftQuantity, item.id, item.quantity, queryClient]);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current !== null) {
        clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isRemoving || commitTimerRef.current === null) {
      return;
    }

    clearTimeout(commitTimerRef.current);
    commitTimerRef.current = null;
    pendingCommitRef.current = false;
  }, [isRemoving]);

  function changeQuantity(nextQuantity: number) {
    if (cartId === undefined || isRemoving) {
      return;
    }

    setDraftQuantity(nextQuantity);
    optimisticallySetCartItemQuantity(queryClient, item.id, nextQuantity);
    pendingCommitRef.current = true;

    if (commitTimerRef.current !== null) {
      clearTimeout(commitTimerRef.current);
    }

    commitTimerRef.current = setTimeout(() => {
      commitTimerRef.current = null;
      pendingCommitRef.current = false;
      onCommitQuantity(nextQuantity);
    }, QUANTITY_DEBOUNCE_MS);
  }

  const thumbnailUrl = product?.images?.thumbnailUrl;
  const maxQuantity = product?.stock;
  const atLimit = maxQuantity !== undefined && draftQuantity >= maxQuantity;
  const productName = product?.name ?? 'Product details unavailable';

  return (
    <li className="flex gap-3 py-4">
      <Link
        aria-label={`View ${productName}`}
        className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted"
        onClick={onNavigate}
        params={{ productId: item.productId }}
        to="/products/$productId"
      >
        {thumbnailUrl === undefined ? (
          <Package className="size-6 text-muted-foreground" aria-hidden="true" />
        ) : (
          <img alt={productName} className="size-full object-cover" src={thumbnailUrl} />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-1">
          <Link
            className="line-clamp-2 text-sm font-medium hover:underline"
            onClick={onNavigate}
            params={{ productId: item.productId }}
            to="/products/$productId"
          >
            {productName}
          </Link>
          <Button
            aria-label={`Remove ${productName} from cart`}
            disabled={isRemoving}
            onClick={onRemove}
            size="icon-xs"
            variant="ghost"
          >
            <Trash2 />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          {formatPrice(item.unitPriceCents)} each
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-0.5 rounded-full border p-0.5">
            <Button
              aria-label="Decrease quantity"
              disabled={isRemoving || draftQuantity <= 1}
              onClick={() => changeQuantity(draftQuantity - 1)}
              size="icon-xs"
              variant="ghost"
            >
              <Minus />
            </Button>
            <span
              aria-live="polite"
              className="min-w-6 text-center text-xs font-medium tabular-nums"
            >
              {draftQuantity}
            </span>
            <Button
              aria-label="Increase quantity"
              disabled={isRemoving || atLimit}
              onClick={() => changeQuantity(draftQuantity + 1)}
              size="icon-xs"
              variant="ghost"
            >
              <Plus />
            </Button>
          </div>
          <span className="text-sm font-semibold tabular-nums">
            {formatPrice(item.unitPriceCents * draftQuantity)}
          </span>
        </div>

        {atLimit && maxQuantity !== undefined && (
          <p className="text-xs text-amber-600">
            {maxQuantity === 0 ? 'Out of stock' : `Only ${maxQuantity} in stock`}
          </p>
        )}
      </div>
    </li>
  );
}
