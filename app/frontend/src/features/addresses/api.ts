import type { Address, CreateAddressInput, UpdateAddressInput } from '@ecommerce/schemas';

import { api } from '@/lib/api';

export async function fetchAddresses(signal?: AbortSignal): Promise<Address[]> {
  const { data } = await api.get<{ addresses: Address[] }>('/addresses', { signal });
  return data.addresses;
}

export async function createAddress(input: CreateAddressInput): Promise<Address> {
  const { data } = await api.post<{ address: Address }>('/addresses', input);
  return data.address;
}

export async function updateAddress(
  addressId: string,
  input: UpdateAddressInput,
): Promise<Address> {
  const { data } = await api.patch<{ address: Address }>(`/addresses/${addressId}`, input);
  return data.address;
}

export async function deleteAddress(addressId: string): Promise<void> {
  await api.delete(`/addresses/${addressId}`);
}
