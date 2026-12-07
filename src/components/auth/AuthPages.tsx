"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Checkbox, Input, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import {
  activateDemoAccount,
  createDemoAccount,
  getDemoUserByEmail,
} from "@/lib/api";
import { NCF_EMAIL_DOMAIN } from "@/lib/constants";

export function LoginPage() {
  const router = useRouter();
  const { setRole, setUser } = useAppState();
  const showToast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const loginAs = (role: "student" | "owner") => {
    setRole(role);
    router.push(role === "owner" ? "/dashboard" : "/listings");
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const user = getDemoUserByEmail(email);
    if (!user || !password) {
      setError("Enter a demo account email and password.");
      return;
    }
    if (user.confirmed === false) {
      setError("Confirm this demo account first using the link on the check-inbox page.");
      return;
    }
    try {
      setRole(user.role);
      setUser(user.id);
      router.push(user.role === "owner" ? "/dashboard" : user.role === "admin" ? "/admin/queue" : "/listings");
    } catch (loginError) {
      showToast(loginError instanceof Error ? loginError.message : "Unable to open the demo account.");
    }
  };

  return (
    <main className="content-container auth-page">
      <Card className="auth-card">
        <p className="eyebrow">Demo access only</p>
        <h1>Log in to HARONG</h1>
        <p className="page-intro">No real account or password is used. Sample data stays in this browser.</p>
        <form className="auth-form" onSubmit={submit}>
          <Input id="login-email" label="Email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} />
          <Input id="login-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
          {error && <p className="field-error" role="alert">{error}</p>}
          <Button type="submit">Log in</Button>
        </form>
        <div className="auth-divider"><span>or use a sample account</span></div>
        <div className="auth-demo-actions">
          <Button variant="outline" onClick={() => loginAs("student")}>Log in as Student</Button>
          <Button variant="outline" onClick={() => loginAs("owner")}>Log in as Owner</Button>
        </div>
        <div className="auth-links">
          <Link href="/forgot-password">Forgot password?</Link>
          <Link href="/register">Create a demo account</Link>
        </div>
      </Card>
    </main>
  );
}

export function RegisterPage() {
  const router = useRouter();
  const showToast = useToast();
  const { setRole, setUser } = useAppState();
  const [role, setAccountRole] = useState<"student" | "owner">("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLocaleLowerCase();
    if (!name.trim()) return setError("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return setError("Enter a valid email address.");
    if (role === "student" && !normalizedEmail.endsWith(NCF_EMAIL_DOMAIN)) {
      return setError("Students need an NCF school email address.");
    }
    if (password.length < 8) return setError("Use at least 8 characters for the demo password.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!consent) return setError("Review and accept the privacy notice to continue.");

    setSaving(true);
    try {
      const user = await createDemoAccount(name, normalizedEmail, role);
      setRole(user.role);
      setUser(user.id);
      router.push(`/check-inbox?email=${encodeURIComponent(user.email)}`);
    } catch (registrationError) {
      setError(registrationError instanceof Error ? registrationError.message : "Unable to create the demo account.");
      showToast("Demo account was not created.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="content-container auth-page">
      <Card className="auth-card">
        <p className="eyebrow">Simulated registration</p>
        <h1>Create a demo account</h1>
        <p className="page-intro">This form creates a local sample profile only. Passwords are never saved.</p>
        <form className="auth-form" onSubmit={submit}>
          <fieldset className="auth-role-options">
            <legend>Account type</legend>
            {(["student", "owner"] as const).map((item) => (
              <label className={`radio-chip ${role === item ? "selected" : ""}`} key={item}>
                <input type="radio" name="account-role" checked={role === item} onChange={() => { setAccountRole(item); setError(""); }} />
                <span>{item === "student" ? "Student" : "Owner"}</span>
              </label>
            ))}
          </fieldset>
          <Input id="register-name" label="Name" autoComplete="name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} />
          <Input id="register-email" label="Email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} />
          {role === "student" && <small className="muted-copy">Use your NCF address ending in {NCF_EMAIL_DOMAIN}</small>}
          <Input id="register-password" label="Password (demo only)" type="password" autoComplete="new-password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
          <Input id="register-confirm-password" label="Confirm password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setError(""); }} />
          <Checkbox id="register-consent" label="I have read and agree to the Privacy Notice." checked={consent} onChange={() => { setConsent(!consent); setError(""); }} />
          {error && <p className="field-error" role="alert">{error}</p>}
          <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create demo account"}</Button>
        </form>
        <p className="privacy-promise"><Link href="/privacy">Read the Privacy Notice</Link></p>
        <div className="auth-links"><Link href="/login">Back to login</Link></div>
      </Card>
    </main>
  );
}

export function CheckInboxPage({ email }: { email: string }) {
  return (
    <main className="content-container auth-page">
      <Card className="auth-card auth-message-card">
        <p className="eyebrow">Demo confirmation</p>
        <h1>Check your inbox</h1>
        <p>A confirmation link was prepared for <strong>{email || "your demo account"}</strong>. No email was sent.</p>
        <Link className="button button-primary" href={`/confirmed?email=${encodeURIComponent(email)}`}>Open confirmation link (demo)</Link>
        <p className="muted-copy">This is a local-only simulation for the class demo.</p>
      </Card>
    </main>
  );
}

export function ConfirmAccountPage({ email }: { email: string }) {
  const { setRole, setUser } = useAppState();
  const [status, setStatus] = useState<"loading" | "active" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    activateDemoAccount(email)
      .then((user) => {
        if (!active) return;
        setRole(user.role);
        setUser(user.id);
        setStatus("active");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(error instanceof Error ? error.message : "Unable to confirm this demo account.");
        setStatus("error");
      });
    return () => { active = false; };
  }, [email, setRole, setUser]);

  return (
    <main className="content-container auth-page">
      <Card className="auth-card auth-message-card">
        <p className="eyebrow">Demo confirmation</p>
        {status === "loading" ? <h1>Activating demo account…</h1> : status === "active" ? <h1>Your account is active</h1> : <h1>Unable to confirm</h1>}
        {status === "error" && <p role="alert">{message}</p>}
        <Link className="button button-outline" href="/login">Continue to login</Link>
      </Card>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <main className="content-container auth-page">
      <Card className="auth-card">
        <p className="eyebrow">Password reset simulation</p>
        <h1>{sent ? "Reset link sent" : "Forgot your password?"}</h1>
        {sent ? (
          <p>Demo only: no email is sent. If this were a real service, a reset link would go to {email}.</p>
        ) : (
          <form className="auth-form" onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
            <Input id="reset-email" label="Email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <p className="muted-copy">Demo only: no email is sent.</p>
            <Button type="submit">Send reset link</Button>
          </form>
        )}
        <div className="auth-links"><Link href="/login">Back to login</Link></div>
      </Card>
    </main>
  );
}

