"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate } from "@/components/admin/AdminGate";
import { useAppState } from "@/components/ui/AppState";
import { EmptyState, Skeleton, useToast } from "@/components/ui";
import { getDemoUsers, getModerationState } from "@/lib/api";
import type { ModerationLog } from "@/types";

export default function ModerationLogPage() {
  const { user } = useAppState();
  const showToast = useToast();
  const [entries, setEntries] = useState<ModerationLog[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setEntries([...getModerationState().log].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setLoading(false);
      }
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load the moderation log.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [showToast, user.id]);

  return (
    <AdminGate>
      <main className="content-container admin-page">
        <p className="eyebrow">Audit history</p><h1>Moderation log</h1>
        <p className="page-intro">Read-only record of moderator actions in this demo.</p>
        {loading ? <Skeleton className="admin-table-skeleton card" /> : entries.length ? (
          <div className="admin-table-wrap card"><table className="admin-table">
            <thead><tr><th>Time</th><th>Administrator</th><th>Action</th><th>Target</th><th>Note</th></tr></thead>
            <tbody>{entries.map((entry) => (
              <tr key={entry.id}>
                <td><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time></td>
                <td>{getDemoUsers().find((account) => account.id === entry.adminId)?.name ?? "Admin"}</td>
                <td>{entry.action.replaceAll("_", " ")}</td>
                <td>{entry.targetType}: {entry.targetId}</td>
                <td>{entry.note}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <EmptyState title="No moderation actions yet" description="Decisions made from the admin queue will appear here." action={<Link className="button button-outline" href="/admin/queue">Open review queue</Link>} />}
      </main>
    </AdminGate>
  );
}
