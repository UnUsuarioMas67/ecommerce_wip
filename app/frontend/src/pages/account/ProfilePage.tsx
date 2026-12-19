import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Save } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMe, useSession, useUpdateProfile } from '@/features/auth/use-auth';

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50),
  lastName: z.string().trim().min(1, 'Last name is required').max(50),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{1,14}$/, 'Use international format, e.g. +15550100000.'),
  birthDate: z
    .string()
    .min(1, 'Birth date is required')
    .refine((value) => new Date(value).getTime() <= Date.now(), {
      message: 'Birth date cannot be in the future',
    }),
});

type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'At least one uppercase letter')
      .regex(/[a-z]/, 'At least one lowercase letter')
      .regex(/\d/, 'At least one number')
      .regex(/[^a-zA-Z\d]/, 'At least one special character')
      .max(64),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const session = useSession();
  const { data: me } = useMe();
  const user = me ?? session?.user ?? null;
  const updateProfile = useUpdateProfile();
  const changePassword = useUpdateProfile();

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      birthDate: user?.birthDate ?? '',
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        birthDate: user.birthDate,
      });
    }
    // Only sync when the user identity/data loads changes from server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.firstName, user?.lastName, user?.phoneNumber, user?.birthDate]);

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
  });

  function onSaveProfile(values: ProfileValues) {
    updateProfile.mutate(values);
  }

  function onChangePassword(values: PasswordValues) {
    changePassword.mutate(
      {
        updatePassword: {
          oldPassword: values.oldPassword,
          newPassword: values.newPassword,
          confirmPassword: values.confirmPassword,
        },
      },
      {
        onSuccess: () => {
          passwordForm.reset({ oldPassword: '', newPassword: '', confirmPassword: '' });
        },
      },
    );
  }

  if (user === null) {
    return null;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal information.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" noValidate onSubmit={profileForm.handleSubmit(onSaveProfile)}>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!profileForm.formState.errors.firstName}>
                <FieldLabel htmlFor="firstName">First name</FieldLabel>
                <Input id="firstName" {...profileForm.register('firstName')} />
                <FieldError errors={[profileForm.formState.errors.firstName]} />
              </Field>
              <Field data-invalid={!!profileForm.formState.errors.lastName}>
                <FieldLabel htmlFor="lastName">Last name</FieldLabel>
                <Input id="lastName" {...profileForm.register('lastName')} />
                <FieldError errors={[profileForm.formState.errors.lastName]} />
              </Field>
            </FieldGroup>

            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!profileForm.formState.errors.phoneNumber}>
                <FieldLabel htmlFor="phoneNumber">Phone number</FieldLabel>
                <Input id="phoneNumber" placeholder="+15550100000" {...profileForm.register('phoneNumber')} />
                <FieldError errors={[profileForm.formState.errors.phoneNumber]} />
              </Field>
              <Field data-invalid={!!profileForm.formState.errors.birthDate}>
                <FieldLabel htmlFor="birthDate">Birth date</FieldLabel>
                <Input id="birthDate" type="date" {...profileForm.register('birthDate')} />
                <FieldError errors={[profileForm.formState.errors.birthDate]} />
              </Field>
            </FieldGroup>

            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input disabled id="email" value={user.email} readOnly />
            </Field>

            {updateProfile.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not update profile</AlertTitle>
                <AlertDescription>{updateProfile.error.message}</AlertDescription>
              </Alert>
            ) : null}
            {updateProfile.isSuccess ? (
              <Alert>
                <AlertTitle>Profile updated</AlertTitle>
                <AlertDescription>Your changes have been saved.</AlertDescription>
              </Alert>
            ) : null}

            <Button disabled={updateProfile.isPending} type="submit">
              {updateProfile.isPending ? <LoaderCircle className="animate-spin" /> : <Save />}
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>
            Use your current password to set a new one. You will stay signed in on this device.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" noValidate onSubmit={passwordForm.handleSubmit(onChangePassword)}>
            <Field data-invalid={!!passwordForm.formState.errors.oldPassword}>
              <FieldLabel htmlFor="oldPassword">Current password</FieldLabel>
              <Input id="oldPassword" type="password" autoComplete="current-password" {...passwordForm.register('oldPassword')} />
              <FieldError errors={[passwordForm.formState.errors.oldPassword]} />
            </Field>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!passwordForm.formState.errors.newPassword}>
                <FieldLabel htmlFor="newPassword">New password</FieldLabel>
                <Input id="newPassword" type="password" autoComplete="new-password" {...passwordForm.register('newPassword')} />
                <FieldError errors={[passwordForm.formState.errors.newPassword]} />
              </Field>
              <Field data-invalid={!!passwordForm.formState.errors.confirmPassword}>
                <FieldLabel htmlFor="confirmPassword">Confirm new password</FieldLabel>
                <Input id="confirmPassword" type="password" autoComplete="new-password" {...passwordForm.register('confirmPassword')} />
                <FieldError errors={[passwordForm.formState.errors.confirmPassword]} />
              </Field>
            </FieldGroup>

            {changePassword.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not change password</AlertTitle>
                <AlertDescription>{changePassword.error.message}</AlertDescription>
              </Alert>
            ) : null}
            {changePassword.isSuccess ? (
              <Alert>
                <AlertTitle>Password updated</AlertTitle>
                <AlertDescription>Your password has been changed.</AlertDescription>
              </Alert>
            ) : null}

            <Button disabled={changePassword.isPending} type="submit" variant="outline">
              {changePassword.isPending ? <LoaderCircle className="animate-spin" /> : null}
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
