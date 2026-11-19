import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageHeader, Container, Field, Callout } from "@/components/site/Layout";
import { CheckRow } from "@/components/site/Choice";
import { ScripturePanel } from "@/components/site/ScripturePanel";
import { api, formatError } from "@/lib/api";

const INITIAL = { first_name: "", request: "", share_consent: false, no_allegations_ack: false };

export default function PrayerPage() {
  const [form, setForm] = useState(INITIAL);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.request.trim().length < 5) return setError("Please write a short prayer request.");
    if (!form.no_allegations_ack) return setError("Please confirm the statement about not naming or accusing anyone.");
    setBusy(true); setError("");
    try { await api.post("/public/prayer", form); setDone(true); setForm(INITIAL); }
    catch (err) { setError(formatError(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow="Prayer requests" title="Ask for prayer, privately." intro="A prayer moderator reads every request. Nothing is shown publicly, and prayer requests are kept separate from reports." testid="prayer-page-title" />
      <Container className="grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {done ? (
          <div className="space-y-4 fade-up" data-testid="prayer-success">
            <h2 className="text-3xl font-semibold">Your request has been received.</h2>
            <p className="text-[15px] leading-relaxed text-slate-muted">A moderator will read it with care. Prayer is offered as support and does not guarantee any outcome.</p>
            <Button variant="outline" className="rounded-full" onClick={() => setDone(false)} data-testid="prayer-another-button">Send another request</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6" data-testid="prayer-form">
            <Callout tone="sage">Need to report harm or a crime? Please use <Link to="/report" className="font-semibold text-clay underline" data-testid="prayer-report-link">Submit a Report</Link>. Prayer requests are not read as reports.</Callout>
            <Field label="First name or initials" htmlFor="pr-name" optional><input id="pr-name" className="field-input" value={form.first_name} onChange={(e) => set("first_name")(e.target.value)} data-testid="prayer-name-input" /></Field>
            <Field label="Your prayer request" htmlFor="pr-text" hint="Please don't include other people's names or details about anything they are accused of."><textarea id="pr-text" rows={6} className="field-input" value={form.request} onChange={(e) => set("request")(e.target.value)} data-testid="prayer-request-textarea" /></Field>
            <CheckRow id="pr-ack" checked={form.no_allegations_ack} onChange={set("no_allegations_ack")} testid="prayer-no-allegations-checkbox">My request does not name or accuse anyone.</CheckRow>
            <CheckRow id="pr-share" checked={form.share_consent} onChange={set("share_consent")} testid="prayer-share-consent-checkbox">The prayer team may share an edited, non-identifying version with others who pray. (Optional; if unticked, your request stays with the moderator.)</CheckRow>
            {error && <p role="alert" className="rounded-md bg-clay-light px-4 py-3 text-[15px] text-clay-dark" data-testid="prayer-form-error">{error}</p>}
            <Button type="submit" disabled={busy} className="rounded-full px-8" data-testid="prayer-submit-button">{busy ? "Sending…" : "Send prayer request"}</Button>
          </form>
        )}
        <div className="space-y-6">
          <ScripturePanel />
          <p className="text-sm leading-relaxed text-slate-muted">Support is open to everyone, of any faith or none. See <Link to="/resources" className="underline">Resources</Link> for non-religious help, or call or text <a href="tel:988" className="underline">988</a> any time.</p>
        </div>
      </Container>
    </>
  );
}
