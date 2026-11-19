import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtDate, formatError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIES, STATUS_LABELS, URGENCY_LABELS, labelOf } from "@/lib/labels";
import { UrgencyBadge, StatusBadge, FlagChips } from "@/components/staff/Badges";

const Stat = ({ label, value, id }) => (
  <div className="border-t-2 border-ink pt-3">
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">{label}</p>
    <p className="mt-1 font-serif text-4xl" data-testid={`stat-${id}`}>{value ?? "—"}</p>
  </div>
);

const Select = ({ value, onChange, options, label, testid }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field-input !w-auto !py-2 text-sm" data-testid={testid}>
    <option value="">{label}: all</option>
    {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);

export default function CasesPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [cases, setCases] = useState([]);
  const [filters, setFilters] = useState({ intake_type: "", status: "", urgency: "", q: "", mine: false });
  const [error, setError] = useState("");
  const canConfess = ["admin", "safeguarding_lead"].includes(user.role);

  useEffect(() => {
    api.get("/staff/stats").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get("/staff/cases", { params }).then((r) => { setCases(r.data); setError(""); }).catch((e) => setError(formatError(e)));
  }, [filters]);

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow">Triage</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="cases-page-title">Case queue</h1>
        <p className="mt-2 text-sm text-slate-muted">Sorted by urgency. Flags are prompts for review, never conclusions.</p>
      </div>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        <Stat label="Open" value={stats.open_cases} id="open" />
        <Stat label="Urgent" value={stats.urgent} id="urgent" />
        <Stat label="Unassigned" value={stats.unassigned} id="unassigned" />
        <Stat label="Escalated" value={stats.escalated} id="escalated" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input aria-label="Search case ID" placeholder="Search case ID" className="field-input !w-48 !py-2 font-mono text-sm" value={filters.q} onChange={(e) => set("q")(e.target.value)} data-testid="cases-search-input" />
        {canConfess && <Select label="Type" value={filters.intake_type} onChange={set("intake_type")} options={{ report: "Reports", confession: "Confessions" }} testid="cases-type-filter" />}
        <Select label="Status" value={filters.status} onChange={set("status")} options={STATUS_LABELS} testid="cases-status-filter" />
        <Select label="Urgency" value={filters.urgency} onChange={set("urgency")} options={URGENCY_LABELS} testid="cases-urgency-filter" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#a74e35]" checked={filters.mine} onChange={(e) => set("mine")(e.target.checked)} data-testid="cases-mine-filter" /> Assigned to me</label>
      </div>
      {error && <p className="text-clay" data-testid="cases-error">{error}</p>}
      <div className="overflow-x-auto rounded-lg border border-line bg-white/60">
        <table className="w-full min-w-[860px] text-left text-sm" data-testid="cases-table">
          <thead className="border-b border-line bg-paper-deep/70 text-xs uppercase tracking-wider text-slate-muted">
            <tr><th className="px-4 py-3">Case</th><th className="px-4 py-3">Type / category</th><th className="px-4 py-3">Urgency</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Flags</th><th className="px-4 py-3">Assigned</th><th className="px-4 py-3">Received</th></tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.case_id} className="border-b border-line/70 transition-colors hover:bg-paper-deep/50">
                <td className="px-4 py-3 font-mono"><Link to={`/staff/cases/${c.case_id}`} className="font-semibold text-clay underline-offset-2 hover:underline" data-testid={`case-row-link-${c.case_id}`}>{c.case_id}</Link></td>
                <td className="px-4 py-3"><span className="capitalize">{c.intake_type}</span><span className="block text-xs text-slate-muted">{c.intake_type === "confession" ? "Own conduct" : labelOf(CATEGORIES, c.category)}</span></td>
                <td className="px-4 py-3"><UrgencyBadge value={c.urgency} /></td>
                <td className="px-4 py-3"><StatusBadge value={c.status} /></td>
                <td className="px-4 py-3"><FlagChips flags={c.flags} conflict={c.conflict_flag} escalated={c.safeguarding_escalated} /></td>
                <td className="px-4 py-3">{c.assigned_name || <span className="text-slate-muted">Unassigned</span>}</td>
                <td className="px-4 py-3 text-slate-muted">{fmtDate(c.created_at)}</td>
              </tr>
            ))}
            {!cases.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-muted" data-testid="cases-empty">No cases match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
