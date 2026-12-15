import type { OrderStatus } from '@ecommerce/schemas';
import {
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  Package,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminOrder, useAdminOrders, useSalesStats } from '@/features/admin/use-admin';
import { formatPrice } from '@/features/shop/catalog';
import { AdminPageHeader } from '@/pages/dashboard/AdminLayout';

const STATUS_OPTIONS: Array<{ value: 'all' | OrderStatus; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

function formatDay(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${date}T00:00:00Z`));
}

function statusVariant(
  status: OrderStatus,
): 'default' | 'secondary' | 'destructive' | 'outline' {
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

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof CircleDollarSign;
}) {
  return (
    <Card size="sm">
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="mt-1 text-2xl">{value}</CardTitle>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function OrderDetailDialog({
  orderId,
  onOpenChange,
}: {
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const orderQuery = useAdminOrder(orderId);
  const order = orderQuery.data?.order;
  const items = orderQuery.data?.items ?? [];

  return (
    <Dialog onOpenChange={onOpenChange} open={orderId !== null}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {order ? `Order ${shortId(order.id)}` : 'Order details'}
          </DialogTitle>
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
              <span className="text-sm text-muted-foreground">
                Total {formatPrice(order.subtotalCents)}
              </span>
              {order.paidAt ? (
                <span className="text-sm text-muted-foreground">
                  Paid {formatDate(order.paidAt)}
                </span>
              ) : null}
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
                {order.shippingAddress.city}, {order.shippingAddress.region}{' '}
                {order.shippingAddress.postalCode}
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
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const statsQuery = useSalesStats();
  const ordersQuery = useAdminOrders(
    statusFilter === 'all' ? { limit: 50 } : { status: statusFilter, limit: 50 },
  );

  const stats = statsQuery.data;
  const orders = ordersQuery.data ?? [];

  const maxRevenue = useMemo(() => {
    const values = (stats?.revenueByDay ?? []).map((entry) => entry.revenueCents);
    return Math.max(1, ...values);
  }, [stats]);

  const statusSuffix = statusFilter === 'all' ? '' : ` (${statusFilter})`;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        description="Track sales performance and review order history."
        title="Orders"
      />

      {statsQuery.isError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load sales statistics</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{statsQuery.error.message}</p>
            <Button onClick={() => void statsQuery.refetch()} size="sm" variant="outline">
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          hint={stats ? `${stats.ordersByStatus.pending} pending` : 'Loading...'}
          icon={ShoppingCart}
          label="Total orders"
          value={stats ? String(stats.totalOrders) : '...'}
        />
        <StatCard
          hint="Paid, shipped, and delivered orders"
          icon={CircleDollarSign}
          label="Revenue"
          value={stats ? formatPrice(stats.totalRevenueCents) : '...'}
        />
        <StatCard
          hint="Revenue divided by paid orders"
          icon={TrendingUp}
          label="Average order"
          value={stats ? formatPrice(stats.averageOrderValueCents) : '...'}
        />
        {/* <StatCard
          hint={stats ? `${stats.ordersByStatus.delivered} delivered` : 'Loading...'}
          icon={Package}
          label="Fulfilled"
          value={stats ? String(stats.ordersByStatus.shipped + stats.ordersByStatus.delivered) : '...'}
        /> */}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue (last 30 days)</CardTitle>
          <CardDescription>Daily revenue from paid, shipped, and delivered orders.</CardDescription>
        </CardHeader>
        <CardContent>
          {statsQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading statistics...
            </div>
          ) : !stats || stats.revenueByDay.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No paid orders in the last 30 days.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.revenueByDay.map((entry) => (
                <div className="space-y-1" key={entry.date}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="size-3.5" />
                      {formatDay(entry.date)}
                    </span>
                    <span className="font-medium">
                      {formatPrice(entry.revenueCents)}
                      <span className="ml-2 font-normal text-muted-foreground">
                        ({entry.orderCount} {entry.orderCount === 1 ? 'order' : 'orders'})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(entry.revenueCents / maxRevenue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Order history</CardTitle>
            <CardDescription>
              {ordersQuery.isPending
                ? 'Loading orders...'
                : `${orders.length} order${orders.length === 1 ? '' : 's'}${statusSuffix}`}
            </CardDescription>
          </div>
          <Select
            onValueChange={(value) => setStatusFilter(value as 'all' | OrderStatus)}
            value={statusFilter}
          >
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-44">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {ordersQuery.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not load orders</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>{ordersQuery.error.message}</p>
                <Button onClick={() => void ordersQuery.refetch()} size="sm" variant="outline">
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : ordersQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ReceiptText className="size-6" />
              </span>
              <div>
                <p className="font-medium">No orders found</p>
                <p className="text-sm text-muted-foreground">
                  {statusFilter === 'all'
                    ? 'Orders will appear here after customers check out.'
                    : 'No orders match this status.'}
                </p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow
                    className="cursor-pointer"
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedOrderId(order.id);
                      }
                    }}
                    tabIndex={0}
                  >
                    <TableCell className="font-medium">{shortId(order.id)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {order.customer.firstName} {order.customer.lastName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {order.customer.email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{order.itemCount}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(order.status)}>
                        {statusLabel(order.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(order.subtotalCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <OrderDetailDialog
        orderId={selectedOrderId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrderId(null);
          }
        }}
      />
    </div>
  );
}
