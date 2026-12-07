"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate } from "@/components/admin/AdminGate";
import { useAppState } from "@/components/ui/AppState";
import { Button, Card, EmptyState, Modal, Skeleton, useToast } from "@/components/ui";
import { getModerationState, restoreListing } from "@/lib/api";
import type { Listing } from "@/types";

export default function HiddenListingsPage() {
  const { user } = useAppState();
  const showToast = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<Listing | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = () => setListings(getModerationState().listings.filter((listing) => listing.hidden));
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        refresh();
        setLoading(false);
      }
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load hidden listings.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [showToast, user.id]);

  return (
    <AdminGate>
      <main className="content-container admin-page">
        <Link href="/admin/queue" className="back-link">← Review queue</Link>
        <div className="admin-page-heading"><div><p className="eyebrow">Visibility</p><h1>Hidden listings</h1></div></div>
        {loading ? <Skeleton className="admin-table-skeleton card" /> : listings.length ? (
          <div className="hidden-listing-list">
            {listings.map((listing) => (
              <Card className="hidden-listing-card" key={listing.id}>
                <div><h2>{listing.name}</h2><p>{listing.street} · Hidden {listing.hiddenReason ? `because: ${listing.hiddenReason}` : "by an administrator"}</p><small>Hidden {listing.hiddenAt ? new Date(listing.hiddenAt).toLocaleString() : "date not recorded"}</small></div>
                <Button variant="outline" onClick={() => { setTarget(listing); setNote(""); }}>Restore</Button>
              </Card>
            ))}
          </div>
        ) : <EmptyState title="No hidden listings" description="Listings hidden by an administrator will appear here." />}
        {target && (
          <Modal title={`Restore ${target.name}?`} onClose={() => setTarget(null)}>
            <p>This listing will be visible in student search again.</p>
            <label className="field-label" htmlFor="restore-note">Required moderation note</label>
            <textarea id="restore-note" className="text-input textarea-input" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
            <div className="modal-actions"><Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button><Button disabled={!note.trim() || saving} onClick={async () => {
              setSaving(true);
              try {
                await restoreListing(target.id, note, user.id);
                refresh();
                setTarget(null);
                showToast("Listing restored and added to the moderation log.");
              } catch (error) { showToast(error instanceof Error ? error.message : "Unable to restore listing."); }
              finally { setSaving(false); }
            }}>{saving ? "Restoring…" : "Restore listing"}</Button></div>
          </Modal>
        )}
      </main>
    </AdminGate>
  );
}
