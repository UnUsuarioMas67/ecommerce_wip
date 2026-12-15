import { Link } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  FolderTree,
  LoaderCircle,
  Package,
  Wallet,
} from 'lucide-react';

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
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/features/shop/catalog';
import { useCategories, useProducts } from '@/features/shop/use-shop';
import { useSalesStats } from '@/features/admin/use-admin';
import { AdminPageHeader } from '@/pages/dashboard/AdminLayout';

const LOW_STOCK_THRESHOLD = 10;

type StatCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: 'default' | 'warning';
};

function StatCard({ label, value, hint, icon: Icon, tone = 'default' }: StatCardProps) {
  return (
    <Card size="sm">
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="mt-1 text-2xl">{value}</CardTitle>
        </div>
        <span
          className={
            tone === 'warning'
              ? 'flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600'
              : 'flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary'
          }
        >
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function stockBadge(stock: number) {
  if (stock === 0) {
    return <Badge variant="destructive">Out of stock</Badge>;
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return <Badge variant="secondary">{stock} left</Badge>;
  }
  return <Badge variant="outline">{stock} in stock</Badge>;
}

function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function OverviewPage() {
  const productsQuery = useProducts();
  const categoriesQuery = useCategories();
  const statsQuery = useSalesStats();

  const products = productsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const stats = statsQuery.data;
  const isPending = productsQuery.isPending || categoriesQuery.isPending;
  const isError = productsQuery.isError || categoriesQuery.isError;
  const error = productsQuery.error ?? categoriesQuery.error;

  if (isPending) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" />
        Loading dashboard…
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Could not load the dashboard</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>{error?.message ?? 'The catalog request failed.'}</p>
          <Button
            onClick={() => {
              void productsQuery.refetch();
              void categoriesQuery.refetch();
            }}
            size="sm"
            variant="outline"
          >
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const inStock = products.filter((product) => product.stock > 0).length;
  const lowStock = products
    .filter((product) => product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock);
  const outOfStock = products.filter((product) => product.stock === 0);
  const inventoryValue = products.reduce(
    (total, product) => total + product.priceCents * product.stock,
    0,
  );
  const inventoryUnits = products.reduce((total, product) => total + product.stock, 0);
  const recent = [...products]
    .sort(
      (a, b) =>
        new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(),
    )
    .slice(0, 5);

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const categoryCounts = new Map<string, number>();
  for (const product of products) {
    const key =
      product.categoryId !== null && categoryNames.has(product.categoryId)
        ? product.categoryId
        : '__uncategorized';
    categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
  }
  const breakdown = [...categoryNames.entries()]
    .map(([id, name]) => ({ id, name, count: categoryCounts.get(id) ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);
  const uncategorizedCount = categoryCounts.get('__uncategorized') ?? 0;
  const largestCount = Math.max(
    1,
    ...breakdown.map((entry) => entry.count),
    uncategorizedCount,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        actions={
          <Button asChild size="sm">
            <Link to="/dashboard/products">
              <Package />
              Manage products
            </Link>
          </Button>
        }
        description="A snapshot of your catalog and inventory."
        title="Overview"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          hint={`${inStock} with stock · ${products.length - inStock} unavailable`}
          icon={Boxes}
          label="Products"
          value={String(products.length)}
        />
        <StatCard
          hint={`${categories.filter((category) => category.parentId !== null).length} nested categories`}
          icon={FolderTree}
          label="Categories"
          value={String(categories.length)}
        />
        <StatCard
          hint={`${outOfStock.length} out of stock`}
          icon={AlertTriangle}
          label="Low stock"
          tone={lowStock.length > 0 ? 'warning' : 'default'}
          value={String(lowStock.length + outOfStock.length)}
        />
        <StatCard
          hint={`${inventoryUnits.toLocaleString('en-US')} units at current prices`}
          icon={Wallet}
          label="Inventory value"
          value={formatPrice(inventoryValue)}
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Sales</CardTitle>
            <CardDescription>
              {stats
                ? `${stats.totalOrders} total orders, ${stats.ordersByStatus.pending} pending.`
                : statsQuery.isError
                  ? 'Could not load sales statistics.'
                  : 'Loading sales statistics...'}
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/dashboard/orders">
              View orders
              <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="mt-1 text-xl font-semibold">
                {stats ? formatPrice(stats.totalRevenueCents) : '...'}
              </p>
              <p className="text-xs text-muted-foreground">Paid, shipped, and delivered</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Average order</p>
              <p className="mt-1 text-xl font-semibold">
                {stats ? formatPrice(stats.averageOrderValueCents) : '...'}
              </p>
              <p className="text-xs text-muted-foreground">Per paid order</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Orders</p>
              <p className="mt-1 text-xl font-semibold">{stats ? String(stats.totalOrders) : '...'}</p>
              <p className="text-xs text-muted-foreground">
                {stats
                  ? `${stats.ordersByStatus.paid + stats.ordersByStatus.shipped + stats.ordersByStatus.delivered} paid/fulfilled`
                  : 'All statuses'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>
              Products with {LOW_STOCK_THRESHOLD} or fewer units, including out-of-stock items.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 && outOfStock.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Every product has healthy stock.
              </p>
            ) : (
              <ul className="divide-y">
                {[...outOfStock, ...lowStock].slice(0, 6).map((product) => (
                  <li className="flex items-center justify-between gap-3 py-2.5" key={product.id}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{product.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{product.sku}</p>
                    </div>
                    {stockBadge(product.stock)}
                  </li>
                ))}
              </ul>
            )}
            <Separator className="my-3" />
            <Button asChild className="px-0" size="sm" variant="link">
              <Link to="/dashboard/products">
                Review products
                <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recently updated</CardTitle>
            <CardDescription>The latest catalog edits, newest first.</CardDescription>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No products yet.
              </p>
            ) : (
              <ul className="divide-y">
                {recent.map((product) => (
                  <li
                    className="flex items-center justify-between gap-3 py-2.5"
                    key={product.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{product.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {product.categoryId !== null
                          ? (categoryNames.get(product.categoryId) ?? 'Uncategorized')
                          : 'Uncategorized'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatUpdated(product.lastUpdated)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catalog by category</CardTitle>
          <CardDescription>How products are distributed across sections.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {breakdown.length === 0 && uncategorizedCount === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No products to chart yet.
            </p>
          ) : (
            <>
              {breakdown.map((entry) => (
                <div className="space-y-1" key={entry.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate font-medium">{entry.name}</span>
                    <span className="text-muted-foreground">{entry.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(entry.count / largestCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {uncategorizedCount > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate font-medium text-muted-foreground">
                      Uncategorized
                    </span>
                    <span className="text-muted-foreground">{uncategorizedCount}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-muted-foreground/40"
                      style={{ width: `${(uncategorizedCount / largestCount) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
