import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, formatError } from "@/lib/api";

const EMPTY = { reference: "", original_text: "", adapted_text: "", adaptation_note: "", active: true, order: 0 };
const NOTE = "Adapted from KJV: divine names and pronouns capitalized";
const suggestAdaptation = (t) => t.replace(/\bGod\b/g, "GOD").replace(/\bHoly Ghost\b/gi, "HOLY SPIRIT");

const VerseForm = ({ initial, onSaved, onCancel }) => {
  const [f, setF] = useState(initial);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    try {
      const body = { ...f, adaptation_note: f.adapted_text ? f.adaptation_note || NOTE : "" };
      if (f.id) await api.put(`/staff/scripture/${f.id}`, body); else await api.post("/staff/scripture", body);
      toast.success("Saved"); onSaved();
    } catch (e) { toast.error(formatError(e)); }
  };
  return (
    <div className="space-y-3 rounded-lg border border-line bg-white/60 p-5" data-testid="scripture-form">
      <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
        <input className="field-input !py-2" placeholder="Reference, e.g. Psalm 46:1" value={f.reference} onChange={(e) => set("reference")(e.target.value)} data-testid="scripture-reference-input" />
        <input className="field-input !py-2" type="number" aria-label="Order" value={f.order} onChange={(e) => set("order")(Number(e.target.value))} data-testid="scripture-order-input" />
      </div>
      <textarea rows={3} className="field-input" placeholder="Original KJV text, exactly as in the approved source" value={f.original_text} onChange={(e) => set("original_text")(e.target.value)} data-testid="scripture-original-textarea" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="text-sm text-clay underline" onClick={() => set("adapted_text")(suggestAdaptation(f.original_text))} data-testid="scripture-suggest-button">Suggest adaptation (GOD · HOLY SPIRIT)</button>
        <span className="text-xs text-slate-muted">Divine pronouns (HE, HIM, HIS) must be capitalized by hand, after editorial review.</span>
      </div>
      <textarea rows={3} className="field-input" placeholder="Adapted display text (leave empty to show the unmodified KJV text)" value={f.adapted_text} onChange={(e) => set("adapted_text")(e.target.value)} data-testid="scripture-adapted-textarea" />
      {f.adapted_text && <input className="field-input !py-2 text-sm" placeholder="Adaptation label shown publicly" value={f.adaptation_note || NOTE} onChange={(e) => set("adaptation_note")(e.target.value)} data-testid="scripture-note-input" />}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#a74e35]" checked={f.active} onChange={(e) => set("active")(e.target.checked)} data-testid="scripture-active-checkbox" /> Shown in rotation</label>
      <div className="flex gap-2">
        <Button size="sm" className="rounded-full" onClick={save} disabled={!f.reference || !f.original_text} data-testid="scripture-save-button">Save verse</Button>
        <Button size="sm" variant="outline" className="rounded-full" onClick={onCancel} data-testid="scripture-cancel-button">Cancel</Button>
      </div>
    </div>
  );
};

export default function ScriptureAdmin() {
  const [verses, setVerses] = useState([]);
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => {
    api.get("/staff/scripture").then((r) => setVerses(r.data)).catch((e) => toast.error(formatError(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  const done = () => { setEditing(null); load(); };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="eyebrow">Editorial control</p>
        <h1 className="mt-2 text-4xl font-semibold" data-testid="scripture-admin-title">Scripture list</h1>
        <p className="mt-2 text-sm text-slate-muted">Only verses listed here appear in the rotating panel. Original text is stored unchanged. Any adapted wording is labeled publicly.</p>
      </div>
      {editing ? <VerseForm initial={editing} onSaved={done} onCancel={() => setEditing(null)} /> : <Button className="rounded-full" onClick={() => setEditing(EMPTY)} data-testid="scripture-add-button">Add verse</Button>}
      <ul className="space-y-3">
        {verses.map((v) => (
          <li key={v.id} className={`rounded-lg border border-line p-5 ${v.active ? "bg-white/60" : "bg-paper-deep/50 opacity-70"}`} data-testid={`scripture-item-${v.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{v.reference} <span className="text-xs font-normal text-slate-muted">#{v.order} · {v.active ? "in rotation" : "hidden"}{v.adapted_text ? " · adapted" : ""}</span></p>
              <button className="text-sm underline" onClick={() => setEditing(v)} data-testid={`scripture-edit-${v.id}`}>Edit</button>
            </div>
            <p className="mt-2 font-serif text-[17px]">{v.original_text}</p>
            {v.adapted_text && <p className="mt-2 border-l-2 border-clay pl-3 font-serif text-[17px] text-clay-dark">{v.adapted_text}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
