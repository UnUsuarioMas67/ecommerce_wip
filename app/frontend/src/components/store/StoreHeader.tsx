import { Link, useRouter } from '@tanstack/react-router';
import { ChevronDown, LogOut, ShoppingBag } from 'lucide-react';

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
import { useLogout, useMe, useSession } from '@/features/auth/use-auth';
import { CartButton } from '@/features/cart/components/CartButton';

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Storefront header shared by the catalog and product detail pages. */
export function StoreHeader() {
  const session = useSession();
  const router = useRouter();
  const { data: user } = useMe();
  const logout = useLogout();

  const currentUser = user ?? session?.user ?? null;
  const fullName =
    currentUser === null ? '' : `${currentUser.firstName} ${currentUser.lastName}`;

  function signOut() {
    logout.mutate(undefined, {
      onSuccess: () => {
        void router.navigate({ to: '/login', replace: true });
      },
    });
  }

  return (
    <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link className="flex items-center gap-3" to="/">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShoppingBag className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">Ecommerce</span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          <CartButton />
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
  );
}
