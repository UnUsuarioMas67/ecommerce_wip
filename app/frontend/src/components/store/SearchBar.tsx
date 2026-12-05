import { useLocation, useNavigate } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEFAULT_ORDER, DEFAULT_SORT, parseSearchParams } from '@/features/shop/search';
import { useCategories } from '@/features/shop/use-shop';
import { cn } from '@/lib/utils';

const ALL_CATEGORIES = '__all__';

/**
 * Header search form. The parent remounts it when the URL changes, so the
 * fields stay in sync with `/search` (including back/forward navigation).
 */
export function SearchBar({ className }: { className?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const categoriesQuery = useCategories();
  const initialSearch = parseSearchParams(location.search);
  const [query, setQuery] = useState(initialSearch.q ?? '');
  const [category, setCategory] = useState(initialSearch.category ?? '');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuery = query.trim();

    void navigate({
      to: '/search',
      search: {
        q: trimmedQuery === '' ? undefined : trimmedQuery,
        category: category === '' ? undefined : category,
        sort: DEFAULT_SORT,
        order: DEFAULT_ORDER,
      },
    });
  }

  return (
    <form
      className={cn(
        'flex w-full max-w-xl items-center gap-1 rounded-4xl border border-border/70 bg-card/80 p-1 shadow-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20',
        className,
      )}
      onSubmit={submit}
      role="search"
    >
      <Search
        className="ml-2 hidden size-4 shrink-0 text-muted-foreground sm:block"
        aria-hidden="true"
      />
      <Input
        aria-label="Search products"
        className="h-8 min-w-0 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0 dark:bg-transparent"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products"
        type="search"
        value={query}
      />
      <div aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
      <Select
        onValueChange={(value) => setCategory(value === ALL_CATEGORIES ? '' : value)}
        value={category === '' ? ALL_CATEGORIES : category}
      >
        <SelectTrigger
          aria-label="Filter by category"
          className="h-8 w-28 shrink-0 border-0 bg-transparent px-2 focus-visible:border-transparent focus-visible:ring-0 sm:w-40 dark:bg-transparent"
        >
          <SelectValue placeholder="All categories" />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
          {(categoriesQuery.data ?? []).map((item) => (
            <SelectItem key={item.id} value={item.slug}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button aria-label="Search" size="icon-sm" type="submit">
        <Search />
      </Button>
    </form>
  );
}
