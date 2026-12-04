import type { CartItem, Product } from '@ecommerce/schemas';
import { Link, useRouter } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useSession } from '@/features/auth/use-auth';
import { useQueryClient } from '@tanstack/react-query';

import {
  optimisticallySetCartItemQuantity,
  useActiveCart,
  useAddToCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/features/cart/use-cart';
import { formatPrice } from '@/features/shop/catalog';
import { useCategories, useProduct } from '@/features/shop/use-shop';
import { ApiError } from '@/lib/api';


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
  const productQuery = useProduct(productId);
  const categoriesQuery = useCategories();
  const activeCart = useActiveCart();
  const addToCart = useAddToCart();
  const updateCartItem = useUpdateCartItem();
  const removeCartItem = useRemoveCartItem();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // The route loader primes the product query before this page renders, so
  // only failures need handling here.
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

  const cartItem =
    session === null
      ? undefined
      : activeCart.data?.items.find((item) => item.productId === product.id);
  const cartId = activeCart.data?.cart?.id;

  return (
    <ProductShell>
      <ProductDetails
        addToCart={addToCart}
        cartId={cartId}
        cartItem={cartItem}
        categoryName={
          categoriesQuery.data?.find((category) => category.id === product.categoryId)?.name
        }
        onAddToCart={(selectedQuantity) => {
          if (session === null) {
            void router.navigate({ to: '/login' });
            return;
          }
          addToCart.mutate({ productId: product.id, quantity: selectedQuantity });
        }}
        product={product}
        removeCartItem={removeCartItem}
        selectedImage={selectedImage}
        setSelectedImage={setSelectedImage}
        signedIn={session !== null}
        updateCartItem={updateCartItem}
      />
    </ProductShell>
  );
}

const QUANTITY_DEBOUNCE_MS = 400;

type ProductDetailsProps = {
  product: Product;
  categoryName: string | undefined;
  signedIn: boolean;
  cartId: string | undefined;
  cartItem: CartItem | undefined;
  selectedImage: string | null;
  setSelectedImage: (url: string) => void;
  addToCart: ReturnType<typeof useAddToCart>;
  updateCartItem: ReturnType<typeof useUpdateCartItem>;
  removeCartItem: ReturnType<typeof useRemoveCartItem>;
  onAddToCart: (quantity: number) => void;
};

