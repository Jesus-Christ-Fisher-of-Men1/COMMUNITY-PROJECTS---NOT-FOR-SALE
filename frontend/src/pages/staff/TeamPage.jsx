import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, fmtDate, formatError } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/labels";
import { useAuth } from "@/context/AuthContext";

const EMPTY = { name: "", email: "", role: "reviewer", password: "" };

const NewUser = ({ onDone }) => {
  const [f, setF] = useState(EMPTY);
  const create = async (e) => {
    e.preventDefault();
    try { await api.post("/staff/users", f); toast.success("Staff account created"); setF(EMPTY); onDone(); }
    catch (err) { toast.error(formatError(err)); }
  };
  return (
    <form onSubmit={create} className="grid gap-3 rounded-lg border border-line bg-white/60 p-5 md:grid-cols-5" data-testid="team-create-form">
      <input className="field-input !py-2 text-sm" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="team-name-input" />
      <input className="field-input !py-2 text-sm" placeholder="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="team-email-input" />
      <select className="field-input !py-2 text-sm" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} data-testid="team-role-select">
        {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <input className="field-input !py-2 text-sm" placeholder="Temporary password (10+ chars)" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="team-password-input" />
      <Button type="submit" className="rounded-full" disabled={!f.name || !f.email || f.password.length < 10} data-testid="team-create-button">Create account</Button>
    </form>
  );
};

export default function TeamPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const load = useCallback(() => {
    api.get("/staff/users").then((r) => setUsers(r.data)).catch((e) => toast.error(formatError(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const update = async (id, body, msg) => {
    try { await api.patch(`/staff/users/${id}`, body); toast.success(msg); load(); }
    catch (e) { toast.error(formatError(e)); }
  };
  const resetPw = (u) => {
    const pw = window.prompt(`New temporary password for ${u.email} (10+ characters):`);
    if (pw) update(u.id, { password: pw }, "Password reset");
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Least privilege</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="team-page-title">Team & roles</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-muted">Reviewers see reports only. Safeguarding leads also see confessions and independent-handling cases. Prayer moderators see only prayer requests. Review permissions regularly.</p>
      </div>
      <NewUser onDone={load} />
      <div className="overflow-x-auto rounded-lg border border-line bg-white/60">
        <table className="w-full min-w-[760px] text-left text-sm" data-testid="team-table">
          <thead className="border-b border-line bg-paper-deep/70 text-xs uppercase tracking-wider text-slate-muted">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th><th className="px-4 py-3">Actions</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line/70" data-testid={`team-row-${u.email}`}>
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <select className="field-input !w-auto !py-1.5 text-sm" value={u.role} disabled={u.id === user.id} onChange={(e) => update(u.id, { role: e.target.value }, "Role updated")} data-testid={`team-role-${u.email}`}>
                    {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">{u.active ? "Active" : <span className="text-clay">Deactivated</span>}</td>
                <td className="px-4 py-3 text-slate-muted">{fmtDate(u.created_at)}</td>
                <td className="px-4 py-3">
                  {u.id !== user.id && (
                    <div className="flex gap-3 text-sm">
                      <button className="underline" onClick={() => update(u.id, { active: !u.active }, u.active ? "Deactivated" : "Reactivated")} data-testid={`team-toggle-active-${u.email}`}>{u.active ? "Deactivate" : "Reactivate"}</button>
                      <button className="underline" onClick={() => resetPw(u)} data-testid={`team-reset-password-${u.email}`}>Reset password</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
