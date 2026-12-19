import type { OrderStatus } from '@ecommerce/schemas';
import { LoaderCircle, Package, RotateCcw, ShoppingBag } from 'lucide-react';
import { useState } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCartUiStore } from '@/stores/cart';
import { useMyOrder, useMyOrders, useRepeatOrder } from '@/features/orders/use-orders';
import { formatPrice } from '@/features/shop/catalog';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

function statusVariant(status: OrderStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'paid':
    case 'delivered':
      return 'default';
    case 'shipped':
      return 'secondary';
    case 'cancelled':
      return 'destructive';
    case 'pending':
    default:
      return 'outline';
  }
}

function statusLabel(status: OrderStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function OrderDetailDialog({
  orderId,
  onOpenChange,
  onRepeat,
  repeating,
}: {
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
  onRepeat: (orderId: string) => void;
  repeating: boolean;
}) {
  const orderQuery = useMyOrder(orderId);
  const order = orderQuery.data?.order;
  const items = orderQuery.data?.items ?? [];

  return (
    <Dialog onOpenChange={onOpenChange} open={orderId !== null}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{order ? `Order ${shortId(order.id)}` : 'Order details'}</DialogTitle>
          <DialogDescription>
            {order ? `Placed ${formatDate(order.createdAt)}` : 'Loading order details...'}
          </DialogDescription>
        </DialogHeader>

        {orderQuery.isPending ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" />
            Loading order...
          </div>
        ) : orderQuery.isError ? (
          <Alert variant="destructive">
            <AlertTitle>Could not load order</AlertTitle>
            <AlertDescription>{orderQuery.error.message}</AlertDescription>
          </Alert>
        ) : order ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
              <span className="text-sm text-muted-foreground">Total {formatPrice(order.subtotalCents)}</span>
            </div>

            <div className="rounded-xl border p-4">
              <p className="text-sm font-medium">Shipping address</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {order.shippingAddress.recipient}
                <br />
                {order.shippingAddress.line1}
                {order.shippingAddress.line2 ? (
                  <>
                    <br />
                    {order.shippingAddress.line2}
                  </>
                ) : null}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.region} {order.shippingAddress.postalCode}
                <br />
                {order.shippingAddress.country}
              </p>
            </div>

            <div className="rounded-xl border">
              <div className="border-b px-4 py-3">
                <p className="text-sm font-medium">Items</p>
              </div>
              <ul className="divide-y">
                {items.map((item) => (
                  <li className="flex items-center justify-between gap-3 px-4 py-3" key={item.id}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Qty {item.quantity} x {formatPrice(item.unitPriceCents)} each
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-medium">
                      {formatPrice(item.unitPriceCents * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <Button disabled={repeating} onClick={() => onRepeat(order.id)} variant="outline">
              {repeating ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
              {repeating ? 'Adding items...' : 'Repeat order'}
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function OrdersPage() {
  const ordersQuery = useMyOrders();
  const repeatOrder = useRepeatOrder();
  const openCart = useCartUiStore((state) => state.openCart);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [repeatMessage, setRepeatMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function handleRepeat(orderId: string) {
    setRepeatMessage(null);
    repeatOrder.mutate(orderId, {
      onSuccess: (result) => {
        if (result.added === 0) {
          setRepeatMessage({
            type: 'error',
            text: 'None of the items from this order could be added to your cart (they may no longer be available).',
          });
          return;
        }
        const suffix =
          result.failed.length > 0
            ? ` Some items could not be added: ${result.failed.join(', ')}.`
            : '';
        setRepeatMessage({
          type: 'success',
          text: `Added ${result.added} ${result.added === 1 ? 'item' : 'items'} to your cart.${suffix}`,
        });
        openCart();
      },
      onError: (error) => {
        setRepeatMessage({ type: 'error', text: error.message });
      },
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
          <CardDescription>View your order history and buy items again.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {repeatMessage ? (
            <Alert variant={repeatMessage.type === 'error' ? 'destructive' : 'default'}>
              <AlertTitle>{repeatMessage.type === 'error' ? 'Could not repeat order' : 'Items added to cart'}</AlertTitle>
              <AlertDescription>{repeatMessage.text}</AlertDescription>
            </Alert>
          ) : null}

          {ordersQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading orders...
            </div>
          ) : ordersQuery.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not load orders</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>{ordersQuery.error.message}</p>
                <Button onClick={() => void ordersQuery.refetch()} size="sm" variant="outline">
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : ordersQuery.data.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShoppingBag className="size-6" />
              </span>
              <div>
                <p className="font-medium">No orders yet</p>
                <p className="text-sm text-muted-foreground">Your completed orders will appear here.</p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {ordersQuery.data.map((order) => (
                <li className="rounded-2xl border p-4" key={order.id}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">Order {shortId(order.id)}</p>
                        <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(order.createdAt)} · {order.itemCount}{' '}
                        {order.itemCount === 1 ? 'item' : 'items'}
                      </p>
                      <p className="text-sm font-medium">{formatPrice(order.subtotalCents)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => setSelectedOrderId(order.id)} size="sm" variant="outline">
                        <Package />
                        View details
                      </Button>
                      <Button
                        disabled={repeatOrder.isPending}
                        onClick={() => handleRepeat(order.id)}
                        size="sm"
                        variant="outline"
                      >
                        {repeatOrder.isPending && repeatOrder.variables === order.id ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <RotateCcw />
                        )}
                        Repeat order
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <OrderDetailDialog
        onOpenChange={(open) => {
          if (!open) setSelectedOrderId(null);
        }}
        onRepeat={handleRepeat}
        orderId={selectedOrderId}
        repeating={repeatOrder.isPending}
      />
    </div>
  );
}
