"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Bike,
  Check,
  ChefHat,
  CircleCheck,
  Clock,
  PackageCheck,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  TimerOff,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { formatKobo } from "@/lib/money";
import {
  MOCK_ORDER_HISTORY,
  type MockOrder,
  type MockOrderStatus,
} from "@/mocks/orders";

interface StatusMeta {
  label: string;
  chip: string;
  icon: LucideIcon;
}

const STATUS_META: Record<MockOrderStatus, StatusMeta> = {
  PENDING_PAYMENT: {
    label: "Waiting for payment",
    chip: "border-stone-200 bg-stone-100 text-stone-600",
    icon: Clock,
  },
  PAID: {
    label: "Paid",
    chip: "border-blue-200 bg-blue-50 text-blue-700",
    icon: ReceiptText,
  },
  ACCEPTED: {
    label: "Accepted",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: CircleCheck,
  },
  PREPARING: {
    label: "Preparing",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: ChefHat,
  },
  READY: {
    label: "Ready",
    chip: "border-[#F97316]/30 bg-[#FFEDD5] text-[#9A3412]",
    icon: PackageCheck,
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    chip: "border-purple-200 bg-purple-50 text-purple-700",
    icon: Bike,
  },
  DELIVERED: {
    label: "Delivered",
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  PICKED_UP: {
    label: "Picked up",
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  CANCELLED: {
    label: "Cancelled",
    chip: "border-red-200 bg-red-50 text-[#B91C1C]",
    icon: Ban,
  },
  EXPIRED: {
    label: "Expired",
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: TimerOff,
  },
  REFUNDED: {
    label: "Refunded",
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: RotateCcw,
  },
};

type AccountView = "list" | "empty" | "guest";

function StatusChip({ status }: { status: MockOrderStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${meta.chip}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function summarizeItems(order: MockOrder): string {
  const itemCount = order.items.reduce((sum, line) => sum + line.quantity, 0);
  const names = order.items.map((line) => line.name).join(", ");
  return `${itemCount} ${itemCount === 1 ? "item" : "items"} · ${names}`;
}

function OrderHistoryList({ orders }: { orders: MockOrder[] }) {
  return (
    <ul className="space-y-4">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`/orders/${order.token}`}
            aria-label={`View order #${order.orderNumber}`}
            className="group block rounded-[20px] bg-white p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316] sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex -space-x-2.5">
                  {order.items.slice(0, 3).map((line) => (
                    <span
                      key={line.id}
                      className="relative size-11 shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#FDF8F0]"
                    >
                      <Image
                        src={line.imageUrl}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </span>
                  ))}
                </div>

                <div>
                  <p className="display-type text-2xl text-[#111C24]">
                    #{order.orderNumber}
                  </p>
                  <p className="text-[11px] font-semibold text-stone-400">
                    {order.placedDateLabel} ·{" "}
                    {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
                  </p>
                </div>
              </div>

              <StatusChip status={order.status} />
            </div>

            <p className="mt-3 line-clamp-1 text-xs text-stone-500">
              {summarizeItems(order)}
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-stone-200 pt-3">
              <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                {formatKobo(order.totalKobo)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111C24] transition-colors group-hover:text-[#F97316]">
                View order
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GuestPanel() {
  return (
    <section className="mx-auto w-full max-w-md rounded-[24px] bg-white px-6 py-12 text-center shadow-sm">
      <span className="mx-auto mb-4 flex size-18 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
        <UserRound className="size-8 stroke-[1.75]" />
      </span>
      <h2 className="text-lg font-extrabold text-[#111C24]">
        Sign in to see your orders
      </h2>
      <p className="mt-1 text-sm text-stone-400">
        Live tracking, receipts and reorder shortcuts live here.
      </p>

      <Link
        href="/login"
        className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#F97316] px-8 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(249,115,22,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-[#EA580C]"
      >
        Sign in
      </Link>

      <p className="mt-3 text-xs text-stone-500">
        New here?{" "}
        <Link
          href="/register"
          className="font-bold text-[#F97316] hover:text-[#EA580C]"
        >
          Create account
        </Link>
      </p>

      <Link
        href="/#menu"
        className="mt-6 inline-block text-xs font-semibold text-stone-400 underline underline-offset-4 hover:text-[#111C24]"
      >
        Continue as guest
      </Link>
    </section>
  );
}

function EmptyPanel() {
  return (
    <section className="mx-auto w-full max-w-md rounded-[24px] bg-white px-6 py-12 text-center shadow-sm">
      <span className="mx-auto mb-4 flex size-18 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
        <ShoppingBag className="size-8 stroke-[1.75]" />
      </span>
      <h2 className="text-lg font-extrabold text-[#111C24]">
        You have no orders yet
      </h2>
      <p className="mt-1 text-sm text-stone-400">
        Your first hot wrap is one tap away.
      </p>
      <Link
        href="/#menu"
        className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-8 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(249,115,22,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-[#EA580C]"
      >
        Browse the menu
      </Link>
    </section>
  );
}

export default function AccountPage() {
  const [view, setView] = useState<AccountView>("list");
  const orders = [...MOCK_ORDER_HISTORY].sort(
    (a, b) => b.orderNumber - a.orderNumber,
  );

  const showList = view === "list";
  const isDev = process.env.NODE_ENV === "development";

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 md:pb-12 lg:px-12">
      {/* Mock-only state preview */}
      {isDev && (
        <details className="mb-5 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-4 py-2 text-xs">
          <summary className="cursor-pointer font-semibold text-stone-500">
            Preview account states (mock data)
          </summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(
              [
                ["list", "Signed in"],
                ["empty", "No orders"],
                ["guest", "Guest"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  view === value
                    ? "bg-[#111C24] text-white"
                    : "bg-[#FFFBF5] text-stone-500 hover:bg-[#FFEDD5]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </details>
      )}

      <span className="font-marker border-char shadow-hard mb-3 inline-block w-fit -rotate-3 rounded-full border-2 bg-saffron px-4 py-1 text-sm text-[#111C24]">
        Order history
      </span>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-type text-5xl tracking-tight text-[#111C24] sm:text-6xl">
            Your orders
          </h1>
          <p className="text-muted mt-2 max-w-md text-sm">
            Track live orders and open any past receipt.
          </p>
        </div>

        {showList && orders.length > 0 && (
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#111C24] tabular-nums">
            {orders.length} orders
          </span>
        )}
      </div>

      <div className="mt-8">
        {view === "guest" ? (
          <GuestPanel />
        ) : view === "empty" || orders.length === 0 ? (
          <EmptyPanel />
        ) : (
          <OrderHistoryList orders={orders} />
        )}
      </div>
    </main>
  );
}
