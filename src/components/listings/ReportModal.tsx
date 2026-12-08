"use client";

import { useEffect, useState } from "react";
import { Button, Modal, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getUserReport, saveUserReport } from "@/lib/api";
import type { Report } from "@/types";
import { USER_REPORT_REASONS } from "@/lib/reporting";

export const REPORT_REASONS = [
  "Fraudulent or scam",
  "Wrong or outdated information",
  "Inappropriate content or photos",
  "Already taken",
  "Other",
] as const;
export const REVIEW_REPORT_REASONS = [
  "Harassment or abuse",
  "Not about this place",
  "Spam",
  "Inappropriate content",
] as const;

export function ReportModal({
  targetType,
  targetId,
  listingId,
  onClose,
  targetName,
}: {
  targetType: Report["targetType"];
  targetId: string;
  listingId?: string;
  onClose: () => void;
  targetName?: string;
}) {
  const { user, role } = useAppState();
  const showToast = useToast();
  const [existingReport, setExistingReport] = useState(false);
  const [checking, setChecking] = useState(true);
  const [reason, setReason] = useState<string>(
    targetType === "review" ? REVIEW_REPORT_REASONS[0] : targetType === "user" ? USER_REPORT_REASONS[0] : REPORT_REASONS[0],
  );
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getUserReport(targetType, targetId, user.id)
      .then((report) => {
        if (active) {
          setExistingReport(Boolean(report));
          setChecking(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to check previous reports.");
          setChecking(false);
        }
      });
    return () => { active = false; };
  }, [showToast, targetId, targetType, user.id]);

  return (
    <Modal title={targetType === "review" ? "Report this review" : targetType === "listing" ? "Report this listing" : targetType === "user" ? `Report ${targetName ?? "this user"}` : "Report this roommate listing"} onClose={onClose}>
      {checking ? <p>Checking your reports…</p> : existingReport ? (
        <div className="already-reported" role="status">
          You already reported this {targetType === "review" ? "review" : targetType === "user" ? "user" : targetType === "roommate" ? "roommate listing" : "listing"}. An administrator is reviewing it.
        </div>
      ) : role !== "student" ? (
        <p>Only students can submit reports in this demo.</p>
      ) : (
        <form className="report-form" onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          try {
            const saved = await saveUserReport(targetType, targetId, listingId, user.id, reason, details.trim());
            showToast(saved ? "Your report was submitted." : `You already reported this ${targetType === "review" ? "review" : "listing"}.`);
            onClose();
          } catch (error) {
            showToast(error instanceof Error ? error.message : "Unable to submit your report.");
          } finally {
            setSaving(false);
          }
        }}>
          <p>Choose the reason that best describes your concern.</p>
          <fieldset className="report-reasons">
            <legend>Reason</legend>
            {(targetType === "review" ? REVIEW_REPORT_REASONS : targetType === "user" ? USER_REPORT_REASONS : REPORT_REASONS).map((item) => (
              <label className="report-reason" key={item}>
                <input type="radio" name="report-reason" value={item} checked={reason === item} onChange={() => setReason(item)} />
                <span>{item}</span>
              </label>
            ))}
          </fieldset>
          <label className="field-label" htmlFor="report-details">Optional details</label>
          <textarea id="report-details" className="text-input textarea-input" rows={3} maxLength={500} value={details} onChange={(event) => setDetails(event.target.value)} />
          <p className="privacy-promise">Your identity is visible to administrators only, never to the poster.</p>
          <div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={saving}>{saving ? "Submitting…" : "Submit report"}</Button></div>
        </form>
      )}
    </Modal>
  );
}
