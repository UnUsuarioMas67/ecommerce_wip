import type { Product } from '@ecommerce/schemas';
import { Link } from '@tanstack/react-router';
import { Package } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/features/shop/catalog';

/** Catalog card shared by the shop home page and product search results. */
export function ProductCard({ product }: { product: Product }) {
  const thumbnailUrl = product.images?.thumbnailUrl;
  const inStock = product.stock > 0;

  return (
    <Link
      className="block h-full"
      params={{ productId: product.id }}
      to="/products/$productId"
    >
      <Card className="h-full transition-shadow hover:shadow-lg">
        <div className="aspect-square bg-muted">
          {thumbnailUrl === undefined ? (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Package className="size-10" aria-hidden="true" />
              <span className="sr-only">No image available</span>
            </div>
          ) : (
            <img
              alt={product.name}
              className="size-full object-cover"
              loading="lazy"
              src={thumbnailUrl}
            />
          )}
        </div>
        <CardHeader className="pb-0">
          <CardTitle className="text-base">{product.name}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-3">
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {product.description ?? 'No description available.'}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-lg font-semibold">
              {formatPrice(product.priceCents)}
            </span>
            <Badge variant={inStock ? 'secondary' : 'outline'}>
              {inStock ? 'In stock' : 'Out of stock'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
