import { useEffect, useState } from "react";
import { ShieldCheck, ShieldX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, fmtDate, formatError } from "@/lib/api";

export default function AuditLog() {
  const [events, setEvents] = useState([]);
  const [q, setQ] = useState("");
  const [verify, setVerify] = useState(null);

  useEffect(() => {
    api.get("/staff/audit", { params: q ? { q } : {} }).then((r) => setEvents(r.data)).catch((e) => toast.error(formatError(e)));
  }, [q]);

  const runVerify = async () => {
    try { const { data } = await api.get("/staff/audit/verify"); setVerify(data); }
    catch (e) { toast.error(formatError(e)); }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Governance</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="audit-page-title">Audit log</h1>
        <p className="mt-2 text-sm text-slate-muted">Each event is chained to the previous one with a hash. Staff cannot edit or delete entries.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input aria-label="Filter audit" placeholder="Filter by case ID, action or actor" className="field-input !w-80 !py-2 text-sm" value={q} onChange={(e) => setQ(e.target.value)} data-testid="audit-filter-input" />
        <Button variant="outline" className="rounded-full" onClick={runVerify} data-testid="audit-verify-button">Verify chain integrity</Button>
        {verify && (
          <span className={`flex items-center gap-1.5 text-sm font-semibold ${verify.intact ? "text-sage" : "text-clay"}`} data-testid="audit-verify-result">
            {verify.intact ? <ShieldCheck className="h-4 w-4" /> : <ShieldX className="h-4 w-4" />}
            {verify.intact ? `Intact · ${verify.checked} events checked` : `Broken at event #${verify.broken_at_seq}`}
          </span>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-white/60">
        <table className="w-full min-w-[820px] text-left text-sm" data-testid="audit-table">
          <thead className="border-b border-line bg-paper-deep/70 text-xs uppercase tracking-wider text-slate-muted">
            <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Record</th><th className="px-4 py-3">Detail</th><th className="px-4 py-3">Hash</th></tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.seq} className="border-b border-line/70 align-top">
                <td className="px-4 py-2.5 font-mono text-xs">{e.seq}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-slate-muted">{fmtDate(e.timestamp)}</td>
                <td className="px-4 py-2.5">{e.actor}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{e.action}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{e.record_type}:{e.record_id.slice(0, 14)}</td>
                <td className="max-w-xs px-4 py-2.5 text-slate-muted">{e.detail}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-muted">{e.hash.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
