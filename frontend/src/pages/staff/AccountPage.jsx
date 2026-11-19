import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, formatError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS } from "@/lib/labels";

export default function AccountPage() {
  const { user } = useAuth();
  const [f, setF] = useState({ current_password: "", new_password: "" });
  const save = async (e) => {
    e.preventDefault();
    try { await api.post("/auth/change-password", f); toast.success("Password changed"); setF({ current_password: "", new_password: "" }); }
    catch (err) { toast.error(formatError(err)); }
  };
  return (
    <div className="max-w-md space-y-8">
      <div>
        <p className="eyebrow">My account</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="account-page-title">{user.name}</h1>
        <p className="mt-2 text-sm text-slate-muted">{user.email} · {ROLE_LABELS[user.role]}</p>
      </div>
      <form onSubmit={save} className="space-y-4" data-testid="account-password-form">
        <h2 className="font-sans text-base font-semibold">Change password</h2>
        <input type="password" aria-label="Current password" placeholder="Current password" className="field-input" value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} data-testid="account-current-password-input" />
        <input type="password" aria-label="New password" placeholder="New password (10+ characters)" className="field-input" value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} data-testid="account-new-password-input" />
        <Button type="submit" className="rounded-full" disabled={!f.current_password || f.new_password.length < 10} data-testid="account-password-submit">Update password</Button>
      </form>
    </div>
  );
}
