import type { Product } from '@ecommerce/schemas';
import { Link, useRouter } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useSession } from '@/features/auth/use-auth';
import { useActiveCart, useAddToCart } from '@/features/cart/use-cart';
import { formatPrice } from '@/features/shop/catalog';
import { useCategories, useProduct } from '@/features/shop/use-shop';
import { ApiError } from '@/lib/api';
import { useCartUiStore } from '@/stores/cart';

function ProductShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Button asChild className="-ml-2 mb-6" size="sm" variant="ghost">
          <Link to="/">
            <ArrowLeft />
            Back to shop
          </Link>
        </Button>
        {children}
      </main>
    </div>
  );
}

export function ProductDetailsPage({ productId }: { productId: string }) {
  const router = useRouter();
  const session = useSession();
  const openCart = useCartUiStore((state) => state.openCart);
  const productQuery = useProduct(productId);
  const categoriesQuery = useCategories();
  const activeCart = useActiveCart();
  const addToCart = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (productQuery.isPending) {
    return (
      <ProductShell>
        <div
          aria-live="polite"
          className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading product…
        </div>
      </ProductShell>
    );
  }

  if (productQuery.isError) {
    const notFound =
      productQuery.error instanceof ApiError && productQuery.error.status === 404;

    return (
      <ProductShell>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{notFound ? 'Product not found' : 'Could not load this product'}</AlertTitle>
          <AlertDescription>
            {notFound
              ? 'The product may have been removed from the catalog.'
              : productQuery.error.message}
          </AlertDescription>
          <AlertAction>
            <Button
              onClick={() => void productQuery.refetch()}
              size="sm"
              variant="outline"
            >
              Retry
            </Button>
          </AlertAction>
        </Alert>
      </ProductShell>
    );
  }

  const product = productQuery.data;
  if (product === undefined) {
    return null;
  }

  const inCartQuantity =
    session === null
      ? 0
      : (activeCart.data?.items.find((item) => item.productId === product.id)?.quantity ?? 0);

  return (
    <ProductShell>
      <ProductDetails
        addToCart={addToCart}
        categoryName={
          categoriesQuery.data?.find((category) => category.id === product.categoryId)?.name
        }
        inCartQuantity={inCartQuantity}
        onAddToCart={(selectedQuantity) => {
          if (session === null) {
            void router.navigate({ to: '/login' });
            return;
          }
          addToCart.mutate(
            { productId: product.id, quantity: selectedQuantity },
            {
              onSuccess: () => {
                setQuantity(1);
                openCart();
              },
            },
          );
        }}
        product={product}
        quantity={quantity}
        selectedImage={selectedImage}
        setQuantity={setQuantity}
        setSelectedImage={setSelectedImage}
        signedIn={session !== null}
      />
    </ProductShell>
  );
}

type ProductDetailsProps = {
  product: Product;
  categoryName: string | undefined;
  signedIn: boolean;
  inCartQuantity: number;
  quantity: number;
  selectedImage: string | null;
  setQuantity: (quantity: number) => void;
  setSelectedImage: (url: string) => void;
  addToCart: ReturnType<typeof useAddToCart>;
  onAddToCart: (quantity: number) => void;
};

