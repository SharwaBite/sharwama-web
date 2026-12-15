"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  TicketPercent,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatKobo } from "@/lib/money";
import { ApiError } from "@/lib/api/session";
import {
  useApplyPromo,
  useCart,
  useRemoveCartItem,
  useRemovePromo,
  useUpdateCartItem,
  type ApiCartItem,
} from "@/lib/api/queries";
import { useCartStore } from "@/hooks/use-cart";

function lineOptions(line: ApiCartItem): string {
  const options = (line.selectedOptions ?? []).map((option) => option.name);
  if (line.notes) options.push(`Note: ${line.notes}`);
  return options.join(", ");
}

export function CartDrawer() {
  const isCartOpen = useCartStore((s) => s.isCartOpen);
  const openCart = useCartStore((s) => s.openCart);
  const closeCart = useCartStore((s) => s.closeCart);

  const cartQuery = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const applyPromo = useApplyPromo();
  const removePromo = useRemovePromo();

  const [promoInput, setPromoInput] = useState("");

  const cart = cartQuery.data;
  const items = cart?.items ?? [];
  const totalCount = cart?.itemCount ?? 0;
  const unavailable = items.filter(
    (line) => !line.isAvailable || (line.issues?.length ?? 0) > 0,
  );
  const busyItemId = updateItem.isPending
    ? updateItem.variables?.itemId
    : removeItem.isPending
      ? removeItem.variables
      : undefined;

  const errorMessage = (error: unknown, fallback: string) =>
    error instanceof ApiError ? error.message : fallback;

  const changeQuantity = (line: ApiCartItem, delta: number) => {
    const nextQuantity = line.quantity + delta;

    if (nextQuantity <= 0) {
      removeItem.mutate(line.id, {
        onError: (error) =>
          toast.error(errorMessage(error, "Could not remove the item.")),
      });
      return;
    }

    updateItem.mutate(
      { itemId: line.id, quantity: nextQuantity },
      {
        onError: (error) =>
          toast.error(errorMessage(error, "Could not update the quantity.")),
      },
    );
  };

  const submitPromo = (event: React.FormEvent) => {
    event.preventDefault();
    const code = promoInput.trim();
    if (!code) return;

    applyPromo.mutate(code, {
      onSuccess: () => {
        setPromoInput("");
        toast.success("Promo code applied.");
      },
      onError: (error) =>
        toast.error(
          errorMessage(error, "This code is invalid or has expired."),
        ),
    });
  };

  return (
    <>
      {/* Mobile sticky cart pill */}
      {totalCount > 0 && !isCartOpen && (
        <div className="fixed inset-x-4 bottom-4 z-40 md:hidden">
          <button
            type="button"
            onClick={openCart}
            className="flex w-full cursor-pointer items-center justify-between rounded-full bg-[#111C24] p-2 pr-5 text-white shadow-xl transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex -space-x-2 overflow-hidden pl-1">
                {items.slice(0, 3).map((line) => (
                  <div
                    key={line.id}
                    className="relative size-9 overflow-hidden rounded-full border-2 border-[#111C24] bg-stone-700"
                  >
                    <Image
                      src={line.imageUrl}
                      alt=""
                      fill
                      sizes="36px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
              <div className="text-left">
                <span className="block text-xs font-bold">
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                </span>
                <span className="block text-xs font-semibold text-[#F97316] tabular-nums">
                  {formatKobo(cart?.subtotal ?? 0)}
                </span>
              </div>
            </div>
            <span className="rounded-full bg-[#F97316] px-4 py-2 text-xs font-bold text-white">
              My Order
            </span>
          </button>
        </div>
      )}

      {isCartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="my-order-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs sm:p-4"
          onClick={closeCart}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full flex-col bg-white p-6 shadow-2xl sm:max-w-[400px] sm:rounded-[28px] sm:p-7"
          >
            <div className="flex items-center justify-between">
              <h2
                id="my-order-title"
                className="text-lg font-extrabold text-[#111C24]"
              >
                My Order
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-stone-400 tabular-nums">
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                </span>
                <button
                  type="button"
                  onClick={closeCart}
                  aria-label="Close My Order"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 text-[#111C24] transition-colors hover:bg-stone-100"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {cartQuery.isLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-6 animate-spin text-[#F97316]" />
              </div>
            ) : cartQuery.isError ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
                <p className="text-sm font-semibold text-[#111C24]">
                  Could not load your cart.
                </p>
                <button
                  type="button"
                  onClick={() => void cartQuery.refetch()}
                  className="h-10 rounded-full bg-[#F97316] px-5 text-xs font-bold text-white"
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex size-18 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
                  <ShoppingBag className="size-8 stroke-[1.75]" />
                </div>
                <p className="text-base font-bold text-[#111C24]">
                  Your order is empty
                </p>
                <p className="mt-1 max-w-xs text-xs text-stone-400">
                  Pick a fresh shawarma or combo from the menu to get started.
                </p>
                <Link
                  href="/#menu"
                  onClick={closeCart}
                  className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-7 text-xs font-bold text-white shadow-[0_8px_20px_-4px_rgba(249,115,22,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-[#EA580C]"
                >
                  Browse the menu
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-5 flex-1 space-y-3.5 overflow-y-auto pr-0.5">
                  {unavailable.map((line) => (
                    <div
                      key={`unavailable-${line.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#B45309]/40 bg-[#FFEDD5] p-3 text-xs"
                    >
                      <div className="flex items-center gap-2 text-[#9A3412]">
                        <AlertTriangle className="size-4 shrink-0" />
                        <span className="font-semibold">
                          {line.name} is no longer available.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem.mutate(line.id)}
                        className="shrink-0 cursor-pointer font-bold text-[#B91C1C] underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}

                  {items.map((line) => {
                    const options = lineOptions(line);
                    const isBusy = busyItemId === line.id;

                    return (
                      <div
                        key={line.id}
                        className="flex items-center justify-between gap-3.5 rounded-[20px] border border-dashed border-stone-200 bg-white p-3.5"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="relative size-15 shrink-0 overflow-hidden rounded-full bg-[#FDF8F0]">
                            <Image
                              src={line.imageUrl}
                              alt={line.name}
                              fill
                              sizes="60px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold text-[#111C24] sm:text-sm">
                              {line.name}
                            </h3>
                            {options && (
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-400">
                                {options}
                              </p>
                            )}
                            <span className="mt-2 block text-xs font-extrabold text-[#F97316] tabular-nums">
                              {formatKobo(line.lineTotal)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 self-end">
                          <button
                            type="button"
                            onClick={() => changeQuantity(line, 1)}
                            disabled={isBusy}
                            aria-label={`Increase ${line.name}`}
                            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-stone-100 text-[#111C24] hover:bg-stone-200 disabled:opacity-50"
                          >
                            <Plus className="size-3 stroke-[2.5]" />
                          </button>
                          <span className="min-w-3 text-center text-xs font-bold text-[#111C24] tabular-nums">
                            {isBusy ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              line.quantity
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(line, -1)}
                            disabled={isBusy}
                            aria-label={`Decrease ${line.name}`}
                            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-stone-100 text-[#111C24] hover:bg-stone-200 disabled:opacity-50"
                          >
                            <Minus className="size-3 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-2">
                  <div className="border-y border-dashed border-stone-200 py-3.5">
                    {cart?.promo ? (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                          PROMOCODE
                        </span>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111C24]">
                          <TicketPercent className="size-4" />
                          <span>{cart.promo.code.toLowerCase()}</span>
                          <button
                            type="button"
                            onClick={() =>
                              removePromo.mutate(undefined, {
                                onError: (error) =>
                                  toast.error(
                                    errorMessage(
                                      error,
                                      "Could not remove the promo code.",
                                    ),
                                  ),
                              })
                            }
                            aria-label="Remove promo code"
                            className="ml-1 cursor-pointer text-stone-400 hover:text-[#B91C1C]"
                          >
                            &times;
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form
                        onSubmit={submitPromo}
                        className="flex items-center justify-between gap-2"
                      >
                        <label
                          htmlFor="my-order-promo"
                          className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase"
                        >
                          PROMOCODE
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            id="my-order-promo"
                            type="text"
                            value={promoInput}
                            onChange={(event) =>
                              setPromoInput(event.target.value)
                            }
                            placeholder="WELCOME10"
                            className="h-7 w-28 rounded-full border border-dashed border-stone-300 bg-[#FFFBF5] px-2.5 text-xs font-semibold text-[#111C24] uppercase placeholder:text-stone-400 focus:border-[#F97316] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={applyPromo.isPending}
                            className="h-7 cursor-pointer rounded-full bg-[#111C24] px-3 text-[11px] font-bold text-white hover:bg-[#F97316] disabled:opacity-60"
                          >
                            {applyPromo.isPending ? "..." : "Apply"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  {cart?.warnings?.map((warning) => (
                    <p
                      key={warning}
                      className="mt-2 text-[11px] font-medium text-[#B45309]"
                    >
                      {warning}
                    </p>
                  ))}

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between text-stone-500">
                      <span className="font-semibold tracking-wider uppercase">
                        Subtotal
                      </span>
                      <span className="font-semibold text-[#111C24] tabular-nums">
                        {formatKobo(cart?.subtotal ?? 0)}
                      </span>
                    </div>

                    {(cart?.discount ?? 0) > 0 && (
                      <div className="flex items-center justify-between text-[#15803D]">
                        <span className="font-semibold tracking-wider uppercase">
                          Discount
                        </span>
                        <span className="font-semibold tabular-nums">
                          -{formatKobo(cart?.discount ?? 0)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-stone-500">
                      <span className="font-semibold tracking-wider uppercase">
                        Delivery
                      </span>
                      <span className="font-semibold text-[#111C24] tabular-nums">
                        {(cart?.deliveryFee ?? 0) > 0
                          ? formatKobo(cart?.deliveryFee ?? 0)
                          : "Free"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-sm font-extrabold text-[#111C24]">
                      <span className="tracking-wider uppercase">Total</span>
                      <span className="text-base tabular-nums">
                        {formatKobo(cart?.total ?? 0)}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={cart?.canCheckout ? "/checkout" : "#"}
                    onClick={(event) => {
                      if (!cart?.canCheckout) {
                        event.preventDefault();
                        return;
                      }
                      closeCart();
                    }}
                    aria-disabled={!cart?.canCheckout}
                    className={`mt-6 flex h-13 w-full items-center justify-center rounded-full bg-[#F97316] px-6 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(249,115,22,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] ${
                      cart?.canCheckout
                        ? ""
                        : "pointer-events-none opacity-50"
                    }`}
                  >
                    Go to checkout
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
