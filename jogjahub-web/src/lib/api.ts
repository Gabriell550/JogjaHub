import { getSession } from "@/src/lib/auth";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 120;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function getCacheTtlMs(endpoint: string): number {
  if (endpoint.startsWith("/categories")) return 300_000;
  if (endpoint.startsWith("/services") || endpoint.startsWith("/tenants")) return 45_000;
  if (endpoint.startsWith("/tenant/profile") || endpoint.startsWith("/customer/profile")) {
    return 60_000;
  }
  if (endpoint.includes("/conversations")) return 4_000;
  return 20_000;
}

function cacheKeyFor(endpoint: string): string {
  const token = getSession()?.token ?? "anon";
  return `${token}::${endpoint}`;
}

function setCached(key: string, data: unknown, ttlMs: number): void {
  if (!isBrowser() || ttlMs <= 0) return;
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(`::${prefix}`)) {
      responseCache.delete(key);
    }
  }
}

export function peekApiCache<T>(endpoint: string): T | undefined {
  if (!isBrowser()) return undefined;
  const entry = responseCache.get(cacheKeyFor(endpoint));
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(cacheKeyFor(endpoint));
    return undefined;
  }
  return entry.data as T;
}

function authHeaders(): Record<string, string> {
  const token = getSession()?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(
  method: string,
  endpoint: string,
  payload?: unknown,
  signal?: AbortSignal,
  accept = "application/json",
) {
  const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: {
      Accept: accept,
      ...authHeaders(),
      ...(payload !== undefined && !isFormData ? { "Content-Type": "application/json" } : {}),
    },
    body:
      payload === undefined || isFormData
        ? (payload as FormData | undefined)
        : JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: unknown;
      errors?: Record<string, string[]>;
    } | null;
    const validation = Object.values(body?.errors ?? {})
      .flat()
      .filter((value) => typeof value === "string");
    const fallback =
      response.status === 401
        ? "Sesi berakhir. Silakan masuk kembali."
        : response.status === 403
          ? "Akses ditolak."
          : `Permintaan gagal (${response.status}).`;
    const message = validation.length
      ? [...new Set(validation)].join(" ")
      : typeof body?.message === "string"
        ? body.message
        : fallback;
    throw new ApiError(message, response.status, body?.errors);
  }

  return response;
}

function withAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}

export async function apiGet<T>(
  endpoint: string,
  signal?: AbortSignal,
  options?: { bypassCache?: boolean },
): Promise<T> {
  if (!isBrowser()) {
    return (await request("GET", endpoint, undefined, signal)).json();
  }

  const key = cacheKeyFor(endpoint);

  if (!options?.bypassCache) {
    const cached = responseCache.get(key);
    if (cached && Date.now() <= cached.expiresAt) {
      return cached.data as T;
    }
    const existing = inFlightGets.get(key);
    if (existing) {
      return withAbort(existing as Promise<T>, signal);
    }
  }

  const fetchPromise = request("GET", endpoint)
    .then((res) => res.json() as Promise<T>)
    .then((data) => {
      setCached(key, data, getCacheTtlMs(endpoint));
      return data;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, fetchPromise);
  return withAbort(fetchPromise, signal);
}

export function apiGetFresh<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
  return apiGet<T>(endpoint, signal, { bypassCache: true });
}

export async function apiGetBlob(endpoint: string, signal?: AbortSignal): Promise<Blob> {
  return (await request("GET", endpoint, undefined, signal, "*/*")).blob();
}

async function send<T>(
  method: string,
  endpoint: string,
  payload?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await request(method, endpoint, payload, signal);
  clearApiCache();
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const apiPost = <T>(endpoint: string, payload?: unknown, signal?: AbortSignal) =>
  send<T>("POST", endpoint, payload, signal);
export const apiPatch = <T>(endpoint: string, payload?: unknown) =>
  send<T>("PATCH", endpoint, payload);
export const apiPut = <T>(endpoint: string, payload: unknown) =>
  send<T>("PUT", endpoint, payload);
export const apiDelete = <T>(endpoint: string) => send<T>("DELETE", endpoint);

export interface Resource<T> {
  data: T;
  message?: string;
}

export interface Page<T> extends Resource<T[]> {
  meta: { current_page: number; last_page: number; total: number; per_page: number };
}
