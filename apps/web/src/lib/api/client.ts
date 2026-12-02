import type { ApiError, ApiFieldError, ApiSuccess, HealthStatus } from "@pulih/contracts";
import { redirectIfUnauthorized } from "./session-expiry";

const DEFAULT_API_BASE_URL = "http://localhost:3001/api/v1";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!configured) {
    return DEFAULT_API_BASE_URL;
  }
  return configured.replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly fields?: ApiFieldError[];

  constructor(params: {
    status: number;
    code: string;
    message: string;
    requestId: string;
    fields?: ApiFieldError[];
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.requestId = params.requestId;
    this.fields = params.fields;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
  isPublic?: boolean;
  /** Set false on public routes with optional auth so expired cookies do not redirect out of urgent support. */
  redirectOnUnauthorized?: boolean;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

function isApiErrorBody(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<ApiError>;
  return (
    typeof candidate.error === "object" &&
    candidate.error !== null &&
    typeof candidate.error.code === "string" &&
    typeof candidate.error.message === "string" &&
    typeof candidate.error.requestId === "string"
  );
}

/**
 * Typed HTTP client aligned with TDD 6.1 response and error envelopes.
 * Private requests enforce `cache: "no-store"` (AGENTS 8.1).
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccess<T>> {
  const {
    method = "GET",
    body,
    accessToken,
    idempotencyKey,
    isPublic = false,
    redirectOnUnauthorized = !isPublic,
    signal,
    fetchImpl = fetch,
  } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const headers = new Headers();
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: isPublic ? "default" : "no-store",
      signal,
    });
  } catch {
    throw new ApiClientError({
      status: 503,
      code: "NETWORK_UNAVAILABLE",
      message: "Tidak dapat terhubung ke server. Periksa koneksi atau coba lagi.",
      requestId: "client-network-error",
    });
  }

  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    throw new ApiClientError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "Respons server tidak valid.",
      requestId: "client-parse-error",
    });
  }

  if (!response.ok) {
    // A private call rejected with 401 means the session cookie died while the
    // tab was open; send the user to log in again with an explanation (WBS 1.9
    // Paket 4). The error is still thrown so callers keep their own handling.
    if (redirectOnUnauthorized) redirectIfUnauthorized(response.status);

    if (isApiErrorBody(parsed)) {
      throw new ApiClientError({
        status: response.status,
        code: parsed.error.code,
        message: parsed.error.message,
        requestId: parsed.error.requestId,
        fields: parsed.error.fields,
      });
    }
    throw new ApiClientError({
      status: response.status,
      code: "HTTP_ERROR",
      message: "Permintaan gagal diproses.",
      requestId: "unknown",
    });
  }

  return parsed as ApiSuccess<T>;
}

/** Public health probe against GET /api/v1/health. */
export async function getApiHealth(
  fetchImpl?: typeof fetch,
): Promise<ApiSuccess<HealthStatus>> {
  return apiRequest<HealthStatus>("/health", {
    isPublic: true,
    fetchImpl,
  });
}
