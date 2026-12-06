import type { CreateAddressInput } from '@ecommerce/schemas';
import { z } from 'zod';

function requiredText(label: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `Use at most ${max} characters.`);
}

/**
 * Mirrors the backend's CreateAddressSchema. The form keeps values as plain
 * strings and `toCreateAddressInput` normalizes them (uppercase country,
 * empty optional fields dropped) before the API call.
 */
export const addressFormSchema = z.object({
  recipient: requiredText('Recipient', 100),
  line1: requiredText('Address line 1', 200),
  line2: z.string().trim().max(200, 'Use at most 200 characters.'),
  city: requiredText('City', 100),
  region: requiredText('State / region', 100),
  postalCode: requiredText('Postal code', 20),
  country: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'Use a two-letter country code, e.g. US.'),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^\+[1-9]\d{0,14}$/.test(value),
      'Use international format, e.g. +15550100000.',
    ),
});

export type AddressFormValues = z.infer<typeof addressFormSchema>;

export function toCreateAddressInput(
  values: AddressFormValues,
  isDefault: boolean,
): CreateAddressInput {
  const line2 = values.line2.trim();
  const phoneNumber = values.phoneNumber.trim();

  return {
    label: 'Shipping',
    recipient: values.recipient,
    line1: values.line1,
    ...(line2 === '' ? {} : { line2 }),
    city: values.city,
    region: values.region,
    postalCode: values.postalCode,
    country: values.country.toUpperCase(),
    ...(phoneNumber === '' ? {} : { phoneNumber }),
    isDefault,
  };
}
