import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import {
  CircleAlert,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Package,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api';

import type { LoginFormValues } from '@/features/auth/schemas';
import { loginSchema } from '@/features/auth/schemas';

const highlights = [
  {
    icon: Package,
    title: 'Product catalog',
    description: 'Organize products and categories in one place.',
  },
  {
    icon: ShoppingCart,
    title: 'Cart & checkout',
    description: 'Give shoppers a smooth path from cart to payment.',
  },
  {
    icon: CreditCard,
    title: 'Orders & payments',
    description: 'Track order status and payment confirmation.',
  },
];

export function LoginPage() {
  const login = useLogin();
  const router = useRouter();
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
  });

  const errorMessage = login.isError
    ? login.error instanceof ApiError && login.error.status > 0
      ? login.error.message
      : 'Could not reach the API. Is the backend running?'
    : null;

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: () => {
        void router.navigate({ to: '/', replace: true });
      },
    });
  });

  function clearRequestError() {
    if (login.isError) {
      login.reset();
    }
  }

  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-neutral-950 p-10 text-neutral-50 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-primary/30 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShoppingBag className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Ecommerce</span>
        </div>

        <div className="relative max-w-md space-y-10">
          <div className="space-y-4">
            <h2 className="text-4xl leading-tight font-semibold tracking-tight text-balance">
              Your store, ready for business.
            </h2>
            <p className="text-sm leading-relaxed text-neutral-400">
              Sign in to manage the catalog, follow orders, and keep checkout running smoothly.
            </p>
          </div>

          <ul className="space-y-5">
            {highlights.map(({ icon: Icon, title, description }) => (
              <li className="flex gap-3" key={title}>
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-4 text-neutral-200" />
                </span>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-neutral-400">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-neutral-500">Secure sign in · JWT session</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <Card className="w-full max-w-md">
          <CardHeader className="flex flex-col items-center text-center">
            <span className="mb-2 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary lg:hidden">
              <ShoppingBag className="size-5" />
            </span>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to your account to continue.</CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-5" noValidate onSubmit={onSubmit}>
              <Controller
                control={control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...field}
                        aria-invalid={fieldState.invalid}
                        autoComplete="email"
                        className="h-9 pl-9"
                        disabled={login.isPending}
                        id={field.name}
                        placeholder="you@example.com"
                        type="email"
                        onChange={(event) => {
                          field.onChange(event);
                          clearRequestError();
                        }}
                      />
                    </div>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        {...field}
                        aria-invalid={fieldState.invalid}
                        autoComplete="current-password"
                        className="h-9 pl-9"
                        disabled={login.isPending}
                        id={field.name}
                        placeholder="••••••••"
                        type="password"
                        onChange={(event) => {
                          field.onChange(event);
                          clearRequestError();
                        }}
                      />
                    </div>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              {errorMessage !== null && (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Sign in failed</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <Button className="h-10 w-full" disabled={login.isPending} size="lg" type="submit">
                {login.isPending && <LoaderCircle className="animate-spin" />}
                {login.isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </CardContent>

          {import.meta.env.DEV && (
            <CardFooter>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Dev credentials:{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                  admin@ecommerce.test
                </code>{' '}
                /{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                  ChangeMe1234!
                </code>
                <br />
                Override with ADMIN_EMAIL / ADMIN_PASSWORD.
              </p>
            </CardFooter>
          )}
        </Card>
      </main>
    </div>
  );
}
