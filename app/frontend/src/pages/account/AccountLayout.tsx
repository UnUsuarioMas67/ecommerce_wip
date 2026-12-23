import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { MapPin, Package, UserRound } from 'lucide-react';

import { StoreHeader } from '@/components/store/StoreHeader';
import { cn } from '@/lib/utils';
import { useSession } from '@/features/auth/use-auth';
import Title from '@/components/utils/Title';

type AccountNavItem = {
  to: '/account' | '/account/addresses' | '/account/orders';
  label: string;
  icon: typeof UserRound;
  exact?: boolean;
};

function getNavItems(isAdmin: boolean): AccountNavItem[] {
  const items: AccountNavItem[] = [{ to: '/account', label: 'Profile', icon: UserRound, exact: true }];

  if (!isAdmin) {
    items.push(
      { to: '/account/addresses', label: 'Addresses', icon: MapPin },
      { to: '/account/orders', label: 'Orders', icon: Package },
    );
  }

  return items;
}

export function AccountLayout() {
  const session = useSession();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isAdmin = session?.user.role === 'admin';
  const items = getNavItems(isAdmin);

  const typedPathname = pathname as AccountNavItem['to'];
  const title =
    typedPathname === '/account' ? 'Your profile' : typedPathname === '/account/addresses' ? 'Addresses' : 'Orders';

  return (
    <div className="min-h-screen bg-background">
      <Title text={title} />
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 space-y-1">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Account</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">Your account</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? 'Manage your profile details.' : 'Manage your profile, addresses, and orders.'}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="Account sections" className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.to
                : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                  key={item.to}
                  to={item.to}>
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
