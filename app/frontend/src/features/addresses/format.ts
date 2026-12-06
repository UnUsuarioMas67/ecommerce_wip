import type { Address, AddressSnapshot } from '@ecommerce/schemas';

/** Address lines ready to render, with empty optional fields removed. */
export function addressLines(address: Address | AddressSnapshot): string[] {
  return [
    address.recipient,
    address.line1,
    address.line2,
    `${address.city}, ${address.region} ${address.postalCode}`,
    address.country,
    address.phoneNumber,
  ].filter((line): line is string => line !== undefined && line.length > 0);
}
