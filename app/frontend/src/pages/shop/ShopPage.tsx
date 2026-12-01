import type { Product } from '@ecommerce/schemas';
import { Link, useRouter } from '@tanstack/react-router';
import { AlertCircle, ChevronDown, LoaderCircle, LogOut, Package, ShoppingBag } from 'lucide-react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout, useMe, useSession } from '@/features/auth/use-auth';
import { formatPrice, groupProductsByCategory } from '@/features/shop/catalog';
import { useCategories, useProducts } from '@/features/shop/use-shop';

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function ProductCard({ product }: { product: Product }) {
  const thumbnailUrl = product.images?.thumbnailUrl;
  const inStock = product.stock > 0;

  return (
    <Card className="h-full">
      <div className="aspect-square bg-muted">
        {thumbnailUrl === undefined ? (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Package className="size-10" aria-hidden="true" />
            <span className="sr-only">No image available</span>
          </div>
        ) : (
          <img
            alt={product.name}
            className="size-full object-cover"
            loading="lazy"
            src={thumbnailUrl}
          />
        )}
      </div>
      <CardHeader className="pb-0">
        <CardTitle className="text-base">{product.name}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-3">
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {product.description ?? 'No description available.'}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading text-lg font-semibold">
            {formatPrice(product.priceCents)}
          </span>
          <Badge variant={inStock ? 'secondary' : 'outline'}>
            {inStock ? 'In stock' : 'Out of stock'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

export function ShopPage() {
  const session = useSession();
  const router = useRouter();
  const { data: user } = useMe();
  const logout = useLogout();
  const productsQuery = useProducts();
  const categoriesQuery = useCategories();

  const currentUser = user ?? session?.user ?? null;
  const fullName =
    currentUser === null ? '' : `${currentUser.firstName} ${currentUser.lastName}`;

  const isLoading = productsQuery.isPending || categoriesQuery.isPending;
  const error = productsQuery.error ?? categoriesQuery.error;
  const hasError = error !== null && error !== undefined;
  const sections =
    !hasError && !isLoading
      ? groupProductsByCategory(productsQuery.data ?? [], categoriesQuery.data ?? [])
      : [];

  function retry() {
    void productsQuery.refetch();
    void categoriesQuery.refetch();
  }

  function signOut() {
    logout.mutate(undefined, {
      onSuccess: () => {
        void router.navigate({ to: '/login', replace: true });
      },
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link className="flex items-center gap-3" to="/">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBag className="size-4" />
            </span>
            <span className="font-semibold tracking-tight">Ecommerce</span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
            {session === null ? (
              <>
                <Button asChild size="sm" variant="ghost">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Create account</Link>
                </Button>
              </>
            ) : currentUser === null ? null : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="h-auto gap-2 px-2 py-1.5" size="sm" variant="ghost">
                    <Avatar>
                      <AvatarFallback>
                        {getInitials(currentUser.firstName, currentUser.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-left sm:block">
                      <span className="block text-xs font-medium">{fullName}</span>
                      <span className="block text-xs text-muted-foreground">{currentUser.email}</span>
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <span className="block text-sm font-normal">{fullName}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {currentUser.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {currentUser.role === 'admin' ? (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard">Dashboard</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  ) : null}
                  <DropdownMenuItem
                    disabled={logout.isPending}
                    onSelect={signOut}
                    variant="destructive"
                  >
                    <LogOut />
                    {logout.isPending ? 'Signing out…' : 'Sign out'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
        <section className="space-y-3">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Shop</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Computer accessories for every setup
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Browse our catalog by category — from peripherals for work to upgrades for your next
            gaming build.
          </p>
        </section>

        {isLoading && (
          <div
            aria-live="polite"
            className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading products…
          </div>
        )}

        {!isLoading && hasError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not load the catalog</AlertTitle>
            <AlertDescription>
              <p>Please try again in a moment.</p>
            </AlertDescription>
            <AlertAction>
              <Button onClick={retry} size="sm" variant="outline">
                Retry
              </Button>
            </AlertAction>
          </Alert>
        )}

        {!isLoading && !hasError && sections.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No products yet</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              The catalog is empty. Check back soon.
            </CardContent>
          </Card>
        )}

        {sections.map((section) => (
          <section
            aria-labelledby={`heading-${section.id}`}
            className="space-y-4"
            key={section.id}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
              <h2
                className="font-heading text-2xl font-semibold tracking-tight"
                id={`heading-${section.id}`}
              >
                {section.name}
              </h2>
              <span className="text-sm text-muted-foreground">
                {section.products.length} {section.products.length === 1 ? 'product' : 'products'}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {section.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
