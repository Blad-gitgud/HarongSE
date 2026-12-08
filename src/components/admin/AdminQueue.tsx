"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { AdminGate } from "@/components/admin/AdminGate";
import { useAppState } from "@/components/ui/AppState";
import { Chip, EmptyState, Skeleton, useToast } from "@/components/ui";
import { getModerationState } from "@/lib/api";
import type { Report, ReportStatus } from "@/types";

type StatusFilter = ReportStatus | "all";
type SourceFilter = "all" | "user" | "system" | "message" | "review";
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "under_review", label: "Under review" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];
const SOURCES: { value: SourceFilter; label: string }[] = [
  { value: "all", label: "All sources" },
  { value: "user", label: "User reports" },
  { value: "system", label: "System flags" },
  { value: "message", label: "Messages" },
  { value: "review", label: "Reviews" },
];

export function AdminQueue() {
  const { user } = useAppState();
  const showToast = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [status, setStatus] = useState<StatusFilter>("open");
  const [source, setSource] = useState<SourceFilter>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      const state = getModerationState();
      if (active) {
        setReports(state.reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setLoading(false);
      }
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load the moderation queue.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [showToast, user.id]);

  const filtered = useMemo(() => reports.filter((report) => {
    if (status !== "all" && report.status !== status) return false;
    if (source === "user" && report.source !== "user") return false;
    if (source === "system" && report.source !== "system") return false;
    if (source === "message" && report.kind !== "message") return false;
    if (source === "review" && report.kind !== "review") return false;
    return true;
  }), [reports, source, status]);

  return (
    <AdminGate>
      <main className="content-container admin-page">
        <div className="admin-page-heading">
          <div><p className="eyebrow">Safety and moderation</p><h1>Review queue</h1><p className="page-intro">Reports and simple-rule flags for this local demo.</p></div>
          <Link className="button button-outline" href="/admin/hidden"><ShieldAlert size={16} /> Hidden listings</Link>
        </div>
        <div className="queue-filters" aria-label="Queue filters">
          <div className="filter-chip-group" aria-label="Filter by status">
            {STATUSES.map((item) => <button key={item.value} type="button" className={`filter-chip ${status === item.value ? "selected" : ""}`} onClick={() => setStatus(item.value)}>{item.label}</button>)}
          </div>
          <div className="filter-chip-group" aria-label="Filter by source">
            {SOURCES.map((item) => <button key={item.value} type="button" className={`filter-chip ${source === item.value ? "selected" : ""}`} onClick={() => setSource(item.value)}>{item.label}</button>)}
          </div>
        </div>
        {loading ? <Skeleton className="admin-table-skeleton card" /> : filtered.length ? (
          <div className="admin-table-wrap card">
            <table className="admin-table">
              <thead><tr><th>Source</th><th>Item</th><th>Reason or rule</th><th>Reported</th><th>Status</th><th><span className="visually-hidden">Review action</span></th></tr></thead>
              <tbody>
                {filtered.map((report) => (
                  <tr key={report.id}>
                    <td><Chip className={`source-chip source-${report.source}`}>{report.kind === "message" ? "Message" : report.kind === "review" ? "Review" : report.source === "system" ? "System flag" : "User report"}</Chip></td>
                    <td>{report.kind === "message" ? "Reported message" : report.kind === "review" ? `Review · ${getListingName(report)}` : report.targetType === "roommate" ? "Roommate listing" : report.targetType === "user" ? `User account · ${getUserName(report.targetId)}` : getListingName(report)}</td>
                    <td>
                      {report.kind === "review" && report.quotedReview && <blockquote className="queue-quoted-review">“{report.quotedReview}”</blockquote>}
                      {[...report.reason, report.details].filter(Boolean).join(" · ")}
                    </td>
                    <td><time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString()}</time></td>
                    <td><Chip className={`status-chip status-${report.status}`}>{statusText(report.status)}</Chip></td>
                    <td><Link className="review-link" href={`/admin/queue/${report.id}`}>Review <ArrowRight size={14} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No reports in this view" description="Change the filters or check back when there is a report to review." />
        )}
      </main>
    </AdminGate>
  );
}

function statusText(status: ReportStatus): string {
  if (status === "under_review") return "Under review";
  return status[0].toUpperCase() + status.slice(1);
}

function getListingName(report: Report): string {
  return getModerationState().listings.find((listing) =>
    listing.id === (report.listingId ?? report.targetId))?.name ?? "Listing";
}

function getUserName(userId: string): string {
  return getModerationState().users.find((user) => user.id === userId)?.name ?? "Demo account";
}
