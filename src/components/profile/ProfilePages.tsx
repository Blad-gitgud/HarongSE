"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Modal, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { deleteDemoUserData, updateDemoProfile } from "@/lib/api";
import type { User } from "@/types";

export function ProfilePage() {
  const router = useRouter();
  const { user, role, setRole } = useAppState();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const showToast = useToast();

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteDemoUserData(user.id);
      setRole("student");
      router.push("/login");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to delete demo data.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="content-container profile-page">
      <div className="page-heading-row"><div><p className="eyebrow">Demo profile</p><h1>Your profile</h1></div></div>
      <Card className="profile-card">
        <div className="profile-identity">
          <span className="profile-avatar" aria-hidden="true">{user.name.slice(0, 1).toLocaleUpperCase()}</span>
          <div><h2>{user.name}</h2><p>{user.email}</p><span className="profile-confirmation">{user.confirmed === false ? "Not confirmed (demo)" : "Confirmed (demo)"}</span></div>
        </div>
        <div className="profile-actions">
          <Link className="button button-outline" href="/profile/edit">Edit profile</Link>
          {role === "student" && <Link className="button button-outline" href="/roommates">My roommate listing and preferences</Link>}
          <Link className="button button-outline" href="/privacy">Privacy notice</Link>
          <Button variant="outline" onClick={() => setDeleteOpen(true)}>Delete my account and data</Button>
          <Button variant="ghost" onClick={() => { setRole("student"); router.push("/login"); }}>Log out</Button>
        </div>
      </Card>
      {deleteOpen && (
        <Modal title="Delete my account and data" onClose={() => setDeleteOpen(false)}>
          <p>This removes the following data for this demo account from this browser:</p>
          <ul className="delete-data-list">
            <li>Profile</li><li>Listings</li><li>Roommate listing and preferences</li><li>Messages</li>
          </ul>
          <p>Reports and moderation records involving your account may be kept for safety.</p>
          <div className="modal-actions">
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button disabled={deleting} onClick={deleteAccount}>{deleting ? "Deleting…" : "Delete my data"}</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export function EditProfilePage() {
  const { user } = useAppState();
  return <EditProfileForm key={user.id} user={user} />;
}

function EditProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const showToast = useToast();
  const [name, setName] = useState(user.name);
  const [contact, setContact] = useState(user.contact ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter your name.");
      return;
    }
    setSaving(true);
    try {
      await updateDemoProfile(user.id, { name, contact });
      showToast("Demo profile updated.");
      router.push("/profile");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="content-container profile-page">
      <Link href="/profile" className="back-link">← Your profile</Link>
      <Card className="auth-card">
        <p className="eyebrow">Profile settings</p><h1>Edit profile</h1>
        <form className="auth-form" onSubmit={save}>
          <Input id="profile-name" label="Name" autoComplete="name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} />
          <Input id="profile-email" label="Email" type="email" value={user.email} disabled />
          <Input id="profile-contact" label="Contact detail" autoComplete="tel" value={contact} onChange={(event) => setContact(event.target.value)} />
          {error && <p className="field-error" role="alert">{error}</p>}
          <div className="form-actions"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button></div>
        </form>
      </Card>
    </main>
  );
}

export function PrivacyPage() {
  return (
    <main className="content-container privacy-page">
      <p className="eyebrow">HARONG demo</p>
      <h1>Privacy Notice</h1>
      <p className="page-intro">This local prototype uses fictional sample data and is not a production housing service.</p>
      <div className="privacy-sections">
        <Card><h2>What we collect</h2><p>For this demo, profile details, listing information, roommate preferences, messages, reports, and moderation actions may be stored in this browser&apos;s localStorage. Registration passwords are not stored. Do not enter sensitive personal information.</p></Card>
        <Card><h2>Why</h2><p>Local data powers the classroom scenarios: finding housing, viewing potential roommate matches, messaging about a listing, and demonstrating moderation.</p></Card>
        <Card><h2>Who can see it</h2><p>There is no backend or network account service. Data stays in this browser. In the demo interface, admins can view reports and moderation examples; reporters are labeled as visible to administrators only.</p></Card>
        <Card><h2>How long</h2><p>Data remains in this browser until you use Reset demo data, delete a demo account, or clear browser storage. Reset restores the fictional sample dataset.</p></Card>
        <Card><h2>Your rights</h2><p>This prototype is not a substitute for a real privacy process. In an actual service, you would have channels to request access, correction, or deletion. The design is informed by the Data Privacy Act of 2012 (Republic Act No. 10173).</p></Card>
      </div>
    </main>
  );
}
