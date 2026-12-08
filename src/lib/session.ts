export const DEFAULT_SESSION_TIMEOUT_SECONDS = 30 * 60;

const configuredTimeout = Number(process.env.NEXT_PUBLIC_DEMO_TIMEOUT_SECONDS);
export const DEMO_TIMEOUT_SECONDS = Number.isFinite(configuredTimeout) && configuredTimeout > 0
  ? configuredTimeout
  : DEFAULT_SESSION_TIMEOUT_SECONDS;
export const SESSION_TIMEOUT_SECONDS = DEMO_TIMEOUT_SECONDS;

export type SessionPhase = "active" | "warning" | "expired";

export interface SessionTimeoutStatus {
  phase: SessionPhase;
  remainingMs: number;
}

export function getSessionTimeoutStatus(
  lastActivity: number,
  now: number,
  timeoutSeconds: number = DEFAULT_SESSION_TIMEOUT_SECONDS,
): SessionTimeoutStatus {
  const timeoutMs = Math.max(0, timeoutSeconds * 1000);
  const warningMs = Math.min(60_000, timeoutMs);
  const remainingMs = Math.max(0, timeoutMs - Math.max(0, now - lastActivity));
  const phase: SessionPhase = remainingMs === 0
    ? "expired"
    : remainingMs <= warningMs
      ? "warning"
      : "active";
  return { phase, remainingMs };
}
