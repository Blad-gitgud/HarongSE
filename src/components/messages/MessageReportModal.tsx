"use client";

import { useState } from "react";
import { Button, Modal, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { reportMessage } from "@/lib/api";
import type { Message } from "@/types";

const REASONS = [
  "Scam or payment outside the platform",
  "Harassment or abuse",
  "Inappropriate content",
  "Spam",
];

export function MessageReportModal({ message, onClose }: { message: Message; onClose: () => void }) {
  const { user } = useAppState();
  const showToast = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <Modal title="Report message" onClose={onClose}>
      <blockquote className="reported-message-quote">“{message.text}”</blockquote>
      <form className="report-form" onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          const created = await reportMessage(message.id, user.id, reason, details);
          showToast(created ? "Message report submitted." : "You already reported this message.");
          onClose();
        } catch (error) {
          showToast(error instanceof Error ? error.message : "Unable to report this message.");
        } finally {
          setSaving(false);
        }
      }}>
        <fieldset className="report-reasons">
          <legend>Reason</legend>
          {REASONS.map((item) => <label className="report-reason" key={item}><input type="radio" name="message-report-reason" checked={reason === item} onChange={() => setReason(item)} /><span>{item}</span></label>)}
        </fieldset>
        <label className="field-label" htmlFor="message-report-details">Optional details</label>
        <textarea id="message-report-details" className="text-input textarea-input" rows={3} value={details} maxLength={500} onChange={(event) => setDetails(event.target.value)} />
        <p className="privacy-promise">Your report is visible to administrators only.</p>
        <div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={saving}>{saving ? "Submitting…" : "Submit report"}</Button></div>
      </form>
    </Modal>
  );
}
