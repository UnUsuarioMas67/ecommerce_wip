import type { Product } from '@ecommerce/schemas';
import { ImageOff, LoaderCircle, Star, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
import {
  useDeleteProductImage,
  useProductImages,
  useSetPrimaryProductImage,
  useUploadProductImages,
} from '../use-admin';

// Mirrors MAX_PRODUCT_IMAGES and MAX_PRODUCT_IMAGE_BYTES in the shared schemas
// and the backend upload middleware. Kept local so the browser bundle does not
// import runtime values from a dev-only dependency.
const MAX_PRODUCT_IMAGES = 6;
const MAX_UPLOAD_BYTES = 512 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

type ProductImagesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
};

export function ProductImagesDialog({
  open,
  onOpenChange,
  product,
}: ProductImagesDialogProps) {
  const productId = product?.id ?? null;
  const imagesQuery = useProductImages(productId, open);
  const uploadImages = useUploadProductImages();
  const setPrimary = useSetPrimaryProductImage();
  const deleteImage = useDeleteProductImage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [imageToDelete, setImageToDelete] = useState<string | null>(null);

  const images = imagesQuery.data ?? [];
  const remaining = MAX_PRODUCT_IMAGES - images.length;
  const mutationError = uploadImages.error ?? setPrimary.error ?? deleteImage.error;

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setFileError(null);
    uploadImages.reset();

    if (files.length === 0) {
      return;
    }
    if (productId === null) {
      return;
    }

    const unsupported = files.find((file) => !ALLOWED_TYPES.has(file.type));
    if (unsupported !== undefined) {
      setFileError('Only JPEG, PNG and WebP images are supported.');
      return;
    }

    const tooLarge = files.find((file) => file.size > MAX_UPLOAD_BYTES);
    if (tooLarge !== undefined) {
      setFileError('Each image must be 512 KB or smaller.');
      return;
    }

    if (files.length > remaining) {
      setFileError(
        remaining === 0
          ? `This product already has ${MAX_PRODUCT_IMAGES} images.`
          : `You can upload ${remaining} more image${remaining === 1 ? '' : 's'}.`,
      );
      return;
    }

    uploadImages.mutate({ productId, files });
  }

  return (
    <>
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Product images</DialogTitle>
            <DialogDescription>
              {product?.name ?? 'Product'} · {images.length}/{MAX_PRODUCT_IMAGES} images. The
              primary image is the catalog thumbnail.
            </DialogDescription>
          </DialogHeader>

          <input
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            multiple
            onChange={handleFiles}
            ref={inputRef}
            type="file"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={remaining === 0 || uploadImages.isPending}
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              {uploadImages.isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Upload />
              )}
              {uploadImages.isPending ? 'Uploading…' : 'Upload images'}
            </Button>
            <span className="text-xs text-muted-foreground">
              JPEG, PNG or WebP · up to 512 KB each
            </span>
          </div>

          {(fileError !== null || mutationError !== null) && (
            <Alert variant="destructive">
              <AlertTitle>Could not update the images</AlertTitle>
              <AlertDescription>{fileError ?? mutationError?.message}</AlertDescription>
            </Alert>
          )}

          <Separator />

          {imagesQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading images…
            </div>
          ) : imagesQuery.isError ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-destructive">
                Could not load images: {imagesQuery.error.message}
              </p>
              <Button onClick={() => void imagesQuery.refetch()} size="sm" variant="outline">
                Try again
              </Button>
            </div>
          ) : images.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
              <ImageOff className="size-8" />
              <p className="text-sm">This product has no images yet.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {images.map((image) => (
                <div
                  className="overflow-hidden rounded-2xl border bg-muted/30"
                  key={image.id}
                >
                  <div className="relative aspect-[4/3] bg-muted">
                    <img
                      alt={`${product?.name ?? 'Product'} image`}
                      className="size-full object-cover"
                      src={image.url}
                    />
                    {image.isPrimary && (
                      <Badge className="absolute top-2 left-2 gap-1" variant="secondary">
                        <Star className="size-3 fill-current" />
                        Primary
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2">
                    <span className="text-xs text-muted-foreground">
                      Position {image.position}
                    </span>
                    <div className="flex items-center gap-1">
                      {!image.isPrimary && (
                        <Button
                          disabled={setPrimary.isPending}
                          onClick={() => {
                            if (productId !== null) {
                              uploadImages.reset();
                              setPrimary.mutate({ productId, imageId: image.id });
                            }
                          }}
                          size="xs"
                          variant="outline"
                        >
                          <Star />
                          Set primary
                        </Button>
                      )}
                      <Button
                        aria-label="Delete image"
                        disabled={deleteImage.isPending}
                        onClick={() => setImageToDelete(image.id)}
                        size="icon-xs"
                        variant="destructive"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => onOpenChange(false)} type="button" variant="outline">
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        description="The image is removed from storage and the catalog. If it was primary, the next image takes over."
        error={deleteImage.error?.message}
        isPending={deleteImage.isPending}
        onConfirm={() => {
          if (productId === null || imageToDelete === null) {
            return;
          }
          deleteImage.mutate(
            { productId, imageId: imageToDelete },
            { onSuccess: () => setImageToDelete(null) },
          );
        }}
        onOpenChange={(next) => {
          if (!next) {
            setImageToDelete(null);
            deleteImage.reset();
          }
        }}
        open={imageToDelete !== null}
        title="Delete this image?"
      />
    </>
  );
}
