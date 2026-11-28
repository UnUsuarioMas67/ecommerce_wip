import type { LucideIcon } from 'lucide-react';
import { useRouter } from '@tanstack/react-router';
import {
  ChevronDown,
  LoaderCircle,
  LogOut,
  Package,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { useLogout, useMe, useSession } from '@/features/auth/use-auth';

const placeholderSections: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: 'Products',
    description: 'Browse and manage the catalog once the storefront is built.',
    icon: Package,
  },
  {
    title: 'Cart',
    description: 'Add products and review totals before checkout.',
    icon: ShoppingCart,
  },
  {
    title: 'Orders',
    description: 'Track purchases and payment status.',
    icon: ReceiptText,
  },
];

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function HomePage() {
  const session = useSession();
  const router = useRouter();
  const { data: user, isFetching, isError } = useMe();
  const logout = useLogout();

  if (session === null) {
    return null;
  }

  const currentUser = user ?? session.user;
  const fullName = `${currentUser.firstName} ${currentUser.lastName}`;

  function signOut() {
    logout.mutate(undefined, {
      onSuccess: () => {
        void router.navigate({ to: '/login', replace: true });
      },
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBag className="size-4" />
            </span>
            <span className="font-semibold tracking-tight">Ecommerce</span>
          </div>
          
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
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <Card className="bg-linear-to-br from-primary/10 via-card to-card">
          <CardHeader className="pb-4">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase">
              Dashboard
            </p>
            <CardTitle className="text-3xl">Welcome back, {currentUser.firstName}</CardTitle>
            <CardDescription>
              {fullName} · {currentUser.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Badge className="capitalize" variant="secondary">
              {currentUser.role}
            </Badge>
            <Badge variant={currentUser.isActive ? 'default' : 'outline'}>
              <span
                className={`size-1.5 rounded-full ${
                  currentUser.isActive ? 'bg-primary-foreground' : 'bg-muted-foreground'
                }`}
              />
              {currentUser.isActive ? 'Active' : 'Inactive'}
            </Badge>
            {isFetching && (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <LoaderCircle className="size-3 animate-spin" />
                Refreshing profile…
              </span>
            )}
            {isError && (
              <span className="text-xs text-amber-600">
                Could not refresh profile from the API
              </span>
            )}
          </CardContent>
        </Card>

        <Separator />

        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
              Coming next
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              These areas are placeholders until the storefront is built.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {placeholderSections.map(({ title, description, icon: Icon }) => (
              <Card className="size-full" key={title} size="sm">
                <CardHeader>
                  <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </span>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="outline">Coming soon</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
