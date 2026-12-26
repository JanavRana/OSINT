import { createFileRoute, redirect } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { sanitizeRedirect, type AuthModalModeParam } from "@/lib/auth-redirect";

interface AuthRouteSearch {
  redirect?: string;
  mode?: AuthModalModeParam;
}

/**
 * Compatibility route for legacy `/auth` links and bookmarks.
 * Redirects authenticated users straight to their destination and
 * unauthenticated visitors to `/` with the authentication modal open.
 */
export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthRouteSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
    mode:
      search.mode === "register" || search.mode === "signin"
        ? search.mode
        : undefined,
  }),
  beforeLoad: ({ search }) => {
    const safeTarget = sanitizeRedirect(search.redirect);
    if (isAuthenticated()) {
      throw redirect({ href: safeTarget });
    }
    throw redirect({
      to: "/",
      search:
        safeTarget === "/dashboard"
          ? { auth: search.mode ?? "signin" }
          : { auth: search.mode ?? "signin", redirect: safeTarget },
    });
  },
  head: () => ({ meta: [{ title: "Sign In — IntelWeave" }] }),
  component: () => null,
});
