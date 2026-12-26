import { createFileRoute } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { SeverityBadge } from "@/components/badges";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Mail, Globe, Share2, Wallet, Server, Settings2, Search, Calendar, Clock,
} from "lucide-react";
import { AsyncBoundary, EmptyState } from "@/components/states";
import { useInvestigations, useTimeline } from "@/hooks/use-osint-data";
import { fmtDate } from "@/lib/format";
import type { TimelineChannel, TimelineEvent } from "@/types/domain";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/timeline")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "Timeline — IntelWeave" }] }),
  component: Timeline,
});

type ChannelFilter = "all" | TimelineChannel;

const channelIcon: Record<TimelineChannel, typeof Mail> = {
  email: Mail,
  domain: Globe,
  social: Share2,
  wallet: Wallet,
  network: Server,
  system: Settings2,
};

const channelColor: Record<TimelineChannel, string> = {
  email: "text-primary bg-primary/10 border-primary/30",
  domain: "text-accent bg-accent/10 border-accent/30",
  social: "text-warning bg-warning/10 border-warning/30",
  wallet: "text-success bg-success/10 border-success/30",
  network: "text-destructive bg-destructive/10 border-destructive/30",
  system: "text-muted-foreground bg-surface-2 border-border",
};

// ─── Event card ───────────────────────────────────────────────────────────────

function TimelineEventCard({ event }: { event: TimelineEvent }) {
  const Icon = channelIcon[event.channel];
  return (
    <div className="relative pl-11 py-4 border-b border-border/60 hover:bg-surface/60 transition-colors -mx-2 px-2">
      <div
        className={cn(
          "absolute left-5 -translate-x-1/2 top-4 h-6 w-6 rounded-[2px] border grid place-items-center bg-background shrink-0 z-10",
          channelColor[event.channel],
        )}
        aria-hidden="true"
      >
        <Icon className="h-3 w-3" />
      </div>
      <div className="pl-11">
        <div className="flex flex-wrap items-baseline gap-2.5 text-xs">
          <span className="font-display font-semibold text-sm text-foreground">{event.actor}</span>
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{event.action}</span>
          <span className="font-mono text-xs font-semibold text-primary break-all">{event.target}</span>
          <SeverityBadge severity={event.severity} />
          <time dateTime={event.time} className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {fmtDate(event.time)}
          </time>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed max-w-3xl">
          {event.details}
        </p>
      </div>
    </div>
  );
}

// ─── Date group header ────────────────────────────────────────────────────────

function DateGroupHeader({ date }: { date: string }) {
  return (
    <div className="pl-11 flex items-center gap-2 pt-8 pb-3 border-b border-border">
      <div className="absolute left-3 -translate-x-1/2 h-6 w-6 rounded-[2px] bg-surface border border-border grid place-items-center">
        <Calendar className="h-3 w-3 text-primary" aria-hidden="true" />
      </div>
      <h2 className="text-base font-display font-semibold tracking-tight text-foreground">
        {date}
      </h2>
    </div>
  );
}

function groupByDate(events: TimelineEvent[]): Array<{ date: string; events: TimelineEvent[] }> {
  const groups = new Map<string, TimelineEvent[]>();
  for (const e of events) {
    const parsed = new Date(e.time);
    const d = Number.isNaN(parsed.getTime())
      ? "Undated / Unknown timestamp"
      : parsed.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
    const arr = groups.get(d) ?? [];
    arr.push(e);
    groups.set(d, arr);
  }
  return Array.from(groups.entries()).map(([date, evts]) => ({ date, events: evts }));
}

function Timeline() {
  const [q, setQ] = useState("");
  const [ch, setCh] = useState<ChannelFilter>("all");
  const [selectedInvId, setSelectedInvId] = useState<string | undefined>(undefined);

  const invRes = useInvestigations();
  const resource = useTimeline(selectedInvId);

  const filtered = useMemo(
    () =>
      (resource.data ?? []).filter(
        (e) =>
          (ch === "all" || e.channel === ch) &&
          (q === "" ||
            (e.actor + e.target + e.details).toLowerCase().includes(q.toLowerCase()))
      ),
    [resource.data, q, ch]
  );

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  const handleInvChange = (val: string) => {
    setSelectedInvId(val === "__none__" ? undefined : val);
    setQ("");
  };

  return (
    <AppShell title="Timeline" subtitle="Chronological dated observations from executed connectors">
      <div className="pb-4 border-b border-border flex flex-wrap items-center gap-2.5">
        <AsyncBoundary resource={invRes}>
          {(investigations) => (
            <Select
              value={selectedInvId ?? "__none__"}
              onValueChange={handleInvChange}
            >
              <SelectTrigger className="w-[220px] h-8 text-xs font-mono bg-surface border-border rounded-[2px]" aria-label="Select investigation">
                <SelectValue placeholder="Choose investigation…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Choose investigation…</SelectItem>
                {investigations.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </AsyncBoundary>

        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="timeline-search" className="sr-only">Search events</label>
          <Input
            id="timeline-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search observations…"
            className="h-8 pl-8 text-xs font-mono bg-surface border-border rounded-[2px]"
          />
        </div>

        <Select value={ch} onValueChange={(v) => setCh(v as ChannelFilter)}>
          <SelectTrigger className="w-[150px] h-8 text-xs font-mono bg-surface border-border rounded-[2px]" aria-label="Channel filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All channels</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="domain">Domain</SelectItem>
            <SelectItem value="social">Social</SelectItem>
            <SelectItem value="wallet">Wallet</SelectItem>
            <SelectItem value="network">Network</SelectItem>
            <SelectItem value="system">System</SelectItem>
          </SelectContent>
        </Select>

        {resource.data && (
          <span className="text-xs font-mono text-muted-foreground ml-auto tabular-nums">
            {filtered.length} {filtered.length === 1 ? "event" : "events"}
          </span>
        )}
      </div>

      <div className="mt-2 relative">
        <div
          className="absolute left-3 top-0 bottom-0 w-px bg-border"
          aria-hidden="true"
        />

        <AsyncBoundary resource={resource}>
          {() => (
            <div>
              {!selectedInvId && filtered.length === 0 ? (
                <EmptyState
                  title="Select an investigation"
                  description="Choose an investigation from the dropdown to inspect dated observations."
                  icon={<Calendar className="h-5 w-5" />}
                />
              ) : filtered.length === 0 ? (
                <EmptyState
                  title="No dated events match your filters"
                  description="Adjust your search or channel filter, or execute connectors to capture timestamped facts."
                />
              ) : (
                <div>
                  {grouped.map(({ date, events }) => (
                    <div key={date} className="relative">
                      <DateGroupHeader date={date} />
                      <div>
                        {events.map((e) => (
                          <TimelineEventCard key={e.id} event={e} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </AsyncBoundary>
      </div>
    </AppShell>
  );
}

