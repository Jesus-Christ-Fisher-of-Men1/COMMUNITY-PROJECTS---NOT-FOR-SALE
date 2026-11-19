import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, Container, Field } from "@/components/site/Layout";
import { api, formatError } from "@/lib/api";

const Supplement = ({ creds }) => {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try { await api.post("/public/supplements", { ...creds, text }); setText(""); setMsg("Added. Your original account has not been changed."); }
    catch (err) { setMsg(formatError(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={send} className="space-y-4 border-t border-line pt-8" data-testid="supplement-form">
      <h2 className="font-sans text-base font-semibold md:text-lg">Add a correction or more information</h2>
      <p className="text-sm text-slate-muted">This is added alongside your original submission and never replaces it.</p>
      <textarea rows={5} className="field-input" aria-label="Additional information" value={text} onChange={(e) => setText(e.target.value)} data-testid="supplement-textarea" />
      <Button type="submit" disabled={busy || text.trim().length < 3} className="rounded-full px-6" data-testid="supplement-submit-button">{busy ? "Adding…" : "Add to my case"}</Button>
      {msg && <p role="status" className="text-sm" data-testid="supplement-message">{msg}</p>}
    </form>
  );
};

export default function StatusPage() {
  const [creds, setCreds] = useState({ case_id: "", access_code: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setResult(null);
    try { const { data } = await api.post("/public/status", creds); setResult(data); }
    catch (err) { setError(formatError(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow="Status tracking" title="Check on something you filed." intro="Enter your case ID and secret access code. For everyone's safety, you will only see a basic status." testid="status-page-title" />
      <Container className="grid max-w-5xl gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form onSubmit={check} className="space-y-5" data-testid="status-form">
          <Field label="Case ID" htmlFor="st-case"><input id="st-case" className="field-input font-mono uppercase" placeholder="CG-XXXX-XXXX" autoComplete="off" value={creds.case_id} onChange={(e) => setCreds({ ...creds, case_id: e.target.value })} data-testid="status-case-id-input" /></Field>
          <Field label="Secret access code" htmlFor="st-code"><input id="st-code" type="password" className="field-input font-mono" autoComplete="off" value={creds.access_code} onChange={(e) => setCreds({ ...creds, access_code: e.target.value })} data-testid="status-access-code-input" /></Field>
          {error && <p role="alert" className="rounded-md bg-clay-light px-4 py-3 text-[15px] text-clay-dark" data-testid="status-error">{error}</p>}
          <Button type="submit" disabled={busy || !creds.case_id || !creds.access_code} className="rounded-full px-7" data-testid="status-submit-button">{busy ? "Checking…" : "Check status"}</Button>
          <p className="text-sm text-slate-muted">Lost your access code? We cannot recover it, but you are welcome to file again. Never share your code in a message.</p>
        </form>
        <div aria-live="polite">
          {result ? (
            <div className="space-y-8">
              <div className="rounded-xl bg-ink p-7 text-paper" data-testid="status-result">
                <p className="eyebrow !text-[#e9b6a5]">{result.intake_type} · {result.case_id}</p>
                <p className="mt-3 font-serif text-2xl" data-testid="status-result-label">{result.status_label}</p>
                <p className="mt-2 text-sm text-paper/70">Last updated {result.last_updated}</p>
                {result.message && <p className="mt-4 border-t border-paper/15 pt-4 text-[15px]" data-testid="status-result-message">{result.message}</p>}
              </div>
              <Supplement creds={creds} />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line p-7 text-[15px] text-slate-muted">Your status will appear here.</div>
          )}
        </div>
      </Container>
    </>
  );
}
