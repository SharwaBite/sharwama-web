"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleLogin } from "@react-oauth/google";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface GoogleAuthButtonProps {
  mode: "signin" | "signup";
}

export function GoogleAuthButton({ mode }: GoogleAuthButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const hasGoogleClientId = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

  const handleGoogleSuccess = async (idToken?: string) => {
    if (!idToken) {
      toast.error("Google sign-in did not return a token. Try again.");
      return;
    }

    setIsLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ idToken }),
        });

        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(payload.message ?? "Google authentication failed.");
        }
      }

      toast.success(
        mode === "signup"
          ? "Account created with Google!"
          : "Welcome back to SharwaBite!",
      );
      router.push("/");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not sign in with Google right now.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-stone-200 bg-[#FFFBF5] text-xs font-bold text-[#111C24]">
        <Loader2 className="size-4 animate-spin text-[#F97316]" />
        <span>Connecting Google account...</span>
      </div>
    );
  }

  if (!hasGoogleClientId) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info(
            "Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env to enable Google Sign-In.",
          )
        }
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-stone-200 bg-white px-5 text-xs font-bold text-[#111C24] transition-colors hover:border-[#F97316] hover:bg-[#FFFBF5]"
      >
        <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>
          {mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
        </span>
      </button>
    );
  }

  return (
    <div className="flex w-full justify-center">
      <GoogleLogin
        onSuccess={(credentialResponse) =>
          void handleGoogleSuccess(credentialResponse.credential)
        }
        onError={() =>
          toast.error("Google sign-in was cancelled or failed. Try again.")
        }
        shape="pill"
        size="large"
        width="360"
        text={mode === "signup" ? "signup_with" : "signin_with"}
      />
    </div>
  );
}
