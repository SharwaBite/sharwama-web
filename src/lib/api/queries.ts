"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
  cart: ["cart"] as const,
  orders: ["orders"] as const,
  order: (key: string) => ["order", key] as const,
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
    optionGroups: item.optionGroups,
  };
}

// ============================================================================
// CART
// ============================================================================

export interface ApiCartOption {
  id: string;
  name: string;
  groupId?: string;
  groupName?: string;
  priceDelta: number;
  isAvailable?: boolean;
}

export interface ApiCartItem {
  id: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  cutoutUrl?: string | null;
  basePrice: number;
  optionsPrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  notes?: string | null;
  selectedOptionIds: string[];
  selectedOptions: ApiCartOption[];
  isAvailable: boolean;
  unavailableOptions?: unknown[];
  issues?: string[];
}

export interface ApiCartPromo {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minOrder: number;
  discount: number;
  valid: boolean;
}

export interface ApiDeliveryZone {
  id: string;
  name: string;
  areas: string[];
  fee: number;
  isActive: boolean;
}

export interface ApiCart {
  id: string;
  cartToken?: string;
  userId?: string | null;
  orderType: "DELIVERY" | "PICKUP";
  zoneId?: string | null;
  deliveryZone?: ApiDeliveryZone | null;
  promo?: ApiCartPromo | null;
  items: ApiCartItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  isStoreOpen: boolean;
  minOrderAmount: number;
  meetsMinOrder: boolean;
  hasUnavailableItems: boolean;
  canCheckout: boolean;
  warnings: string[];
  updatedAt: string;
}

function useInvalidateCart() {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
  };
}

export function useCart() {
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: () => authFetch<ApiCart>("/api/cart"),
    staleTime: 0,
  });
}

export function useAddCartItem() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: (payload: {
      menuItemId: string;
      optionIds?: string[];
      quantity: number;
      notes?: string;
    }) =>
      authFetch<ApiCart>("/api/cart/items", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateCartItem() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: ({
      itemId,
      quantity,
      optionIds,
      notes,
    }: {
      itemId: string;
      quantity?: number;
      optionIds?: string[];
      notes?: string;
    }) =>
      authFetch<ApiCart>(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity, optionIds, notes }),
      }),
    onSuccess: invalidate,
  });
}

export function useRemoveCartItem() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: (itemId: string) =>
      authFetch<ApiCart>(`/api/cart/items/${itemId}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useClearCart() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: () => authFetch<ApiCart>("/api/cart", { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useSetCartDelivery() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: ({
      type,
      zoneId,
    }: {
      type: "DELIVERY" | "PICKUP";
      zoneId?: string | null;
    }) =>
      authFetch<ApiCart>("/api/cart/delivery", {
        method: "PUT",
        body: JSON.stringify({ type, zoneId }),
      }),
    onSuccess: invalidate,
  });
}

export function useApplyPromo() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: (code: string) =>
      authFetch<ApiCart>("/api/cart/promo", {
        method: "POST",
        body: JSON.stringify({ code }),
      }),
    onSuccess: invalidate,
  });
}

export function useRemovePromo() {
  const invalidate = useInvalidateCart();

  return useMutation({
    mutationFn: () =>
      authFetch<ApiCart>("/api/cart/promo", { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useZones() {
  return useQuery({
    queryKey: queryKeys.zones,
    queryFn: () => authFetch<ApiDeliveryZone[]>("/api/delivery-zones"),
    staleTime: 60_000,
  });
}

// ============================================================================
// ORDERS
// ============================================================================

export type ApiOrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "PICKED_UP"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED";

export interface ApiOrderLine {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  notes?: string | null;
  selectedOptions?: unknown;
}

export interface ApiOrderPayment {
  id: string;
  provider: string;
  providerReference: string;
  checkoutUrl?: string | null;
  status: "PENDING" | "SUCCEEDED" | "FAILED";
  amount: number;
  paidAmount?: number | null;
  needsReview: boolean;
  reviewReason?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface ApiOrderHistoryEntry {
  id: string;
  fromStatus: ApiOrderStatus | null;
  toStatus: ApiOrderStatus;
  source: string;
  note?: string | null;
  createdAt: string;
}

export interface ApiOrder {
  id: string;
  orderNumber: number;
  publicToken: string;
  type: "DELIVERY" | "PICKUP";
  status: ApiOrderStatus;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  notes?: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  promoCode?: string | null;
  deliveryZoneName?: string | null;
  deliveryStreet?: string | null;
  deliveryLandmark?: string | null;
  riderName?: string | null;
  riderPhone?: string | null;
  placedAt: string;
  paidAt?: string | null;
  expiresAt: string;
  updatedAt: string;
  items: ApiOrderLine[];
  payments: ApiOrderPayment[];
  history: ApiOrderHistoryEntry[];
}

export interface CreateOrderResponse {
  order: ApiOrder;
  payment?: {
    paymentId: string;
    checkoutId?: string;
    checkoutUrl?: string;
    status: string;
  } | null;
  idempotentReplay?: boolean;
}

export function useOrder(idOrToken: string, accessToken?: string) {
  return useQuery({
    queryKey: queryKeys.order(idOrToken),
    queryFn: () =>
      authFetch<ApiOrder>(
        `/api/orders/${encodeURIComponent(idOrToken)}${
          accessToken ? `?token=${encodeURIComponent(accessToken)}` : ""
        }`,
      ),
    refetchInterval: 10_000,
    enabled: Boolean(idOrToken),
  });
}

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: () => authFetch<ApiOrder[]>("/api/orders/me"),
    enabled,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      idempotencyKey,
      ...payload
    }: {
      idempotencyKey: string;
      cartId: string;
      customer: { name: string; phone: string; email?: string };
      address?: { street: string; landmark?: string };
      notes?: string;
    }) =>
      authFetch<CreateOrderResponse>("/api/orders", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
  });
}

export function useCancelCustomerOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      token,
      reason,
    }: {
      id: string;
      token?: string;
      reason?: string;
    }) =>
      authFetch<ApiOrder>(
        `/api/orders/${encodeURIComponent(id)}/cancel${
          token ? `?token=${encodeURIComponent(token)}` : ""
        }`,
        {
          method: "POST",
          body: JSON.stringify(reason ? { reason } : {}),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["order"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
  });
}

