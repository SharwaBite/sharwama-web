"use client";

import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@/lib/api/session";
import type { MockMenuItem } from "@/mocks/menu";

export interface ApiMenuOption {
  id: string;
  name: string;
  priceDelta: number;
  imageUrl?: string | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface ApiMenuOptionGroup {
  id: string;
  name: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: ApiMenuOption[];
}

export interface ApiMenuItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string | null;
  basePrice: number;
  imageUrl?: string | null;
  cutoutUrl?: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  optionGroups: ApiMenuOptionGroup[];
}

export interface ApiMenuCategory {
  id: string;
  name: string;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  items: ApiMenuItem[];
}

export interface ApiMenuResponse {
  categories: ApiMenuCategory[];
}

export interface StoreSettings {
  isOpen: boolean;
  isOpenOverride: boolean | null;
  minOrderAmount: number;
  shopPhone: string | null;
  shopAddress: string | null;
  statusNote?: string | null;
  closedMessage?: string | null;
}

export const queryKeys = {
  menu: ["menu"] as const,
  storeSettings: ["store-settings"] as const,
  zones: ["delivery-zones"] as const,
};

export function useMenu() {
  return useQuery({
    queryKey: queryKeys.menu,
    queryFn: () => authFetch<ApiMenuResponse>("/api/menu"),
    staleTime: 60_000,
  });
}

export function useStoreSettings() {
  return useQuery({
    queryKey: queryKeys.storeSettings,
    queryFn: () => authFetch<StoreSettings>("/api/store-settings"),
    staleTime: 30_000,
  });
}

const FALLBACK_IMAGE = "/shawarma-cutout.png";

export function categoryKey(name: string): MockMenuItem["categoryId"] {
  const normalized = name.toLowerCase();
  if (normalized.includes("drink")) return "drinks";
  if (normalized.includes("combo")) return "combos";
  return "shawarma";
}

export function toMockMenuItem(
  item: ApiMenuItem,
  categoryName: string,
): MockMenuItem {
  const sizeGroup = item.optionGroups.find((group) =>
    group.name.toLowerCase().includes("size"),
  );
  const largeOption = sizeGroup?.options.find((option) =>
    option.name.toLowerCase().includes("large"),
  );

  return {
    id: item.id,
    categoryId: categoryKey(categoryName),
    name: item.name,
    shortTitle: item.name.toUpperCase(),
    description: item.description ?? "",
    priceKobo: item.basePrice,
    largePriceKobo: largeOption
      ? item.basePrice + largeOption.priceDelta
      : undefined,
    imageUrl: item.imageUrl ?? FALLBACK_IMAGE,
    isFeatured: item.isFeatured,
    isBestSeller: false,
    isAvailable: item.isAvailable,
  };
}
