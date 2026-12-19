import { Link, useLocation, useRouter } from '@tanstack/react-router';
import { ChevronDown, LogOut, ShoppingBag, UserRound } from 'lucide-react';

import { SearchBar } from '@/components/store/SearchBar';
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

/** Storefront header shared by the catalog, product detail and search pages. */
export function StoreHeader() {
  const session = useSession();
  const router = useRouter();
  const location = useLocation();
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 py-3 md:h-16 md:flex-nowrap md:py-0">
          <Link className="order-1 flex shrink-0 items-center gap-3" to="/">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBag className="size-4" />
            </span>
            <span className="font-semibold tracking-tight">Ecommerce</span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="order-2 ml-auto flex items-center gap-1 sm:gap-2 md:order-3"
          >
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
                  <DropdownMenuItem asChild>
                    <Link to="/account">
                      <UserRound />
                      My account
                    </Link>
                  </DropdownMenuItem>
                  {currentUser.role === 'admin' ? (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard">Dashboard</Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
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
          <div className="order-3 w-full min-w-0 md:order-2 md:flex md:flex-1 md:justify-center">
            <SearchBar key={location.searchStr} />
          </div>
        </div>
      </div>
    </header>
  );
}
