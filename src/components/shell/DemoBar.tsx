"use client";

import { RotateCcw } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { useToast } from "@/components/ui";
import type { UserRole } from "@/types";

export function DemoBar() {
  const { role, setRole, resetDemo } = useAppState();
  const showToast = useToast();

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
          <button className="reset-button" type="button" onClick={resetDemo}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </div>
    </div>
  );
}
