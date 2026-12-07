"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { AdminGate } from "@/components/admin/AdminGate";
import { Button, Card, Modal, useToast } from "@/components/ui";
import { getModerationState } from "@/lib/api";
import { aggregate, MIN_GROUP, toAnalyticsCsv, type AnalyticsGroup, type AnalyticsSummary } from "@/lib/analytics";
import { LISTING_TYPES, STREETS } from "@/lib/constants";
import type { ModerationState } from "@/lib/moderation";
import type { ListingType, Report, Street } from "@/types";

type ExportPeriod = "all" | "30" | "7";

export function AnalyticsPage() {
  const showToast = useToast();
  const [street, setStreet] = useState<Street | "">("");
  const [type, setType] = useState<ListingType | "">("");
  const [period, setPeriod] = useState<ExportPeriod>("all");
  const [exportOpen, setExportOpen] = useState(false);
  const [state, setState] = useState<ModerationState | null>(null);

  useEffect(() => {
    const refresh = () => setState(getModerationState());
    const timeout = window.setTimeout(refresh, 0);
    window.addEventListener("harong:storage", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("harong:storage", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const summary = useMemo(() => aggregate(
    state?.listings ?? [],
    state?.reports ?? [],
    { street: street || undefined, type: type || undefined },
    MIN_GROUP,
  ), [state, street, type]);

  const exportCsv = () => {
    if (!state) return;
    try {
      const reports = reportsForPeriod(state.reports, period);
      const selected: AnalyticsSummary = aggregate(
        state.listings,
        reports,
        { street: street || undefined, type: type || undefined },
        MIN_GROUP,
      );
      const blob = new Blob([toAnalyticsCsv(selected)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "harong-aggregated-summary.csv";
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setExportOpen(false);
      showToast("Aggregated summary downloaded.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to export the summary.");
    }
  };

  return (
    <AdminGate>
      <main className="content-container admin-page analytics-page">
        <div className="admin-page-heading">
          <div><p className="eyebrow">Demo insights</p><h1>Housing analytics</h1><p className="page-intro">Aggregated sample listing and moderation data only.</p></div>
          <Button disabled={!state} onClick={() => setExportOpen(true)}><Download size={16} /> Export summary</Button>
        </div>
        <div className="analytics-filters">
          <label>Street
            <select className="text-input" value={street} onChange={(event) => setStreet(event.target.value as Street | "")}>
              <option value="">All streets</option>{STREETS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Type
            <select className="text-input" value={type} onChange={(event) => setType(event.target.value as ListingType | "")}>
              <option value="">All types</option>{LISTING_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <section className="analytics-kpis" aria-label="Key metrics">
          <Kpi label="Average price" value={summary.suppressed ? "n<5" : summary.activeListings ? `₱${Math.round(summary.averagePrice).toLocaleString()}` : "—"} detail="per month" />
          <Kpi label="Vacancy rate" value={summary.suppressed ? "n<5" : `${Math.round(summary.vacancyRate * 100)}%`} detail="available listings" />
          <Kpi label="Active listings" value={summary.suppressed ? "n<5" : String(summary.activeListings)} detail="visible in search" />
          <Kpi label="Open reports and flags" value={summary.suppressed ? "n<5" : String(summary.openReports)} detail="open or under review" />
        </section>
        <section className="analytics-chart-grid">
          <Chart title="Average price per street" groups={summary.averagePricePerStreet} formatter={(value) => `₱${Math.round(value).toLocaleString()}`} />
          <Chart title="Vacancy rate per street" groups={summary.vacancyRatePerStreet} formatter={(value) => `${Math.round(value * 100)}%`} />
          <Chart title="Listings by type" groups={summary.listingsByType} formatter={(value) => String(value)} />
          <Chart title="Reports by category" groups={summary.reportsByCategory} formatter={(value) => String(value)} />
        </section>
        <p className="analytics-privacy-note">Only aggregated data is exported. Groups with fewer than {MIN_GROUP} listings are hidden.</p>
        {exportOpen && (
          <Modal title="Export summary" onClose={() => setExportOpen(false)}>
            <p>Download an aggregated CSV for the selected period. It contains no names, contacts, or messages.</p>
            <label className="field-label" htmlFor="analytics-export-period">Period</label>
            <select id="analytics-export-period" className="text-input" value={period} onChange={(event) => setPeriod(event.target.value as ExportPeriod)}>
              <option value="all">All time</option><option value="30">Last 30 days</option><option value="7">Last 7 days</option>
            </select>
            <p className="privacy-promise">Only aggregated data is exported. Groups with fewer than {MIN_GROUP} listings are hidden.</p>
            <div className="modal-actions"><Button variant="outline" onClick={() => setExportOpen(false)}>Cancel</Button><Button onClick={exportCsv}><FileSpreadsheet size={16} /> Download CSV</Button></div>
          </Modal>
        )}
      </main>
    </AdminGate>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <Card className="analytics-kpi"><span>{label}</span><strong>{value}</strong><small>{detail}</small></Card>;
}

function Chart({
  title,
  groups,
  formatter,
}: {
  title: string;
  groups: AnalyticsGroup[];
  formatter: (value: number) => string;
}) {
  const max = Math.max(1, ...groups.map((group) => group.value ?? 0));
  return (
    <Card className="analytics-chart">
      <h2>{title}</h2>
      {groups.length ? (
        <div className="chart-bars" role="list" aria-label={title}>
          {groups.map((group) => (
            <div className="chart-row" role="listitem" key={group.label}>
              <span className="chart-label" title={group.label}>{group.label}</span>
              <div className="chart-track">
                <span
                  className={`chart-bar ${group.suppressed ? "is-suppressed" : ""}`}
                  style={{ width: group.suppressed ? "100%" : `${Math.max(4, ((group.value ?? 0) / max) * 100)}%` }}
                />
                <strong className={group.suppressed ? "chart-suppressed-label" : ""}>{group.suppressed ? "n<5" : formatter(group.value ?? 0)}</strong>
              </div>
            </div>
          ))}
        </div>
      ) : <p className="chart-empty">No data for these filters.</p>}
    </Card>
  );
}

function reportsForPeriod(reports: Report[], period: ExportPeriod): Report[] {
  if (period === "all") return reports;
  const days = Number(period);
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return reports.filter((report) => new Date(report.createdAt).getTime() >= cutoff);
}
