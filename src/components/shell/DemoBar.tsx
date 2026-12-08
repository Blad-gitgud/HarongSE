"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { useToast } from "@/components/ui";
import type { User, UserRole } from "@/types";
import { getDemoAccounts } from "@/lib/api";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function DemoBar() {
  const { role, user, setRole, setUser, resetDemo } = useAppState();
  const showToast = useToast();
  const [accounts, setAccounts] = useState<User[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setAccounts(getDemoAccounts(role)), 0);
    return () => window.clearTimeout(timeout);
  }, [role, user.id]);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const clearInstallPrompt = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", clearInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", clearInstallPrompt);
    };
  }, []);
  const roleAccounts = accounts.filter((account) => account.role === role);
  const selectedAccount = roleAccounts.find((account) => account.id === user.id);
  const visibleAccounts = selectedAccount
    ? roleAccounts.map((account) => account.id === user.id ? user : account)
    : [user, ...roleAccounts];

  return (
    <div className="demo-bar">
      <div className="demo-bar-inner">
        <p><span className="demo-dot" /> Demo mode <span className="demo-note">· Sample data only</span></p>
        <div className="demo-actions">
          <label htmlFor="demo-role">View as</label>
          <select
            id="demo-role"
            className="role-select"
            value={role}
            onChange={(event) => {
              const nextRole = event.target.value as UserRole;
              setRole(nextRole);
              showToast(`Viewing as ${nextRole === "admin" ? "Admin" : nextRole}.`);
            }}
          >
            <option value="student">Student</option>
            <option value="owner">Owner</option>
            <option value="admin">Admin</option>
          </select>
          <label htmlFor="demo-account">Account</label>
          <select
            id="demo-account"
            className="role-select"
            aria-label={`${role === "student" ? "Student" : role === "owner" ? "Owner" : "Admin"} demo account`}
            value={user.id}
            onChange={(event) => setUser(event.target.value)}
          >
            {visibleAccounts.map((account) => (
              <option value={account.id} key={account.id}>
                {account.name}{account.suspended ? " (suspended)" : ""}
              </option>
            ))}
          </select>
          <Link className="demo-outbox-link" href="/demo/outbox">Email outbox</Link>
          {installPrompt && (
            <button className="install-app-button" type="button" onClick={async () => {
              try {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              } catch (error) {
                showToast(error instanceof Error ? error.message : "Unable to open the install prompt.");
              }
            }}>Install app</button>
          )}
          <button className="reset-button" type="button" onClick={resetDemo}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </div>
    </div>
  );
}
