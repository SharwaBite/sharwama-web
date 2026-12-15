"use client";

import { QueryClient } from "@tanstack/react-query";

/**
 * Shared client so non-React code (the session layer) can invalidate cached
 * server state after sign-in, sign-out, or a guest-cart merge.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
    mutations: {
      retry: false,
    },
  },
});
