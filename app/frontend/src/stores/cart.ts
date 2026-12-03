import { create } from 'zustand';

type CartUiState = {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setCartOpen: (isOpen: boolean) => void;
};

/** Visibility of the cart sidebar, shared by the header button and the sheet. */
export const useCartUiStore = create<CartUiState>()((set) => ({
  isOpen: false,
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  setCartOpen: (isOpen) => set({ isOpen }),
}));
