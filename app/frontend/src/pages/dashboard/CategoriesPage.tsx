import type { Category } from '@ecommerce/schemas';
import {
  FolderTree,
  LoaderCircle,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CategoryFormDialog } from '@/features/admin/components/CategoryFormDialog';
import { ConfirmDeleteDialog } from '@/features/admin/components/ConfirmDeleteDialog';
import { useDeleteCategory } from '@/features/admin/use-admin';
import { useCategories, useProducts } from '@/features/shop/use-shop';
import { AdminPageHeader } from '@/pages/dashboard/AdminLayout';

function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function CategoriesPage() {
  const categoriesQuery = useCategories();
  const productsQuery = useProducts();
  const deleteCategory = useDeleteCategory();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const productCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      if (product.categoryId === null) {
        continue;
      }
      counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (needle.length === 0) {
      return categories;
    }
    return categories.filter(
      (category) =>
        category.name.toLowerCase().includes(needle) ||
        category.slug.toLowerCase().includes(needle),
    );
  }, [categories, search]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setFormOpen(true);
  }

  const affectedProducts = deleteTarget === null ? 0 : (productCounts.get(deleteTarget.id) ?? 0);
  const affectedChildren =
    deleteTarget === null
      ? 0
      : categories.filter((category) => category.parentId === deleteTarget.id).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus />
            New category
          </Button>
        }
        description="Organize the storefront into sections. Products can be reassigned at any time."
        title="Categories"
      />

      {(categoriesQuery.isError || productsQuery.isError) && (
        <Alert variant="destructive">
          <AlertTitle>Could not load categories</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              {(categoriesQuery.error ?? productsQuery.error)?.message ??
                'The catalog request failed.'}
            </p>
            <Button
              onClick={() => {
                void categoriesQuery.refetch();
                void productsQuery.refetch();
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
          <CardTitle>All categories</CardTitle>
          <CardDescription>
            {categoriesQuery.isPending
              ? 'Loading categories…'
              : `${categories.length} categor${categories.length === 1 ? 'y' : 'ies'}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative md:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search categories"
              className="pl-9"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or slug"
              value={search}
            />
          </div>

          {categoriesQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading categories…
            </div>
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FolderTree className="size-6" />
              </span>
              <div>
                <p className="font-medium">No categories yet</p>
                <p className="text-sm text-muted-foreground">
                  Categories group products into sections on the storefront.
                </p>
              </div>
              <Button onClick={openCreate} size="sm">
                <Plus />
                New category
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-medium">No matching categories</p>
              <p className="text-sm text-muted-foreground">
                Try a different search term.
              </p>
              <Button
                className="mt-3"
                onClick={() => setSearch('')}
                size="sm"
                variant="outline"
              >
                Clear search
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Parent</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <FolderTree className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-56 truncate font-medium">{category.name}</p>
                          <p className="max-w-56 truncate text-xs text-muted-foreground">
                            /{category.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {category.parentId !== null
                        ? (categoryNames.get(category.parentId) ?? 'Unknown')
                        : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{productCounts.get(category.id) ?? 0}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatUpdated(category.lastUpdated)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          aria-label={`Edit ${category.name}`}
                          onClick={() => openEdit(category)}
                          size="icon-sm"
                          title="Edit category"
                          variant="ghost"
                        >
                          <Pencil />
                        </Button>
                        <Button
                          aria-label={`Delete ${category.name}`}
                          onClick={() => setDeleteTarget(category)}
                          size="icon-sm"
                          title="Delete category"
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

      <CategoryFormDialog
        categories={categories}
        category={editing}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
          }
        }}
        open={formOpen}
      />

      <ConfirmDeleteDialog
        description={
          <>
            <span className="font-medium text-foreground">{deleteTarget?.name}</span> is
            permanently removed.
            {affectedProducts > 0 &&
              ` ${affectedProducts} product${affectedProducts === 1 ? '' : 's'} will become uncategorized.`}
            {affectedChildren > 0 &&
              ` ${affectedChildren} child categor${affectedChildren === 1 ? 'y' : 'ies'} will move to the top level.`}
          </>
        }
        error={deleteCategory.error?.message}
        isPending={deleteCategory.isPending}
        onConfirm={() => {
          if (deleteTarget === null) {
            return;
          }
          deleteCategory.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            deleteCategory.reset();
          }
        }}
        open={deleteTarget !== null}
        title="Delete category?"
      />
    </div>
  );
}
