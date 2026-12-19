import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { addressLines } from '@/features/addresses/format';
import {
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useUpdateAddress,
} from '@/features/addresses/use-addresses';
import type { Address } from '@ecommerce/schemas';

const addressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(50),
  recipient: z.string().trim().min(1, 'Recipient is required').max(100),
  line1: z.string().trim().min(1, 'Address line 1 is required').max(200),
  line2: z.string().trim().max(200),
  city: z.string().trim().min(1, 'City is required').max(100),
  region: z.string().trim().min(1, 'State / region is required').max(100),
  postalCode: z.string().trim().min(1, 'Postal code is required').max(20),
  country: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Use a two-letter country code, e.g. US.'),
  phoneNumber: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\+[1-9]\d{0,14}$/.test(value), 'Use international format, e.g. +15550100000.'),
});

type AddressValues = z.infer<typeof addressSchema>;

const emptyValues: AddressValues = {
  label: 'Home',
  recipient: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
  phoneNumber: '',
};

function toInput(values: AddressValues, isDefault: boolean) {
  const line2 = values.line2.trim();
  const phoneNumber = values.phoneNumber.trim();
  return {
    label: values.label.trim(),
    recipient: values.recipient.trim(),
    line1: values.line1.trim(),
    ...(line2 === '' ? {} : { line2 }),
    city: values.city.trim(),
    region: values.region.trim(),
    postalCode: values.postalCode.trim(),
    country: values.country.trim().toUpperCase(),
    ...(phoneNumber === '' ? {} : { phoneNumber }),
    isDefault,
  };
}

function AddressFields({
  form,
  disabled,
}: {
  form: ReturnType<typeof useForm<AddressValues>>;
  disabled: boolean;
}) {
  const { register, formState } = form;
  const e = formState.errors;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field data-invalid={!!e.label}>
        <FieldLabel htmlFor={formId(form, 'label')}>Label</FieldLabel>
        <Input id={formId(form, 'label')} disabled={disabled} placeholder="Home" {...register('label')} />
        <FieldError errors={[e.label]} />
      </Field>
      <Field data-invalid={!!e.recipient}>
        <FieldLabel htmlFor={formId(form, 'recipient')}>Recipient</FieldLabel>
        <Input id={formId(form, 'recipient')} disabled={disabled} placeholder="Jane Doe" {...register('recipient')} />
        <FieldError errors={[e.recipient]} />
      </Field>
      <Field className="sm:col-span-2" data-invalid={!!e.line1}>
        <FieldLabel htmlFor={formId(form, 'line1')}>Address line 1</FieldLabel>
        <Input id={formId(form, 'line1')} disabled={disabled} placeholder="123 Main Street" {...register('line1')} />
        <FieldError errors={[e.line1]} />
      </Field>
      <Field className="sm:col-span-2" data-invalid={!!e.line2}>
        <FieldLabel htmlFor={formId(form, 'line2')}>Address line 2 (optional)</FieldLabel>
        <Input id={formId(form, 'line2')} disabled={disabled} placeholder="Apartment, suite, etc." {...register('line2')} />
        <FieldError errors={[e.line2]} />
      </Field>
      <Field data-invalid={!!e.city}>
        <FieldLabel htmlFor={formId(form, 'city')}>City</FieldLabel>
        <Input id={formId(form, 'city')} disabled={disabled} {...register('city')} />
        <FieldError errors={[e.city]} />
      </Field>
      <Field data-invalid={!!e.region}>
        <FieldLabel htmlFor={formId(form, 'region')}>State / region</FieldLabel>
        <Input id={formId(form, 'region')} disabled={disabled} {...register('region')} />
        <FieldError errors={[e.region]} />
      </Field>
      <Field data-invalid={!!e.postalCode}>
        <FieldLabel htmlFor={formId(form, 'postalCode')}>Postal code</FieldLabel>
        <Input id={formId(form, 'postalCode')} disabled={disabled} {...register('postalCode')} />
        <FieldError errors={[e.postalCode]} />
      </Field>
      <Field data-invalid={!!e.country}>
        <FieldLabel htmlFor={formId(form, 'country')}>Country</FieldLabel>
        <Input id={formId(form, 'country')} disabled={disabled} maxLength={2} placeholder="US" {...register('country')} />
        <FieldError errors={[e.country]} />
      </Field>
      <Field className="sm:col-span-2" data-invalid={!!e.phoneNumber}>
        <FieldLabel htmlFor={formId(form, 'phoneNumber')}>Phone (optional)</FieldLabel>
        <Input id={formId(form, 'phoneNumber')} disabled={disabled} placeholder="+15550100000" type="tel" {...register('phoneNumber')} />
        <FieldError errors={[e.phoneNumber]} />
      </Field>
    </div>
  );
}

