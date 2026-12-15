"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Loader2, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { formatKobo } from "@/lib/money";
import { ApiError } from "@/lib/api/session";
import {
  toMockMenuItem,
  useAddCartItem,
  useCart,
  useMenu,
} from "@/lib/api/queries";
import type { MockMenuItem, MockMenuOptionGroup } from "@/mocks/menu";
import { useCartStore } from "@/hooks/use-cart";

function defaultSelection(
  groups: MockMenuOptionGroup[],
): Record<string, string[]> {
  const selection: Record<string, string[]> = {};

  for (const group of groups) {
    if (group.isRequired && group.minSelect >= 1) {
      const first = group.options.find((option) => option.isAvailable);
      if (first) selection[group.id] = [first.id];
    }
  }

  return selection;
}

function OptionSheetInner({
  item,
  onClose,
}: {
  item: MockMenuItem;
  onClose: () => void;
}) {
  const groups = item.optionGroups ?? [];
  const [selection, setSelection] = useState<Record<string, string[]>>(() =>
    defaultSelection(groups),
  );
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  const addItem = useAddCartItem();
  const openCart = useCartStore((state) => state.openCart);
  const menuQuery = useMenu();
  const cartQuery = useCart();

  const selectedIds = Object.values(selection).flat();
  const selectedOptions = groups.flatMap((group) =>
    group.options.filter((option) => selectedIds.includes(option.id)),
  );
  const optionsTotal = selectedOptions.reduce(
    (sum, option) => sum + option.priceDelta,
    0,
  );
  const unitPrice = item.priceKobo + optionsTotal;
  const liveTotal = unitPrice * quantity;

  const missingRequired = groups.some(
    (group) =>
      group.isRequired &&
      (selection[group.id]?.length ?? 0) < Math.max(1, group.minSelect),
  );

  const toggleOption = (group: MockMenuOptionGroup, optionId: string) => {
    setSelection((previous) => {
      const current = previous[group.id] ?? [];
      const isSelected = current.includes(optionId);

      if (isSelected) {
        if (current.length <= group.minSelect) return previous;
        return {
          ...previous,
          [group.id]: current.filter((id) => id !== optionId),
        };
      }

      if (group.maxSelect === 1) {
        return { ...previous, [group.id]: [optionId] };
      }

      if (current.length >= group.maxSelect) {
        toast.info(`Pick up to ${group.maxSelect} in ${group.name}.`);
        return previous;
      }

      return { ...previous, [group.id]: [...current, optionId] };
    });
  };

  const addToCart = () => {
    if (missingRequired) {
      toast.error("Choose the required options first.");
      return;
    }

    addItem.mutate(
      {
        menuItemId: item.id,
        optionIds: selectedIds,
        quantity,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
      {
        onSuccess: () => {
          toast.success(`Added ${quantity}× ${item.name} to your order.`);
          onClose();
          openCart();
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : "Could not add this item to your cart.",
          ),
      },
    );
  };

  const quickAdd = (pairing: MockMenuItem) => {
    addItem.mutate(
      { menuItemId: pairing.id, quantity: 1 },
      {
        onSuccess: () =>
          toast.success(`Added ${pairing.name} to your order.`),
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : "Could not add that item.",
          ),
      },
    );
  };

  const pairings = (menuQuery.data?.categories ?? [])
    .flatMap((category) =>
      category.items.map((menuItem) =>
        toMockMenuItem(menuItem, category.name),
      ),
    )
    .filter((menuItem) => menuItem.id !== item.id && menuItem.isAvailable)
    .slice(0, 3);

  const cartHasItem = (cartQuery.data?.items ?? []).some(
    (line) => line.menuItemId === item.id,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="option-sheet-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-[880px] overflow-y-auto rounded-[24px] bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
              Build your meal
            </span>
            <h2
              id="option-sheet-title"
              className="mt-1 text-2xl font-extrabold tracking-tight text-[#111C24] sm:text-3xl"
            >
              {item.name}
            </h2>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-stone-500">
              {item.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close meal builder"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 text-[#111C24] transition-colors hover:bg-stone-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="flex items-start justify-center md:col-span-4">
            <div className="relative aspect-square w-40 overflow-hidden rounded-full bg-[#FDF8F0] sm:w-52">
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes="208px"
                className="object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-8">
            {groups.length === 0 ? (
              <p className="text-xs text-stone-500">
                This item has no options. Add it to your order as it is.
              </p>
            ) : (
              <div className="space-y-5">
                {groups.map((group) => {
                  const chosen = selection[group.id] ?? [];
                  const isSingle = group.maxSelect === 1;

                  return (
                    <fieldset key={group.id}>
                      <legend className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-stone-500 uppercase">
                        {group.name}
                        {group.isRequired && (
                          <span className="rounded-full bg-[#FFEDD5] px-2 py-0.5 text-[10px] font-bold text-[#9A3412] normal-case">
                            Required
                          </span>
                        )}
                        {!isSingle && (
                          <span className="text-[10px] font-medium text-stone-400 normal-case">
                            Pick up to {group.maxSelect}
                          </span>
                        )}
                      </legend>

                      <div
                        className={
                          isSingle
                            ? "mt-2 flex flex-wrap gap-2"
                            : "mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
                        }
                      >
                        {group.options.map((option) => {
                          const isSelected = chosen.includes(option.id);
                          const disabled = !option.isAvailable;

                          return (
                            <button
                              key={option.id}
                              type="button"
                              disabled={disabled}
                              aria-pressed={isSelected}
                              onClick={() => toggleOption(group, option.id)}
                              className={
                                isSingle
                                  ? `cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                                      isSelected
                                        ? "border-[#111C24] bg-[#111C24] text-white"
                                        : "border-dashed border-stone-300 bg-white text-[#111C24] hover:border-[#F97316]"
                                    }`
                                  : `flex items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                                      isSelected
                                        ? "border-[#111C24] bg-[#FFFBF5]"
                                        : "border-stone-300 bg-white hover:border-stone-400"
                                    }`
                              }
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-semibold">
                                  {option.name}
                                </span>
                                {option.priceDelta > 0 && (
                                  <span className="block text-[10px] text-stone-500">
                                    +{formatKobo(option.priceDelta)}
                                  </span>
                                )}
                              </span>
                              {!isSingle && (
                                <span
                                  className={`flex size-4 shrink-0 items-center justify-center rounded-full ${
                                    isSelected
                                      ? "bg-[#111C24] text-white"
                                      : "border border-stone-300 bg-white text-transparent"
                                  }`}
                                >
                                  <Check className="size-2.5 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            )}

            <div className="mt-5">
              <label
                htmlFor="option-note"
                className="block text-[11px] font-bold tracking-wider text-stone-500 uppercase"
              >
                Note for the kitchen
              </label>
              <textarea
                id="option-note"
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Extra napkins, no cabbage, etc."
                className="mt-1.5 w-full rounded-[12px] border border-stone-200 bg-white px-3 py-2 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316]"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-stone-100 text-[#111C24] transition-colors hover:bg-stone-200"
                >
                  <Minus className="size-3.5 stroke-[2.5]" />
                </button>
                <span className="min-w-5 text-center text-sm font-bold text-[#111C24] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => value + 1)}
                  aria-label="Increase quantity"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-stone-100 text-[#111C24] transition-colors hover:bg-stone-200"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                </button>
              </div>

              <button
                type="button"
                onClick={addToCart}
                disabled={addItem.isPending || missingRequired || !item.isAvailable}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-3 rounded-full bg-[#F97316] px-6 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addItem.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <span className="tabular-nums">
                      Add · {formatKobo(liveTotal)}
                    </span>
                    {cartHasItem && (
                      <span className="text-[10px] font-semibold text-white/80">
                        In cart
                      </span>
                    )}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {pairings.length > 0 && (
          <div className="mt-6 border-t border-dashed border-stone-200 pt-4">
            <span className="block text-[10px] font-bold tracking-wider text-stone-400 uppercase">
              Recommended pairings
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {pairings.map((pairing) => (
                <div
                  key={pairing.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-stone-300 bg-white p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#FDF8F0]">
                      <Image
                        src={pairing.imageUrl}
                        alt={pairing.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#111C24]">
                        {pairing.name}
                      </p>
                      <p className="text-xs font-extrabold text-[#F97316] tabular-nums">
                        {formatKobo(pairing.priceKobo)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => quickAdd(pairing)}
                    disabled={addItem.isPending}
                    aria-label={`Add ${pairing.name}`}
                    className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#111C24] text-white hover:bg-[#F97316] disabled:opacity-50"
                  >
                    <Plus className="size-3.5 stroke-[2.5]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ItemOptionSheet() {
  const selectedMenuItem = useCartStore((state) => state.selectedMenuItem);
  const closeOptionSheet = useCartStore((state) => state.closeOptionSheet);

  if (!selectedMenuItem) return null;

  return (
    <OptionSheetInner
      key={selectedMenuItem.id}
      item={selectedMenuItem}
      onClose={closeOptionSheet}
    />
  );
}
