import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "#pipeline", label: "Pipeline" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#showcase", label: "Showcase" },
  { href: "#methodology", label: "Methodology" },
];

export function LandingNav({
  authenticated,
  onStartInvestigation,
  onSignIn,
}: {
  authenticated: boolean;
  onStartInvestigation: () => void;
  onSignIn: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto max-w-[1360px] px-5 md:px-10 h-16 flex items-center justify-between gap-6">
        {/* Brand mark */}
        <a
          href="#top"
          className="inline-flex items-center gap-3 shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-[2px]"
        >
          <span className="h-7 w-7 rounded-[2px] bg-primary text-primary-foreground grid place-items-center font-mono text-xs font-bold tracking-tighter">
            IW
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-sm font-semibold tracking-tight text-foreground">
              IntelWeave
            </span>
            <span className="font-mono text-[11px] text-muted-foreground mt-0.5">
              OSINT Platform
            </span>
          </span>
        </a>

        {/* Primary anchors */}
        <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-[2px]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {authenticated ? (
            <Link
              to="/dashboard"
              className="text-xs font-mono text-muted-foreground hover:text-foreground px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-[2px]"
            >
              Open Workspace
            </Link>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="text-xs font-mono text-muted-foreground hover:text-foreground px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-[2px] cursor-pointer"
            >
              Sign In
            </button>
          )}
          <Button
            size="sm"
            onClick={onStartInvestigation}
            className="h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px transition-all font-mono text-xs gap-1.5 rounded-[2px]"
          >
            Start an Investigation
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden h-9 w-9 grid place-items-center border border-border rounded-[2px] text-muted-foreground hover:text-foreground hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile menu drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-sidebar px-5 py-4 space-y-3">
          <nav aria-label="Mobile landing navigation" className="flex flex-col divide-y divide-border/60">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="pt-2 flex flex-col gap-2">
            {authenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="w-full py-2.5 text-center border border-border rounded-[2px] text-xs font-mono text-foreground hover:bg-surface transition-colors"
              >
                Open Workspace
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignIn();
                }}
                className="w-full py-2.5 text-center border border-border rounded-[2px] text-xs font-mono text-foreground hover:bg-surface transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}
            <Button
              onClick={() => {
                setMenuOpen(false);
                onStartInvestigation();
              }}
              className="w-full h-10 bg-primary text-primary-foreground hover:bg-primary/90 font-mono text-xs gap-1.5 rounded-[2px]"
            >
              Start an Investigation
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}

