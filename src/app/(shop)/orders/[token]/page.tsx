"use client";

import { Suspense, use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Ban,
  Bike,
  Check,
  ChefHat,
  CircleCheck,
  Clock,
  MapPin,
  Phone,
  ReceiptText,
  RotateCcw,
  TimerOff,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { formatKobo } from "@/lib/money";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MOCK_ORDER_HISTORY,
  ORDER_TRACKING_STAGES,
  type MockOrder,
  type MockOrderStatus,
} from "@/mocks/orders";
import { SHOP_INFO } from "@/mocks/shop";

interface StatusMeta {
  label: string;
  twoWord: string;
  /** Index into ORDER_TRACKING_STAGES, or -1 when the order has left the happy path. */
  step: number;
  chip: string;
  icon: LucideIcon;
}

const STATUS_META: Record<MockOrderStatus, StatusMeta> = {
  PENDING_PAYMENT: {
    label: "Waiting for payment",
    twoWord: "Awaiting pay",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-600",
    icon: Clock,
  },
  PAID: {
    label: "Paid",
    twoWord: "Order placed",
    step: 0,
    chip: "border-blue-200 bg-blue-50 text-blue-700",
    icon: ReceiptText,
  },
  ACCEPTED: {
    label: "Accepted",
    twoWord: "Order received",
    step: 0,
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: CircleCheck,
  },
  PREPARING: {
    label: "Preparing",
    twoWord: "Being made",
    step: 1,
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    icon: ChefHat,
  },
  READY: {
    label: "Ready",
    twoWord: "Wrapped hot",
    step: 2,
    chip: "border-[#F97316]/30 bg-[#FFEDD5] text-[#9A3412]",
    icon: Truck,
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    twoWord: "Rider moving",
    step: 3,
    chip: "border-purple-200 bg-purple-50 text-purple-700",
    icon: Bike,
  },
  DELIVERED: {
    label: "Delivered",
    twoWord: "Enjoy hot",
    step: 4,
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  PICKED_UP: {
    label: "Picked up",
    twoWord: "Enjoy hot",
    step: 4,
    chip: "border-green-200 bg-green-50 text-[#15803D]",
    icon: Check,
  },
  CANCELLED: {
    label: "Cancelled",
    twoWord: "Order cancelled",
    step: -1,
    chip: "border-red-200 bg-red-50 text-[#B91C1C]",
    icon: Ban,
  },
  EXPIRED: {
    label: "Expired",
    twoWord: "Payment expired",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: TimerOff,
  },
  REFUNDED: {
    label: "Refunded",
    twoWord: "Refund issued",
    step: -1,
    chip: "border-stone-200 bg-stone-100 text-stone-500",
    icon: RotateCcw,
  },
};

const PREVIEWABLE_STATUSES: MockOrderStatus[] = [
  "PENDING_PAYMENT",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
];

function findOrder(token: string): MockOrder | undefined {
  return MOCK_ORDER_HISTORY.find(
    (order) => order.token === token || String(order.orderNumber) === token,
  );
}

function StatusChip({ status }: { status: MockOrderStatus }) {
  const meta = STATUS_META[status];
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

function StageProgress({ status }: { status: MockOrderStatus }) {
  const step = STATUS_META[status].step;

  return (
    <>
      {/* Desktop: horizontal track */}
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
                  className={`relative z-10 flex size-7 items-center justify-center rounded-full border-2 transition-colors ${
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

      {/* Mobile: vertical stepper */}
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

function StagePanel({ status }: { status: MockOrderStatus }) {
  const meta = STATUS_META[status];
  const stage = meta.step >= 0 ? ORDER_TRACKING_STAGES[meta.step] : null;

  if (status === "CANCELLED") {
    return (
      <DeadStage
        className="bg-[#7F1D1D] text-white"
        icon={<Ban className="size-10" />}
        title="Cancelled"
        copy="Any payment made is refunded to your source."
      />
    );
  }

  if (status === "EXPIRED") {
    return (
      <DeadStage
        className="bg-stone-200 text-[#111C24]"
        icon={<TimerOff className="size-10" />}
        title="Expired"
        copy="Payment was not completed. Start a new order."
        action={
          <Link
            href="/#menu"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-[#111C24] px-6 text-xs font-bold text-white transition-colors hover:bg-[#F97316]"
          >
            Start new order
          </Link>
        }
      />
    );
  }

  if (status === "REFUNDED") {
    return (
      <DeadStage
        className="bg-stone-800 text-white"
        icon={<RotateCcw className="size-10" />}
        title="Refunded"
        copy="Your refund is on its way back to the payment source."
      />
    );
  }

  if (status === "PENDING_PAYMENT") {
    return (
      <DeadStage
        className="bg-[#FFEDD5] text-[#9A3412]"
        icon={<Clock className="size-10" />}
        title="Waiting for payment"
        copy={`This order is held for 15 minutes. Call ${SHOP_INFO.phone} if you need help.`}
      />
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

function DeadStage({
  className,
  icon,
  title,
  copy,
  action,
}: {
  className: string;
  icon: React.ReactNode;
  title: string;
  copy: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={`flex min-h-[45vh] flex-col items-center justify-center rounded-[24px] px-6 text-center sm:min-h-0 sm:aspect-[16/11] ${className}`}
    >
      <span className="mb-4 inline-flex size-20 items-center justify-center rounded-full bg-white/15">
        {icon}
      </span>
      <h2 className="display-type text-4xl sm:text-5xl">{title}</h2>
      <p className="mt-2 max-w-sm text-sm font-medium opacity-80">{copy}</p>
      {action}
    </div>
  );
}

function RiderCard({ order }: { order: MockOrder }) {
  if (!order.rider) return null;

  const initials = order.rider.name.charAt(0).toUpperCase();

  return (
    <section className="rounded-[20px] bg-white p-5 shadow-xs">
      <p className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
        Your rider
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#111C24] text-lg font-extrabold text-white">
            {initials}
          </span>
          <div>
            <p className="text-sm font-extrabold text-[#111C24]">
              {order.rider.name}
            </p>
            <p className="text-xs text-stone-400">On the way to you</p>
          </div>
        </div>

        <a
          href={order.rider.phoneHref}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#F97316] px-4 text-xs font-bold text-white transition-colors hover:bg-[#EA580C]"
        >
          <Phone className="size-3.5" />
          Call
        </a>
      </div>
    </section>
  );
}

function ReceiptCard({ order }: { order: MockOrder }) {
  return (
    <section className="overflow-hidden rounded-t-[20px] bg-white shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#111C24]">
              Order receipt
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              {order.placedDateLabel}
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
          {order.items.map((line) => (
            <li key={line.id} className="flex items-start gap-3">
              <div className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#FDF8F0]">
                <Image
                  src={line.imageUrl}
                  alt={line.name}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#111C24]">
                  {line.quantity}x {line.name}
                </p>
                {line.optionsSummary && (
                  <p className="text-[11px] text-stone-400">
                    {line.optionsSummary}
                  </p>
                )}
              </div>
              <span className="shrink-0 text-xs font-bold text-[#111C24] tabular-nums">
                {formatKobo(line.lineTotalKobo)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2.5 border-t border-dashed border-stone-200 pt-4 text-xs">
          <div className="flex items-center justify-between text-stone-500">
            <dt className="font-semibold tracking-wider uppercase">Subtotal</dt>
            <dd className="font-bold text-[#111C24] tabular-nums">
              {formatKobo(order.subtotalKobo)}
            </dd>
          </div>

          <div className="flex items-center justify-between text-stone-500">
            <dt className="font-semibold tracking-wider uppercase">
              {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
            </dt>
            <dd className="font-bold text-[#111C24] tabular-nums">
              {order.type === "DELIVERY"
                ? formatKobo(order.deliveryFeeKobo)
                : "Free"}
            </dd>
          </div>

          {order.discountKobo > 0 && (
            <div className="flex items-center justify-between text-[#15803D]">
              <dt className="font-semibold tracking-wider uppercase">
                Discount{order.promoCode ? ` (${order.promoCode})` : ""}
              </dt>
              <dd className="font-bold tabular-nums">
                -{formatKobo(order.discountKobo)}
              </dd>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-dashed border-stone-200 pt-3 text-sm font-extrabold text-[#111C24]">
            <dt className="tracking-wider uppercase">Total</dt>
            <dd className="text-lg text-[#F97316] tabular-nums">
              {formatKobo(order.totalKobo)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-dashed border-stone-200 pt-4 text-xs text-stone-600">
          {order.type === "DELIVERY" && order.delivery ? (
            <div className="space-y-1.5">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#F97316]" />
                <span>
                  <span className="font-bold text-[#111C24]">
                    {order.delivery.zoneName}
                  </span>
                  <br />
                  {order.delivery.street}
                  <br />
                  {order.delivery.landmark}
                </span>
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#F97316]" />
                <span>
                  <span className="font-bold text-[#111C24]">
                    Pickup at {SHOP_INFO.name}
                  </span>
                  <br />
                  {SHOP_INFO.pickupAddress}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-[#F97316]" />
                {SHOP_INFO.hoursLabel}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Torn receipt bottom edge */}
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
  );
}

function TrackingSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 md:pb-12 lg:px-12">
      <div className="h-4 w-24 animate-pulse rounded-full bg-stone-200" />
      <div className="mt-4 h-4 w-28 animate-pulse rounded-full bg-stone-200" />
      <div className="mt-4 h-14 w-48 animate-pulse rounded-2xl bg-stone-200" />

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="min-h-[45vh] animate-pulse rounded-[24px] bg-stone-200 sm:aspect-[16/11] sm:min-h-0" />
          <div className="h-32 animate-pulse rounded-b-[20px] bg-white" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-44 animate-pulse rounded-[20px] bg-white" />
          <div className="h-56 animate-pulse rounded-[20px] bg-white" />
        </div>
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
  const order = findOrder(token);

  const [status, setStatus] = useState<MockOrderStatus>(
    order?.status ?? "PENDING_PAYMENT",
  );
  const [showCancel, setShowCancel] = useState(false);

  if (!order) {
    return (
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-24 text-center sm:px-8 lg:px-12">
        <span className="font-marker border-char shadow-hard mb-4 inline-block -rotate-6 rounded-full border-2 bg-saffron px-4 py-1 text-sm text-[#111C24]">
          Not found
        </span>
        <h1 className="display-type text-5xl text-[#111C24] sm:text-6xl">
          Order missing
        </h1>
        <p className="text-muted mt-3 max-w-md text-sm">
          We could not find order #{token}. Check the link from your
          confirmation or start a new order.
        </p>
        <Link
          href="/#menu"
          className="mt-7 inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-8 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#EA580C]"
        >
          Browse the menu
        </Link>
      </main>
    );
  }

  const canCancel =
    status === "PENDING_PAYMENT" ||
    status === "PAID" ||
    status === "ACCEPTED";

  const showRider =
    order.type === "DELIVERY" &&
    Boolean(order.rider) &&
    (status === "OUT_FOR_DELIVERY" || status === "DELIVERED");

  const handleCancel = () => {
    setStatus("CANCELLED");
    setShowCancel(false);
    toast.success("Order cancelled.");
  };

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-6 pb-24 sm:px-8 md:pb-12 lg:px-12">
      {/* Mock-only stage preview */}
      {process.env.NODE_ENV === "development" && (
        <details className="mb-5 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-4 py-2 text-xs">
          <summary className="cursor-pointer font-semibold text-stone-500">
            Preview order states (mock data)
          </summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PREVIEWABLE_STATUSES.map((previewStatus) => (
              <button
                key={previewStatus}
                type="button"
                onClick={() => setStatus(previewStatus)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  status === previewStatus
                    ? "bg-[#111C24] text-white"
                    : "bg-[#FFFBF5] text-stone-500 hover:bg-[#FFEDD5]"
                }`}
              >
                {STATUS_META[previewStatus].label}
              </button>
            ))}
          </div>
        </details>
      )}

      <Link
        href="/account"
        className="text-muted inline-flex w-fit items-center gap-1.5 text-xs font-bold transition-colors hover:text-[#111C24]"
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
            {order.placedDateLabel} · {STATUS_META[status].twoWord}
          </p>
        </div>

        <StatusChip status={status} />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <StagePanel status={status} />
          <div className="rounded-[20px] bg-white px-5 py-5 shadow-xs sm:px-6">
            <StageProgress status={status} />
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          {showRider && <RiderCard order={order} />}
          <ReceiptCard order={order} />

          {canCancel && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowCancel(true)}
                className="cursor-pointer text-xs font-semibold text-stone-400 underline underline-offset-4 transition-colors hover:text-[#B91C1C]"
              >
                Cancel order
              </button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showCancel} onOpenChange={setShowCancel}>
        <DialogContent className="max-w-[420px] rounded-[24px] bg-white p-6 sm:max-w-[420px]">
          <DialogHeader className="gap-2">
            <DialogTitle className="text-lg font-extrabold text-[#111C24]">
              Cancel this order?
            </DialogTitle>
            <DialogDescription className="text-sm text-stone-500">
              This cannot be undone. Any payment already made is refunded to
              your source.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowCancel(false)}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-stone-200 px-5 text-xs font-bold text-[#111C24] transition-colors hover:bg-stone-50"
            >
              Keep order
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#B91C1C] px-5 text-xs font-bold text-white transition-colors hover:bg-red-800"
            >
              Yes, cancel
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
