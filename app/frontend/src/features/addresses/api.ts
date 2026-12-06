import type { Address, CreateAddressInput } from '@ecommerce/schemas';

import { api } from '@/lib/api';

export async function fetchAddresses(signal?: AbortSignal): Promise<Address[]> {
  const { data } = await api.get<{ addresses: Address[] }>('/addresses', { signal });
  return data.addresses;
}

export async function createAddress(input: CreateAddressInput): Promise<Address> {
  const { data } = await api.post<{ address: Address }>('/addresses', input);
  return data.address;
}