function ProductDetails({
  product,
  categoryName,
  signedIn,
  inCartQuantity,
  quantity,
  selectedImage,
  setQuantity,
  setSelectedImage,
  addToCart,
  onAddToCart,
}: ProductDetailsProps) {
  const outOfStock = product.stock === 0;
  const atCartLimit = product.stock > 0 && inCartQuantity >= product.stock;
  const maxQuantity = Math.max(1, product.stock - inCartQuantity);
  const selectedQuantity = Math.min(quantity, maxQuantity);
  const galleryImages =
    product.images === undefined
      ? []
      : [product.images.thumbnailUrl, ...product.images.galleryUrls];
  const activeImage =
    selectedImage !== null && galleryImages.includes(selectedImage)
      ? selectedImage
      : galleryImages[0];

  function clampQuantity(value: number) {
    if (!Number.isFinite(value)) {
      setQuantity(1);
      return;
    }
    setQuantity(Math.min(maxQuantity, Math.max(1, Math.trunc(value))));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <section aria-label="Product images" className="space-y-3">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border bg-muted">
          {activeImage === undefined ? (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Package className="size-12" aria-hidden="true" />
              <span className="text-sm">No image available</span>
            </div>
          ) : (
            <img
              alt={product.name}
              className="size-full object-cover"
              src={activeImage}
            />
          )}
        </div>

        {galleryImages.length > 1 && (
          <div className="flex flex-wrap gap-3">
            {galleryImages.map((url, index) => {
              const isActive = url === activeImage;

              return (
                <button
                  aria-label={`Show image ${index + 1} of ${galleryImages.length}`}
                  aria-pressed={isActive}
                  className={`size-16 overflow-hidden rounded-xl border-2 bg-muted transition ${
                    isActive
                      ? 'border-primary'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  key={url}
                  onClick={() => setSelectedImage(url)}
                  type="button"
                >
                  <img alt="" className="size-full object-cover" src={url} />
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {categoryName !== undefined && (
              <Badge variant="secondary">{categoryName}</Badge>
            )}
            <Badge variant={outOfStock ? 'outline' : 'secondary'}>
              {outOfStock ? 'Out of stock' : 'In stock'}
            </Badge>
          </div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {product.name}
          </h1>
          <p className="font-heading text-3xl font-semibold">
            {formatPrice(product.priceCents)}
          </p>
        </div>

        <Separator />

        <div className="space-y-2">
          <h2 className="font-heading text-lg font-semibold">Description</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {product.description ?? 'No description available.'}
          </p>
        </div>

        <Separator />

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">SKU</dt>
            <dd className="font-medium">{product.sku}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Category</dt>
            <dd className="font-medium">{categoryName ?? 'Uncategorized'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Availability</dt>
            <dd className="font-medium">
              {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
            </dd>
          </div>
        </dl>

        <Separator />

        <div className="space-y-3">
          <Label htmlFor="quantity">Quantity</Label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Button
                aria-label="Decrease quantity"
                disabled={outOfStock || selectedQuantity <= 1}
                onClick={() => clampQuantity(selectedQuantity - 1)}
                size="icon"
                variant="outline"
              >
                <Minus />
              </Button>
              <Input
                aria-label="Quantity"
                className="w-20 text-center"
                disabled={outOfStock}
                id="quantity"
                max={maxQuantity}
                min={1}
                onChange={(event) => clampQuantity(Number(event.target.value))}
                type="number"
                value={selectedQuantity}
              />
              <Button
                aria-label="Increase quantity"
                disabled={outOfStock || selectedQuantity >= maxQuantity}
                onClick={() => clampQuantity(selectedQuantity + 1)}
                size="icon"
                variant="outline"
              >
                <Plus />
              </Button>
            </div>

            <Button
              className="flex-1 sm:flex-none"
              disabled={outOfStock || atCartLimit || addToCart.isPending}
              onClick={() => onAddToCart(selectedQuantity)}
              size="lg"
            >
              {addToCart.isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <ShoppingCart />
              )}
              {addToCart.isPending
                ? 'Adding…'
                : outOfStock
                  ? 'Out of stock'
                  : atCartLimit
                    ? 'Maximum in cart'
                    : signedIn
                      ? 'Add to cart'
                      : 'Sign in to add to cart'}
            </Button>
          </div>
          {!outOfStock && (
            <p className="text-xs text-muted-foreground">
              {atCartLimit
                ? `All ${product.stock} available ${
                    product.stock === 1 ? 'unit is' : 'units are'
                  } already in your cart.`
                : `${product.stock - inCartQuantity} of ${product.stock} ${
                    product.stock === 1 ? 'unit' : 'units'
                  } available${inCartQuantity > 0 ? ` · ${inCartQuantity} in cart` : ''}`}
            </p>
          )}
        </div>

        {addToCart.isError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not add this product to your cart</AlertTitle>
            <AlertDescription>{addToCart.error.message}</AlertDescription>
          </Alert>
        )}
      </section>
    </div>
  );
}
