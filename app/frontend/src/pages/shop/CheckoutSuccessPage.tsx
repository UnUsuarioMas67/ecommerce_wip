import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Package,
} from 'lucide-react';
import { useEffect } from 'react';

import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { addressLines } from '@/features/addresses/format';
import { cartKeys } from '@/features/cart/use-cart';
import { useOrder } from '@/features/checkout/use-checkout';
import { formatPrice } from '@/features/shop/catalog';
import { ApiError } from '@/lib/api';

export function CheckoutSuccessPage({ orderId }: { orderId: string | undefined }) {
  const queryClient = useQueryClient();
  const orderQuery = useOrder(orderId);
  const order = orderQuery.data?.order;
  const items = orderQuery.data?.items ?? [];
  const paid = order?.status === 'paid';

  // Stripe has taken the payment: refresh the header's cart badge.
  useEffect(() => {
    if (paid) {
      void queryClient.invalidateQueries({ queryKey: cartKeys.active });
    }
  }, [paid, queryClient]);

  if (orderId === undefined) {
    return (
      <SuccessShell>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Missing order reference</AlertTitle>
          <AlertDescription>
            We could not tell which order to show. Open your orders from the account
            menu, or return to the shop.
          </AlertDescription>
        </Alert>
        <div className="flex justify-center">
          <Button asChild>
            <Link to="/">Back to shop</Link>
          </Button>
        </div>
      </SuccessShell>
    );
  }

  if (orderQuery.isPending) {
    return (
      <SuccessShell>
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading your order…
        </div>
      </SuccessShell>
    );
  }

  if (orderQuery.isError || order === undefined) {
    const error = orderQuery.error;
    const notFound = error instanceof ApiError && error.status === 404;

    return (
      <SuccessShell>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{notFound ? 'Order not found' : 'Could not load your order'}</AlertTitle>
          <AlertDescription>
            {notFound
              ? 'This order does not exist or belongs to another account.'
              : (error?.message ?? 'The order could not be loaded.')}
          </AlertDescription>
          <AlertAction>
            <Button onClick={() => void orderQuery.refetch()} size="sm" variant="outline">
              Retry
            </Button>
          </AlertAction>
        </Alert>
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link to="/">Back to shop</Link>
          </Button>
        </div>
      </SuccessShell>
    );
  }

  const heading = paid
    ? 'Payment confirmed'
    : order.status === 'pending'
      ? 'Confirming your payment'
      : 'Order received';

  const description = paid
    ? "Your payment went through. We're getting your order ready."
    : order.status === 'pending'
      ? "Stripe received your payment and we're waiting for confirmation. This usually takes a few seconds."
      : `This order is currently marked as ${order.status}.`;

  return (
    <SuccessShell>
      <section className="space-y-3 text-center">
        <span
          className={
            paid
              ? 'mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600'
              : 'mx-auto flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground'
          }
        >
          {paid ? (
            <CheckCircle2 className="size-7" aria-hidden="true" />
          ) : order.status === 'pending' ? (
            <LoaderCircle className="size-7 animate-spin" aria-hidden="true" />
          ) : (
            <Clock3 className="size-7" aria-hidden="true" />
          )}
        </span>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
          {heading}
        </h1>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>
        <Badge variant={paid ? 'default' : 'secondary'}>{order.status}</Badge>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
          <CardDescription>
            Order {order.id}
            {order.paidAt !== undefined && (
              <> · Paid {new Date(order.paidAt).toLocaleString()}</>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y">
            {items.map((item) => (
              <li
                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                key={item.id}
              >
                <div className="flex min-w-0 gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Package className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Qty {item.quantity} × {formatPrice(item.unitPriceCents)}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-medium tabular-nums">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <Separator />

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-muted-foreground">Subtotal</span>
            <span className="font-heading text-lg font-semibold tabular-nums">
              {formatPrice(order.subtotalCents)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shipping address</CardTitle>
        </CardHeader>
        <CardContent className="space-y-0.5 text-sm">
          {addressLines(order.shippingAddress).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/">Continue shopping</Link>
        </Button>
        {!paid && (
          <Button
            disabled={orderQuery.isFetching}
            onClick={() => void orderQuery.refetch()}
            variant="outline"
          >
            {orderQuery.isFetching && <LoaderCircle className="animate-spin" />}
            Check again
          </Button>
        )}
      </div>
    </SuccessShell>
  );
}

function SuccessShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">{children}</main>
    </div>
  );
}
