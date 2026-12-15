import Image from "next/image";
import Link from "next/link";
import { SHOP_INFO } from "@/mocks/shop";

function ShawarmaLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 14C6 8.477 11.373 4 18 4C24.627 4 30 8.477 30 14H6Z"
        fill="#F97316"
      />
      <ellipse cx="14" cy="9.5" rx="1.4" ry="0.8" fill="#FFFBF5" />
      <ellipse cx="18.5" cy="8" rx="1.4" ry="0.8" fill="#FFFBF5" />
      <ellipse cx="22.5" cy="10" rx="1.4" ry="0.8" fill="#FFFBF5" />
      <rect x="4.5" y="16" width="27" height="3.5" rx="1.75" fill="#EA580C" />
      <rect x="5.5" y="21" width="25" height="3" rx="1.5" fill="#FBBF24" />
      <path
        d="M6 26H30C30 29.314 27.314 32 24 32H12C8.686 32 6 29.314 6 26Z"
        fill="#F97316"
      />
    </svg>
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-page text-char relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-8 lg:px-12">
      {/* Subtle Organic Orange Corner Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-[#F97316]/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-[#F97316]/15 blur-2xl"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1120px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: SharwaBite Brand + Shawarma Visual (Desktop) */}
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <Link
            href="/"
            className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316]"
          >
            <ShawarmaLogoMark className="size-11 shrink-0" />
            <span className="display-type text-4xl tracking-tight text-[#111C24] sm:text-5xl">
              Sharwa<span className="text-[#F97316]">Bite</span>
            </span>
          </Link>

          <p className="mt-2 text-sm font-semibold text-stone-600 sm:text-base">
            Fresh Shawarma,{" "}
            <span className="text-[#F97316]">Hot &amp; Fast!</span>
          </p>

          {/* Desktop Hero Shawarma Cutout */}
          <div className="relative mt-6 hidden w-full max-w-[420px] lg:block">
            <div
              aria-hidden="true"
              className="absolute inset-6 rounded-full bg-[#FFEDD5] blur-2xl"
            />
            <div className="relative aspect-square w-full">
              <Image
                src="/shawarma-cutout.png"
                alt="Freshly grilled loaded SharwaBite shawarma wrap"
                fill
                priority
                sizes="420px"
                className="object-contain drop-shadow-xl"
              />
            </div>
            <span className="font-marker bg-saffron border-char shadow-hard absolute top-6 right-4 -rotate-6 rounded-full border-2 px-3.5 py-1 text-xs text-[#111C24]">
              {SHOP_INFO.deliveryWindow}
            </span>
          </div>
        </div>

        {/* Right Column: Floating White Auth Card with Orange Offset Backdrop */}
        <div className="relative mx-auto w-full max-w-[440px] lg:col-span-6">
          {/* Tilted Orange Backdrop Shape (matches reference card backing) */}
          <div
            aria-hidden="true"
            className="absolute -inset-2.5 rotate-2 rounded-[32px] bg-[#F97316] opacity-90 sm:-inset-3"
          />

          <div className="relative rounded-[28px] bg-white px-6 py-8 shadow-xl sm:px-9 sm:py-9">
            {children}

            <div className="mt-6 border-t border-dashed border-stone-200 pt-4 text-center">
              <Link
                href="/"
                className="text-muted hover:text-[#111C24] text-xs font-semibold underline underline-offset-4 transition-colors"
              >
                Continue as guest
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
