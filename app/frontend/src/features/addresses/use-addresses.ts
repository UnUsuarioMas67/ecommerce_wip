import type { Address, CreateAddressInput, UpdateAddressInput } from '@ecommerce/schemas';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createAddress, deleteAddress, fetchAddresses, updateAddress } from './api';

export const addressKeys = {
  list: ['addresses', 'list'] as const,
};

/** The signed-in user's saved shipping addresses. */
export function useAddresses() {
  return useQuery({
    queryKey: addressKeys.list,
    queryFn: ({ signal }) => fetchAddresses(signal),
    staleTime: 60_000,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAddressInput) => createAddress(input),
    onSuccess: (address) => {
      // Show the new address immediately, then reconcile with the server list.
      queryClient.setQueryData<Address[]>(addressKeys.list, (previous) =>
        previous === undefined ? [address] : [...previous, address],
      );
      void queryClient.invalidateQueries({ queryKey: addressKeys.list });
    },
  });
}

export function useUpdateAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ addressId, input }: { addressId: string; input: UpdateAddressInput }) =>
      updateAddress(addressId, input),
    onSuccess: (address) => {
      queryClient.setQueryData<Address[]>(addressKeys.list, (previous) =>
        previous?.map((item) => (item.id === address.id ? address : item)),
      );
      void queryClient.invalidateQueries({ queryKey: addressKeys.list });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (addressId: string) => deleteAddress(addressId),
    onSuccess: (_void, addressId) => {
      queryClient.setQueryData<Address[]>(addressKeys.list, (previous) =>
        previous?.filter((item) => item.id !== addressId),
      );
      void queryClient.invalidateQueries({ queryKey: addressKeys.list });
    },
  });
}
