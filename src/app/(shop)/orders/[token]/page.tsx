"use client";

import { Suspense, use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Loader2,
  MapPin,
  Phone,
  RotateCcw,
  TimerOff,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatKobo } from "@/lib/money";
import { ApiError } from "@/lib/api/session";
import {
  useCancelCustomerOrder,
  useOrder,
  type ApiOrder,
  type ApiOrderStatus,
} from "@/lib/api/queries";
import { ORDER_STATUS_META } from "@/lib/order-status";
import { ORDER_TRACKING_STAGES } from "@/mocks/orders";

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value));
}

function optionsLabel(value: unknown): string {
  if (!Array.isArray(value)) return "";

  return value
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object" && "name" in entry) {
        const name = (entry as { name?: unknown }).name;
        return typeof name === "string" ? name : null;
      }
      return null;
    })
    .filter((entry): entry is string => Boolean(entry))
    .join(", ");
}

function StatusChip({ status }: { status: ApiOrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${meta.chip}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function StageProgress({ status }: { status: ApiOrderStatus }) {
  const step = ORDER_STATUS_META[status].step;

  return (
    <>
      <div className="relative mt-6 hidden sm:block">
        <div className="absolute top-3 right-[10%] left-[10%] h-1 rounded-full bg-stone-200" />
        <div
          className="absolute top-3 left-[10%] h-1 rounded-full bg-[#F97316] transition-[width] duration-700 ease-out"
          style={{ width: `${(Math.max(0, step) / 4) * 80}%` }}
        />
        <ol className="relative grid grid-cols-5 gap-1">
          {ORDER_TRACKING_STAGES.map((stage, index) => {
            const isDone = index < step;
            const isCurrent = index === step;

            return (
              <li
                key={stage.key}
                className="flex flex-col items-center text-center"
              >
                <span
                  className={`relative z-10 flex size-7 items-center justify-center rounded-full border-2 ${
                    isDone
                      ? "border-[#F97316] bg-[#F97316] text-white"
                      : isCurrent
                        ? "border-[#F97316] bg-white"
                        : "border-stone-300 bg-white"
                  }`}
                >
                  {isDone ? (
                    <Check className="size-3.5 stroke-[3]" />
                  ) : isCurrent ? (
                    <>
                      <span className="absolute -inset-1 animate-ping rounded-full bg-[#F97316]/20" />
                      <span className="size-2.5 rounded-full bg-[#F97316]" />
                    </>
                  ) : null}
                </span>
                <span
                  className={`mt-2 text-[10px] font-semibold ${
                    isDone || isCurrent ? "text-[#111C24]" : "text-stone-400"
                  }`}
                >
                  {stage.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <ol className="mt-5 sm:hidden">
        {ORDER_TRACKING_STAGES.map((stage, index) => {
          const isDone = index < step;
          const isCurrent = index === step;

          return (
            <li key={stage.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                    isDone
                      ? "border-[#F97316] bg-[#F97316] text-white"
                      : isCurrent
                        ? "border-[#F97316] bg-white"
                        : "border-stone-300 bg-white"
                  }`}
                >
                  {isDone ? (
                    <Check className="size-3 stroke-[3]" />
                  ) : isCurrent ? (
                    <span className="size-2 rounded-full bg-[#F97316]" />
                  ) : null}
                </span>
                {index < ORDER_TRACKING_STAGES.length - 1 && (
                  <span
                    className={`my-1 w-0.5 flex-1 ${
                      index < step ? "bg-[#F97316]" : "bg-stone-200"
                    }`}
                  />
                )}
              </div>
              <div className="pb-4">
                <p
                  className={`text-xs font-bold ${
                    isDone || isCurrent ? "text-[#111C24]" : "text-stone-400"
                  }`}
                >
                  {stage.label}
                </p>
                <p className="text-[11px] text-stone-400">
                  {stage.twoWordStatus}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function StagePanel({ order }: { order: ApiOrder }) {
  const meta = ORDER_STATUS_META[order.status];
  const stage = meta.step >= 0 ? ORDER_TRACKING_STAGES[meta.step] : null;

  if (order.status === "PENDING_PAYMENT") {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-[24px] bg-[#FFEDD5] px-6 text-center text-[#9A3412] sm:min-h-0 sm:aspect-[16/11]">
        <span className="mb-4 inline-flex size-20 items-center justify-center rounded-full bg-white/50">
          <Clock className="size-10" />
        </span>
        <h2 className="display-type text-4xl sm:text-5xl">Checking payment</h2>
        <p className="mt-2 max-w-sm text-sm font-medium opacity-80">
          We confirm your payment automatically. This page updates itself.
        </p>
        <Loader2 className="mt-5 size-5 animate-spin" />
      </div>
    );
  }

  if (order.status === "CANCELLED") {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-[24px] bg-[#7F1D1D] px-6 text-center text-white sm:min-h-0 sm:aspect-[16/11]">
        <span className="mb-4 inline-flex size-20 items-center justify-center rounded-full bg-white/15">
          <Ban className="size-10" />
        </span>
        <h2 className="display-type text-4xl sm:text-5xl">Cancelled</h2>
        <p className="mt-2 max-w-sm text-sm font-medium opacity-80">
          Any payment made is refunded to your payment source.
        </p>
      </div>
    );
  }

  if (order.status === "EXPIRED") {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-[24px] bg-stone-200 px-6 text-center text-[#111C24] sm:min-h-0 sm:aspect-[16/11]">
        <span className="mb-4 inline-flex size-20 items-center justify-center rounded-full bg-white/60">
          <TimerOff className="size-10" />
        </span>
        <h2 className="display-type text-4xl sm:text-5xl">Expired</h2>
        <p className="mt-2 max-w-sm text-sm font-medium opacity-80">
          Payment was not completed. Start a new order.
        </p>
        <Link
          href="/#menu"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-[#111C24] px-6 text-xs font-bold text-white"
        >
          Start new order
        </Link>
      </div>
    );
  }

  if (order.status === "REFUNDED") {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-[24px] bg-stone-800 px-6 text-center text-white sm:min-h-0 sm:aspect-[16/11]">
        <span className="mb-4 inline-flex size-20 items-center justify-center rounded-full bg-white/15">
          <RotateCcw className="size-10" />
        </span>
        <h2 className="display-type text-4xl sm:text-5xl">Refunded</h2>
        <p className="mt-2 max-w-sm text-sm font-medium opacity-80">
          Your refund is on its way back to the payment source.
        </p>
      </div>
    );
  }

  if (!stage) return null;

  return (
    <div className="relative min-h-[45vh] overflow-hidden rounded-[24px] bg-[#111C24] sm:aspect-[16/11] sm:min-h-0">
      <AnimatePresence initial={false}>
        <motion.div
          key={stage.key}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <Image
            src={stage.imageUrl}
            alt={`Order stage: ${stage.label}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover"
          />
        </motion.div>
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

      <span className="font-marker border-char shadow-hard absolute top-4 left-4 -rotate-3 rounded-full border-2 bg-saffron px-3.5 py-1 text-xs text-[#111C24]">
        Live tracking
      </span>

      <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
        <span className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
          {meta.label}
        </span>
        <p className="display-type mt-1 text-3xl sm:text-4xl">{meta.twoWord}</p>
      </div>
    </div>
  );
}

function TrackingSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 lg:px-12">
      <div className="h-4 w-24 animate-pulse rounded-full bg-stone-200" />
      <div className="mt-4 h-14 w-48 animate-pulse rounded-2xl bg-stone-200" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="min-h-[45vh] animate-pulse rounded-[24px] bg-stone-200 sm:aspect-[16/11] sm:min-h-0" />
          <div className="h-32 animate-pulse rounded-b-[20px] bg-white" />
        </div>
        <div className="h-56 animate-pulse rounded-[20px] bg-white lg:col-span-5" />
      </div>
    </main>
  );
}

export default function OrderTrackingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<TrackingSkeleton />}>
      <OrderTrackingContent params={params} />
    </Suspense>
  );
}

function OrderTrackingContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const searchParams = useSearchParams();
  const accessToken = searchParams.get("token") ?? undefined;

  const orderQuery = useOrder(token, accessToken);
  const cancelOrder = useCancelCustomerOrder();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const order = orderQuery.data;

  if (orderQuery.isLoading) return <TrackingSkeleton />;

  if (orderQuery.isError || !order) {
    return (
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <span className="display-type text-5xl text-[#111C24]">
          Order missing
        </span>
        <p className="mt-3 max-w-md text-sm text-stone-500">
          We could not find this order. Check the link from your confirmation
          or start a new order.
        </p>
        <Link
          href="/#menu"
          className="mt-7 inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-8 text-sm font-bold text-white"
        >
          Browse the menu
        </Link>
      </main>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const canCancel =
    order.status === "PENDING_PAYMENT" ||
    order.status === "PAID" ||
    order.status === "ACCEPTED";

  const submitCancel = () => {
    if (!reason.trim()) {
      setCancelError("Give a short reason so we can help.");
      return;
    }

    setCancelError(null);
    cancelOrder.mutate(
      { id: order.id, token: accessToken ?? order.publicToken, reason },
      {
        onSuccess: () => {
          setCancelOpen(false);
          toast.success("Order cancelled.");
        },
        onError: (error) =>
          setCancelError(
            error instanceof ApiError
              ? error.message
              : "Could not cancel the order.",
          ),
      },
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 md:pb-12 lg:px-12">
      <Link
        href="/account"
        className="text-muted inline-flex w-fit items-center gap-1.5 text-xs font-bold hover:text-[#111C24]"
      >
        <ArrowLeft className="size-3.5" />
        All orders
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-marker border-char shadow-hard mb-3 inline-block -rotate-3 rounded-full border-2 bg-saffron px-4 py-1 text-sm text-[#111C24]">
            Live tracking
          </span>
          <h1 className="display-type text-5xl tracking-tight text-[#111C24] sm:text-6xl">
            #{order.orderNumber}
          </h1>
          <p className="mt-2 text-xs font-semibold text-stone-500">
            {formatDateTime(order.placedAt)} · {meta.twoWord}
          </p>
        </div>
        <StatusChip status={order.status} />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <StagePanel order={order} />
          <div className="rounded-[20px] bg-white px-5 py-5 shadow-xs sm:px-6">
            <StageProgress status={order.status} />
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          {order.riderName && order.riderPhone && (
            <section className="rounded-[20px] bg-white p-5 shadow-xs">
              <p className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
                Your rider
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#111C24] text-lg font-extrabold text-white">
                    {order.riderName.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#111C24]">
                      {order.riderName}
                    </p>
                    <p className="text-xs text-stone-400">
                      On the way to you
                    </p>
                  </div>
                </div>
                <a
                  href={`tel:${order.riderPhone.replace(/[\s-]+/g, "")}`}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#F97316] px-4 text-xs font-bold text-white"
                >
                  <Phone className="size-3.5" />
                  Call
                </a>
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-t-[20px] bg-white shadow-sm">
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#111C24]">
                    Order receipt
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-400">
                    {formatDateTime(order.placedAt)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBF5] px-3 py-1 text-[11px] font-bold text-[#111C24]">
                  {order.type === "DELIVERY" ? (
                    <Truck className="size-3.5 text-[#F97316]" />
                  ) : (
                    <MapPin className="size-3.5 text-[#F97316]" />
                  )}
                  {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
                </span>
              </div>

              <ul className="mt-4 space-y-3 border-t border-dashed border-stone-200 pt-4">
                {order.items.map((line) => {
                  const options = optionsLabel(line.selectedOptions);

                  return (
                    <li key={line.id} className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#111C24]">
                          {line.quantity}× {line.name}
                        </p>
                        {options && (
                          <p className="text-[11px] text-stone-400">
                            {options}
                          </p>
                        )}
                        {line.notes && (
                          <p className="text-[11px] text-stone-400">
                            Note: {line.notes}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#111C24] tabular-nums">
                        {formatKobo(line.lineTotal)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <dl className="mt-4 space-y-2.5 border-t border-dashed border-stone-200 pt-4 text-xs">
                <div className="flex items-center justify-between text-stone-500">
                  <dt className="font-semibold tracking-wider uppercase">
                    Subtotal
                  </dt>
                  <dd className="font-bold text-[#111C24] tabular-nums">
                    {formatKobo(order.subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-stone-500">
                  <dt className="font-semibold tracking-wider uppercase">
                    {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
                  </dt>
                  <dd className="font-bold text-[#111C24] tabular-nums">
                    {order.type === "DELIVERY"
                      ? formatKobo(order.deliveryFee)
                      : "Free"}
                  </dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex items-center justify-between text-[#15803D]">
                    <dt className="font-semibold tracking-wider uppercase">
                      Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                    </dt>
                    <dd className="font-bold tabular-nums">
                      -{formatKobo(order.discount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-dashed border-stone-200 pt-3 text-sm font-extrabold text-[#111C24]">
                  <dt className="tracking-wider uppercase">Total</dt>
                  <dd className="text-lg text-[#F97316] tabular-nums">
                    {formatKobo(order.total)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-dashed border-stone-200 pt-4 text-xs text-stone-600">
                {order.type === "DELIVERY" ? (
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-[#F97316]" />
                    <span>
                      {order.deliveryZoneName && (
                        <>
                          <span className="font-bold text-[#111C24]">
                            {order.deliveryZoneName}
                          </span>
                          <br />
                        </>
                      )}
                      {order.deliveryStreet}
                      {order.deliveryLandmark && (
                        <>
                          <br />
                          {order.deliveryLandmark}
                        </>
                      )}
                    </span>
                  </p>
                ) : (
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-[#F97316]" />
                    <span>
                      <span className="font-bold text-[#111C24]">
                        Pickup at SharwaBite
                      </span>
                      <br />
                      {order.deliveryStreet ?? "Ask the shop for the address."}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <svg
              viewBox="0 0 400 12"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="block h-3 w-full text-[#FFFBF5]"
            >
              <path
                d="M0 12L10 0L20 12L30 0L40 12L50 0L60 12L70 0L80 12L90 0L100 12L110 0L120 12L130 0L140 12L150 0L160 12L170 0L180 12L190 0L200 12L210 0L220 12L230 0L240 12L250 0L260 12L270 0L280 12L290 0L300 12L310 0L320 12L330 0L340 12L350 0L360 12L370 0L380 12L390 0L400 12V12H0Z"
                fill="currentColor"
              />
            </svg>
          </section>

          {canCancel && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="cursor-pointer text-xs font-semibold text-stone-400 underline underline-offset-4 hover:text-[#B91C1C]"
              >
                Cancel order
              </button>
            </div>
          )}
        </div>
      </div>

      {cancelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setCancelOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="cancel-title"
                  className="text-base font-extrabold text-[#111C24]"
                >
                  Cancel order #{order.orderNumber}?
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  Any payment made is refunded to your source. This cannot be
                  undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                aria-label="Close cancel dialog"
                className="inline-flex size-8 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100"
              >
                <X className="size-4" />
              </button>
            </div>

            <label
              htmlFor="cancel-reason"
              className="mt-4 block text-xs font-semibold text-[#111C24]"
            >
              Reason
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              autoFocus
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (cancelError) setCancelError(null);
              }}
              placeholder="Changed my mind, wrong address, etc."
              className="mt-1.5 w-full rounded-[12px] border border-stone-200 bg-white px-3 py-2 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316]"
            />
            {cancelError && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                {cancelError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className="h-10 rounded-full border border-stone-200 px-4 text-xs font-semibold text-[#111C24]"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={submitCancel}
                disabled={cancelOrder.isPending}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#B91C1C] px-4 text-xs font-bold text-white disabled:opacity-60"
              >
                {cancelOrder.isPending && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                Cancel order
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
