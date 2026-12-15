"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string;
}

export function AuthInput({
  id,
  label,
  icon,
  type = "text",
  error,
  ...props
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <div
        className={`flex h-12 items-center gap-3 rounded-full border bg-[#FFFBF5]/70 px-2 pr-3.5 transition-colors focus-within:border-[#F97316] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#F97316]/25 ${
          error ? "border-[#B91C1C]" : "border-stone-200"
        }`}
      >
        {/* Circular Orange Left Icon Badge */}
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-white"
        >
          {icon}
        </span>

        <input
          id={id}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#111C24] placeholder:font-normal placeholder:text-stone-400 focus:outline-none"
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="text-muted hover:text-[#111C24] inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className="mt-1.5 pl-4 text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  );
}
