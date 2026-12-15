"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2Off,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { AuthInput } from "@/components/auth/auth-input";

type ResetStatus = "form" | "expired" | "success";

function Requirement({
  met,
  children,
}: {
  met: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`flex size-3.5 shrink-0 items-center justify-center rounded-full border ${
          met
            ? "border-[#15803D] bg-[#15803D] text-white"
            : "border-stone-300 bg-white"
        }`}
      >
        {met && <Check className="size-2.5 stroke-[3]" />}
      </span>
      <span
        className={`text-[11px] font-medium ${
          met ? "text-[#15803D]" : "text-stone-400"
        }`}
      >
        {children}
        <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
      </span>
    </li>
  );
}

function ResetPasswordFallback() {
  return (
    <div className="flex flex-col items-center gap-3 py-4">
      <span className="size-10 animate-pulse rounded-full bg-stone-200" />
      <span className="h-4 w-40 animate-pulse rounded-full bg-stone-200" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<ResetStatus>(token ? "form" : "expired");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{
    password?: string;
    confirm?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasLength = password.length >= 8;
  const matches = confirm.length > 0 && confirm === password;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: typeof errors = {};
    if (!hasLength) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (confirm !== password) {
      nextErrors.confirm = "Passwords do not match.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);

    // Mock reset. A real build posts the token and new password to the API,
    // which validates the token before changing the password.
    await new Promise((resolve) => setTimeout(resolve, 800));

    setIsSubmitting(false);
    setStatus("success");
  };

  if (status === "expired") {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FFF5E6] text-[#F97316]">
          <Link2Off className="size-8 stroke-[1.75]" />
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111C24]">
          This link has expired
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-stone-500">
          Reset links last 30 minutes and can only be used once. Request a new
          one to continue.
        </p>

        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C]"
        >
          <span>Request a new link</span>
          <ArrowRight className="size-3.5" />
        </Link>

        <Link
          href="/login"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition-colors hover:text-[#F97316]"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </Link>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#15803D]/10 text-[#15803D]">
          <ShieldCheck className="size-8 stroke-[1.75]" />
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111C24]">
          Password updated
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-stone-500">
          Your password has been changed. Sign in with your new password to
          continue.
        </p>

        <Link
          href="/login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C]"
        >
          <span>Sign in</span>
          <ArrowRight className="size-3.5" />
        </Link>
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
            New Password
          </h1>
          <span aria-hidden="true" className="flex flex-col items-start gap-1">
            <span className="h-0.5 w-2 -rotate-25 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-3 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-2 rotate-25 rounded-full bg-[#F97316]" />
          </span>
        </div>
        <p className="mt-1.5 text-xs text-stone-500">
          Choose a new password for your account.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
        <div>
          <AuthInput
            id="reset-password"
            label="New password"
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            error={errors.password}
            icon={<Lock className="size-4" />}
          />

          <ul className="mt-2 space-y-1 pl-1" aria-label="Password requirements">
            <Requirement met={hasLength}>At least 8 characters</Requirement>
            {confirm.length > 0 && (
              <Requirement met={matches}>Passwords match</Requirement>
            )}
          </ul>
        </div>

        <AuthInput
          id="reset-confirm"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Confirm new password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (errors.confirm) {
              setErrors((prev) => ({ ...prev, confirm: undefined }));
            }
          }}
          error={errors.confirm}
          icon={<Lock className="size-4" />}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Updating password...</span>
            </>
          ) : (
            <>
              <span>Update password</span>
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
