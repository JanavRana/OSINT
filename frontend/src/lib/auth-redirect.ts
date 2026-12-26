import { redirect } from "@tanstack/react-router";

export type AuthModalModeParam = "signin" | "register";

export interface LandingAuthSearch {
  auth?: AuthModalModeParam;
  redirect?: string;
}

const DEFAULT_AUTH_DESTINATION = "/dashboard";

/**
 * Restricts post-login redirects to safe, same-origin relative paths.
 * Blocks protocol-relative URLs (`//evil.com`), external schemes, and auth loops.
 */
export function sanitizeRedirect(target?: string | null): string {
  if (!target || typeof target !== "string") return DEFAULT_AUTH_DESTINATION;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return DEFAULT_AUTH_DESTINATION;
  }
  // Reject backslash tricks (`/\evil.com`) and control characters
  if (trimmed.includes("\\") || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return DEFAULT_AUTH_DESTINATION;
  }
  if (trimmed === "/" || trimmed.startsWith("/auth")) {
    return DEFAULT_AUTH_DESTINATION;
  }
  return trimmed;
}

/**
 * Builds the URL for opening the landing page auth modal directly
 * (used by axios 401 handler when outside router context).
 */
export function buildAuthLandingUrl(
  intendedPath?: string,
  mode: AuthModalModeParam = "signin",
): string {
  const safe = sanitizeRedirect(intendedPath);
  const params = new URLSearchParams({ auth: mode });
  if (safe !== DEFAULT_AUTH_DESTINATION) {
    params.set("redirect", safe);
  }
  return `/?${params.toString()}`;
}

/**
 * Throws a TanStack Router redirect to `/` with the authentication modal open
 * while preserving the user's intended protected destination.
 */
export function redirectToAuthModal(
  location?: { href?: string; pathname?: string; searchStr?: string },
  mode: AuthModalModeParam = "signin",
): never {
  const rawTarget =
    location?.href ||
    `${location?.pathname ?? ""}${location?.searchStr ?? ""}`;
  const safe = sanitizeRedirect(rawTarget);
  const search: LandingAuthSearch =
    safe === DEFAULT_AUTH_DESTINATION
      ? { auth: mode }
      : { auth: mode, redirect: safe };

  throw redirect({
    to: "/",
    search,
  });
}

