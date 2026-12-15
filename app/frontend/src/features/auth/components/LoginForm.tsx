import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api';

import type { LoginFormValues } from '@/features/auth/schemas';
import { loginSchema } from '@/features/auth/schemas';
import type { AuthResponse } from '@ecommerce/schemas';

type LoginFormProps = {
  onSuccess: (data: AuthResponse) => void;
  onRegisterClick: () => void;
};

export function LoginForm({ onSuccess, onRegisterClick }: LoginFormProps) {
  const login = useLogin();
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
  });

  const errorMessage = login.isError
    ? login.error instanceof ApiError && login.error.status > 0
      ? login.error.message
      : 'Could not reach the API. Is the backend running?'
    : null;

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, { onSuccess });
  });

  function clearRequestError() {
    if (login.isError) {
      login.reset();
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={onSubmit}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Email</FieldLabel>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="email"
                className="h-9 pl-9"
                disabled={login.isPending}
                id={field.name}
                placeholder="you@example.com"
                type="email"
                onChange={(event) => {
                  field.onChange(event);
                  clearRequestError();
                }}
              />
            </div>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Password</FieldLabel>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="current-password"
                className="h-9 pl-9"
                disabled={login.isPending}
                id={field.name}
                placeholder="••••••••"
                type="password"
                onChange={(event) => {
                  field.onChange(event);
                  clearRequestError();
                }}
              />
            </div>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />

      {errorMessage !== null && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Sign in failed</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <Button className="h-10 w-full" disabled={login.isPending} size="lg" type="submit">
        {login.isPending && <LoaderCircle className="animate-spin" />}
        {login.isPending ? 'Signing in…' : 'Sign in'}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Need an account?{' '}
        <Button
          className="h-auto p-0"
          disabled={login.isPending}
          onClick={onRegisterClick}
          type="button"
          variant="link"
        >
          Register as a client
        </Button>
      </p>
    </form>
  );
}