// Small helper to avoid duplicate ids when multiple forms are open.
function formId(form: ReturnType<typeof useForm<AddressValues>>, name: string) {
  const prefix = (form as unknown as { __id?: string }).__id ?? 'addr';
  return `${prefix}-${name}`;
}

function AddressCreateForm({ onDone, isDefault }: { onDone: () => void; isDefault: boolean }) {
  const create = useCreateAddress();
  const form = useForm<AddressValues>({ resolver: zodResolver(addressSchema), defaultValues: emptyValues });
  (form as unknown as { __id?: string }).__id = 'new';

  return (
    <Card>
      <CardHeader>
        <CardTitle>New address</CardTitle>
        <CardDescription>Add a shipping address to your account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            create.mutate(toInput(values, isDefault), {
              onSuccess: () => {
                form.reset(emptyValues);
                onDone();
              },
            });
          })}
        >
          <AddressFields disabled={create.isPending} form={form} />
          {create.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not save address</AlertTitle>
              <AlertDescription>{create.error.message}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex gap-2">
            <Button disabled={create.isPending} type="submit">
              {create.isPending ? <LoaderCircle className="animate-spin" /> : null}
              Save address
            </Button>
            <Button disabled={create.isPending} onClick={onDone} type="button" variant="outline">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function AddressEditForm({ address, onDone }: { address: Address; onDone: () => void }) {
  const update = useUpdateAddress();
  const form = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: address.label,
      recipient: address.recipient,
      line1: address.line1,
      line2: address.line2 ?? '',
      city: address.city,
      region: address.region,
      postalCode: address.postalCode,
      country: address.country,
      phoneNumber: address.phoneNumber ?? '',
    },
  });
  (form as unknown as { __id?: string }).__id = address.id;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit address</CardTitle>
        <CardDescription>Update this shipping address.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            update.mutate(
              { addressId: address.id, input: toInput(values, address.isDefault) },
              { onSuccess: onDone },
            );
          })}
        >
          <AddressFields disabled={update.isPending} form={form} />
          {update.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not update address</AlertTitle>
              <AlertDescription>{update.error.message}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex gap-2">
            <Button disabled={update.isPending} type="submit">
              {update.isPending ? <LoaderCircle className="animate-spin" /> : null}
              Save changes
            </Button>
            <Button disabled={update.isPending} onClick={onDone} type="button" variant="outline">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function AddressesPage() {
  const { data: addresses = [], isPending, isError, error, refetch } = useAddresses();
  const deleteAddress = useDeleteAddress();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const editing = addresses.find((a) => a.id === editingId) ?? null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Addresses</CardTitle>
            <CardDescription>Save addresses for faster checkout.</CardDescription>
          </div>
          {!creating && editingId === null ? (
            <Button onClick={() => setCreating(true)} size="sm" variant="outline">
              <Plus />
              Add address
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {isPending ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              Loading addresses...
            </div>
          ) : isError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not load addresses</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>{error.message}</p>
                <Button onClick={() => void refetch()} size="sm" variant="outline">
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : addresses.length === 0 && !creating ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MapPin className="size-6" />
              </span>
              <div>
                <p className="font-medium">No saved addresses</p>
                <p className="text-sm text-muted-foreground">Add an address to use at checkout.</p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {addresses.map((address) => (
                <li className="rounded-2xl border p-4" key={address.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2 font-medium">
                        <span>{address.label}</span>
                        {address.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                      </div>
                      {addressLines(address).map((line) => (
                        <p className="text-muted-foreground" key={line}>
                          {line}
                        </p>
                      ))}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        aria-label={`Edit ${address.label}`}
                        onClick={() => {
                          setCreating(false);
                          setEditingId(address.id);
                        }}
                        size="icon-sm"
                        variant="ghost"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        aria-label={`Delete ${address.label}`}
                        disabled={deleteAddress.isPending && confirmDeleteId === address.id}
                        onClick={() => {
                          if (confirmDeleteId !== address.id) {
                            setConfirmDeleteId(address.id);
                            return;
                          }
                          deleteAddress.mutate(address.id, {
                            onSettled: () => setConfirmDeleteId(null),
                          });
                        }}
                        size="icon-sm"
                        variant="ghost"
                      >
                        {deleteAddress.isPending && confirmDeleteId === address.id ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <Trash2 />
                        )}
                      </Button>
                    </div>
                  </div>
                  {confirmDeleteId === address.id && !deleteAddress.isPending ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Click delete again to confirm.
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {creating ? <AddressCreateForm isDefault={addresses.length === 0} onDone={() => setCreating(false)} /> : null}
      {editing ? <AddressEditForm address={editing} onDone={() => setEditingId(null)} /> : null}
    </div>
  );
}
