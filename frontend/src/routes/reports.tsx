import { createFileRoute } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  FileText, Download, Clock, CheckCircle2,
  XCircle, Loader2, AlertTriangle, FileDown, Shield, ChevronRight,
} from "lucide-react";
import { AsyncBoundary, EmptyState } from "@/components/states";
import {
  useDownloadReport,
  useGenerateReport,
  useInvestigations,
} from "@/hooks/use-osint-data";
import { useSessionReports, type SessionReport } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { Investigation } from "@/types/domain";

export const Route = createFileRoute("/reports")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "Reports — IntelWeave" }] }),
  component: ReportsPage,
});

// ─── Status icon ──────────────────────────────────────────────────────────────

function ReportStatusIcon({ status }: { status: SessionReport["status"] }) {
  switch (status) {
    case "ready":
      return <CheckCircle2 className="h-4 w-4 text-success" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-destructive" />;
    case "generating":
      return <Loader2 className="h-4 w-4 text-primary animate-spin" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
}

const statusLabel: Record<SessionReport["status"], string> = {
  ready: "Ready",
  failed: "Failed",
  generating: "Generating",
  queued: "Queued",
};

const statusColor: Record<SessionReport["status"], string> = {
  ready: "text-success bg-success/10 border-success/30",
  failed: "text-destructive bg-destructive/10 border-destructive/30",
  generating: "text-primary bg-primary/10 border-primary/30",
  queued: "text-muted-foreground bg-surface-2 border-border",
};

// ─── Report list item ─────────────────────────────────────────────────────────

function ReportListItem({
  report,
  active,
  onSelect,
}: {
  report: SessionReport;
  active: boolean;
  onSelect: (r: SessionReport) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(report)}
      aria-pressed={active}
      className={cn(
        "w-full text-left py-3 px-2.5 border-b border-border/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary font-mono text-xs",
        active
          ? "bg-primary/10 text-foreground"
          : "hover:bg-surface text-muted-foreground hover:text-foreground",
      )}
    >
      <div className="flex items-start gap-2.5">
        <FileText
          className={cn("h-4 w-4 shrink-0 mt-0.5", active ? "text-primary" : "text-muted-foreground")}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-medium text-foreground truncate">
            {report.investigationName}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate tabular-nums">
            {fmtDate(report.createdAt)}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[11px]">
            <ReportStatusIcon status={report.status} />
            <span className={cn("px-1.5 py-0.5 rounded-[2px] border text-[11px] font-medium uppercase tracking-wider", statusColor[report.status])}>
              {statusLabel[report.status]}
            </span>
          </div>
        </div>
        <ChevronRight className={cn("h-4 w-4 shrink-0 self-center transition-colors", active ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
      </div>
    </button>
  );
}

// ─── Report preview / details ─────────────────────────────────────────────────

function ReportPreview({
  report,
  investigation,
  onStatusUpdate,
}: {
  report: SessionReport;
  investigation?: Investigation;
  onStatusUpdate: (reportId: string, status: SessionReport["status"]) => void;
}) {
  const download = useDownloadReport();
  const generate = useGenerateReport();
  const isReady = report.status === "ready";
  const isFailed = report.status === "failed";
  const isPending = report.status === "queued" || report.status === "generating";

  // Clear polling cleanup ref without re-triggering POST generate.
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  // ── Download PDF ────────────────────────────────────────────────────────────
  const handleDownload = async () => {
    try {
      const result = await download.mutate({
        investigationId: report.investigationId,
        reportId: report.reportId,
      });
      if (result.url) {
        const a = document.createElement("a");
        a.href = result.url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(result.url);
      }
    } catch {
      // surfaced via download.error
    }
  };

  return (
    <Card className="border-border bg-surface rounded-md overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-border bg-surface-2/40 flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <span className="font-bold text-foreground truncate">
            {investigation?.name ?? report.investigationId}
          </span>
          <span className="text-[10px] text-muted-foreground hidden sm:inline">
            ({report.investigationId})
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={cn("text-[9px] px-2 py-0.5 rounded border font-bold uppercase", statusColor[report.status])}>
            {statusLabel[report.status]}
          </span>
          <Button
            size="sm"
            disabled={!isReady || download.isPending}
            onClick={handleDownload}
            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-mono gap-1.5 h-7 rounded-sm"
          >
            {download.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {download.isPending ? "Preparing…" : "Download PDF"}
          </Button>
        </div>
      </div>

      {/* Download error */}
      {download.error && (
        <div className="flex items-center gap-2 px-4 py-2 bg-destructive/10 text-destructive text-xs border-b border-border">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {download.error.message}
        </div>
      )}

      {/* Flat Report Details & Metadata Preview */}
      <div className="p-6 space-y-6 font-mono text-xs">
        <div className="p-4 bg-surface-2/60 border border-border/80 rounded-md space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Classification: TLP:AMBER</div>
              <h2 className="text-sm font-bold text-foreground mt-0.5">{investigation?.name ?? "OSINT Intelligence Dossier"}</h2>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">INTELWEAVE OSINT Engine</div>
              <div className="text-[10px] font-mono text-primary font-bold mt-0.5">{report.investigationId}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs pt-1">
            <div className="p-2 bg-surface border border-border/60 rounded-sm">
              <div className="text-[9px] uppercase text-muted-foreground">Target</div>
              <div className="font-bold text-foreground mt-0.5 truncate">{investigation?.target || "N/A"}</div>
            </div>
            <div className="p-2 bg-surface border border-border/60 rounded-sm">
              <div className="text-[9px] uppercase text-muted-foreground">Status</div>
              <div className="font-bold text-foreground mt-0.5 uppercase">{investigation?.status || "Active"}</div>
            </div>
            <div className="p-2 bg-surface border border-border/60 rounded-sm">
              <div className="text-[9px] uppercase text-muted-foreground">Severity</div>
              <div className="font-bold text-foreground mt-0.5 uppercase">{investigation?.severity || "Medium"}</div>
            </div>
            <div className="p-2 bg-surface border border-border/60 rounded-sm">
              <div className="text-[9px] uppercase text-muted-foreground">Generated At</div>
              <div className="font-bold text-foreground mt-0.5">{fmtDate(report.createdAt)}</div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground pt-1 space-y-1.5">
            <div className="text-[10px] font-bold text-foreground uppercase tracking-wider">Report Format & Content</div>
            <p>
              This export provides an evidence-grade PDF document containing full intelligence data for case <code className="text-foreground bg-surface px-1 py-0.5 rounded border border-border/40">{report.investigationId}</code>.
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px]">
              <li>Executive Overview & Risk Summary</li>
              <li>Normalized Extracted Entity Identifiers with Confidence Scores</li>
              <li>Connector Execution Logs & Duration Timestamps</li>
              <li>Chronological Event Timeline</li>
              <li>Investigator Attestation & SHA256 Verification Digest</li>
            </ul>
          </div>
        </div>

        {/* Action footer */}
        <div className="flex items-center justify-between p-4 bg-surface-2/40 border border-border/60 rounded-md">
          <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
            <Shield className="h-4 w-4 text-primary shrink-0" />
            <span>Click Download PDF to save the complete, formatted dossier.</span>
          </div>
          <Button
            size="sm"
            disabled={!isReady || download.isPending}
            onClick={handleDownload}
            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-mono gap-1.5 h-8 rounded-sm"
          >
            {download.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {download.isPending ? "Generating PDF…" : "Download PDF Report"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ─── Reports page ─────────────────────────────────────────────────────────────

function ReportsPage() {
  const invRes = useInvestigations();
  const generate = useGenerateReport();
  const { reports, addReport, updateReport } = useSessionReports();
  const [selectedReport, setSelectedReport] = useState<SessionReport | null>(null);
  const [selectedInvId, setSelectedInvId] = useState<string>("");

  const investigations = invRes.data ?? [];
  const selectedInv = investigations.find((i) => i.id === selectedInvId);

  // Keep selectedReport in sync when the same report's status is updated
  const handleStatusUpdate = useCallback(
    (reportId: string, status: SessionReport["status"]) => {
      updateReport(reportId, { status });
      setSelectedReport((prev) =>
        prev?.reportId === reportId ? { ...prev, status } : prev
      );
    },
    [updateReport]
  );

  const handleGenerate = async () => {
    if (!selectedInvId || !selectedInv) return;
    try {
      const result = await generate.mutate(selectedInvId);
      const mapped: SessionReport["status"] =
        result.status === "ready" || (result.status as string) === "completed"
          ? "ready"
          : result.status === "failed"
          ? "failed"
          : result.status === "generating"
          ? "generating"
          : "queued";

      const newReport: SessionReport = {
        reportId: result.reportId,
        investigationId: result.investigationId,
        investigationName: selectedInv.name,
        status: mapped,
        createdAt: result.createdAt,
      };
      addReport(newReport);
      setSelectedReport(newReport);
    } catch {
      // surfaced via generate.error
    }
  };

  // Sync selectedReport with latest version from the list
  const liveSelectedReport = selectedReport
    ? (reports.find((r) => r.reportId === selectedReport.reportId) ?? selectedReport)
    : null;

  return (
    <AppShell
      title="Reports"
      subtitle="Structured PDF case dossiers generated via ReportLab"
    >
      <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-y-8 xl:gap-y-0">
        {/* Left: Controls & session history */}
        <aside className="xl:pr-8 xl:border-r xl:border-border space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-sm font-semibold text-foreground pb-3 border-b border-border">
              Generate Export
            </h2>

            <div>
              <label htmlFor="report-inv-select" className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
                Target Investigation
              </label>
              <AsyncBoundary resource={invRes}>
                {(investigations) => (
                  <Select value={selectedInvId} onValueChange={setSelectedInvId}>
                    <SelectTrigger id="report-inv-select" className="mt-2 bg-surface border-border text-xs font-mono h-9 rounded-[2px]">
                      <SelectValue placeholder="Choose investigation…" />
                    </SelectTrigger>
                    <SelectContent>
                      {investigations.map((inv) => (
                        <SelectItem key={inv.id} value={inv.id}>
                          {inv.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </AsyncBoundary>
            </div>

            {generate.error && (
              <p role="alert" className="text-xs text-destructive flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {generate.error.message}
              </p>
            )}

            <Button
              onClick={handleGenerate}
              disabled={!selectedInvId || generate.isPending}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-mono gap-1.5 h-9 rounded-[2px]"
            >
              {generate.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {generate.isPending ? "Generating PDF…" : "Generate PDF Report"}
            </Button>
          </div>

          {reports.length > 0 && (
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground pb-3 border-b border-border">
                Session Dossiers
              </h2>
              <div className="max-h-[480px] overflow-y-auto divide-y divide-border/50">
                {reports.map((r) => (
                  <ReportListItem
                    key={r.reportId}
                    report={r}
                    active={liveSelectedReport?.reportId === r.reportId}
                    onSelect={setSelectedReport}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right: preview / details */}
        <div className="xl:pl-8 min-w-0">
          {liveSelectedReport ? (
            <ReportPreview
              key={liveSelectedReport.reportId}
              report={liveSelectedReport}
              investigation={investigations.find((i) => i.id === liveSelectedReport.investigationId)}
              onStatusUpdate={handleStatusUpdate}
            />
          ) : (
            <div className="min-h-[380px] border border-dashed border-border grid place-items-center p-8">
              <EmptyState
                title="Select an investigation"
                description="Choose an investigation on the left and generate a PDF report to preview and download it."
              />
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
