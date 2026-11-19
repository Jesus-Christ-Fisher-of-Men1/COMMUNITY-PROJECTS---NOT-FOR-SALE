import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, formatError } from "@/lib/api";
import { STATUS_LABELS, URGENCY_LABELS, ROLE_LABELS } from "@/lib/labels";

const Box = ({ title, children }) => (
  <section className="space-y-3 rounded-lg border border-line bg-white/60 p-5">
    <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-slate-muted">{title}</h2>
    {children}
  </section>
);

export const CaseActions = ({ c, onChange }) => {
  const nav = useNavigate();
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState({});
  const [reason, setReason] = useState("");
  const [recuseReason, setRecuseReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ status: c.status, urgency: c.urgency, assigned_to: c.assigned_to || "", conflict_flag: c.conflict_flag, safeguarding_escalated: c.safeguarding_escalated, public_status_note: c.public_status_note || "" });
  }, [c]);
  useEffect(() => {
    api.get("/staff/assignees").then((r) => setStaff(r.data)).catch(() => {});
  }, []);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const save = async () => {
    setBusy(true);
    try { await api.patch(`/staff/cases/${c.case_id}`, { ...form, reason }); toast.success("Case updated and recorded in audit log"); setReason(""); onChange(); }
    catch (e) { toast.error(formatError(e)); } finally { setBusy(false); }
  };
  const recuse = async () => {
    try { await api.post(`/staff/cases/${c.case_id}/recuse`, { reason: recuseReason }); toast.success("Conflict declared. You no longer have access to this case."); nav("/staff"); }
    catch (e) { toast.error(formatError(e)); }
  };

  return (
    <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start" data-testid="case-actions-panel">
      <Box title="Triage">
        <label className="block text-sm">Status
          <select className="field-input mt-1 !py-2" value={form.status || ""} onChange={(e) => set("status")(e.target.value)} data-testid="case-status-select">
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm">Urgency
          <select className="field-input mt-1 !py-2" value={form.urgency || ""} onChange={(e) => set("urgency")(e.target.value)} data-testid="case-urgency-select">
            {Object.entries(URGENCY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm">Assigned to
          <select className="field-input mt-1 !py-2" value={form.assigned_to ?? ""} onChange={(e) => set("assigned_to")(e.target.value)} data-testid="case-assignee-select">
            <option value="">Unassigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {ROLE_LABELS[s.role]}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#a74e35]" checked={!!form.safeguarding_escalated} onChange={(e) => set("safeguarding_escalated")(e.target.checked)} data-testid="case-escalate-checkbox" /> Safeguarding escalation</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#a74e35]" checked={!!form.conflict_flag} onChange={(e) => set("conflict_flag")(e.target.checked)} data-testid="case-conflict-checkbox" /> Independent handling (subject connected to staff, clergy, a school or the organization)</label>
        <label className="block text-sm">Message shown on status page (non-identifying)
          <input className="field-input mt-1 !py-2" maxLength={300} value={form.public_status_note || ""} onChange={(e) => set("public_status_note")(e.target.value)} data-testid="case-public-note-input" />
        </label>
        <label className="block text-sm">Reason for change (required, audited)
          <textarea rows={2} className="field-input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} data-testid="case-reason-textarea" />
        </label>
        <Button onClick={save} disabled={busy || reason.trim().length < 3} className="w-full rounded-full" data-testid="case-save-button">{busy ? "Saving…" : "Save changes"}</Button>
      </Box>
      <Box title="Conflict of interest">
        <p className="text-sm text-slate-muted">If you know anyone involved, declare it. You will lose access to this case.</p>
        <input className="field-input !py-2 text-sm" placeholder="Reason" value={recuseReason} onChange={(e) => setRecuseReason(e.target.value)} data-testid="case-recuse-reason-input" />
        <Button variant="outline" onClick={recuse} disabled={recuseReason.trim().length < 3} className="w-full rounded-full" data-testid="case-recuse-button">Declare conflict & step aside</Button>
      </Box>
    </aside>
  );
};
