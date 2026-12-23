import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useRouter } from '@tanstack/react-router';
import {
  ChevronDown,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MonitorSpeaker,
  Package,
  ReceiptText,
  ShoppingBag,
  Store,
  UserRound,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useLogout, useMe, useSession } from '@/features/auth/use-auth';
import Title from '@/components/utils/Title';

type AdminNavItem = {
  to: '/dashboard' | '/dashboard/products' | '/dashboard/categories' | '/dashboard/orders';
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

const NAV_ITEMS: AdminNavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/dashboard/products', label: 'Products', icon: Package },
  { to: '/dashboard/categories', label: 'Categories', icon: FolderTree },
  { to: '/dashboard/orders', label: 'Orders', icon: ReceiptText },
];

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function NavLink({ item, pathname, onNavigate }: { item: AdminNavItem; pathname: string; onNavigate?: () => void }) {
  const isActive = item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
  const Icon = item.icon;

  return (
    <Link
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
        isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
      onClick={onNavigate}
      to={item.to}>
      <Icon className="size-4" />
      {item.label}
    </Link>
  );
}

export function AdminLayout() {
  const session = useSession();
  const router = useRouter();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: user } = useMe();
  const logout = useLogout();

  const typedPathname = pathname as AdminNavItem['to'];
  const title =
    typedPathname === '/dashboard/products'
      ? 'Products'
      : typedPathname === '/dashboard/categories'
        ? 'Categories'
        : typedPathname === '/dashboard/orders'
          ? 'Orders'
          : 'Overview';

  const currentUser = user ?? session?.user ?? null;
  const fullName = currentUser === null ? '' : `${currentUser.firstName} ${currentUser.lastName}`;

  function signOut() {
    logout.mutate(undefined, {
      onSuccess: () => {
        void router.navigate({ to: '/login', replace: true });
      },
    });
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Title text={ title } />
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center gap-3 border-b px-5">
          <div className="flex items-center gap-3 select-none">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <MonitorSpeaker className="size-6" />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-tight">HardwareStudio</span>
              <span className="block text-xs text-muted-foreground">Admin dashboard</span>
            </span>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink item={item} key={item.to} pathname={pathname} />
          ))}
        </nav>

        <div className="border-t p-3">
          <Button asChild className="w-full justify-start" variant="ghost">
            <Link to="/">
              <Store />
              View storefront
            </Link>
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <Link className="flex items-center gap-3 lg:hidden" to="/">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ShoppingBag className="size-4" />
              </span>
              <span className="text-sm font-semibold tracking-tight">Admin</span>
            </Link>

            <div className="hidden lg:block">
              <p className="text-sm font-medium">
                {NAV_ITEMS.find((item) => (item.exact ? pathname === item.to : pathname.startsWith(item.to)))?.label ??
                  'Admin'}
              </p>
              <p className="text-xs text-muted-foreground">Manage your storefront catalog</p>
            </div>

            {currentUser === null ? null : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="h-auto gap-2 px-2 py-1.5" size="sm" variant="ghost">
                    <Avatar>
                      <AvatarFallback>{getInitials(currentUser.firstName, currentUser.lastName)}</AvatarFallback>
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
                  <DropdownMenuItem asChild>
                    <Link to="/account">
                      <UserRound />
                      My account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <LayoutDashboard />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/">
                      <Store />
                      Storefront
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={logout.isPending} onSelect={signOut} variant="destructive">
                    <LogOut />
                    {logout.isPending ? 'Signing out…' : 'Sign out'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto border-t px-3 py-2 lg:hidden">
            {NAV_ITEMS.map((item) => (
              <NavLink item={item} key={item.to} pathname={pathname} />
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description !== undefined && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions !== undefined && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
