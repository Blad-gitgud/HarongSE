"use client";

import { useEffect, useState } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { useAppState } from "@/components/ui/AppState";
import { Button, Modal, Skeleton, useToast } from "@/components/ui";
import { getDemoUsers, updateAccountStatus } from "@/lib/api";
import type { User } from "@/types";

export default function AdminAccountsPage() {
  const { user: admin } = useAppState();
  const showToast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<User | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = () => setUsers(getDemoUsers());
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        refresh();
        setLoading(false);
      }
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load demo accounts.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [admin.id, showToast]);

  return (
    <AdminGate>
      <main className="content-container admin-page">
        <p className="eyebrow">Account safety</p><h1>Demo accounts</h1>
        <p className="page-intro">Suspend posting access or reactivate a sample account. This has no external effect.</p>
        {loading ? <Skeleton className="admin-table-skeleton card" /> : (
          <div className="admin-table-wrap card">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>
              <tbody>{users.map((account) => (
                <tr key={account.id}>
                  <td>{account.name}</td><td>{account.email}</td><td>{account.role}</td>
                  <td><span className={`status-chip ${account.suspended ? "status-dismissed" : "status-resolved"}`}>{account.suspended ? "Suspended" : "Active"}</span></td>
                  <td>{account.createdAt ? new Date(account.createdAt).toLocaleDateString() : "Sample"}</td>
                  <td><Button variant="outline" disabled={account.id === admin.id} onClick={() => { setTarget(account); setNote(""); }}>{account.suspended ? "Reactivate" : "Suspend"}</Button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {target && (
          <Modal title={`${target.suspended ? "Reactivate" : "Suspend"} ${target.name}?`} onClose={() => setTarget(null)}>
            <label className="field-label" htmlFor="account-decision-note">Required moderation note</label>
            <textarea id="account-decision-note" className="text-input textarea-input" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
            <div className="modal-actions"><Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button><Button disabled={!note.trim() || saving} onClick={async () => {
              setSaving(true);
              try {
                await updateAccountStatus(target.id, !target.suspended, note, admin.id);
                refresh();
                setTarget(null);
                showToast(`Account ${target.suspended ? "reactivated" : "suspended"} and action logged.`);
              } catch (error) { showToast(error instanceof Error ? error.message : "Unable to update account."); }
              finally { setSaving(false); }
            }}>{saving ? "Saving…" : "Confirm"}</Button></div>
          </Modal>
        )}
      </main>
    </AdminGate>
  );
}
