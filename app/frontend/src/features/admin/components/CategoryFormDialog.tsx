import { zodResolver } from '@hookform/resolvers/zod';
import type { Category } from '@ecommerce/schemas';
import { LoaderCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  categoryFormSchema,
  categoryToFormValues,
  emptyCategoryForm,
  NO_CATEGORY,
  slugify,
  toCreateCategoryInput,
  toUpdateCategoryInput,
  type CategoryFormValues,
} from '../schemas';
import { useCreateCategory, useUpdateCategory } from '../use-admin';

type CategoryFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  categories: Category[];
};

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  categories,
}: CategoryFormDialogProps) {
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const isEditing = category !== null;
  const isPending = createCategory.isPending || updateCategory.isPending;
  const error = isEditing ? updateCategory.error : createCategory.error;
  const categoryId = category?.id ?? null;

  const { control, handleSubmit, reset, setValue, getValues } =
    useForm<CategoryFormValues>({
      resolver: zodResolver(categoryFormSchema),
      defaultValues: emptyCategoryForm(),
      mode: 'onBlur',
    });

  useEffect(() => {
    if (!open) {
      return;
    }
    reset(category === null ? emptyCategoryForm() : categoryToFormValues(category));
    createCategory.reset();
    updateCategory.reset();
    // See ProductFormDialog: depend on the id so a refetch cannot wipe edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, categoryId]);

  const parentChoices = categories.filter((candidate) => candidate.id !== category?.id);

  const onSubmit = handleSubmit((values) => {
    if (category === null) {
      createCategory.mutate(toCreateCategoryInput(values), {
        onSuccess: () => onOpenChange(false),
      });
      return;
    }

    updateCategory.mutate(
      { categoryId: category.id, input: toUpdateCategoryInput(values) },
      { onSuccess: () => onOpenChange(false) },
    );
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogDescription>
            Categories group products on the storefront and in the catalog.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" noValidate onSubmit={onSubmit}>
          <Controller
            control={control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id={field.name}
                  maxLength={100}
                  onChange={(event) => {
                    field.onChange(event);
                    // Keep the slug in sync until the user edits it directly.
                    const slug = getValues('slug');
                    if (slug === '' || slug === slugify(field.value)) {
                      setValue('slug', slugify(event.target.value));
                    }
                  }}
                  placeholder="Home office"
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            control={control}
            name="slug"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Slug</FieldLabel>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id={field.name}
                  maxLength={120}
                  placeholder="home-office"
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            control={control}
            name="parentId"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="category-parent">Parent category</FieldLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="w-full" id="category-parent">
                    <SelectValue placeholder="No parent" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_CATEGORY}>No parent</SelectItem>
                    {parentChoices.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />

          {error !== null && (
            <Alert variant="destructive">
              <AlertTitle>Could not save the category</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button disabled={isPending} type="submit">
              {isPending && <LoaderCircle className="animate-spin" />}
              {isPending ? 'Saving…' : isEditing ? 'Save changes' : 'Create category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
