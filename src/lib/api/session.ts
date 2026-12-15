"use client";

import { useSyncExternalStore } from "react";
import { queryClient } from "@/lib/query-client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

const ACCESS_KEY = "sharwama.web.access";
const REFRESH_KEY = "sharwama.web.refresh";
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
  accessToken: string;
  refreshToken: string;
}

interface AuthResponse {
  user: WebUser;
  accessToken: string;
  refreshToken: string;
}

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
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

  const accessToken = readStorage(ACCESS_KEY);
  const refreshToken = readStorage(REFRESH_KEY);
  const rawUser = readStorage(USER_KEY);
  if (!accessToken || !refreshToken || !rawUser) return null;

  try {
    const user = JSON.parse(rawUser) as WebUser;
    memorySession = { user, accessToken, refreshToken };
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

function saveSession(session: WebSession): void {
  memorySession = session;
  writeStorage(ACCESS_KEY, session.accessToken);
  writeStorage(REFRESH_KEY, session.refreshToken);
  writeStorage(USER_KEY, JSON.stringify(session.user));
  notify();
}

function updateTokens(accessToken: string, refreshToken: string): void {
  const session = getSession();
  if (!session) return;
  saveSession({ ...session, accessToken, refreshToken });
}

export function clearSession(): void {
  memorySession = null;
  writeStorage(ACCESS_KEY, null);
  writeStorage(REFRESH_KEY, null);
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

async function authRequest(response: Promise<Response>): Promise<AuthResponse> {
  let resolved: Response;
  try {
    resolved = await response;
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Could not reach the shop. Check your connection and try again.",
      0,
    );
  }

  if (!resolved.ok) throw await toApiError(resolved);
  return (await resolved.json()) as AuthResponse;
}

function persist(response: AuthResponse): WebUser {
  saveSession({
    user: response.user,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
  });
  return response.user;
}

function invalidateUserState(): void {
  void queryClient.invalidateQueries({ queryKey: ["cart"] });
  void queryClient.invalidateQueries({ queryKey: ["orders"] });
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
  const response = authRequest(
    fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    }),
  );
  const user = persist(await response);
  await mergeGuestCartIntoAccount();
  return user;
}

export async function register(
  payload: RegisterPayload,
): Promise<WebUser> {
  clearSession();
  const response = authRequest(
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
  const user = persist(await response);
  await mergeGuestCartIntoAccount();
  return user;
}

export async function loginWithGoogle(idToken: string): Promise<WebUser> {
  clearSession();
  const response = authRequest(
    fetch(`${API_URL}/api/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ idToken }),
    }),
  );
  const user = persist(await response);
  await mergeGuestCartIntoAccount();
  return user;
}

export async function refreshSession(): Promise<boolean> {
  const session = getSession();
  if (!session) return false;

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
  } catch {
    return false;
  }

  if (!response.ok) {
    clearSession();
    return false;
  }

  const data = (await response.json()) as RefreshResponse;
  if (!data.accessToken || !data.refreshToken) {
    clearSession();
    return false;
  }

  updateTokens(data.accessToken, data.refreshToken);
  return true;
}

function withAuthHeaders(init: RequestInit, token: string): Headers {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (
    init.body !== undefined &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

/**
 * Authenticated fetch used for customer endpoints. Always sends credentials
 * so the guest cart cookie travels with the request, and retries once after
 * refreshing the access token on a 401.
 */
export async function authFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const session = getSession();
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response = await fetch(url, {
    ...init,
    headers: session
      ? withAuthHeaders(init, session.accessToken)
      : new Headers(init.headers),
    credentials: "include",
  });

  if (response.status === 401 && session) {
    const refreshed = await refreshSession();
    if (refreshed) {
      const next = getSession();
      if (next) {
        response = await fetch(url, {
          ...init,
          headers: withAuthHeaders(init, next.accessToken),
          credentials: "include",
        });
      }
    }
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function getMe(): Promise<WebUser> {
  return authFetch<WebUser>("/api/auth/me");
}

export function logout(): void {
  clearSession();
}
