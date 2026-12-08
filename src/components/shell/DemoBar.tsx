"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, RotateCcw, X } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Button, Modal, useToast } from "@/components/ui";
import type { User, UserRole } from "@/types";
import { getDemoAccounts } from "@/lib/api";
import { DEMO_STORAGE_KEYS, loadFromStorage, notifyDemoStateChanged, saveToStorage } from "@/lib/storage";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface DemoScenario {
  id: string;
  title: string;
  role: UserRole;
  userId: string;
  href: string;
  steps: string[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "find-a-place",
    title: "Find a place",
    role: "student",
    userId: "charlie",
    href: "/listings",
    steps: ["Browse and filter sample listings", "Save a place or add it to compare", "Review listing details and safety notes"],
  },
  {
    id: "find-a-roommate",
    title: "Find a roommate",
    role: "student",
    userId: "charlie",
    href: "/roommates/matches",
    steps: ["Open your roommate matches", "Compare living habits", "Open a roommate profile"],
  },
  {
    id: "owner-listing",
    title: "Owner manages a listing",
    role: "owner",
    userId: "tim",
    href: "/dashboard",
    steps: ["Review your current listings", "Create or edit a sample listing", "Switch to Student to browse it"],
  },
  {
    id: "moderation",
    title: "Moderation and reports",
    role: "admin",
    userId: "ava",
    href: "/admin/queue",
    steps: ["Submit a listing or user report as Student", "Review the report as Admin", "Dismiss, hide, or suspend and inspect the log"],
  },
];

function readProgress(): Record<string, string[]> {
  const value = loadFromStorage<unknown>(DEMO_STORAGE_KEYS.presenterProgress, {});
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(
    (item): item is [string, string[]] =>
      Array.isArray(item[1]) && item[1].every((step) => typeof step === "string"),
  ));
}

export function DemoBar() {
  const router = useRouter();
  const { role, user, setRole, setUser, resetDemo } = useAppState();
  const showToast = useToast();
  const [accounts, setAccounts] = useState<User[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [progress, setProgress] = useState<Record<string, string[]>>(readProgress);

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

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping = target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName));
      if (event.shiftKey && event.key.toLowerCase() === "r" && !isTyping) {
        event.preventDefault();
        setResetConfirmOpen(true);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const goToScenario = (scenario: DemoScenario) => {
    try {
      setRole(scenario.role);
      setUser(scenario.userId);
      router.push(scenario.href);
      setGuideOpen(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to open this demo scenario.");
    }
  };

  const toggleProgress = (scenarioId: string, step: string, checked: boolean) => {
    const currentSteps = progress[scenarioId] ?? [];
    const nextSteps = checked
      ? [...new Set([...currentSteps, step])]
      : currentSteps.filter((item) => item !== step);
    const next = { ...progress, [scenarioId]: nextSteps };
    if (!saveToStorage(DEMO_STORAGE_KEYS.presenterProgress, next)) {
      showToast("Could not save your demo guide progress.");
      return;
    }
    setProgress(next);
    notifyDemoStateChanged();
  };
  const roleAccounts = accounts.filter((account) => account.role === role);
  const selectedAccount = roleAccounts.find((account) => account.id === user.id);
  const visibleAccounts = selectedAccount
    ? roleAccounts.map((account) => account.id === user.id ? user : account)
    : [user, ...roleAccounts];

  return (
    <>
    <aside className="demo-bar" aria-label="Demo controls">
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
          <button className="demo-guide-toggle" type="button" aria-expanded={guideOpen} aria-controls="demo-guide-panel" onClick={() => setGuideOpen((open) => !open)}>
            <BookOpen size={14} aria-hidden="true" /> Demo guide
          </button>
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
          <button className="reset-button" type="button" onClick={() => setResetConfirmOpen(true)}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </div>
      {guideOpen && (
        <aside className="demo-guide-panel" id="demo-guide-panel" aria-label="Demo guide">
          <div className="demo-guide-heading">
            <div><p className="eyebrow">Presenter mode</p><h2>Demo guide</h2></div>
            <button type="button" className="icon-button" aria-label="Close demo guide" onClick={() => setGuideOpen(false)}><X size={18} /></button>
          </div>
          <p className="muted-copy">Check off completed steps. Your progress stays in this browser.</p>
          <div className="demo-scenarios">
            {DEMO_SCENARIOS.map((scenario) => {
              const checkedSteps = progress[scenario.id] ?? [];
              return (
                <section className="demo-scenario" key={scenario.id}>
                  <div className="demo-scenario-heading">
                    <h3>{scenario.title}</h3>
                    <Button variant="outline" onClick={() => goToScenario(scenario)}>Go</Button>
                  </div>
                  <ul>
                    {scenario.steps.map((step) => (
                      <li key={step}>
                        <label>
                          <input type="checkbox" checked={checkedSteps.includes(step)} onChange={(event) => toggleProgress(scenario.id, step, event.target.checked)} />
                          <span>{step}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </aside>
      )}
    </aside>
    {resetConfirmOpen && (
      <Modal title="Reset demo data?" onClose={() => setResetConfirmOpen(false)}>
        <p>This clears saved demo changes and restores the sample data in this browser.</p>
        <div className="modal-actions">
          <Button variant="outline" onClick={() => setResetConfirmOpen(false)}>Cancel</Button>
          <Button onClick={() => {
            resetDemo();
            setProgress({});
            setResetConfirmOpen(false);
          }}>Reset demo data</Button>
        </div>
      </Modal>
    )}
    </>
  );
}
