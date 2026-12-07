import type { Product } from '@ecommerce/schemas';
import {
  Image as ImageIcon,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { Input } from '@/components/ui/input';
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
import { ConfirmDeleteDialog } from '@/features/admin/components/ConfirmDeleteDialog';
import { ProductFormDialog } from '@/features/admin/components/ProductFormDialog';
import { ProductImagesDialog } from '@/features/admin/components/ProductImagesDialog';
import { useDeleteProduct } from '@/features/admin/use-admin';
import { formatPrice } from '@/features/shop/catalog';
import { useCategories, useProducts } from '@/features/shop/use-shop';
import { AdminPageHeader } from '@/pages/dashboard/AdminLayout';

const LOW_STOCK_THRESHOLD = 10;

function stockBadge(stock: number) {
  if (stock === 0) {
    return <Badge variant="destructive">Out of stock</Badge>;
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return <Badge variant="secondary">Low · {stock}</Badge>;
  }
  return <Badge variant="outline">{stock}</Badge>;
}

function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function ProductsPage() {
  const productsQuery = useProducts();
  const categoriesQuery = useCategories();
  const deleteProduct = useDeleteProduct();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [imagesProduct, setImagesProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((product) => {
      if (
        needle.length > 0 &&
        !product.name.toLowerCase().includes(needle) &&
        !product.sku.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (categoryFilter === 'uncategorized' && product.categoryId !== null) {
        return false;
      }
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'uncategorized' &&
        product.categoryId !== categoryFilter
      ) {
        return false;
      }
      if (stockFilter === 'out' && product.stock !== 0) {
        return false;
      }
      if (stockFilter === 'low' && !(product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD)) {
        return false;
      }
      if (stockFilter === 'in' && product.stock === 0) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const isFiltered =
    search.trim().length > 0 || categoryFilter !== 'all' || stockFilter !== 'all';

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus />
            New product
          </Button>
        }
        description="Create products, adjust stock and prices, and manage catalog images."
        title="Products"
      />

      {(productsQuery.isError || categoriesQuery.isError) && (
        <Alert variant="destructive">
          <AlertTitle>Could not load the catalog</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              {(productsQuery.error ?? categoriesQuery.error)?.message ??
                'The catalog request failed.'}
            </p>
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
      )}

      <Card>
        <CardHeader>
          <CardTitle>Catalog</CardTitle>
          <CardDescription>
            {productsQuery.isPending
              ? 'Loading products…'
              : isFiltered
                ? `${filtered.length} of ${products.length} products`
                : `${products.length} product${products.length === 1 ? '' : 's'}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative md:max-w-xs md:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search products"
                className="pl-9"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or SKU"
                value={search}
              />
            </div>

            <Select onValueChange={setCategoryFilter} value={categoryFilter}>
              <SelectTrigger aria-label="Filter by category" className="w-full md:w-48">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="uncategorized">Uncategorized</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select onValueChange={setStockFilter} value={stockFilter}>
              <SelectTrigger aria-label="Filter by stock" className="w-full md:w-44">
                <SelectValue placeholder="All stock" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stock</SelectItem>
                <SelectItem value="in">In stock</SelectItem>
                <SelectItem value="low">Low stock</SelectItem>
                <SelectItem value="out">Out of stock</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {productsQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading products…
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Package className="size-6" />
              </span>
              <div>
                <p className="font-medium">No products yet</p>
                <p className="text-sm text-muted-foreground">
                  Add your first product to start building the catalog.
                </p>
              </div>
              <Button onClick={openCreate} size="sm">
                <Plus />
                New product
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-medium">No matching products</p>
              <p className="text-sm text-muted-foreground">
                Try a different search term or clear the filters.
              </p>
              <Button
                className="mt-3"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setStockFilter('all');
                }}
                size="sm"
                variant="outline"
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                          {product.images?.thumbnailUrl !== undefined ? (
                            <img
                              alt=""
                              className="size-full object-cover"
                              src={product.images.thumbnailUrl}
                            />
                          ) : (
                            <Package className="size-4 text-muted-foreground" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-56 truncate font-medium">{product.name}</p>
                          <p className="max-w-56 truncate text-xs text-muted-foreground">
                            {product.sku}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {product.categoryId !== null
                        ? (categoryNames.get(product.categoryId) ?? 'Unknown')
                        : '—'}
                    </TableCell>
                    <TableCell>{formatPrice(product.priceCents)}</TableCell>
                    <TableCell>{stockBadge(product.stock)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatUpdated(product.lastUpdated)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          aria-label={`Edit ${product.name}`}
                          onClick={() => openEdit(product)}
                          size="icon-sm"
                          title="Edit product"
                          variant="ghost"
                        >
                          <Pencil />
                        </Button>
                        <Button
                          aria-label={`Manage images for ${product.name}`}
                          onClick={() => setImagesProduct(product)}
                          size="icon-sm"
                          title="Manage images"
                          variant="ghost"
                        >
                          <ImageIcon />
                        </Button>
                        <Button
                          aria-label={`Delete ${product.name}`}
                          onClick={() => setDeleteTarget(product)}
                          size="icon-sm"
                          title="Delete product"
                          variant="destructive"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ProductFormDialog
        categories={categories}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
          }
        }}
        open={formOpen}
        product={editing}
      />

      {imagesProduct !== null && (
        <ProductImagesDialog
          key={imagesProduct.id}
          onOpenChange={(open) => {
            if (!open) {
              setImagesProduct(null);
            }
          }}
          open
          product={imagesProduct}
        />
      )}

      <ConfirmDeleteDialog
        description={
          <>
            <span className="font-medium text-foreground">{deleteTarget?.name}</span> is
            permanently removed from the catalog. Products referenced by an order cannot be
            deleted.
          </>
        }
        error={deleteProduct.error?.message}
        isPending={deleteProduct.isPending}
        onConfirm={() => {
          if (deleteTarget === null) {
            return;
          }
          deleteProduct.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            deleteProduct.reset();
          }
        }}
        open={deleteTarget !== null}
        title="Delete product?"
      />
    </div>
  );
}
