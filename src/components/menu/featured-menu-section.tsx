"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { formatKobo } from "@/lib/money";
import { useCartStore } from "@/hooks/use-cart";
import { toMockMenuItem, useMenu } from "@/lib/api/queries";

export function FeaturedMenuSection() {
  const [activeCategory, setActiveCategory] = useState<string>("featured");
  const openOptionSheet = useCartStore((s) => s.openOptionSheet);
  const menuQuery = useMenu();

  const categories = menuQuery.data?.categories ?? [];
  const allItems = categories.flatMap((category) =>
    category.items.map((item) => toMockMenuItem(item, category.name)),
  );
  const featuredItems = allItems.filter((item) => item.isFeatured);
  const displayedItems =
    activeCategory === "featured"
      ? featuredItems.length > 0
        ? featuredItems
        : allItems
      : categories
          .filter((category) => category.id === activeCategory)
          .flatMap((category) =>
            category.items.map((item) => toMockMenuItem(item, category.name)),
          );

  return (
    <section id="menu" className="scroll-mt-24">
      <div className="mb-6 flex items-center justify-center gap-3 sm:gap-4">
        <span className="h-[3px] w-8 rounded-full bg-[#F97316] sm:w-12" />
        <h2 className="display-type text-center text-2xl tracking-wide text-[#111C24] sm:text-3xl">
          OUR FEATURED MENU
        </h2>
        <span className="h-[3px] w-8 rounded-full bg-[#F97316] sm:w-12" />
      </div>

      <div
        role="tablist"
        aria-label="Menu categories"
        className="mb-7 flex flex-wrap items-center justify-center gap-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === "featured"}
          onClick={() => setActiveCategory("featured")}
          className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeCategory === "featured"
              ? "bg-[#F97316] text-white shadow-xs"
              : "bg-[#FDF8F0] text-[#111C24] hover:bg-[#FFEDD5]"
          }`}
        >
          Featured
        </button>
        {categories.map((category) => {
          const isSelected = activeCategory === category.id;

          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(category.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                isSelected
                  ? "bg-[#F97316] text-white shadow-xs"
                  : "bg-[#FDF8F0] text-[#111C24] hover:bg-[#FFEDD5]"
              }`}
            >
              {category.name}
            </button>
          );
        })}
      </div>

      {menuQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-[18px] bg-[#FDF8F0]"
            />
          ))}
        </div>
      ) : menuQuery.isError ? (
        <div className="rounded-[18px] bg-[#FDF8F0] p-8 text-center">
          <p className="text-sm font-bold text-[#111C24]">
            Could not load the menu.
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {menuQuery.error instanceof Error
              ? menuQuery.error.message
              : "Check your connection and try again."}
          </p>
          <button
            type="button"
            onClick={() => void menuQuery.refetch()}
            className="mt-4 inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#F97316] px-5 text-xs font-bold text-white"
          >
            Try again
          </button>
        </div>
      ) : displayedItems.length === 0 ? (
        <p className="rounded-[18px] bg-[#FDF8F0] p-8 text-center text-sm text-stone-500">
          The menu is being updated. Check back soon.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displayedItems.map((item) => (
            <article
              key={item.id}
              onClick={() => {
                if (item.isAvailable) openOptionSheet(item);
              }}
              className={`group flex flex-col justify-between rounded-[18px] bg-[#FDF8F0] p-4 transition-all duration-200 sm:p-5 ${
                item.isAvailable
                  ? "cursor-pointer hover:-translate-y-1 hover:shadow-md"
                  : "cursor-not-allowed opacity-75"
              }`}
            >
              <div>
                <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-white">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 260px"
                    className={`object-cover transition-transform duration-300 ${
                      item.isAvailable ? "group-hover:scale-105" : "grayscale"
                    }`}
                  />
                  {!item.isAvailable ? (
                    <span className="font-marker border-char absolute top-2.5 left-2.5 -rotate-6 rounded-full border bg-stone-200 px-2.5 py-0.5 text-[11px] text-[#111C24]">
                      Sold out
                    </span>
                  ) : (
                    item.badge && (
                      <span className="font-marker bg-saffron border-char absolute top-2.5 left-2.5 -rotate-6 rounded-full border px-2.5 py-0.5 text-[11px] text-[#111C24]">
                        {item.badge}
                      </span>
                    )
                  )}
                </div>

                <h3 className="display-type text-xl tracking-wide text-[#111C24]">
                  {item.shortTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between pt-2">
                <span className="text-sm font-extrabold text-[#F97316] tabular-nums sm:text-base">
                  {formatKobo(item.priceKobo)}
                </span>
                <button
                  type="button"
                  disabled={!item.isAvailable}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (item.isAvailable) openOptionSheet(item);
                  }}
                  aria-label={`Customize and add ${item.name}`}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#F97316] text-white transition-transform hover:scale-110 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  <Plus className="size-4 stroke-[2.5]" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
