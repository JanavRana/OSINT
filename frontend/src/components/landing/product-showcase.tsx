import { useState } from "react";
import { Network, Clock, FileText, LayoutList, CheckCircle2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type ViewKey = "ledger" | "graph" | "timeline" | "report";

const VIEWS: Array<{
  key: ViewKey;
  label: string;
  caption: string;
  icon: typeof Network;
}> = [
  {
    key: "ledger",
    label: "Case Ledger",
    caption: "Open-canvas investigation index with hairline progress meters and status stamps.",
    icon: LayoutList,
  },
  {
    key: "graph",
    label: "Relationship Graph",
    caption: "Interactive SVG topology connecting identifiers, domains, IPs, profiles, and ledger addresses.",
    icon: Network,
  },
  {
    key: "timeline",
    label: "Chronological Timeline",
    caption: "Strictly dated observations from executed connectors — never inventing missing dates.",
    icon: Clock,
  },
  {
    key: "report",
    label: "PDF Dossier",
    caption: "Structured ReportLab exports combining identifiers, confidence scores, evidence, and timelines.",
    icon: FileText,
  },
];

export function ProductShowcase() {
  const [active, setActive] = useState<ViewKey>("ledger");

  return (
    <div className="border border-border bg-surface rounded-[2px] overflow-hidden">
      {/* View selector tabs */}
      <div
        role="tablist"
        aria-label="Preview IntelWeave workspace views"
        className="grid grid-cols-2 md:grid-cols-4 border-b border-border divide-y md:divide-y-0 md:divide-x divide-border bg-sidebar"
      >
        {VIEWS.map((view) => {
          const isActive = active === view.key;
          const Icon = view.icon;
          return (
            <button
              key={view.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(view.key)}
              className={cn(
                "px-4 py-3.5 text-left transition-colors relative flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary",
                isActive ? "bg-surface text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-surface/50",
              )}
            >
              {isActive && (
                <span aria-hidden="true" className="absolute top-0 left-0 right-0 h-[2px] bg-primary" />
              )}
              <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
              <span className="font-display text-xs font-semibold truncate">{view.label}</span>
            </button>
          );
        })}
      </div>

      {/* Preview surface mirroring actual redesigned IntelWeave UI */}
      <div className="grid grid-cols-1 lg:grid-cols-[180px_1fr] min-h-[340px]">
        {/* Mirror sidebar rail */}
        <div className="hidden lg:flex flex-col border-r border-border bg-sidebar p-3.5 font-mono text-[11px] space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-sidebar-border">
            <span className="h-5 w-5 rounded-[2px] bg-primary text-primary-foreground grid place-items-center font-bold text-[10px]">IW</span>
            <span className="font-display font-semibold text-xs text-foreground">IntelWeave</span>
          </div>
          <div className="space-y-1.5 text-muted-foreground">
            <div className={cn("px-2 py-1 rounded-[2px]", active === "ledger" && "bg-primary/12 text-primary")}>Dashboard</div>
            <div className="px-2 py-1">Investigations</div>
            <div className={cn("px-2 py-1 rounded-[2px]", active === "report" && "bg-primary/12 text-primary")}>Reports</div>
            <div className={cn("px-2 py-1 rounded-[2px]", active === "graph" && "bg-primary/12 text-primary")}>Graph View</div>
            <div className={cn("px-2 py-1 rounded-[2px]", active === "timeline" && "bg-primary/12 text-primary")}>Timeline</div>
          </div>
          <div className="mt-auto pt-3 border-t border-sidebar-border text-muted-foreground">
            Public OSINT only
          </div>
        </div>

        {/* Active view composition */}
        <div className="p-5 sm:p-7 bg-background iw-enter-up" key={active}>
          {active === "ledger" && (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <div>
                  <span className="font-display text-2xl font-semibold tabular-nums text-foreground">03</span>
                  <span className="ml-2 text-xs text-muted-foreground">illustrative records</span>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">Case Ledger Preview</span>
              </div>
              <div className="divide-y divide-border">
                {[
                  { id: "EX-01", name: "Domain Infrastructure Review", target: "example.org", status: "COMPLETED", pct: 100, tone: "text-success border-success/40 bg-success/10" },
                  { id: "EX-02", name: "Public Email Exposure Audit", target: "researcher@example.org", status: "ACTIVE", pct: 64, tone: "text-primary border-primary/40 bg-primary/10" },
                  { id: "EX-03", name: "Public Ledger Trace", target: "bc1qexample…9a4k", status: "COMPLETED", pct: 100, tone: "text-success border-success/40 bg-success/10" },
                ].map((row) => (
                  <div key={row.id} className="py-3.5 grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 text-xs">
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{row.id}</span>
                    <div className="min-w-0">
                      <div className="font-display font-medium text-sm text-foreground truncate">{row.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground truncate">{row.target}</div>
                    </div>
                    <span className={cn("font-mono text-[11px] px-2 py-0.5 border rounded-[2px] font-semibold", row.tone)}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "graph" && (
            <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-5 items-stretch">
              <div className="h-[240px] border border-border grid-bg relative rounded-[2px] overflow-hidden">
                <svg viewBox="0 0 100 60" className="w-full h-full" aria-hidden="true">
                  <path d="M50 30 L20 14 M50 30 L22 46 M50 30 L80 18 M50 30 L82 44" stroke="var(--accent)" strokeWidth="0.5" opacity="0.7" />
                  <circle cx="50" cy="30" r="3.6" fill="var(--background)" stroke="var(--primary)" strokeWidth="0.9" />
                  <circle cx="20" cy="14" r="2.2" fill="var(--background)" stroke="var(--accent)" strokeWidth="0.6" />
                  <circle cx="22" cy="46" r="2.2" fill="var(--background)" stroke="var(--success)" strokeWidth="0.6" />
                  <circle cx="80" cy="18" r="2.2" fill="var(--background)" stroke="var(--success)" strokeWidth="0.6" />
                  <circle cx="82" cy="44" r="2.2" fill="var(--background)" stroke="var(--warning)" strokeWidth="0.6" />
                </svg>
                <div className="absolute bottom-2 left-2 font-mono text-[11px] text-muted-foreground bg-background/90 border border-border px-2 py-0.5 rounded-[2px]">
                  Drag · Zoom · Inspect Provenance
                </div>
              </div>
              <div className="border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-5 font-mono text-xs space-y-3">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Node Inspector</div>
                <div>
                  <div className="text-foreground font-semibold text-sm font-display">example.org</div>
                  <div className="text-[11px] text-primary mt-0.5">SEED · DOMAIN</div>
                </div>
                <dl className="divide-y divide-border/60 text-[11px]">
                  <div className="py-2 flex justify-between"><dt className="text-muted-foreground">Connections</dt><dd className="text-foreground tabular-nums">4</dd></div>
                  <div className="py-2 flex justify-between"><dt className="text-muted-foreground">Graph Store</dt><dd className="text-foreground">Neo4j</dd></div>
                  <div className="py-2 flex justify-between"><dt className="text-muted-foreground">Source Rule</dt><dd className="text-success">Deterministic</dd></div>
                </dl>
              </div>
            </div>
          )}

          {active === "timeline" && (
            <div className="relative pl-7 space-y-5 font-mono text-xs">
              <span aria-hidden="true" className="absolute left-2 top-2 bottom-2 w-px bg-border" />
              {[
                { date: "Observed Date · RDAP", title: "Registration metadata recorded", tone: "text-success border-success/50", desc: "Dated strictly from source response; never fabricated when omitted." },
                { date: "Observed Date · TLS CT", title: "Certificate validity window indexed", tone: "text-accent border-accent/50", desc: "Subject alternative names linked back to the originating seed domain." },
                { date: "Isolated · Archive Lookup", title: "Connector timeout recorded explicitly", tone: "text-warning border-warning/50", desc: "Failure isolated so verified facts from completed sources remain usable." },
              ].map((ev) => (
                <div key={ev.title} className="relative pb-4 border-b border-border/60 last:border-b-0">
                  <span aria-hidden="true" className={cn("absolute -left-7 top-0.5 h-4 w-4 rounded-[2px] border bg-background", ev.tone)} />
                  <div className="text-[11px] text-muted-foreground">{ev.date}</div>
                  <div className="mt-1 font-display text-sm font-medium text-foreground">{ev.title}</div>
                  <p className="mt-1 font-sans text-xs text-muted-foreground">{ev.desc}</p>
                </div>
              ))}
            </div>
          )}

          {active === "report" && (
            <div className="border border-border bg-surface p-6 max-w-xl font-mono text-xs space-y-4">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-primary">ReportLab PDF Export</div>
                  <div className="font-display text-lg font-semibold text-foreground mt-0.5">
                    Investigation Case Dossier
                  </div>
                </div>
                <span className="px-2 py-0.5 border border-success/40 bg-success/10 text-success text-[11px] rounded-[2px]">
                  PORTABLE
                </span>
              </div>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" /> Investigation summary & submitted identifiers</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" /> Normalized facts with confidence scores</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" /> Source connector attribution & relationships</li>
                <li className="flex items-center gap-2"><ShieldAlert className="h-3.5 w-3.5 text-warning shrink-0" aria-hidden="true" /> Explicit failed-connector & uncertainty notes</li>
              </ul>
            </div>
          )}

          <p className="mt-5 pt-4 border-t border-border/60 text-xs text-muted-foreground">
            {VIEWS.find((v) => v.key === active)?.caption}
          </p>
        </div>
      </div>
    </div>
  );
}

