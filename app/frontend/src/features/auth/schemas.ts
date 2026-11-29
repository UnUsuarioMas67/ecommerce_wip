import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const nameSchema = z
  .string()
  .trim()
  .min(1, 'This field is required.')
  .max(50, 'Use at most 50 characters.');

// Mirrors the backend's CreateUserSchema: role is deliberately absent, so
// self-registration can only create client accounts.
export const registerSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+[1-9]\d{0,14}$/, 'Use international format, e.g. +15550100000.'),
    birthDate: z.iso.date().refine((date) => new Date(date).getTime() <= Date.now(), {
      message: 'Birth date cannot be in the future.',
    }),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .max(64, 'Use at most 64 characters.')
      .regex(/[A-Z]/, 'Include an uppercase letter.')
      .regex(/[a-z]/, 'Include a lowercase letter.')
      .regex(/\d/, 'Include a number.')
      .regex(/[^a-zA-Z\d]/, 'Include a special character.'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
