import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, fmtDate, formatError } from "@/lib/api";

const Section = ({ title, children, testid }) => (
  <section className="space-y-3" data-testid={testid}>
    <h2 className="font-sans text-base font-semibold md:text-lg">{title}</h2>
    {children}
  </section>
);

const NoteForm = ({ caseId, onChange }) => {
  const [text, setText] = useState("");
  const add = async () => {
    try { await api.post(`/staff/cases/${caseId}/notes`, { text }); setText(""); onChange(); }
    catch (e) { toast.error(formatError(e)); }
  };
  return (
    <div className="space-y-2">
      <textarea rows={3} aria-label="New restricted note" className="field-input" value={text} onChange={(e) => setText(e.target.value)} data-testid="case-note-textarea" />
      <Button size="sm" onClick={add} disabled={text.trim().length < 2} className="rounded-full" data-testid="case-note-submit-button">Add note</Button>
    </div>
  );
};

const ReferralForm = ({ caseId, onChange }) => {
  const [f, setF] = useState({ recipient: "", legal_basis: "", notes: "" });
  const add = async () => {
    try { await api.post(`/staff/cases/${caseId}/referrals`, f); setF({ recipient: "", legal_basis: "", notes: "" }); toast.success("Referral recorded"); onChange(); }
    catch (e) { toast.error(formatError(e)); }
  };
  return (
    <div className="grid gap-2 rounded-lg border border-dashed border-line p-4 sm:grid-cols-2">
      <input className="field-input !py-2 text-sm" placeholder="Recipient (agency / office)" value={f.recipient} onChange={(e) => setF({ ...f, recipient: e.target.value })} data-testid="referral-recipient-input" />
      <input className="field-input !py-2 text-sm" placeholder="Legal basis / policy" value={f.legal_basis} onChange={(e) => setF({ ...f, legal_basis: e.target.value })} data-testid="referral-basis-input" />
      <input className="field-input !py-2 text-sm sm:col-span-2" placeholder="Notes (optional)" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} data-testid="referral-notes-input" />
      <Button size="sm" variant="outline" onClick={add} disabled={f.recipient.length < 2 || f.legal_basis.length < 2} className="rounded-full sm:col-span-2 sm:justify-self-start" data-testid="referral-submit-button">Record referral</Button>
    </div>
  );
};

export const CaseRecords = ({ data, caseId, onChange }) => (
  <>
    <Section title="Supplements & corrections (append-only)" testid="case-supplements">
      {data.supplements.length ? data.supplements.map((s) => (
        <div key={s.id} className="rounded-md border-l-4 border-sage bg-sage-light/60 px-4 py-3 text-[15px]">
          <p className="whitespace-pre-wrap">{s.text}</p><p className="mt-1 text-xs text-slate-muted">From {s.source} · {fmtDate(s.created_at)}</p>
        </div>
      )) : <p className="text-sm text-slate-muted">None yet.</p>}
    </Section>
    <Section title="Restricted reviewer notes" testid="case-notes">
      {data.notes.map((n) => (
        <div key={n.id} className="rounded-md border border-line bg-white/60 px-4 py-3 text-[15px]">
          <p className="whitespace-pre-wrap">{n.text}</p><p className="mt-1 text-xs text-slate-muted">{n.author_name} · {fmtDate(n.created_at)}</p>
        </div>
      ))}
      <NoteForm caseId={caseId} onChange={onChange} />
    </Section>
    <Section title="Referral records" testid="case-referrals">
      {data.referrals.map((r) => (
        <div key={r.id} className="rounded-md border border-line bg-white/60 px-4 py-3 text-[15px]">
          <p><strong>{r.recipient}</strong> · basis: {r.legal_basis}</p>{r.notes && <p className="text-sm">{r.notes}</p>}
          <p className="mt-1 text-xs text-slate-muted">{r.created_by_name} · {fmtDate(r.created_at)}</p>
        </div>
      ))}
      <ReferralForm caseId={caseId} onChange={onChange} />
    </Section>
    <Section title="Case history (audit)" testid="case-history">
      <ol className="space-y-1.5 text-sm">
        {data.history.map((h) => (
          <li key={h.seq} className="grid gap-1 border-t border-line py-2 sm:grid-cols-[170px_minmax(0,1fr)]">
            <span className="text-slate-muted">{fmtDate(h.timestamp)}</span>
            <span><span className="font-mono text-xs">{h.action}</span> · {h.actor}{h.detail && <span className="block text-slate-muted">{h.detail}</span>}</span>
          </li>
        ))}
      </ol>
    </Section>
  </>
);
