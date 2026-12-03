import type { NextRequest } from "next/server";

const CONTROL_OR_DELIMITER_PATTERN = /[\s\u0000-\u001f\u007f/\\@?#[\]]/;
const BIND_ALL_HOST_PATTERN = /^0\.0\.0\.0(?::\d+)?$/;
const HOSTNAME_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;

function firstHeaderValue(raw: string | null): string | null {
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim() ?? "";
  return first.length > 0 ? first : null;
}

function parseValidatedHost(raw: string | null): string | null {
  if (!raw || raw.length > 253) return null;
  if (CONTROL_OR_DELIMITER_PATTERN.test(raw)) return null;
  if (BIND_ALL_HOST_PATTERN.test(raw)) return null;

  const colonIndex = raw.indexOf(":");
  if (colonIndex === -1) {
    return HOSTNAME_PATTERN.test(raw) ? raw : null;
  }

  // Reject multiple colons (e.g. IPv6 or malformed host:port:extra).
  if (raw.indexOf(":", colonIndex + 1) !== -1) return null;

  const hostname = raw.slice(0, colonIndex);
  const portText = raw.slice(colonIndex + 1);
  if (!HOSTNAME_PATTERN.test(hostname) || !/^\d{1,5}$/.test(portText)) {
    return null;
  }

  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return `${hostname}:${port}`;
}

function resolveProtocol(request: NextRequest): "http" | "https" {
  const forwardedProto = firstHeaderValue(
    request.headers.get("x-forwarded-proto"),
  )?.toLowerCase();
  if (forwardedProto === "https" || forwardedProto === "http") {
    return forwardedProto;
  }
  const urlProto = request.nextUrl.protocol.replace(/:$/, "").toLowerCase();
  return urlProto === "http" ? "http" : "https";
}

/**
 * Resolves the public origin for server-side redirects behind reverse proxies
 * (e.g. Caddy -> Next.js standalone bound to `0.0.0.0:3000`, Issue #32).
 * Only strictly validated `x-forwarded-host`/`host` and `http|https` protocols
 * are accepted to prevent header injection / open redirects.
 */
export function resolveRequestOrigin(request: NextRequest): string {
  const hostCandidate =
    firstHeaderValue(request.headers.get("x-forwarded-host")) ??
    firstHeaderValue(request.headers.get("host"));
  const validHost = parseValidatedHost(hostCandidate);

  if (!validHost) {
    return request.nextUrl.origin;
  }

  const protocol = resolveProtocol(request);
  try {
    return new URL(`${protocol}://${validHost}`).origin;
  } catch {
    return request.nextUrl.origin;
  }
}
