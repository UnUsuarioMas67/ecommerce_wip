import { createFileRoute } from '@tanstack/react-router';

import { parseSearchParams } from '@/features/shop/search';
import { SearchPage } from '@/pages/shop/SearchPage';

export const Route = createFileRoute('/search')({
  validateSearch: parseSearchParams,
  component: SearchRoute,
});

function SearchRoute() {
  const search = Route.useSearch();

  return <SearchPage search={search} />;
}
