"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";

type ReturnVariant = "checking" | "confirmed" | "failed";

const VARIANT_LABELS: Record<ReturnVariant, string> = {
  checking: "Checking",
  confirmed: "Confirmed",
  failed: "Not completed",
};

// Mock only: in a real build the payment status must be verified server-side
// against the provider before this screen shows a confirmation.
function parseVariant(raw: string | null): ReturnVariant {
  if (raw === "confirmed" || raw === "success" || raw === "paid") {
    return "confirmed";
  }
  if (
    raw === "failed" ||
    raw === "not-completed" ||
    raw === "cancelled" ||
    raw === "canceled"
  ) {
    return "failed";
  }
  return "checking";
}

function SparkBurst() {
  const reduce = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-8 text-[#C2410C] sm:-inset-12"
      initial={reduce ? false : { scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 0.9 }}
      transition={
        reduce
          ? { duration: 0 }
          : { type: "spring", stiffness: 160, damping: 12 }
      }
    >
      {Array.from({ length: 12 }, (_, index) => (
        <line
          key={index}
          x1="100"
          y1="18"
          x2="100"
          y2={index % 2 === 0 ? 38 : 30}
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          transform={`rotate(${index * 30} 100 100)`}
        />
      ))}
    </motion.svg>
  );
}

function CheckingField() {
  const reduce = useReducedMotion();

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="flex min-h-screen w-full flex-col items-center justify-center bg-[#C2410C] px-6 text-[#FFFBF5]"
    >
      <div className="relative flex size-64 items-center justify-center sm:size-80">
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-dashed border-white/30"
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        />

        <div className="relative size-48 sm:size-60">
          <Image
            src="/shawarma-cutout.png"
            alt=""
            fill
            priority
            sizes="240px"
            className="object-contain opacity-25"
          />

          <motion.div
            className="absolute inset-0"
            animate={
              reduce
                ? undefined
                : {
                    clipPath: [
                      "inset(0 100% 0 0)",
                      "inset(0 0% 0 0)",
                      "inset(0 0% 0 0)",
                      "inset(0 100% 0 0)",
                    ],
                  }
            }
            transition={{
              duration: 2.6,
              repeat: Infinity,
              ease: "easeInOut",
              times: [0, 0.4, 0.7, 1],
            }}
          >
            <Image
              src="/shawarma-cutout.png"
              alt=""
              fill
              priority
              sizes="240px"
              className="object-contain drop-shadow-2xl"
            />
          </motion.div>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="mt-10 flex items-center gap-2 text-center"
      >
        <span className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Checking payment
        </span>
        <span aria-hidden="true" className="flex gap-1">
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="size-1.5 rounded-full bg-current"
              animate={reduce ? undefined : { opacity: [0.2, 1, 0.2] }}
              transition={{
                duration: 1.1,
                repeat: Infinity,
                delay: dot * 0.18,
                ease: "easeInOut",
              }}
            />
          ))}
        </span>
      </div>
    </motion.section>
  );
}

function ConfirmedField({ orderNumber }: { orderNumber: string }) {
  const reduce = useReducedMotion();

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FBBF24] px-6 text-[#1C1917]"
    >
      <div className="relative flex items-center justify-center">
        <SparkBurst />

        <motion.div
          initial={reduce ? false : { scale: 0.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: -3 }}
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", stiffness: 200, damping: 15 }
          }
          className="relative size-56 sm:size-72"
        >
          <Image
            src="/shawarma-cutout.png"
            alt="Your freshly wrapped shawarma"
            fill
            priority
            sizes="288px"
            className="object-contain drop-shadow-2xl"
          />
        </motion.div>
      </div>

      <p className="mt-8 text-[11px] font-bold tracking-wider uppercase opacity-60">
        Payment confirmed
      </p>
      <h1 className="display-type mt-1 text-6xl tracking-tight sm:text-8xl">
        #{orderNumber}
      </h1>

      <Link
        href={`/orders/${orderNumber}`}
        className="mt-8 inline-flex h-13 items-center justify-center gap-2 rounded-full bg-[#1C1917] px-8 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#C2410C]"
      >
        <span>Track order</span>
        <ArrowRight className="size-4" />
      </Link>
    </motion.section>
  );
}

function FailedField() {
  const reduce = useReducedMotion();

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="flex min-h-screen w-full flex-col items-center justify-center bg-[#1C1917] px-6 text-[#FFFBF5]"
    >
      <motion.div
        className="relative size-44 opacity-80 sm:size-52"
        animate={reduce ? undefined : { rotate: [-4, 4, -4] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <Image
          src="/shawarma-cutout.png"
          alt=""
          fill
          priority
          sizes="208px"
          className="object-contain"
        />
      </motion.div>

      <h1 className="display-type mt-8 text-center text-4xl tracking-tight sm:text-5xl">
        Payment not completed
      </h1>

      <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <Link
          href="/checkout"
          className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-[#F97316] px-8 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#EA580C]"
        >
          <RotateCcw className="size-4" />
          <span>Try again</span>
        </Link>
        <Link
          href="/#menu"
          className="inline-flex h-13 items-center justify-center rounded-full border-2 border-white/25 px-8 text-sm font-bold text-white transition-colors hover:border-white/60 hover:bg-white/5"
        >
          Menu
        </Link>
      </div>
    </motion.section>
  );
}

function PaymentReturnFallback() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#C2410C]">
      <span className="size-10 animate-pulse rounded-full bg-white/30" />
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
  const searchParams = useSearchParams();
  const initialVariant = parseVariant(searchParams.get("status"));
  const orderNumber = (searchParams.get("order") ?? "1042").replace(
    /[^a-zA-Z0-9-]/g,
    "",
  );

  const [variant, setVariant] = useState<ReturnVariant>(initialVariant);
  const [autoConfirm, setAutoConfirm] = useState(
    initialVariant === "checking",
  );

  // Mock confirmation. A real build polls the payment status here.
  useEffect(() => {
    if (!autoConfirm) return;
    const timer = setTimeout(() => setVariant("confirmed"), 2600);
    return () => clearTimeout(timer);
  }, [autoConfirm]);

  const selectVariant = (nextVariant: ReturnVariant) => {
    setAutoConfirm(false);
    setVariant(nextVariant);
  };

  return (
    <main className="relative min-h-screen w-full">
      <AnimatePresence mode="wait">
        {variant === "checking" && <CheckingField key="checking" />}
        {variant === "confirmed" && (
          <ConfirmedField key="confirmed" orderNumber={orderNumber} />
        )}
        {variant === "failed" && <FailedField key="failed" />}
      </AnimatePresence>

      {process.env.NODE_ENV === "development" && (
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-[#111C24]/85 p-1.5 backdrop-blur">
          {(
            Object.keys(VARIANT_LABELS) as ReturnVariant[]
          ).map((previewVariant) => (
            <button
              key={previewVariant}
              type="button"
              onClick={() => selectVariant(previewVariant)}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                variant === previewVariant
                  ? "bg-[#F97316] text-white"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {VARIANT_LABELS[previewVariant]}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
