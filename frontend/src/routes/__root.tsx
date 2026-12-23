import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const errInstance = error instanceof Error ? error : new Error(String(error));
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(errInstance, { boundary: "tanstack_root_error_component" });
  }, [errInstance]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-2"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Intel Weave — Advanced Multi-Platform OSINT Intelligence Aggregator" },
      { name: "description", content: "Professional OSINT investigation platform for cybercrime analysts. Aggregate identifiers, run connectors, map identity graphs, and export evidence-grade reports." },
      { name: "author", content: "Intel Weave" },
      { property: "og:title", content: "Intel Weave — OSINT Intelligence Aggregator" },
      { property: "og:description", content: "Multi-platform intelligence aggregation, identity resolution and evidence reporting for security teams." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
        {/* Apply theme synchronously before hydration to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var rawTheme = localStorage.getItem('intelweave_theme') || localStorage.getItem('axiom_theme');
                  var theme = JSON.parse(rawTheme || '{}');
                  var root = document.documentElement;
                  
                  if (theme.mode === 'light') {
                    root.classList.add('light');
                    root.classList.remove('dark');
                    var lightPresets = {
                      'Archival Brass': ['oklch(0.46 0.145 60)', 'oklch(0.39 0.095 202)'],
                      'Steel Teal': ['oklch(0.39 0.095 202)', 'oklch(0.46 0.145 60)'],
                      'Botanical Green': ['oklch(0.39 0.125 156)', 'oklch(0.39 0.095 202)'],
                      'Vermilion Ink': ['oklch(0.45 0.18 24)', 'oklch(0.46 0.145 60)']
                    };
                    var lp = lightPresets[theme.preset];
                    if (lp) {
                      root.style.setProperty('--primary', lp[0]);
                      root.style.setProperty('--sidebar-primary', lp[0]);
                      root.style.setProperty('--ring', lp[0]);
                      root.style.setProperty('--sidebar-ring', lp[0]);
                      root.style.setProperty('--cyan', lp[0]);
                      root.style.setProperty('--accent', lp[1]);
                      root.style.setProperty('--violet', lp[1]);
                    }
                  } else {
                    root.classList.add('dark');
                    root.classList.remove('light');
                    if (theme.primaryColor) {
                      root.style.setProperty('--primary', theme.primaryColor);
                      root.style.setProperty('--sidebar-primary', theme.primaryColor);
                      root.style.setProperty('--ring', theme.primaryColor);
                      root.style.setProperty('--sidebar-ring', theme.primaryColor);
                      root.style.setProperty('--cyan', theme.primaryColor);
                    }
                    if (theme.accentColor) {
                      root.style.setProperty('--accent', theme.accentColor);
                      root.style.setProperty('--violet', theme.accentColor);
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
