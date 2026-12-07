"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Button, Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { getPreferenceProfile, savePreferenceProfile } from "@/lib/api";
import { HABIT_OPTIONS } from "@/lib/matching";
import type { HabitScore, PreferenceProfile } from "@/types";

export function RoommatePreferences() {
  const router = useRouter();
  const showToast = useToast();
  const { role, user } = useAppState();
  const [profile, setProfile] = useState<PreferenceProfile | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getPreferenceProfile(user.id).then((result) => {
      if (active) setProfile(result);
    }).catch((error: unknown) => {
      if (active) showToast(error instanceof Error ? error.message : "Unable to load preferences.");
    });
    return () => { active = false; };
  }, [user.id, showToast]);

  if (role !== "student") {
    return (
      <main className="content-container roommate-page">
        <EmptyState title="Roommate preferences are for students." description="Switch to Student in the demo bar." />
      </main>
    );
  }
  if (!profile) {
    return <main className="content-container roommate-page"><Skeleton className="preferences-skeleton card" /></main>;
  }

  const changeValue = (key: keyof Omit<PreferenceProfile, "userId">, value: string) => {
    setProfile({ ...profile, [key]: Number(value) as HabitScore });
  };

  return (
    <main className="content-container roommate-page preferences-page">
      <Link href="/roommates" className="back-link"><ArrowLeft size={16} /> Roommates</Link>
      <div className="page-heading-row">
        <div><p className="eyebrow">My preferences</p><h1>How do you like to live?</h1></div>
      </div>
      <Card className="preferences-card">
        <p className="preferences-intro">Choose the habits that feel most like you. These settings are saved only in this demo.</p>
        <div className="habit-selector-list">
          {HABIT_OPTIONS.map(({ key, title, low, high }) => (
            <fieldset className="habit-selector" key={key}>
              <legend>{title}</legend>
              <div className="habit-range-row">
                <span>{low}</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={profile[key]}
                  aria-label={`${title}: ${low} to ${high}`}
                  onChange={(event) => changeValue(key, event.target.value)}
                />
                <span>{high}</span>
              </div>
              <output className="habit-score">{profile[key]} / 5</output>
            </fieldset>
          ))}
        </div>
        <p className="privacy-promise">
          We match on living habits only. We never use religion, ethnicity or sexual orientation.
        </p>
        <Button
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await savePreferenceProfile(profile);
              showToast("Preferences saved.");
              router.push("/roommates/matches");
            } catch (error) {
              showToast(error instanceof Error ? error.message : "Unable to save preferences.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <Save size={16} /> {saving ? "Saving…" : "Save and view matches"}
        </Button>
      </Card>
    </main>
  );
}
