import { Link } from '@tanstack/react-router';
import { AlertCircle, ArrowLeft, CreditCard, LoaderCircle, XCircle } from 'lucide-react';

import { StoreHeader } from '@/components/store/StoreHeader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useResumeCheckout } from '@/features/checkout/use-checkout';

export function CheckoutCancelPage({ orderId }: { orderId: string | undefined }) {
  const resumeCheckout = useResumeCheckout();

  function tryAgain() {
    if (orderId === undefined) {
      return;
    }

    resumeCheckout.mutate(orderId, {
      onSuccess: ({ url }) => {
        window.location.assign(url);
      },
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-16 sm:px-6">
        <section className="space-y-3 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <XCircle className="size-7" aria-hidden="true" />
          </span>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
            Payment cancelled
          </h1>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            You left Stripe before completing the payment. Your order is still waiting for
            payment, so you can try again whenever you are ready.
          </p>
        </section>

        {resumeCheckout.isError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Could not restart the payment</AlertTitle>
            <AlertDescription>{resumeCheckout.error.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap justify-center gap-2">
          {orderId !== undefined && (
            <Button disabled={resumeCheckout.isPending} onClick={tryAgain} size="lg">
              {resumeCheckout.isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <CreditCard />
              )}
              {resumeCheckout.isPending ? 'Redirecting…' : 'Try payment again'}
            </Button>
          )}
          <Button asChild size="lg" variant="outline">
            <Link to="/">
              <ArrowLeft />
              Back to shop
            </Link>
          </Button>
        </div>

        {orderId !== undefined && (
          <p className="text-center text-xs text-muted-foreground">
            Order reference: {orderId}
          </p>
        )}
      </main>
    </div>
  );
}
