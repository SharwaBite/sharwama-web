"use client";

import { create } from "zustand";
import type { MockMenuItem } from "@/mocks/menu";

interface CartUiState {
  isCartOpen: boolean;
  selectedMenuItem: MockMenuItem | null;

  openOptionSheet: (item: MockMenuItem) => void;
  closeOptionSheet: () => void;
  openCart: () => void;
  closeCart: () => void;
}

/**
 * UI-only cart state. Cart contents, pricing, promos, and availability live
 * on the server and are read through TanStack Query (`useCart`).
 */
export const useCartStore = create<CartUiState>((set) => ({
  isCartOpen: false,
  selectedMenuItem: null,

  openOptionSheet: (item) => set({ selectedMenuItem: item }),
  closeOptionSheet: () => set({ selectedMenuItem: null }),
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
}));
