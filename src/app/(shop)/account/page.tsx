"use client";

import Link from "next/link";
import { ArrowRight, Loader2, ShoppingBag, UserRound } from "lucide-react";
import { formatKobo } from "@/lib/money";
import { useSession } from "@/lib/api/session";
import { useMyOrders, type ApiOrder } from "@/lib/api/queries";
import { ORDER_STATUS_META } from "@/lib/order-status";

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

function StatusChip({ status }: { status: ApiOrder["status"] }) {
  const meta = ORDER_STATUS_META[status];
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

function OrderList({ orders }: { orders: ApiOrder[] }) {
  return (
    <ul className="space-y-4">
      {orders.map((order) => {
        const itemCount = order.items.reduce(
          (sum, line) => sum + line.quantity,
          0,
        );
        const names = order.items.map((line) => line.name).join(", ");

        return (
          <li key={order.id}>
            <Link
              href={`/orders/${order.publicToken}`}
              aria-label={`View order #${order.orderNumber}`}
              className="group block rounded-[20px] bg-white p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316] sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="display-type text-2xl text-[#111C24]">
                    #{order.orderNumber}
                  </p>
                  <p className="text-[11px] font-semibold text-stone-400">
                    {formatDate(order.placedAt)} ·{" "}
                    {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
                  </p>
                </div>
                <StatusChip status={order.status} />
              </div>

              <p className="mt-3 line-clamp-1 text-xs text-stone-500">
                {itemCount} {itemCount === 1 ? "item" : "items"} · {names}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-dashed border-stone-200 pt-3">
                <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                  {formatKobo(order.total)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111C24] transition-colors group-hover:text-[#F97316]">
                  View order
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function AccountPage() {
  const session = useSession();
  const user = session?.user ?? null;
  const ordersQuery = useMyOrders(Boolean(user));
  const orders = ordersQuery.data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 md:pb-12 lg:px-12">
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

        {user && orders.length > 0 && (
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#111C24] tabular-nums">
            {orders.length} orders
          </span>
        )}
      </div>

      <div className="mt-8">
        {session === undefined ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-[#F97316]" />
          </div>
        ) : !user ? (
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
        ) : ordersQuery.isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-[#F97316]" />
          </div>
        ) : ordersQuery.isError ? (
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-[24px] bg-white px-6 py-12 text-center shadow-sm">
            <p className="text-sm font-bold text-[#111C24]">
              Could not load your orders.
            </p>
            <button
              type="button"
              onClick={() => void ordersQuery.refetch()}
              className="h-11 rounded-full bg-[#F97316] px-6 text-xs font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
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
        ) : (
          <OrderList orders={orders} />
        )}
      </div>
    </main>
  );
}
