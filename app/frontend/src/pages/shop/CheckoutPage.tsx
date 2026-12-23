import type { Address } from '@ecommerce/schemas';
import { Link } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  LockKeyhole,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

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
import { AddressForm } from '@/features/addresses/components/AddressForm';
import { addressLines } from '@/features/addresses/format';
import { useAddresses } from '@/features/addresses/use-addresses';
import { useCartDetails } from '@/features/cart/use-cart';
import { useStartCheckout } from '@/features/checkout/use-checkout';
import { formatPrice } from '@/features/shop/catalog';
import { cn } from '@/lib/utils';
import Title from '@/components/utils/Title';

function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Title text='Checkout'/>
      <StoreHeader />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Checkout
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Confirm your order
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review your items and shipping address, then continue to Stripe&apos;s secure
            payment page.
          </p>
        </div>
        <Button asChild className="-ml-2" size="sm" variant="ghost">
          <Link to="/">
            <ArrowLeft />
            Continue shopping
          </Link>
        </Button>
        {children}
      </main>
    </div>
  );
}

function EmptyCart() {
  return (
    <Card>
      <CardHeader className="justify-items-center text-center">
        <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="size-6" aria-hidden="true" />
        </span>
        <CardTitle>Your cart is empty</CardTitle>
        <CardDescription>
          Add a few products before heading to checkout.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link to="/">Browse the catalog</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function CheckoutPage() {
  const { cartQuery, productsQuery, lines, itemCount, subtotalCents } = useCartDetails();
  const addressesQuery = useAddresses();
  const startCheckout = useStartCheckout();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string | undefined>(undefined);

  const addresses = addressesQuery.data ?? [];
  const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0];
  const selectedAddress = selectedAddressId ?? defaultAddress?.id ?? null;
  const cart = cartQuery.data?.cart ?? null;
  const cartId = cart?.id;
  const hasItems = lines.length > 0;
  const isRedirecting = startCheckout.isPending;
  const canPay =
    cartId !== undefined &&
    selectedAddress !== null &&
    hasItems &&
    !addingAddress &&
    !isRedirecting &&
    !addressesQuery.isPending;

  const checkoutError = startCheckout.error;
  const errorMessage =
    checkoutError === null
      ? null
      : createdOrderId !== undefined
        ? "Your order was created, but we couldn't start the payment. Try again."
        : checkoutError.message;

  function confirmAndPay() {
    if (cartId === undefined || selectedAddress === null) {
      return;
    }

    startCheckout.mutate(
      {
        cartId,
        addressId: selectedAddress,
        existingOrderId: createdOrderId,
        onOrderCreated: setCreatedOrderId,
      },
      {
        onSuccess: ({ url }) => {
          window.location.assign(url);
        },
      },
    );
  }

  if (cartQuery.isPending) {
    return (
      <CheckoutShell>
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading your cart…
        </div>
      </CheckoutShell>
    );
  }

  if (cartQuery.isError) {
    return (
      <CheckoutShell>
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
      </CheckoutShell>
    );
  }

  if (!hasItems) {
    return (
      <CheckoutShell>
        <EmptyCart />
      </CheckoutShell>
    );
  }

  return (
    <CheckoutShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Shipping address</CardTitle>
            <CardDescription>Where should we send your order?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {addressesQuery.isPending ? (
              <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Loading saved addresses…
              </div>
            ) : addressesQuery.isError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Could not load your addresses</AlertTitle>
                <AlertDescription>{addressesQuery.error.message}</AlertDescription>
                <AlertAction>
                  <Button
                    onClick={() => void addressesQuery.refetch()}
                    size="sm"
                    variant="outline"
                  >
                    Retry
                  </Button>
                </AlertAction>
              </Alert>
            ) : (
              <>
                {addresses.length > 0 && !addingAddress && (
                  <div className="space-y-3">
                    <fieldset className="space-y-2">
                      <legend className="sr-only">Choose a shipping address</legend>
                      {addresses.map((address) => (
                        <SavedAddressOption
                          address={address}
                          checked={selectedAddress === address.id}
                          key={address.id}
                          onSelect={() => setSelectedAddressId(address.id)}
                        />
                      ))}
                    </fieldset>
                    <Button onClick={() => setAddingAddress(true)} size="sm" variant="outline">
                      <Plus />
                      Add a new address
                    </Button>
                  </div>
                )}

                {(addresses.length === 0 || addingAddress) && (
                  <div className="space-y-3">
                    {addresses.length > 0 && (
                      <h2 className="text-sm font-medium">New address</h2>
                    )}
                    <AddressForm
                      isDefault={addresses.length === 0}
                      onCancel={
                        addresses.length > 0 ? () => setAddingAddress(false) : undefined
                      }
                      onCreated={(addressId) => {
                        setSelectedAddressId(addressId);
                        setAddingAddress(false);
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
            <CardDescription>
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="divide-y">
              {lines.map((line) => {
                const thumbnailUrl = line.product?.images?.thumbnailUrl;
                const name = line.product?.name ?? 'Product details unavailable';

                return (
                  <li
                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    key={line.item.id}
                  >
                    <div className="flex min-w-0 gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {thumbnailUrl === undefined ? (
                          <Package className="size-5 text-muted-foreground" aria-hidden="true" />
                        ) : (
                          <img alt={name} className="size-full object-cover" src={thumbnailUrl} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          Qty {line.item.quantity} × {formatPrice(line.item.unitPriceCents)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-medium tabular-nums">
                      {formatPrice(line.item.unitPriceCents * line.item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <Separator />

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="font-heading text-lg font-semibold tabular-nums">
                {formatPrice(subtotalCents)}
              </span>
            </div>

            {productsQuery.isError && (
              <p className="text-xs text-muted-foreground">
                Some product details could not be loaded, but your cart prices are final.
              </p>
            )}

            {errorMessage !== null && (
              <Alert variant="destructive">
                <AlertTitle>Could not start checkout</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button className="w-full" disabled={!canPay} onClick={confirmAndPay} size="lg">
              {isRedirecting ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <LockKeyhole />
              )}
              {isRedirecting ? 'Redirecting to Stripe…' : 'Continue to payment'}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              You&apos;ll be redirected to Stripe to pay securely. The amount charged now is
              the subtotal shown above.
            </p>
          </CardContent>
        </Card>
      </div>
    </CheckoutShell>
  );
}

type SavedAddressOptionProps = {
  address: Address;
  checked: boolean;
  onSelect: () => void;
};

function SavedAddressOption({ address, checked, onSelect }: SavedAddressOptionProps) {
  const lines = addressLines(address);

  return (
    <label
      className={cn(
        'flex cursor-pointer gap-3 rounded-2xl border p-4 transition',
        checked ? 'border-primary bg-primary/5' : 'hover:bg-muted',
      )}
    >
      <input
        checked={checked}
        className="mt-1 size-4 shrink-0 accent-primary"
        name="shipping-address"
        onChange={onSelect}
        type="radio"
        value={address.id}
      />
      <span className="space-y-0.5 text-sm">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {address.recipient}
          {address.isDefault && <Badge variant="secondary">Default</Badge>}
        </span>
        {lines.slice(1).map((line) => (
          <span className="block text-muted-foreground" key={line}>
            {line}
          </span>
        ))}
      </span>
    </label>
  );
}
