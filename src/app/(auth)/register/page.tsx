"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { AuthInput } from "@/components/auth/auth-input";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const next: {
      name?: string;
      phone?: string;
      email?: string;
      password?: string;
    } = {};

    if (!name.trim()) {
      next.name = "Enter your full name.";
    }

    const cleanedPhone = phone.replace(/[\s-]+/g, "").trim();
    if (!/^\+?\d{10,15}$/.test(cleanedPhone)) {
      next.phone = "Phone number must be 10 to 15 digits (e.g. 08031234567).";
    }

    if (email.trim() && !email.includes("@")) {
      next.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors({});
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.replace(/[\s-]+/g, "").trim(),
            ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
            password,
          }),
        });

        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(
            payload.message ?? "Could not create your account. Try again.",
          );
        }
      }

      toast.success("Welcome to SharwaBite! Your account is ready.");
      router.push("/");
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "Could not create your account.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* Title with Side Spark Lines (matches reference card) */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2.5">
          <span aria-hidden="true" className="flex flex-col items-end gap-1">
            <span className="h-0.5 w-2 rotate-25 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-3 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-2 -rotate-25 rounded-full bg-[#F97316]" />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111C24]">
            Create Your Account
          </h1>
          <span aria-hidden="true" className="flex flex-col items-start gap-1">
            <span className="h-0.5 w-2 -rotate-25 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-3 rounded-full bg-[#F97316]" />
            <span className="h-0.5 w-2 rotate-25 rounded-full bg-[#F97316]" />
          </span>
        </div>
        <p className="mt-1.5 text-xs text-stone-500">
          Join SharwaBite and enjoy hot shawarma delivered to you!
        </p>
      </div>

      {/* Form Error Banner */}
      {errors.form && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-4 py-2.5 text-center text-xs font-semibold text-[#B91C1C]"
        >
          {errors.form}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
        <AuthInput
          id="register-name"
          label="Full Name"
          type="text"
          autoComplete="name"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          icon={<User className="size-4" />}
        />

        <AuthInput
          id="register-phone"
          label="Phone Number"
          type="tel"
          autoComplete="tel"
          placeholder="Phone Number (e.g. 08031234567)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone}
          icon={<Phone className="size-4" />}
        />

        <AuthInput
          id="register-email"
          label="Email (optional)"
          type="email"
          autoComplete="email"
          placeholder="Email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          icon={<Mail className="size-4" />}
        />

        <AuthInput
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          icon={<Lock className="size-4" />}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F97316] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-[0_8px_20px_-4px_rgba(249,115,22,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Sign Up</span>
              <ArrowRight className="size-3.5" />
            </>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-stone-200" />
        <span className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
          or
        </span>
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      {/* Google OAuth */}
      <GoogleAuthButton mode="signup" />

      {/* Switch to Login */}
      <p className="mt-4 text-center text-xs text-stone-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-bold text-[#F97316] hover:text-[#EA580C]"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
