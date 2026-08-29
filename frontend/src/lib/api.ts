import type { ProviderCredentials } from "./provider-credentials";

export type AccessMode = "managed" | "byok";

export type SessionResponse =
  | { authenticated: false; managedAccessAvailable: boolean }
  | {
      authenticated: true;
      mode: AccessMode;
      expiresAt: string;
      retentionHours?: number;
      managedAccessAvailable: boolean;
    };

type ApiErrorBody = { message?: string };

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(
      body.message ?? "The request could not be completed",
      response.status,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getSession(): Promise<SessionResponse> {
  return request("/api/v1/access/session", { cache: "no-store" });
}

export function enterManagedMode(passkey: string): Promise<SessionResponse> {
  return request("/api/v1/access/passkey", {
    method: "POST",
    body: JSON.stringify({ passkey }),
  });
}

export function enterByokMode(): Promise<SessionResponse> {
  return request("/api/v1/access/byok", { method: "POST", body: "{}" });
}

export function logout(): Promise<void> {
  return request("/api/v1/access/logout", { method: "POST", body: "{}" });
}

export function createSearch(
  input: {
    name: string;
    age: number;
    location: string;
    photos: [string];
  },
  credentials?: ProviderCredentials,
): Promise<{ jobId: string; status: string }> {
  return request("/api/v1/jobs/search", {
    method: "POST",
    body: JSON.stringify({ ...input, credentials }),
  });
}

export function getSearchJob<T>(jobId: string): Promise<T> {
  return request(`/api/v1/jobs/${encodeURIComponent(jobId)}`, {
    cache: "no-store",
  });
}
