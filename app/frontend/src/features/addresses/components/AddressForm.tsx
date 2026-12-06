import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle } from 'lucide-react';
import { Controller, useForm, type Control, type FieldPath } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { addressFormSchema, toCreateAddressInput, type AddressFormValues } from '../schemas';
import { useCreateAddress } from '../use-addresses';

const EMPTY_ADDRESS: AddressFormValues = {
  recipient: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
  phoneNumber: '',
};

type TextFieldProps = {
  control: Control<AddressFormValues>;
  name: FieldPath<AddressFormValues>;
  label: string;
  className?: string;
  autoComplete?: string;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
  type?: React.HTMLInputTypeAttribute;
};

function TextField({
  control,
  name,
  label,
  className,
  autoComplete,
  placeholder,
  disabled,
  maxLength,
  type,
}: TextFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field className={className} data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
          <Input
            {...field}
            aria-invalid={fieldState.invalid}
            autoComplete={autoComplete}
            disabled={disabled}
            id={field.name}
            maxLength={maxLength}
            placeholder={placeholder}
            type={type}
          />
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}

type AddressFormProps = {
  /** The first saved address becomes the account default. */
  isDefault: boolean;
  onCreated: (addressId: string) => void;
  onCancel?: () => void;
};

/** Collects a shipping address and saves it to the user's address book. */
export function AddressForm({ isDefault, onCreated, onCancel }: AddressFormProps) {
  const createAddress = useCreateAddress();
  const { control, handleSubmit, reset } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: EMPTY_ADDRESS,
    mode: 'onBlur',
  });

  const disabled = createAddress.isPending;

  const onSubmit = handleSubmit((values) => {
    createAddress.mutate(toCreateAddressInput(values, isDefault), {
      onSuccess: (address) => {
        reset(EMPTY_ADDRESS);
        onCreated(address.id);
      },
    });
  });

  return (
    <form className="space-y-4" noValidate onSubmit={onSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          autoComplete="name"
          className="sm:col-span-2"
          control={control}
          disabled={disabled}
          label="Recipient"
          name="recipient"
          placeholder="Jane Doe"
        />
        <TextField
          autoComplete="address-line1"
          className="sm:col-span-2"
          control={control}
          disabled={disabled}
          label="Address line 1"
          name="line1"
          placeholder="123 Main Street"
        />
        <TextField
          autoComplete="address-line2"
          className="sm:col-span-2"
          control={control}
          disabled={disabled}
          label="Address line 2 (optional)"
          name="line2"
          placeholder="Apartment, suite, unit, etc."
        />
        <TextField
          autoComplete="address-level2"
          control={control}
          disabled={disabled}
          label="City"
          name="city"
          placeholder="San Francisco"
        />
        <TextField
          autoComplete="address-level1"
          control={control}
          disabled={disabled}
          label="State / region"
          name="region"
          placeholder="CA"
        />
        <TextField
          autoComplete="postal-code"
          control={control}
          disabled={disabled}
          label="Postal code"
          name="postalCode"
          placeholder="94103"
        />
        <TextField
          autoComplete="country"
          control={control}
          disabled={disabled}
          label="Country"
          maxLength={2}
          name="country"
          placeholder="US"
        />
        <TextField
          autoComplete="tel"
          className="sm:col-span-2"
          control={control}
          disabled={disabled}
          label="Phone (optional)"
          name="phoneNumber"
          placeholder="+15550100000"
          type="tel"
        />
      </div>

      {createAddress.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not save your address</AlertTitle>
          <AlertDescription>{createAddress.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        <Button disabled={disabled} type="submit">
          {disabled && <LoaderCircle className="animate-spin" />}
          {disabled ? 'Saving…' : 'Save address'}
        </Button>
        {onCancel !== undefined && (
          <Button disabled={disabled} onClick={onCancel} type="button" variant="outline">
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
