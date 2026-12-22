import { Link, useRouter } from '@tanstack/react-router';
import { CreditCard, MonitorSpeaker, Package, ShoppingBag, ShoppingCart } from 'lucide-react';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import type { PublicUser } from '@ecommerce/schemas';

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

type LoginPageProps = {
  initialMode?: 'login' | 'register';
};

export function LoginPage({ initialMode = 'login' }: LoginPageProps) {
  const router = useRouter();
  const isRegistering = initialMode === 'register';

  function goHome(user?: PublicUser) {
    if (user?.role === 'admin') {
      router.navigate({ to: '/dashboard', replace: true });
      return;
    }

    void router.navigate({ to: '/', replace: true });
  }

  function goToLogin() {
    void router.navigate({ to: '/login' });
  }

  function goToRegister() {
    void router.navigate({ to: '/register' });
  }

  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-neutral-950 p-10 text-neutral-50 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-primary/30 blur-3xl"
        />

        <Link className="relative flex w-fit items-center gap-3" to="/">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <MonitorSpeaker className="size-6" />
          </span>
          <span className="text-lg font-semibold tracking-tight">HardwareStudio</span>
        </Link>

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
            <Link
              aria-label="Go to shop"
              className="mb-2 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary lg:hidden"
              to="/">
              <ShoppingBag className="size-5" />
            </Link>
            <CardTitle className="text-2xl">{isRegistering ? 'Create your account' : 'Welcome back'}</CardTitle>
            <CardDescription>
              {isRegistering ? 'Register a client account to start shopping.' : 'Sign in to your account to continue.'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {isRegistering ? (
              <RegisterForm onSuccess={goHome} onLoginClick={goToLogin} />
            ) : (
              <LoginForm onSuccess={(data) => goHome(data.user)} onRegisterClick={goToRegister} />
            )}
          </CardContent>

          {import.meta.env.DEV && !isRegistering && (
            <CardFooter>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Dev credentials:{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">admin@ecommerce.test</code> /{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">ChangeMe1234!</code>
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
