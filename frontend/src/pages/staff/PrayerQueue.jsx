import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, fmtDate, formatError } from "@/lib/api";

const PrayerItem = ({ p, onDone }) => {
  const [shareable, setShareable] = useState(p.shareable_text || "");
  const [note, setNote] = useState(p.moderator_note || "");
  const act = async (status) => {
    try { await api.patch(`/staff/prayer/${p.id}`, { status, shareable_text: status === "approved" ? shareable : "", moderator_note: note }); toast.success(`Marked ${status}`); onDone(); }
    catch (e) { toast.error(formatError(e)); }
  };
  return (
    <li className="space-y-3 rounded-lg border border-line bg-white/60 p-5" data-testid={`prayer-item-${p.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-muted">
        <span>{p.first_name || "Anonymous"} · {fmtDate(p.created_at)}</span>
        <span className={`rounded-full px-2.5 py-0.5 font-semibold uppercase tracking-wider ${p.share_consent ? "bg-sage-light text-ink" : "bg-paper-deep"}`}>{p.share_consent ? "Consented to edited sharing" : "Private only"}</span>
      </div>
      <p className="whitespace-pre-wrap font-serif text-lg">{p.request}</p>
      {p.share_consent && (
        <textarea rows={2} className="field-input text-sm" placeholder="Edited, non-identifying version to share with the prayer team (optional)" value={shareable} onChange={(e) => setShareable(e.target.value)} data-testid={`prayer-shareable-${p.id}`} />
      )}
      <input className="field-input !py-2 text-sm" placeholder="Moderator note (internal)" value={note} onChange={(e) => setNote(e.target.value)} data-testid={`prayer-note-${p.id}`} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" className="rounded-full" onClick={() => act("approved")} data-testid={`prayer-approve-${p.id}`}>Approve for prayer team</Button>
        <Button size="sm" variant="outline" className="rounded-full" onClick={() => act("declined")} data-testid={`prayer-decline-${p.id}`}>Decline</Button>
        {p.status !== "pending" && <span className="self-center text-xs text-slate-muted">Currently {p.status} by {p.moderated_by}</span>}
      </div>
    </li>
  );
};

export default function PrayerQueue() {
  const [status, setStatus] = useState("pending");
  const [items, setItems] = useState([]);
  const load = useCallback(() => {
    api.get("/staff/prayer", { params: status ? { status } : {} }).then((r) => setItems(r.data)).catch((e) => toast.error(formatError(e)));
  }, [status]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="eyebrow">Separate queue</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="prayer-queue-title">Prayer moderation</h1>
        <p className="mt-2 text-sm text-slate-muted">Prayer moderators never see confidential reports. Nothing here is shown publicly. If a request discloses harm, ask a safeguarding lead to follow up.</p>
      </div>
      <div className="flex gap-2">
        {["pending", "approved", "declined", ""].map((s) => (
          <button key={s || "all"} onClick={() => setStatus(s)} className={`rounded-full border px-4 py-1.5 text-sm ${status === s ? "border-ink bg-ink text-paper" : "border-line"}`} data-testid={`prayer-filter-${s || "all"}`}>{s || "all"}</button>
        ))}
      </div>
      <ul className="space-y-4">
        {items.map((p) => <PrayerItem key={p.id} p={p} onDone={load} />)}
        {!items.length && <li className="text-slate-muted" data-testid="prayer-queue-empty">Nothing in this queue.</li>}
      </ul>
    </div>
  );
}
