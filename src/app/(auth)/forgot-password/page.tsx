"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Loader2, Mail, MailCheck } from "lucide-react";
import { AuthInput } from "@/components/auth/auth-input";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setError(undefined);
    setIsSubmitting(true);

    // Mock send. A real build posts to /auth/forgot-password and always shows
    // the same confirmation, so the screen never reveals whether an account
    // exists (no account enumeration).
    await new Promise((resolve) => setTimeout(resolve, 800));

    setIsSubmitting(false);
    setSentTo(cleanEmail);
  };

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
          <MailCheck className="size-8 stroke-[1.75]" />
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111C24]">
          Check your email
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-stone-500">
          If an account exists for{" "}
          <span className="font-bold text-[#111C24]">{sentTo}</span>, we sent a
          password reset link. It expires in 30 minutes.
        </p>

        <Link
          href="/login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C]"
        >
          <span>Back to sign in</span>
          <ArrowRight className="size-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-4 cursor-pointer text-xs font-semibold text-stone-500 underline underline-offset-4 transition-colors hover:text-[#F97316]"
        >
          Didn&apos;t get it? Try another email
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <div className="inline-flex items-center gap-2.5">
          <span aria-hidden="true" className="flex flex-col items-end gap-1">
            <span className="h-0.5 w-2 rotate-25 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-3 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-2 -rotate-25 rounded-full bg-[#F97316]" />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111C24]">
            Forgot Password
          </h1>
          <span aria-hidden="true" className="flex flex-col items-start gap-1">
            <span className="h-0.5 w-2 -rotate-25 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-3 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-2 rotate-25 rounded-full bg-[#F97316]" />
          </span>
        </div>
        <p className="mt-1.5 text-xs text-stone-500">
          Enter your email and we&apos;ll send a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
        <AuthInput
          id="forgot-email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(undefined);
          }}
          error={error}
          icon={<Mail className="size-4" />}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Sending link...</span>
            </>
          ) : (
            <>
              <span>Send reset link</span>
              <ArrowRight className="size-3.5" />
            </>
          )}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition-colors hover:text-[#F97316]"
      >
        <ArrowLeft className="size-3.5" />
        Back to sign in
      </Link>
    </div>
  );
}
