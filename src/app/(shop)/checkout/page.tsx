"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  TicketPercent,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { formatKobo } from "@/lib/money";
import { ApiError } from "@/lib/api/session";
import {
  useApplyPromo,
  useCart,
  useCreateOrder,
  useRemovePromo,
  useSetCartDelivery,
  useStoreSettings,
  useZones,
} from "@/lib/api/queries";

type FieldErrors = Record<string, string | undefined>;

export default function CheckoutPage() {
  const router = useRouter();
  const cartQuery = useCart();
  const zonesQuery = useZones();
  const settingsQuery = useStoreSettings();
  const setDelivery = useSetCartDelivery();
  const applyPromo = useApplyPromo();
  const removePromo = useRemovePromo();
  const createOrder = useCreateOrder();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [kitchenNote, setKitchenNote] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const idempotencyKeyRef = useRef<string | null>(null);

  const cart = cartQuery.data;
  const zones = zonesQuery.data ?? [];
  const settings = settingsQuery.data;
  const isDelivery = cart?.orderType !== "PICKUP";
  const isPaying = createOrder.isPending;

  const changeType = (type: "DELIVERY" | "PICKUP") => {
    setDelivery.mutate(
      {
        type,
        zoneId:
          type === "PICKUP" ? null : (cart?.zoneId ?? zones[0]?.id ?? null),
      },
      {
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : "Could not update the order type.",
          ),
      },
    );
  };

  const changeZone = (zoneId: string) => {
    setDelivery.mutate(
      { type: "DELIVERY", zoneId },
      {
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : "Could not update the delivery area.",
          ),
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
          error instanceof ApiError
            ? error.message
            : "This code is invalid or has expired.",
        ),
    });
  };

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = "Enter your full name.";
    }
    if (!/^\+?\d{10,15}$/.test(phone.replace(/[\s-]+/g, ""))) {
      nextErrors.phone = "Enter a valid phone number (10 to 15 digits).";
    }
    if (email.trim() && !email.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (isDelivery) {
      if (!cart?.zoneId) nextErrors.zoneId = "Choose a delivery area.";
      if (!street.trim()) nextErrors.street = "Enter your street address.";
      if (!landmark.trim()) {
        nextErrors.landmark = "Add the nearest landmark.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePay = async () => {
    if (!cart) return;
    if (!validate()) {
      toast.error("Check the highlighted fields to continue.");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    try {
      const result = await createOrder.mutateAsync({
        idempotencyKey: idempotencyKeyRef.current,
        cartId: cart.id,
        customer: {
          name: fullName.trim(),
          phone: phone.replace(/[\s-]+/g, "").trim(),
          ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
        },
        ...(isDelivery
          ? {
              address: {
                street: street.trim(),
                ...(landmark.trim() ? { landmark: landmark.trim() } : {}),
              },
            }
          : {}),
        ...(kitchenNote.trim() ? { notes: kitchenNote.trim() } : {}),
      });

      try {
        window.sessionStorage.setItem(
          "sharwama.lastOrder",
          result.order.publicToken,
        );
      } catch {
        // Session storage can be blocked; the order link still works if kept.
      }

      if (result.payment?.checkoutUrl) {
        window.location.assign(result.payment.checkoutUrl);
        return;
      }

      router.push(
        `/payment/return?order=${encodeURIComponent(result.order.publicToken)}`,
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not place the order. Try again.",
      );
    }
  };

  const handleApplyPromo = (event: React.FormEvent) => {
    event.preventDefault();
    submitPromo(event);
  };

  if (cartQuery.isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center py-28">
        <Loader2 className="size-7 animate-spin text-[#F97316]" />
      </main>
    );
  }

  if (cartQuery.isError || !cart) {
    return (
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-28 text-center">
        <p className="text-sm font-bold text-[#111C24]">
          Could not load your cart.
        </p>
        <button
          type="button"
          onClick={() => void cartQuery.refetch()}
          className="mt-4 h-11 rounded-full bg-[#F97316] px-6 text-xs font-bold text-white"
        >
          Try again
        </button>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-xs">
          <div className="mb-4 flex size-18 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
            <ShoppingBag className="size-8 stroke-[1.75]" />
          </div>
          <h1 className="text-lg font-extrabold text-[#111C24]">
            Your cart is empty
          </h1>
          <p className="mt-1 max-w-xs text-xs text-stone-400">
            Add a fresh shawarma or combo before checking out.
          </p>
          <Link
            href="/#menu"
            className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-8 text-xs font-bold text-white"
          >
            Browse the menu
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pt-4 pb-28 sm:px-8 md:pb-12 lg:px-12">
      {!cart.isStoreOpen && (
        <div
          role="status"
          className="mb-6 flex items-center justify-center gap-2 rounded-2xl bg-stone-200 px-4 py-3 text-xs font-bold text-[#111C24]"
        >
          <Clock className="size-4 text-[#C2410C]" />
          <span>
            We are closed right now.
            {settings?.closedMessage ? ` ${settings.closedMessage}` : ""}
          </span>
        </div>
      )}

      <div className="mb-6">
        <Link
          href="/#menu"
          className="text-muted inline-flex items-center gap-1.5 text-xs font-bold hover:text-[#111C24]"
        >
          <ArrowLeft className="size-3.5" />
          Back to menu
        </Link>
        <h1 className="display-type mt-2 text-4xl tracking-tight text-[#111C24] sm:text-5xl">
          Checkout
        </h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Order type */}
          <div className="rounded-[20px] bg-white p-5 shadow-xs sm:p-6">
            <span className="block text-[11px] font-bold tracking-wider text-stone-400 uppercase">
              Order type
            </span>
            <div
              role="radiogroup"
              aria-label="Order type"
              className="mt-3 grid grid-cols-2 gap-2.5 rounded-full bg-[#FFFBF5] p-1.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={isDelivery}
                onClick={() => changeType("DELIVERY")}
                disabled={setDelivery.isPending}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-full text-xs font-bold transition-all sm:text-sm ${
                  isDelivery
                    ? "bg-[#111C24] text-white"
                    : "text-[#111C24] hover:bg-stone-200/50"
                }`}
              >
                <Truck className="size-4 text-[#F97316]" />
                Delivery
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!isDelivery}
                onClick={() => changeType("PICKUP")}
                disabled={setDelivery.isPending}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-full text-xs font-bold transition-all sm:text-sm ${
                  !isDelivery
                    ? "bg-[#111C24] text-white"
                    : "text-[#111C24] hover:bg-stone-200/50"
                }`}
              >
                <Store className="size-4 text-[#F97316]" />
                Pickup
              </button>
            </div>
          </div>

          {/* Customer details */}
          <div className="rounded-[20px] bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-extrabold text-[#111C24]">
              Your details
            </h2>
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1.5 block text-xs font-bold text-[#111C24]"
                >
                  Full name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Chinedu Okafor"
                  aria-invalid={Boolean(errors.fullName)}
                  className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                    errors.fullName ? "border-[#B91C1C]" : "border-stone-200"
                  }`}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1.5 block text-xs font-bold text-[#111C24]"
                  >
                    Phone number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="0803 123 4567"
                    aria-invalid={Boolean(errors.phone)}
                    className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                      errors.phone ? "border-[#B91C1C]" : "border-stone-200"
                    }`}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="mb-1.5 block text-xs font-bold text-[#111C24]"
                  >
                    Email{" "}
                    <span className="font-normal text-stone-400">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                      errors.email ? "border-[#B91C1C]" : "border-stone-200"
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Delivery / pickup */}
          <div className="rounded-[20px] bg-white p-5 shadow-xs sm:p-6">
            {isDelivery ? (
              <>
                <h2 className="text-base font-extrabold text-[#111C24]">
                  Delivery details
                </h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="checkout-zone"
                      className="mb-1.5 block text-xs font-bold text-[#111C24]"
                    >
                      Delivery area
                    </label>
                    <select
                      id="checkout-zone"
                      value={cart.zoneId ?? ""}
                      onChange={(event) => changeZone(event.target.value)}
                      disabled={setDelivery.isPending}
                      aria-invalid={Boolean(errors.zoneId)}
                      className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                        errors.zoneId ? "border-[#B91C1C]" : "border-stone-200"
                      }`}
                    >
                      <option value="" disabled>
                        Select your area
                      </option>
                      {(zonesQuery.data ?? []).map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          {zone.name} — {zone.areas.join(", ")} (
                          {formatKobo(zone.fee)})
                        </option>
                      ))}
                    </select>
                    {errors.zoneId && (
                      <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                        {errors.zoneId}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-street"
                      className="mb-1.5 block text-xs font-bold text-[#111C24]"
                    >
                      Street address
                    </label>
                    <input
                      id="checkout-street"
                      type="text"
                      autoComplete="street-address"
                      value={street}
                      onChange={(event) => setStreet(event.target.value)}
                      placeholder="24B Fola Osibo Street, Lekki Phase 1"
                      aria-invalid={Boolean(errors.street)}
                      className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                        errors.street ? "border-[#B91C1C]" : "border-stone-200"
                      }`}
                    />
                    {errors.street && (
                      <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                        {errors.street}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-landmark"
                      className="mb-1.5 block text-xs font-bold text-[#111C24]"
                    >
                      Nearest landmark
                    </label>
                    <input
                      id="checkout-landmark"
                      type="text"
                      value={landmark}
                      onChange={(event) => setLandmark(event.target.value)}
                      placeholder="Opposite Prince Ebeano Supermarket"
                      aria-invalid={Boolean(errors.landmark)}
                      className={`h-11 w-full rounded-[12px] border bg-white px-3.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316] ${
                        errors.landmark
                          ? "border-[#B91C1C]"
                          : "border-stone-200"
                      }`}
                    />
                    {errors.landmark && (
                      <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                        {errors.landmark}
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-base font-extrabold text-[#111C24]">
                  Pickup point
                </h2>
                <div className="mt-3 rounded-2xl border border-dashed border-stone-300 bg-[#FFFBF5] p-4">
                  <p className="text-sm font-extrabold text-[#111C24]">
                    SharwaBite flagship stand
                  </p>
                  <div className="mt-2.5 space-y-2 text-xs text-stone-600">
                    <p className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0 text-[#F97316]" />
                      <span>
                        {settings?.shopAddress ??
                          "Ask the shop for the pickup address."}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="size-4 shrink-0 text-[#F97316]" />
                      <span>Ready in 15–20 mins</span>
                    </p>
                    {settings?.shopPhone && (
                      <p className="flex items-center gap-2">
                        <Phone className="size-4 shrink-0 text-[#F97316]" />
                        <span>{settings.shopPhone}</span>
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Note + promo */}
          <div className="rounded-[20px] bg-white p-5 shadow-xs sm:p-6">
            <label
              htmlFor="checkout-note"
              className="mb-1.5 block text-xs font-bold text-[#111C24]"
            >
              Note for the kitchen{" "}
              <span className="font-normal text-stone-400">(optional)</span>
            </label>
            <textarea
              id="checkout-note"
              rows={2}
              maxLength={300}
              value={kitchenNote}
              onChange={(event) => setKitchenNote(event.target.value)}
              placeholder="Extra napkins, gate code for rider, etc."
              className="w-full rounded-[12px] border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-[#111C24] placeholder:text-stone-400 focus:outline-2 focus:outline-offset-2 focus:outline-[#F97316]"
            />

            <div className="mt-5 border-t border-dashed border-stone-200 pt-5">
              <span className="mb-2 block text-xs font-bold text-[#111C24]">
                Promo code
              </span>
              {cart.promo ? (
                <div className="flex items-center justify-between rounded-2xl border border-dashed border-[#15803D]/40 bg-[#15803D]/10 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#15803D]">
                    <TicketPercent className="size-4 shrink-0" />
                    <span>
                      {cart.promo.code} applied, you save{" "}
                      {formatKobo(cart.promo.discount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      removePromo.mutate(undefined, {
                        onError: (error) =>
                          toast.error(
                            error instanceof ApiError
                              ? error.message
                              : "Could not remove the promo code.",
                          ),
                      })
                    }
                    className="font-bold text-[#111C24] underline underline-offset-2 hover:text-[#B91C1C]"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2.5">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(event) => setPromoInput(event.target.value)}
                    placeholder="Enter promo code (e.g. WELCOME10)"
                    className="h-11 flex-1 rounded-[12px] border border-dashed border-stone-300 bg-[#FFFBF5] px-3.5 text-sm font-semibold text-[#111C24] uppercase placeholder:font-normal placeholder:text-stone-400 focus:border-[#F97316] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applyPromo.isPending}
                    className="h-11 rounded-full bg-[#111C24] px-6 text-xs font-bold text-white transition-colors hover:bg-[#F97316] disabled:opacity-60"
                  >
                    Apply
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-t-[20px] bg-white shadow-sm lg:sticky lg:top-26">
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#111C24]">
                  Order summary
                </h2>
                <span className="text-xs font-medium text-stone-400 tabular-nums">
                  {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5 border-t border-dashed border-stone-200 pt-4">
                {cart.items.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#111C24]">
                        {line.quantity}× {line.name}
                      </p>
                      {line.selectedOptions.length > 0 && (
                        <p className="text-[11px] text-stone-400">
                          {line.selectedOptions
                            .map((option) => option.name)
                            .join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-bold text-[#111C24] tabular-nums">
                      {formatKobo(line.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              {cart.warnings.length > 0 && (
                <div className="mt-4 space-y-1.5 rounded-2xl border border-dashed border-[#B45309]/40 bg-[#FFEDD5] p-3">
                  {cart.warnings.map((warning) => (
                    <p
                      key={warning}
                      className="flex items-start gap-2 text-[11px] font-medium text-[#9A3412]"
                    >
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                      {warning}
                    </p>
                  ))}
                </div>
              )}

              <dl className="mt-5 space-y-3 border-t border-dashed border-stone-200 pt-4 text-xs">
                <div className="flex items-center justify-between text-stone-500">
                  <dt className="font-semibold tracking-wider uppercase">
                    Subtotal
                  </dt>
                  <dd className="font-bold text-[#111C24] tabular-nums">
                    {formatKobo(cart.subtotal)}
                  </dd>
                </div>

                <div className="flex items-center justify-between text-stone-500">
                  <dt className="font-semibold tracking-wider uppercase">
                    Delivery
                  </dt>
                  <dd className="font-bold text-[#111C24] tabular-nums">
                    {!isDelivery
                      ? "Free (pickup)"
                      : cart.deliveryFee > 0
                        ? formatKobo(cart.deliveryFee)
                        : "Select an area"}
                  </dd>
                </div>

                {cart.discount > 0 && (
                  <div className="flex items-center justify-between text-[#15803D]">
                    <dt className="font-semibold tracking-wider uppercase">
                      Discount
                    </dt>
                    <dd className="font-bold tabular-nums">
                      -{formatKobo(cart.discount)}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-dashed border-stone-200 pt-3.5 text-sm font-extrabold text-[#111C24]">
                  <dt className="tracking-wider uppercase">Total</dt>
                  <dd className="text-lg text-[#F97316] tabular-nums">
                    {formatKobo(cart.total)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={handlePay}
                disabled={isPaying || !cart.canCheckout}
                className="mt-6 hidden h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(249,115,22,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50 md:flex"
              >
                {isPaying ? (
                  <>
                    <Loader2 className="size-4.5 animate-spin" />
                    Creating your order...
                  </>
                ) : (
                  `Pay ${formatKobo(cart.total)}`
                )}
              </button>

              <p className="mt-3 hidden items-center justify-center gap-1.5 text-center text-[11px] font-medium text-stone-400 md:flex">
                <ShieldCheck className="size-3.5 text-[#15803D]" />
                You&apos;ll pay securely with Bachs
              </p>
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
          </div>
        </div>
      </div>

      {/* Mobile sticky pay bar */}
      <div className="border-border fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 p-4 backdrop-blur-xs md:hidden">
        <button
          type="button"
          onClick={handlePay}
          disabled={isPaying || !cart.canCheckout}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-sm font-bold text-white disabled:opacity-50"
        >
          {isPaying ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating your order...
            </>
          ) : (
            `Pay ${formatKobo(cart.total)}`
          )}
        </button>
      </div>
    </main>
  );
}
