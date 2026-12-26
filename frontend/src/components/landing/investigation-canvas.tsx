import { useEffect, useState } from "react";
import { ShieldAlert, CheckCircle2, Clock3, Search, Activity, Layers, GitMerge, FileCheck2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type ScenarioKey = "domain" | "email" | "wallet";

interface GraphNodeDef {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  role: "seed" | "connector" | "fact" | "isolated";
  stage: number; // 0..5
}

interface GraphEdgeDef {
  from: string;
  to: string;
  kind: string;
  stage: number;
  isolated?: boolean;
}

interface EvidenceRowDef {
  connector: string;
  fact: string;
  value: string;
  confidence: number; // 0..1
  status: "verified" | "inferred" | "isolated";
  stage: number;
}

interface Scenario {
  key: ScenarioKey;
  tabLabel: string;
  seedType: string;
  seedValue: string;
  nodes: GraphNodeDef[];
  edges: GraphEdgeDef[];
  evidence: EvidenceRowDef[];
}

const SCENARIOS: Record<ScenarioKey, Scenario> = {
  domain: {
    key: "domain",
    tabLabel: "Domain",
    seedType: "DOMAIN",
    seedValue: "example.org",
    nodes: [
      { id: "seed", label: "example.org", sub: "Seed identifier", x: 18, y: 50, role: "seed", stage: 0 },
      { id: "whois", label: "WHOIS / RDAP", sub: "Registrar & dates", x: 46, y: 20, role: "connector", stage: 1 },
      { id: "dns", label: "DNS / Reverse", sub: "A · MX · PTR", x: 46, y: 50, role: "connector", stage: 1 },
      { id: "tls", label: "TLS / CT Logs", sub: "Certificate chain", x: 46, y: 80, role: "connector", stage: 1 },
      { id: "ip", label: "93.184.216.34", sub: "Approx. geo · ASN", x: 78, y: 24, role: "fact", stage: 2 },
      { id: "sub", label: "mail.example.org", sub: "Correlated host", x: 78, y: 52, role: "fact", stage: 3 },
      { id: "arch", label: "Archive API", sub: "Timeout · isolated", x: 78, y: 80, role: "isolated", stage: 1 },
    ],
    edges: [
      { from: "seed", to: "whois", kind: "queries", stage: 1 },
      { from: "seed", to: "dns", kind: "resolves", stage: 1 },
      { from: "seed", to: "tls", kind: "inspects", stage: 1 },
      { from: "dns", to: "ip", kind: "points_to", stage: 2 },
      { from: "tls", to: "sub", kind: "san_entry", stage: 3 },
      { from: "whois", to: "ip", kind: "correlates", stage: 3 },
      { from: "dns", to: "arch", kind: "isolated", stage: 1, isolated: true },
    ],
    evidence: [
      { connector: "rdap", fact: "registrar", value: "IANA / Public Registry", confidence: 0.96, status: "verified", stage: 2 },
      { connector: "dns", fact: "a_record", value: "93.184.216.34", confidence: 0.94, status: "verified", stage: 2 },
      { connector: "ip_intel", fact: "geolocation", value: "Estimated region (approx.)", confidence: 0.58, status: "inferred", stage: 3 },
      { connector: "archive", fact: "snapshot", value: "Timed out — isolated", confidence: 0, status: "isolated", stage: 4 },
    ],
  },
  email: {
    key: "email",
    tabLabel: "Email",
    seedType: "EMAIL",
    seedValue: "researcher@example.org",
    nodes: [
      { id: "seed", label: "researcher@…", sub: "Seed email", x: 18, y: 50, role: "seed", stage: 0 },
      { id: "mx", label: "MX / Provider", sub: "Mail routing", x: 46, y: 22, role: "connector", stage: 1 },
      { id: "grav", label: "Gravatar", sub: "Public avatar hash", x: 46, y: 52, role: "connector", stage: 1 },
      { id: "dom", label: "Domain Check", sub: "Disposable & DNS", x: 46, y: 80, role: "connector", stage: 1 },
      { id: "host", label: "example.org", sub: "Normalized domain", x: 78, y: 34, role: "fact", stage: 2 },
      { id: "prof", label: "Public Profile", sub: "Linked handle", x: 78, y: 68, role: "fact", stage: 3 },
    ],
    edges: [
      { from: "seed", to: "mx", kind: "mx_lookup", stage: 1 },
      { from: "seed", to: "grav", kind: "md5_public", stage: 1 },
      { from: "seed", to: "dom", kind: "extracts", stage: 1 },
      { from: "dom", to: "host", kind: "uses_domain", stage: 2 },
      { from: "mx", to: "host", kind: "correlates", stage: 3 },
      { from: "grav", to: "prof", kind: "has_profile", stage: 3 },
    ],
    evidence: [
      { connector: "email_syntax", fact: "disposable", value: "false (standard domain)", confidence: 0.92, status: "verified", stage: 2 },
      { connector: "dns_mx", fact: "mail_server", value: "MX verified via DNS", confidence: 0.91, status: "verified", stage: 2 },
      { connector: "gravatar", fact: "public_profile", value: "MD5 public record match", confidence: 0.74, status: "verified", stage: 3 },
      { connector: "provider_hint", fact: "mail_provider", value: "Inferred host class", confidence: 0.61, status: "inferred", stage: 4 },
    ],
  },
  wallet: {
    key: "wallet",
    tabLabel: "Wallet",
    seedType: "BITCOIN / ETH / SOL",
    seedValue: "bc1qexample…9a4k",
    nodes: [
      { id: "seed", label: "bc1qexample…", sub: "Seed address", x: 18, y: 50, role: "seed", stage: 0 },
      { id: "chain", label: "Ledger API", sub: "Public tx history", x: 46, y: 30, role: "connector", stage: 1 },
      { id: "meta", label: "Address Meta", sub: "Balance & counts", x: 46, y: 70, role: "connector", stage: 1 },
      { id: "tx1", label: "Peer Address A", sub: "Incoming ledger tx", x: 78, y: 22, role: "fact", stage: 2 },
      { id: "tx2", label: "Peer Address B", sub: "Outgoing ledger tx", x: 78, y: 50, role: "fact", stage: 3 },
      { id: "ts", label: "Observed Times", sub: "Block timestamps", x: 78, y: 78, role: "fact", stage: 4 },
    ],
    edges: [
      { from: "seed", to: "chain", kind: "queries", stage: 1 },
      { from: "seed", to: "meta", kind: "summarizes", stage: 1 },
      { from: "chain", to: "tx1", kind: "inbound_tx", stage: 2 },
      { from: "chain", to: "tx2", kind: "outbound_tx", stage: 3 },
      { from: "meta", to: "ts", kind: "block_time", stage: 4 },
    ],
    evidence: [
      { connector: "btc_ledger", fact: "tx_history", value: "Public chain observations", confidence: 0.98, status: "verified", stage: 2 },
      { connector: "btc_ledger", fact: "counterparty", value: "Directed transfer edge", confidence: 0.95, status: "verified", stage: 3 },
      { connector: "btc_ledger", fact: "timestamp", value: "Block-confirmed UTC date", confidence: 0.97, status: "verified", stage: 4 },
      { connector: "cluster_note", fact: "attribution", value: "Owner identity unverified", confidence: 0.42, status: "inferred", stage: 4 },
    ],
  },
};

export const PIPELINE_STAGES = [
  { key: "identifier", label: "Identifier", icon: Search, note: "9 supported seed types" },
  { key: "connectors", label: "Connectors", icon: Activity, note: "Fault-isolated execution" },
  { key: "normalize", label: "Normalize", icon: Layers, note: "Unified fact schema" },
  { key: "correlate", label: "Correlate", icon: GitMerge, note: "Rule-based scoring" },
  { key: "evidence", label: "Evidence", icon: FileCheck2, note: "Source provenance" },
  { key: "intelligence", label: "Intelligence", icon: Sparkles, note: "Graph, timeline & PDF" },
] as const;

export function InvestigationCanvas() {
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>("domain");
  const [activeStage, setActiveStage] = useState(5);
  const [autoPlay, setAutoPlay] = useState(true);
  const [runNonce, setRunNonce] = useState(0);

  const scenario = SCENARIOS[scenarioKey];

  // Respect prefers-reduced-motion: show the completed graph statically.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAutoPlay(false);
      setActiveStage(5);
    }
  }, []);

  // Gentle sequential stage cycle when playing.
  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setActiveStage((prev) => (prev >= 5 ? 0 : prev + 1));
    }, 1850);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const selectScenario = (key: ScenarioKey) => {
    setScenarioKey(key);
    setActiveStage(5);
    setRunNonce((n) => n + 1);
  };

  const selectStage = (idx: number) => {
    setAutoPlay(false);
    setActiveStage(idx);
  };

  const nodeMap = new Map(scenario.nodes.map((n) => [n.id, n]));

  return (
    <div
      className="border border-border bg-surface rounded-[2px] overflow-hidden"
      onMouseEnter={() => setAutoPlay(false)}
    >
      {/* Instrument header bar */}
      <div className="px-4 py-3 border-b border-border bg-sidebar/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-2 w-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground truncate">
            Illustrative Trace ·{" "}
            <strong className="text-foreground font-semibold">{scenario.seedValue}</strong>
          </span>
        </div>

        {/* Seed switcher */}
        <div
          role="tablist"
          aria-label="Choose illustrative identifier type"
          className="flex items-center gap-1 border border-border rounded-[2px] p-0.5 bg-background"
        >
          {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => {
            const active = scenarioKey === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectScenario(key)}
                className={cn(
                  "px-2.5 py-1 font-mono text-[11px] rounded-[2px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                  active
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {SCENARIOS[key].tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sequential 6-stage pipeline indicator */}
      <ol
        className="grid grid-cols-3 sm:grid-cols-6 border-b border-border divide-x divide-y sm:divide-y-0 divide-border bg-background/50"
        aria-label="Interactive investigation pipeline stages"
      >
        {PIPELINE_STAGES.map((stage, idx) => {
          const isCurrent = idx === activeStage;
          const isPassed = idx <= activeStage;
          const Icon = stage.icon;
          return (
            <li key={stage.key}>
              <button
                type="button"
                onClick={() => selectStage(idx)}
                className={cn(
                  "w-full text-left px-3 py-2.5 transition-colors relative focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary",
                  isCurrent ? "bg-surface-2" : "hover:bg-surface/80",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 left-0 right-0 h-[2px] transition-colors duration-300",
                    isCurrent ? "bg-primary" : isPassed ? "bg-accent/60" : "bg-transparent",
                  )}
                />
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    0{idx + 1}
                  </span>
                  <Icon
                    className={cn(
                      "h-3 w-3 shrink-0 transition-colors",
                      isCurrent ? "text-primary" : isPassed ? "text-accent" : "text-muted-foreground/50",
                    )}
                    aria-hidden="true"
                  />
                </div>
                <div
                  className={cn(
                    "mt-1 font-display text-[11px] font-medium truncate transition-colors",
                    isPassed ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {stage.label}
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {/* SVG Edge Canvas + Pixel-Aligned HTML Nodes */}
      <div
        key={`${scenarioKey}-${runNonce}`}
        className="relative h-[290px] sm:h-[310px] grid-bg overflow-hidden border-b border-border"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          role="img"
          aria-label={`Animated relationship graph for illustrative ${scenario.seedType.toLowerCase()} ${scenario.seedValue}`}
        >
          {/* Edges */}
          {scenario.edges.map((edge, idx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const visible = edge.stage <= activeStage;
            const midX = (from.x + to.x) / 2;
            const d = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <path
                  d={d}
                  pathLength={100}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  stroke={
                    edge.isolated
                      ? "var(--warning)"
                      : edge.stage === 3
                        ? "var(--primary)"
                        : "var(--accent)"
                  }
                  strokeWidth={edge.isolated ? 1.25 : 1.5}
                  strokeDasharray={edge.isolated ? "5 5" : undefined}
                  opacity={visible ? (edge.isolated ? 0.72 : 0.65) : 0.08}
                  className={cn(visible && !edge.isolated && "iw-draw-edge")}
                  style={{ animationDelay: `${idx * 70}ms` }}
                />
                {visible && !edge.isolated && activeStage >= 4 && (
                  <path
                    d={d}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    stroke="var(--primary)"
                    strokeWidth={1.75}
                    opacity={0.78}
                    className="iw-signal-flow"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Crisp HTML nodes & labels anchored precisely to edge coordinates */}
        {scenario.nodes.map((node, idx) => {
          const visible = node.stage <= activeStage;
          const labelAbove = node.y >= 78;
          const dotTone =
            node.role === "seed"
              ? "border-primary h-5 w-5"
              : node.role === "isolated"
                ? "border-warning h-3 w-3"
                : node.role === "fact"
                  ? "border-success h-3 w-3"
                  : "border-accent h-3 w-3";
          return (
            <div
              key={node.id}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                animationDelay: `${idx * 55}ms`,
              }}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-opacity duration-300",
                visible ? "opacity-100 iw-node-appear" : "opacity-20",
              )}
            >
              {/* True-circle node anchor */}
              <div
                aria-hidden="true"
                className={cn(
                  "rounded-full bg-background border-[1.5px] grid place-items-center",
                  dotTone,
                )}
              >
                {node.role === "seed" && (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </div>

              {/* Crisp label anchored cleanly above or below its dot */}
              <div
                className={cn(
                  "absolute left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-[2px] border font-mono text-[11px] font-medium whitespace-nowrap bg-background/95",
                  labelAbove ? "bottom-full mb-2" : "top-full mt-2",
                  node.role === "seed"
                    ? "border-primary/60 text-primary"
                    : node.role === "isolated"
                      ? "border-warning/60 text-warning"
                      : node.role === "fact"
                        ? "border-success/50 text-foreground"
                        : "border-border text-foreground",
                )}
              >
                {node.label}
              </div>
            </div>
          );
        })}

        {/* Synthetic label stamp */}
        <div className="absolute bottom-2.5 left-3 font-mono text-[11px] text-muted-foreground bg-background/85 px-2 py-0.5 border border-border rounded-[2px]">
          Synthetic demo graph · real connector architecture
        </div>
      </div>

      {/* Progressive Evidence Ledger */}
      <div className="bg-surface divide-y divide-border/70">
        <div className="px-4 py-2 bg-sidebar/50 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          <span>Normalized Evidence Log</span>
          <span>Confidence (70% threshold)</span>
        </div>
        {scenario.evidence.map((row, idx) => {
          const visible = row.stage <= activeStage;
          return (
            <div
              key={`${scenarioKey}-${row.connector}-${row.fact}`}
              className={cn(
                "px-4 py-2.5 flex items-center gap-3 text-xs font-mono transition-opacity duration-300",
                visible ? "opacity-100 iw-row-populate" : "opacity-20",
              )}
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              {row.status === "isolated" ? (
                <ShieldAlert className="h-3.5 w-3.5 text-warning shrink-0" aria-hidden="true" />
              ) : row.status === "verified" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
              ) : (
                <Clock3 className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
              )}
              <span className="text-muted-foreground w-24 shrink-0 truncate hidden sm:inline">
                {row.connector}
              </span>
              <span className="text-foreground flex-1 truncate">{row.value}</span>
              {row.status === "isolated" ? (
                <span className="text-[11px] uppercase tracking-wider text-warning shrink-0">
                  Isolated
                </span>
              ) : (
                <div className="flex items-center gap-2 shrink-0 w-28 justify-end">
                  <div className="relative h-[3px] w-14 bg-[var(--track)]">
                    <div
                      className={cn(
                        "h-full",
                        row.confidence >= 0.7 ? "bg-success" : "bg-warning",
                      )}
                      style={{ width: `${Math.round(row.confidence * 100)}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -bottom-0.5 w-px bg-foreground/45"
                      style={{ left: "70%" }}
                    />
                  </div>
                  <span className="text-[11px] tabular-nums text-muted-foreground w-9 text-right">
                    {Math.round(row.confidence * 100)}%
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
