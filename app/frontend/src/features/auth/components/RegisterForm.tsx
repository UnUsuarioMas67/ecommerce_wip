import { zodResolver } from '@hookform/resolvers/zod';
import {
  CalendarDays,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { useController, useForm } from 'react-hook-form';

import type { ComponentProps } from 'react';
import type { Control, FieldPath } from 'react-hook-form';
import type { LucideIcon } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useRegister } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api';

import type { RegisterFormValues } from '@/features/auth/schemas';
import { registerSchema } from '@/features/auth/schemas';

type TextFieldProps = {
  control: Control<RegisterFormValues>;
  name: FieldPath<RegisterFormValues>;
  label: string;
  icon: LucideIcon;
  hint?: string;
  onValueChange?: () => void;
} & Omit<ComponentProps<'input'>, 'name' | 'onChange'>;

function TextField({
  control,
  name,
  label,
  icon: Icon,
  hint,
  onValueChange,
  ...inputProps
}: TextFieldProps) {
  const { field, fieldState } = useController({ control, name });

  return (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          {...field}
          {...inputProps}
          aria-invalid={fieldState.invalid}
          className="h-9 pl-9"
          id={field.name}
          onChange={(event) => {
            field.onChange(event);
            onValueChange?.();
          }}
        />
      </div>
      <FieldError errors={[fieldState.error]} />
      {hint !== undefined && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}

type RegisterFormProps = {
  onSuccess: () => void;
  onLoginClick: () => void;
};

export function RegisterForm({ onSuccess, onLoginClick }: RegisterFormProps) {
  const register = useRegister();
  const { control, handleSubmit } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      birthDate: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onBlur',
  });

  const errorMessage = register.isError
    ? register.error instanceof ApiError && register.error.status > 0
      ? register.error.message
      : 'Could not reach the API. Is the backend running?'
    : null;

  const onSubmit = handleSubmit((values) => {
    register.mutate(values, { onSuccess });
  });

  function clearRequestError() {
    if (register.isError) {
      register.reset();
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={onSubmit}>
      <div className="grid grid-cols-2 gap-4">
        <TextField
          autoComplete="given-name"
          control={control}
          disabled={register.isPending}
          icon={User}
          label="First name"
          name="firstName"
          onValueChange={clearRequestError}
          placeholder="Jane"
        />
        <TextField
          autoComplete="family-name"
          control={control}
          disabled={register.isPending}
          icon={User}
          label="Last name"
          name="lastName"
          onValueChange={clearRequestError}
          placeholder="Doe"
        />
      </div>

      <TextField
        autoComplete="email"
        control={control}
        disabled={register.isPending}
        icon={Mail}
        label="Email"
        name="email"
        onValueChange={clearRequestError}
        placeholder="you@example.com"
        type="email"
      />

      <TextField
        autoComplete="tel"
        control={control}
        disabled={register.isPending}
        icon={Phone}
        label="Phone number"
        name="phoneNumber"
        onValueChange={clearRequestError}
        placeholder="+15550100000"
        type="tel"
      />

      <TextField
        autoComplete="bday"
        control={control}
        disabled={register.isPending}
        icon={CalendarDays}
        label="Birth date"
        name="birthDate"
        onValueChange={clearRequestError}
        type="date"
      />

      <TextField
        autoComplete="new-password"
        control={control}
        disabled={register.isPending}
        hint="At least 8 characters with uppercase, lowercase, a number and a symbol."
        icon={LockKeyhole}
        label="Password"
        name="password"
        onValueChange={clearRequestError}
        placeholder="••••••••"
        type="password"
      />

      <TextField
        autoComplete="new-password"
        control={control}
        disabled={register.isPending}
        icon={LockKeyhole}
        label="Confirm password"
        name="confirmPassword"
        onValueChange={clearRequestError}
        placeholder="••••••••"
        type="password"
      />

      {errorMessage !== null && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Registration failed</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <Button className="h-10 w-full" disabled={register.isPending} size="lg" type="submit">
        {register.isPending && <LoaderCircle className="animate-spin" />}
        {register.isPending ? 'Creating account…' : 'Create client account'}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Button
          className="h-auto p-0"
          disabled={register.isPending}
          onClick={onLoginClick}
          type="button"
          variant="link"
        >
          Sign in
        </Button>
      </p>
    </form>
  );
}
