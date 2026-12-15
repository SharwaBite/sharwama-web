"use client";

import { useSyncExternalStore } from "react";
import { queryClient } from "@/lib/query-client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

const USER_KEY = "sharwama.web.user";

export type UserRole = "CUSTOMER" | "ADMIN";

export interface WebUser {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  role: UserRole;
  createdAt: string;
  avatarUrl?: string | null;
  emailVerified?: boolean;
}

export interface WebSession {
  user: WebUser;
}

interface AuthResponse {
  user: WebUser;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  email?: string;
  password: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(
    code: string,
    message: string,
    status: number,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the in-memory session still works this tab.
  }
}

// Only the non-sensitive user profile is stored locally. Tokens live in
// httpOnly cookies and are never readable by JavaScript.
let memorySession: WebSession | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSession(): WebSession | null {
  if (memorySession) return memorySession;

  const rawUser = readStorage(USER_KEY);
  if (!rawUser) return null;

  try {
    const user = JSON.parse(rawUser) as WebUser;
    memorySession = { user };
    return memorySession;
  } catch {
    return null;
  }
}

function getServerSnapshot(): WebSession | null | undefined {
  return undefined;
}

export function useSession(): WebSession | null | undefined {
  return useSyncExternalStore(
    subscribeSession,
    getSession,
    getServerSnapshot,
  );
}

function saveUser(user: WebUser): void {
  memorySession = { user };
  writeStorage(USER_KEY, JSON.stringify(user));
  notify();
}

function invalidateUserState(): void {
  void queryClient.invalidateQueries({ queryKey: ["cart"] });
  void queryClient.invalidateQueries({ queryKey: ["orders"] });
}

export function clearSession(): void {
  memorySession = null;
  writeStorage(USER_KEY, null);
  notify();
  invalidateUserState();
}

async function toApiError(response: Response): Promise<ApiError> {
  let code = `HTTP_${response.status}`;
  let message = response.statusText || "Request failed";
  let details: unknown;

  try {
    const body = (await response.json()) as {
      code?: unknown;
      message?: unknown;
      details?: unknown;
    };
    if (typeof body.code === "string") code = body.code;
    if (typeof body.message === "string") message = body.message;
    details = body.details;
  } catch {
    // Non-JSON error body; keep the status text.
  }

  return new ApiError(code, message, response.status, details);
}

async function authRequest(
  request: Promise<Response>,
): Promise<AuthResponse> {
  let response: Response;
  try {
    response = await request;
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Could not reach the shop. Check your connection and try again.",
      0,
    );
  }

  if (!response.ok) throw await toApiError(response);
  return (await response.json()) as AuthResponse;
}

async function mergeGuestCartIntoAccount(): Promise<void> {
  try {
    await authFetch("/api/cart/merge", {
      method: "POST",
      body: JSON.stringify({}),
    });
  } catch {
    // An empty or already-merged guest cart is fine; sign-in still succeeded.
  }
  invalidateUserState();
}

export async function login(
  email: string,
  password: string,
): Promise<WebUser> {
  clearSession();
  const response = await authRequest(
    fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    }),
  );
  saveUser(response.user);
  await mergeGuestCartIntoAccount();
  return response.user;
}

export async function register(
  payload: RegisterPayload,
): Promise<WebUser> {
  clearSession();
  const response = await authRequest(
    fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: payload.name.trim(),
        phone: payload.phone.replace(/[\s-]+/g, "").trim(),
        ...(payload.email?.trim()
          ? { email: payload.email.trim().toLowerCase() }
          : {}),
        password: payload.password,
      }),
    }),
  );
  saveUser(response.user);
  await mergeGuestCartIntoAccount();
  return response.user;
}

export async function loginWithGoogle(idToken: string): Promise<WebUser> {
  clearSession();
  const response = await authRequest(
    fetch(`${API_URL}/api/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ idToken }),
    }),
  );
  saveUser(response.user);
  await mergeGuestCartIntoAccount();
  return response.user;
}

export async function refreshSession(): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({}),
    });
  } catch {
    return false;
  }

  if (!response.ok) {
    clearSession();
    return false;
  }

  const data = (await response.json()) as AuthResponse;
  if (!data.user) {
    clearSession();
    return false;
  }

  saveUser(data.user);
  return true;
}

/** Runs once at app start to validate the cookie session. */
export async function bootstrapSession(): Promise<void> {
  try {
    const user = await getMe();
    saveUser(user);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      clearSession();
    }
  }
}

/**
 * Cookie-authenticated fetch. Sends credentials on every call, retries once
 * after refreshing the session, and never attaches an Authorization header.
 */
export async function authFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response = await fetch(url, {
    ...init,
    credentials: "include",
  });

  if (response.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await fetch(url, {
        ...init,
        credentials: "include",
      });
    }
  }

  if (!response.ok) {
    const error = await toApiError(response);
    if (error.status === 401 || error.status === 403) {
      clearSession();
    }
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function getMe(): Promise<WebUser> {
  return authFetch<WebUser>("/api/auth/me");
}

export async function logout(): Promise<void> {
  const request = fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({}),
  }).catch(() => undefined);

  clearSession();
  await request;
}
