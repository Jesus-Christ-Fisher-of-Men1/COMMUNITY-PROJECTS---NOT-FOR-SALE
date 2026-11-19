import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { formatError } from "@/lib/api";
import { ORG_NAME } from "@/lib/labels";

export const homeFor = (role) => (role === "prayer_moderator" ? "/staff/prayer" : "/staff");

export default function StaffLogin() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { const u = await login(email, password); nav(homeFor(u.role), { replace: true }); }
    catch (err) { setError(formatError(err)); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen bg-ink lg:grid-cols-2">
      <div className="grain relative hidden lg:block">
        <img src="/images/lake-wide.jpg" alt="" className="h-full w-full object-cover opacity-60" />
        <div className="absolute bottom-10 left-10 right-10 text-paper">
          <p className="text-[12px] font-bold tracking-[0.16em]">{ORG_NAME}</p>
          <p className="mt-3 max-w-md font-serif text-3xl leading-snug">Staff access is restricted, monitored and recorded.</p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-paper px-6 py-16">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6" data-testid="staff-login-form">
          <div>
            <p className="eyebrow">Staff sign-in</p>
            <h1 className="mt-3 text-4xl font-semibold">Reviewer dashboard</h1>
            <p className="mt-2 text-sm text-slate-muted">Authorized staff only. Accounts are created by an administrator.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="lg-email" className="text-[15px] font-medium">Email</label>
            <input id="lg-email" type="email" autoComplete="username" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email-input" />
          </div>
          <div className="space-y-2">
            <label htmlFor="lg-pass" className="text-[15px] font-medium">Password</label>
            <input id="lg-pass" type="password" autoComplete="current-password" className="field-input" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password-input" />
          </div>
          {error && <p role="alert" className="rounded-md bg-clay-light px-4 py-3 text-sm text-clay-dark" data-testid="login-error">{error}</p>}
          <Button type="submit" disabled={busy || !email || !password} className="w-full rounded-full" size="lg" data-testid="login-submit-button">{busy ? "Signing in…" : "Sign in"}</Button>
          <a href="/" className="block text-center text-sm text-slate-muted underline" data-testid="login-back-public-link">Back to public site</a>
        </form>
      </div>
    </div>
  );
}