function ProductDetails({
  product,
  categoryName,
  signedIn,
  cartId,
  cartItem,
  selectedImage,
  setSelectedImage,
  addToCart,
  updateCartItem,
  removeCartItem,
  onAddToCart,
}: ProductDetailsProps) {
  const queryClient = useQueryClient();
  const outOfStock = product.stock === 0;
  const inCart = cartItem !== undefined;

  const [addQuantity, setAddQuantity] = useState(1);
  const [draftCartQuantity, setDraftCartQuantity] = useState(cartItem?.quantity ?? 1);
  const [pendingCommit, setPendingCommit] = useState(false);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cartQuantity = cartItem?.quantity;
  const [prevCartQuantity, setPrevCartQuantity] = useState(cartQuantity);

  if (cartQuantity !== prevCartQuantity) {
    setPrevCartQuantity(cartQuantity);
    if (cartQuantity === undefined || !pendingCommit) {
      if (pendingCommit) {
        setPendingCommit(false);
      }
      setDraftCartQuantity(cartQuantity ?? 1);
    }
  }

  useEffect(() => {
    if (cartQuantity === undefined && commitTimerRef.current !== null) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
  }, [cartQuantity]);

  useEffect(() => {
    if (!pendingCommit || cartItem === undefined) {
      return;
    }

    if (cartItem.quantity !== draftCartQuantity) {
      optimisticallySetCartItemQuantity(queryClient, cartItem.id, draftCartQuantity);
    }
  }, [cartItem, draftCartQuantity, pendingCommit, queryClient]);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current !== null) {
        clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  const maxAddQuantity = Math.max(1, product.stock);
  const selectedAddQuantity = Math.min(addQuantity, maxAddQuantity);
  const maxCartQuantity = Math.max(1, product.stock);

  const galleryImages =
    product.images === undefined
      ? []
      : [product.images.thumbnailUrl, ...product.images.galleryUrls];
  const activeImage =
    selectedImage !== null && galleryImages.includes(selectedImage)
      ? selectedImage
      : galleryImages[0];

  function clampAddQuantity(value: number) {
    if (!Number.isFinite(value)) {
      setAddQuantity(1);
      return;
    }
    setAddQuantity(Math.min(maxAddQuantity, Math.max(1, Math.trunc(value))));
  }

  function changeCartQuantity(nextQuantity: number) {
    if (cartId === undefined || cartItem === undefined) {
      return;
    }

    setDraftCartQuantity(nextQuantity);
    optimisticallySetCartItemQuantity(queryClient, cartItem.id, nextQuantity);
    setPendingCommit(true);

    if (commitTimerRef.current !== null) {
      clearTimeout(commitTimerRef.current);
    }

    const itemId = cartItem.id;
    commitTimerRef.current = setTimeout(() => {
      commitTimerRef.current = null;
      setPendingCommit(false);
      updateCartItem.mutate({ cartId, itemId, quantity: nextQuantity });
    }, QUANTITY_DEBOUNCE_MS);
  }

  function removeFromCart() {
    if (cartId === undefined || cartItem === undefined) {
      return;
    }

    if (commitTimerRef.current !== null) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    setPendingCommit(false);

    removeCartItem.mutate({ cartId, itemId: cartItem.id });
  }

  const activeQuantity = inCart ? draftCartQuantity : selectedAddQuantity;
  const atMaxQuantity = inCart
    ? draftCartQuantity >= maxCartQuantity
    : selectedAddQuantity >= maxAddQuantity;
  const quantityDisabled = outOfStock || (inCart && removeCartItem.isPending);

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
            {inCart && <Badge variant="secondary">In cart</Badge>}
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
                disabled={quantityDisabled || activeQuantity <= 1}
                onClick={() => {
                  if (inCart) {
                    changeCartQuantity(activeQuantity - 1);
                  } else {
                    clampAddQuantity(activeQuantity - 1);
                  }
                }}
                size="icon"
                variant="outline"
              >
                <Minus />
              </Button>
              <Input
                aria-label="Quantity"
                className="w-20 text-center"
                disabled={quantityDisabled}
                id="quantity"
                max={inCart ? maxCartQuantity : maxAddQuantity}
                min={1}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (inCart) {
                    if (!Number.isFinite(value)) {
                      return;
                    }
                    changeCartQuantity(
                      Math.min(maxCartQuantity, Math.max(1, Math.trunc(value))),
                    );
                  } else {
                    clampAddQuantity(value);
                  }
                }}
                type="number"
                value={activeQuantity}
              />
              <Button
                aria-label="Increase quantity"
                disabled={quantityDisabled || atMaxQuantity}
                onClick={() => {
                  if (inCart) {
                    changeCartQuantity(activeQuantity + 1);
                  } else {
                    clampAddQuantity(activeQuantity + 1);
                  }
                }}
                size="icon"
                variant="outline"
              >
                <Plus />
              </Button>
            </div>

            {inCart ? (
              <>
                <Button className="flex-1 sm:flex-none" disabled size="lg">
                  <ShoppingCart />
                  In cart
                </Button>
                <Button
                  className="flex-1 sm:flex-none"
                  disabled={removeCartItem.isPending || cartId === undefined}
                  onClick={removeFromCart}
                  size="lg"
                  variant="outline"
                >
                  {removeCartItem.isPending ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Trash2 />
                  )}
                  {removeCartItem.isPending ? 'Removing…' : 'Remove from cart'}
                </Button>
              </>
            ) : (
              <Button
                className="flex-1 sm:flex-none"
                disabled={outOfStock || addToCart.isPending}
                onClick={() => onAddToCart(selectedAddQuantity)}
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
                    : signedIn
                      ? 'Add to cart'
                      : 'Sign in to add to cart'}
              </Button>
            )}
          </div>
          {!outOfStock && (
            <p className="text-xs text-muted-foreground">
              {inCart
                ? `${draftCartQuantity} of ${product.stock} ${
                    product.stock === 1 ? 'unit' : 'units'
                  } in your cart`
                : `${product.stock} ${product.stock === 1 ? 'unit' : 'units'} available`}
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
        {updateCartItem.isError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not update cart quantity</AlertTitle>
            <AlertDescription>{updateCartItem.error.message}</AlertDescription>
          </Alert>
        )}
        {removeCartItem.isError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not remove this product from your cart</AlertTitle>
            <AlertDescription>{removeCartItem.error.message}</AlertDescription>
          </Alert>
        )}
      </section>
    </div>
  );
}
