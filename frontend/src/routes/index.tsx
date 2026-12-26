import { useEffect, useState, useCallback } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isAuthenticated } from "@/lib/auth";
import {
  sanitizeRedirect,
  type AuthModalModeParam,
  type LandingAuthSearch,
} from "@/lib/auth-redirect";
import { AuthModal, type AuthModalMode } from "@/components/auth/auth-modal";
import { LandingNav } from "@/components/landing/landing-nav";
import { InvestigationCanvas } from "@/components/landing/investigation-canvas";
import { ProductShowcase } from "@/components/landing/product-showcase";
import { useInView } from "@/components/landing/use-in-view";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): LandingAuthSearch => {
    const auth: AuthModalModeParam | undefined =
      search.auth === "signin" || search.auth === "register"
        ? search.auth
        : undefined;
    const redirect =
      typeof search.redirect === "string" ? search.redirect : undefined;
    return { auth, redirect };
  },
  head: () => ({
    meta: [
      {
        title:
          "IntelWeave — Multi-Source OSINT Intelligence & Investigation Platform",
      },
      {
        name: "description",
        content:
          "Transform usernames, emails, domains, IP addresses, phone numbers, MAC/BSSID values, and crypto wallets into structured, evidence-backed OSINT investigations.",
      },
      {
        property: "og:title",
        content: "IntelWeave — Turn identifiers into intelligence.",
      },
      {
        property: "og:description",
        content:
          "Deterministic multi-source OSINT pipeline with normalized evidence, confidence scoring, fault-isolated connectors, relationship graphs, timelines, and PDF dossiers.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: LandingPage,
});

const IDENTIFIER_TYPES = [
  "Username",
  "Email",
  "Phone",
  "Domain",
  "IPv4 / IPv6",
  "MAC / BSSID",
  "Bitcoin",
  "Ethereum",
  "Solana",
] as const;

const PIPELINE_STEPS = [
  {
    num: "01",
    title: "Identifier Ingestion",
    detail:
      "Validate and classify a starting username, email, phone number, domain, IP address, MAC/BSSID, or public wallet address (BTC, ETH, SOL) as the investigation seed.",
    artifacts: "Typed seed record · investigation ID",
  },
  {
    num: "02",
    title: "Connector Execution",
    detail:
      "Dispatch relevant public-source connectors — WHOIS, RDAP, DNS, Reverse DNS, SSL/TLS & CT logs, Gravatar, username checks, phone enrichment, IP ASN/geo, MAC lookup, and public chain explorers. Each runs in isolation.",
    artifacts: "Per-connector status · timeout isolation",
  },
  {
    num: "03",
    title: "Entity Normalization",
    detail:
      "Parse heterogeneous upstream responses into a uniform fact schema so DNS records, registration metadata, public profiles, and ledger transfers live in one comparable model.",
    artifacts: "Normalized facts · observed timestamps",
  },
  {
    num: "04",
    title: "Rule-Based Correlation",
    detail:
      "Link shared domains, hosts, mail exchangers, certificates, handles, and wallet counterparties using transparent deterministic rules — no opaque black-box scoring.",
    artifacts: "Typed Neo4j graph edges · lineage",
  },
  {
    num: "05",
    title: "Evidence Tracking",
    detail:
      "Attach source connector attribution and confidence scores to every finding, explicitly separating verified observations from inferred or approximate enrichment.",
    artifacts: "Provenance log · 70% review threshold",
  },
  {
    num: "06",
    title: "Investigation Reporting",
    detail:
      "Review findings across the open case ledger, interactive SVG relationship graph, strictly dated chronological timeline, and exportable ReportLab PDF intelligence dossiers.",
    artifacts: "Graph · timeline · PDF dossier",
  },
] as const;

const CAPABILITIES = [
  {
    num: "01",
    title: "Multi-source OSINT investigations",
    description:
      "Orchestrate structured lookups across public registries, network protocols, profile checks, and blockchain ledgers from a single investigation record.",
    detail: "WHOIS · RDAP · DNS · TLS/CT · Ledgers",
  },
  {
    num: "02",
    title: "Identity and identifier analysis",
    description:
      "Pivot across nine supported identifier formats without manually juggling raw JSON responses, formatting differences, or scattered browser tabs.",
    detail: "9 supported seed types",
  },
  {
    num: "03",
    title: "Relationship graph exploration",
    description:
      "Traverse how domains, IP addresses, certificates, public handles, and ledger counterparties connect inside an interactive Neo4j-backed topology.",
    detail: "Pan · zoom · inspect provenance",
  },
  {
    num: "04",
    title: "Chronological evidence timelines",
    description:
      "Inspect events strictly in the order sources observed them. When an upstream API omits a date, IntelWeave leaves it undated rather than fabricating one.",
    detail: "Zero invented timestamps",
  },
  {
    num: "05",
    title: "Confidence and source provenance",
    description:
      "Trace every normalized fact back to the exact connector that returned it, paired with calibrated confidence bars anchored by a clear 70% threshold.",
    detail: "Verified vs. inferred separation",
  },
  {
    num: "06",
    title: "PDF intelligence reports",
    description:
      "Generate clean, portable ReportLab dossiers summarizing submitted identifiers, evidence logs, confidence scores, connector statuses, and timelines.",
    detail: "Exportable case dossiers",
  },
] as const;

const TRUST_PILLARS = [
  {
    title: "Deterministic processing",
    body: "Same seed and upstream response produce the same normalized entities, relationships, and confidence scores. Every correlation rule is inspectable.",
    tone: "verified" as const,
  },
  {
    title: "Evidence traceability",
    body: "No orphan claims. Every finding retains the originating connector, observation payload reference, and timestamp when supplied by the source.",
    tone: "verified" as const,
  },
  {
    title: "Connector fault isolation",
    body: "External APIs rate-limit and time out. A single failing connector is recorded explicitly as isolated so verified results from other sources remain intact.",
    tone: "isolated" as const,
  },
  {
    title: "Epistemic honesty",
    body: "IP geolocation is surfaced as approximate. Phone carrier lookups are marked as inferred, not proof of ownership. Missing dates are never fabricated.",
    tone: "verified" as const,
  },
] as const;

const STACK_LAYERS = [
  { layer: "API Engine", tech: "FastAPI" },
  { layer: "System of Record", tech: "PostgreSQL" },
  { layer: "Graph Layer", tech: "Neo4j" },
  { layer: "PDF Export", tech: "ReportLab" },
] as const;

function LandingPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const search = Route.useSearch();

  const [authenticated, setAuthenticated] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("login");
  const [pendingRedirect, setPendingRedirect] = useState<string>("/dashboard");

  useEffect(() => {
    const authed = isAuthenticated();
    setAuthenticated(authed);

    if (search.auth) {
      const target = sanitizeRedirect(search.redirect);
      if (authed) {
        router.history.push(target);
      } else {
        setAuthModalMode(search.auth === "register" ? "signup" : "login");
        setPendingRedirect(target);
        setAuthModalOpen(true);
      }
    }
  }, [router, search.auth, search.redirect]);

  const openAuthModal = useCallback(
    (mode: AuthModalMode = "login", redirectTo = "/dashboard") => {
      setAuthModalMode(mode);
      setPendingRedirect(sanitizeRedirect(redirectTo));
      setAuthModalOpen(true);
    },
    [],
  );

  const handleAuthModalOpenChange = useCallback(
    (nextOpen: boolean) => {
      setAuthModalOpen(nextOpen);
      if (!nextOpen && (search.auth || search.redirect)) {
        navigate({ to: "/", search: {}, replace: true });
      }
    },
    [navigate, search.auth, search.redirect],
  );

  const handleAuthenticated = useCallback(() => {
    setAuthenticated(true);
    setAuthModalOpen(false);
  }, []);

  const handleSignIn = useCallback(() => {
    if (isAuthenticated()) {
      navigate({ to: "/dashboard" });
      return;
    }
    openAuthModal("login", "/dashboard");
  }, [navigate, openAuthModal]);

  const handleStartInvestigation = useCallback(() => {
    if (isAuthenticated()) {
      navigate({ to: "/investigations/new" });
      return;
    }
    openAuthModal("login", "/investigations/new");
  }, [navigate, openAuthModal]);

  const pipelineReveal = useInView<HTMLElement>(0.1);
  const capabilitiesReveal = useInView<HTMLElement>(0.1);
  const showcaseReveal = useInView<HTMLElement>(0.1);
  const methodologyReveal = useInView<HTMLElement>(0.1);
  const ctaReveal = useInView<HTMLElement>(0.15);

  return (
    <div
      id="top"
      className="landing-dark min-h-screen bg-background text-foreground selection:bg-primary/25 selection:text-foreground"
    >
      <LandingNav
        authenticated={authenticated}
        onStartInvestigation={handleStartInvestigation}
        onSignIn={handleSignIn}
      />

      <main>
        {/* ── Hero + Animated Investigation Visualization ─────────────────── */}
        <section className="mx-auto max-w-[1360px] px-5 md:px-10 pt-14 pb-20 md:pt-20 md:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.22fr] gap-12 lg:gap-14 items-start">
            {/* Editorial lead column */}
            <div className="lg:pt-6 space-y-8">
              <div className="space-y-6">
                <h1
                  className="font-display font-semibold text-foreground iw-enter-up"
                  style={{
                    fontSize: "clamp(2.8rem, 5.1vw, 4.7rem)",
                    lineHeight: 0.96,
                    letterSpacing: "-0.04em",
                    animationDelay: "0ms",
                  }}
                >
                  Turn identifiers into intelligence.
                </h1>

                <p
                  className="text-base sm:text-[17px] leading-relaxed text-muted-foreground max-w-[46ch] iw-enter-up"
                  style={{ animationDelay: "90ms" }}
                >
                  IntelWeave transforms usernames, emails, phone numbers,
                  domains, IP addresses, MAC/BSSID values, and public crypto
                  wallets into structured, evidence-backed investigations —
                  with every source attributed and every failure isolated.
                </p>
              </div>

              <div
                className="flex flex-wrap items-center gap-3 iw-enter-up"
                style={{ animationDelay: "180ms" }}
              >
                <Button
                  size="lg"
                  onClick={handleStartInvestigation}
                  className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider gap-2 rounded-[2px]"
                >
                  Start an Investigation
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Button>

                <a
                  href="#pipeline"
                  className="inline-flex items-center gap-2 h-11 px-5 border border-border bg-transparent text-foreground hover:bg-surface hover:border-foreground/25 active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider rounded-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  Explore the Platform
                  <ArrowDownRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </a>
              </div>

              {/* Minimal supported identifier index */}
              <div
                className="border-t border-border pt-6 space-y-3 iw-enter-up"
                style={{ animationDelay: "260ms" }}
              >
                <div className="flex items-center justify-between gap-4 font-mono text-[11px] text-muted-foreground">
                  <span className="uppercase tracking-wider">Supported seed identifiers</span>
                  <span className="tabular-nums text-foreground">09 types</span>
                </div>
                <p className="font-mono text-xs leading-relaxed text-foreground/85">
                  {IDENTIFIER_TYPES.join("  ·  ")}
                </p>
              </div>
            </div>

            {/* Interactive animated investigation centerpiece */}
            <div className="iw-enter-up" style={{ animationDelay: "140ms" }}>
              <InvestigationCanvas />
            </div>
          </div>
        </section>

        {/* ── How It Works: Deterministic Evidence Pipeline ─────────────── */}
        <section
          id="pipeline"
          ref={pipelineReveal.ref}
          data-visible={pipelineReveal.visible}
          className="border-t border-border bg-sidebar/35 iw-reveal"
        >
          <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-20 md:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.38fr] gap-12 lg:gap-16 items-start">
              {/* Sticky left editorial anchor */}
              <div className="lg:sticky lg:top-24 space-y-5">
                <h2
                  className="font-display font-semibold text-foreground"
                  style={{
                    fontSize: "clamp(1.9rem, 3.2vw, 2.75rem)",
                    lineHeight: 1.06,
                    letterSpacing: "-0.03em",
                  }}
                >
                  A deterministic pipeline from seed to dossier.
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-muted-foreground max-w-[38ch]">
                  Every investigation executes the same transparent six-stage
                  sequence. No silent retries, no dropped provenance, and no
                  invented correlations when a connector fails.
                </p>
                <div className="pt-4 border-t border-border font-mono text-[11px] text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5">
                  <span>Identifier</span>
                  <span aria-hidden="true" className="text-primary">→</span>
                  <span>Connectors</span>
                  <span aria-hidden="true" className="text-primary">→</span>
                  <span>Normalize</span>
                  <span aria-hidden="true" className="text-primary">→</span>
                  <span>Correlate</span>
                  <span aria-hidden="true" className="text-primary">→</span>
                  <span>Evidence</span>
                  <span aria-hidden="true" className="text-primary">→</span>
                  <span className="text-foreground">Intelligence</span>
                </div>
              </div>

              {/* Hairline-divided vertical sequence (open canvas, zero cards) */}
              <ol className="divide-y divide-border border-t border-b border-border">
                {PIPELINE_STEPS.map((step) => (
                  <li
                    key={step.num}
                    className="py-7 sm:py-8 grid grid-cols-[44px_minmax(0,1fr)] sm:grid-cols-[56px_minmax(0,1fr)_auto] gap-x-4 gap-y-2 items-baseline group"
                  >
                    <span className="font-mono text-xs tabular-nums text-primary font-semibold">
                      {step.num}
                    </span>
                    <div className="space-y-2 min-w-0">
                      <h3 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground max-w-[58ch]">
                        {step.detail}
                      </p>
                    </div>
                    <span className="col-start-2 sm:col-start-3 font-mono text-[11px] text-muted-foreground/90 whitespace-nowrap pt-1 sm:pt-0">
                      {step.artifacts}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── Platform Capabilities (2-col editorial ledger) ────────────── */}
        <section
          id="capabilities"
          ref={capabilitiesReveal.ref}
          data-visible={capabilitiesReveal.visible}
          className="border-t border-border iw-reveal"
        >
          <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-20 md:py-28 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
              <h2
                className="font-display font-semibold text-foreground max-w-[18ch]"
                style={{
                  fontSize: "clamp(1.9rem, 3.2vw, 2.75rem)",
                  lineHeight: 1.06,
                  letterSpacing: "-0.03em",
                }}
              >
                Built for structured evidence analysis.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-muted-foreground max-w-[44ch]">
                Every workspace view reads from the same normalized investigation
                model — so graph links, timeline entries, and PDF exports never
                contradict each other.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 border-b border-border">
              {CAPABILITIES.map((cap, idx) => (
                <article
                  key={cap.num}
                  className={[
                    "py-8 sm:py-9 flex flex-col justify-between gap-5",
                    idx >= 2 ? "border-t border-border" : idx === 1 ? "border-t md:border-t-0 border-border" : "",
                    idx % 2 === 1 ? "md:pl-10 md:border-l border-border" : "md:pr-10",
                  ].join(" ")}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-4 font-mono text-[11px]">
                      <span className="tabular-nums text-primary font-semibold">{cap.num}</span>
                      <span className="text-muted-foreground">{cap.detail}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">
                      {cap.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground max-w-[48ch]">
                      {cap.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Product Showcase ──────────────────────────────────────────── */}
        <section
          id="showcase"
          ref={showcaseReveal.ref}
          data-visible={showcaseReveal.visible}
          className="border-t border-border bg-sidebar/35 iw-reveal"
        >
          <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-20 md:py-28 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-end">
              <div className="space-y-3">
                <h2
                  className="font-display font-semibold text-foreground"
                  style={{
                    fontSize: "clamp(1.9rem, 3.2vw, 2.75rem)",
                    lineHeight: 1.06,
                    letterSpacing: "-0.03em",
                  }}
                >
                  Inside the investigation workspace.
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground max-w-[54ch]">
                  Switch between the live workspace views below — rendered with
                  illustrative records to show the exact structure of IntelWeave's
                  case ledger, graph, timeline, and PDF dossier.
                </p>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground border border-border bg-background px-3 py-1.5 rounded-[2px] w-fit">
                Illustrative data · matches production UI
              </span>
            </div>

            <ProductShowcase />
          </div>
        </section>

        {/* ── Methodology & Trust ───────────────────────────────────────── */}
        <section
          id="methodology"
          ref={methodologyReveal.ref}
          data-visible={methodologyReveal.visible}
          className="border-t border-border iw-reveal"
        >
          <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-20 md:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-12 lg:gap-16 items-start">
              <div className="space-y-7">
                <div className="space-y-4">
                  <h2
                    className="font-display font-semibold text-foreground"
                    style={{
                      fontSize: "clamp(1.9rem, 3.2vw, 2.75rem)",
                      lineHeight: 1.06,
                      letterSpacing: "-0.03em",
                    }}
                  >
                    Honest limits, verifiable output.
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-muted-foreground max-w-[44ch]">
                    IntelWeave operates exclusively on publicly available data.
                    Uncertainty is surfaced directly in the interface instead of
                    disguised behind confident-sounding guesses.
                  </p>
                </div>

                {/* Calibrated confidence bar legend */}
                <div className="border-t border-b border-border py-5 space-y-4">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-muted-foreground uppercase tracking-wider">
                      Confidence calibration scale
                    </span>
                    <span className="text-foreground tabular-nums">70% review tick</span>
                  </div>
                  <div className="relative h-2 w-full bg-[var(--track)]">
                    <div
                      className="h-full bg-warning"
                      style={{ width: "70%" }}
                      aria-hidden="true"
                    />
                    <div
                      className="h-full bg-success absolute top-0 right-0"
                      style={{ width: "30%" }}
                      aria-hidden="true"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -bottom-1.5 w-[2px] bg-foreground"
                      style={{ left: "70%" }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span>Inferred / approximate (&lt; 70%)</span>
                    <span className="text-success">Corroborated (≥ 70%)</span>
                  </div>
                </div>

                {/* Real stack strip */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 font-mono text-xs">
                  {STACK_LAYERS.map((item) => (
                    <div key={item.layer} className="space-y-1">
                      <dt className="text-[11px] text-muted-foreground">{item.layer}</dt>
                      <dd className="text-foreground font-semibold">{item.tech}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Four trust commitments */}
              <div className="divide-y divide-border border-t border-b border-border">
                {TRUST_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="py-6 sm:py-7 grid grid-cols-[20px_minmax(0,1fr)] gap-4 items-start"
                  >
                    {pillar.tone === "isolated" ? (
                      <ShieldAlert
                        className="h-4 w-4 text-warning mt-1 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="h-4 w-4 text-success mt-1 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground max-w-[56ch]">
                        {pillar.body}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="py-5 flex items-center gap-3 font-mono text-xs text-muted-foreground">
                  <Lock className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>
                    Public-information-only posture. No private credential leaks,
                    no unauthorized access, no black-box predictions.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Final CTA ─────────────────────────────────────────────────── */}
        <section
          ref={ctaReveal.ref}
          data-visible={ctaReveal.visible}
          className="border-t border-border bg-surface iw-reveal"
        >
          <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-20 md:py-24 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="space-y-4 max-w-[52ch]">
              <h2
                className="font-display font-semibold text-foreground"
                style={{
                  fontSize: "clamp(2rem, 3.6vw, 3.1rem)",
                  lineHeight: 1.02,
                  letterSpacing: "-0.035em",
                }}
              >
                Start with a single identifier.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Launch a structured investigation, inspect every normalized fact
                and isolated failure, and export a clean PDF dossier.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                size="lg"
                onClick={handleStartInvestigation}
                className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider gap-2 rounded-[2px]"
              >
                Start an Investigation
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              {authenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center h-11 px-5 border border-border text-foreground hover:bg-background active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider rounded-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  Open Workspace
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center h-11 px-5 border border-border text-foreground hover:bg-background active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider rounded-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ── Minimal Footer ──────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto max-w-[1360px] px-5 md:px-10 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="h-6 w-6 rounded-[2px] bg-primary text-primary-foreground grid place-items-center font-mono text-[11px] font-bold tracking-tighter">
              IW
            </span>
            <div className="text-xs">
              <span className="font-display font-semibold text-foreground">IntelWeave</span>
              <span className="mx-2 text-border">|</span>
              <span className="text-muted-foreground">
                Public-source OSINT investigation workspace
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] text-muted-foreground">
            <a href="#pipeline" className="hover:text-foreground transition-colors">
              Pipeline
            </a>
            <a href="#capabilities" className="hover:text-foreground transition-colors">
              Capabilities
            </a>
            <a href="#showcase" className="hover:text-foreground transition-colors">
              Showcase
            </a>
            <a href="#methodology" className="hover:text-foreground transition-colors">
              Methodology
            </a>
            {authenticated ? (
              <Link
                to="/dashboard"
                className="hover:text-foreground transition-colors"
              >
                Open Workspace
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="hover:text-foreground transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}
            <a
              href="https://intel-weave.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground transition-colors"
            >
              intel-weave.vercel.app
            </a>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onOpenChange={handleAuthModalOpenChange}
        initialMode={authModalMode}
        redirectTo={pendingRedirect}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
