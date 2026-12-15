"use client";

import { Suspense, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

const subscribeNoop = () => () => {};

function getStoredOrder(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem("sharwama.lastOrder");
  } catch {
    return null;
  }
}

function getServerOrder(): string | null {
  return null;
}

function PaymentReturnFallback() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FFFBF5]">
      <Loader2 className="size-7 animate-spin text-[#F97316]" />
    </main>
  );
}

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={<PaymentReturnFallback />}>
      <PaymentReturnContent />
    </Suspense>
  );
}

function PaymentReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderParam = searchParams.get("order");
  const storedOrder = useSyncExternalStore(
    subscribeNoop,
    getStoredOrder,
    getServerOrder,
  );
  const orderToken = orderParam ?? storedOrder;

  useEffect(() => {
    if (orderToken) {
      router.replace(`/orders/${encodeURIComponent(orderToken)}`);
    }
  }, [orderToken, router]);

  if (!orderToken) {
    return (
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <span className="display-type text-4xl text-[#111C24]">
          Payment status
        </span>
        <p className="mt-3 max-w-md text-sm text-stone-500">
          We could not find a recent order on this device. Open your orders to
          check the payment status.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/account"
            className="inline-flex h-12 items-center justify-center rounded-full bg-[#F97316] px-7 text-sm font-bold text-white"
          >
            My orders
          </Link>
          <Link
            href="/#menu"
            className="inline-flex h-12 items-center justify-center rounded-full border-2 border-[#111C24] px-7 text-sm font-bold text-[#111C24]"
          >
            Browse the menu
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FFFBF5] px-4 text-center">
      <Loader2 className="size-8 animate-spin text-[#F97316]" />
      <p className="mt-4 text-sm font-semibold text-[#111C24]">
        Confirming your payment...
      </p>
      <p className="mt-1 text-xs text-stone-500">
        Taking you to your live order status.
      </p>
    </main>
  );
}
