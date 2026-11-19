import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PageHeader, Container, Field, FormSection, Callout } from "@/components/site/Layout";
import { ChoiceGroup, CheckRow } from "@/components/site/Choice";
import { EmergencyNotice, TruthReminder } from "@/components/site/Notices";
import { CaseReceipt } from "@/components/site/CaseReceipt";
import { AssistanceFields, EMPTY_ASSISTANCE } from "@/components/site/AssistanceFields";
import { api, formatError } from "@/lib/api";
import { CATEGORIES, SOURCE_LABELS, OBSERVATION_METHODS, YNU } from "@/lib/labels";

const INITIAL = {
  category: "", source_labels: [], observation_methods: [], observation_details: "", account: "", approx_date: "", date_unknown: false, location: "", location_unknown: false,
  people_involved: "", minor_involved: "", immediate_danger: "", anonymous: true, contact_name: "", contact_method: "email",
  contact_value: "", contact_safety_notes: "", assistance: EMPTY_ASSISTANCE, accuracy_ack: false,
};
const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf,.txt";

const MISSING_CHECKS = [
  ["category", "What kind of concern it is", (f) => !f.category],
  ["source", "How you know about it", (f) => !f.source_labels.length],
  ["observation", "How you observed or witnessed it", (f) => !f.observation_methods.length && !f.observation_details.trim()],
  ["account", "What happened", (f) => !f.account.trim()],
  ["when-where", "When it happened", (f) => !f.approx_date.trim() && !f.date_unknown],
  ["when-where", "Where it happened", (f) => !f.location.trim() && !f.location_unknown],
  ["people", "Who was involved", (f) => !f.people_involved.trim()],
  ["safety", "Whether a child is involved", (f) => !f.minor_involved],
  ["safety", "Whether anyone is in danger right now", (f) => !f.immediate_danger],
  ["about-you", "A way to contact you (you chose to be contacted)", (f) => !f.anonymous && !f.contact_value.trim()],
  ["confirm", "The final confirmation", (f) => !f.accuracy_ack],
];

const hasAnything = (f, files) =>
  files.length > 0 || !!f.category || f.source_labels.length > 0 || f.observation_methods.length > 0 ||
  !!f.minor_involved || !!f.immediate_danger || f.date_unknown || f.location_unknown || f.assistance.filed_with_assistance ||
  [f.observation_details, f.account, f.approx_date, f.location, f.people_involved, f.contact_name, f.contact_value].some((s) => s.trim());

const MissingDialog = ({ missing, onBack, onClose, onSubmitAnyway }) => (
  <AlertDialog open={missing.length > 0} onOpenChange={(o) => { if (!o) onClose(); }}>
    <AlertDialogContent className="bg-paper" data-testid="report-missing-dialog">
      <AlertDialogHeader>
        <AlertDialogTitle className="font-serif text-2xl">You didn't fill out everything.</AlertDialogTitle>
        <AlertDialogDescription className="text-[15px] leading-relaxed text-ink/80">
          Did you leave these blank on purpose? That's fine if you don't have the information. If you forgot something, go back and check your report.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <ul className="list-disc space-y-1 pl-5 text-[15px]" data-testid="report-missing-list">
        {missing.map(([id, label]) => <li key={label}>{label}</li>)}
      </ul>
      <AlertDialogFooter className="gap-2">
        <AlertDialogCancel className="rounded-full" onClick={onBack} data-testid="report-missing-go-back">Go back and check</AlertDialogCancel>
        <AlertDialogAction className="rounded-full" onClick={onSubmitAnyway} data-testid="report-missing-submit-anyway">Yes, submit with what I have</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const Start = ({ onContinue }) => (
  <Container className="max-w-4xl space-y-10 pb-10">
    <EmergencyNotice />
    <div className="grid gap-4 md:grid-cols-2">
      <button onClick={onContinue} className="group rounded-xl border-2 border-ink bg-white/60 p-7 text-left transition-colors hover:bg-ink hover:text-paper" data-testid="report-choose-report">
        <p className="eyebrow group-hover:text-[#e9b6a5]">About someone else</p>
        <p className="mt-3 font-serif text-2xl font-semibold">Submit a report</p>
        <p className="mt-2 text-[15px] opacity-80">Something you saw, heard, were told, or experienced.</p>
        <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold">Continue <ArrowRight className="h-4 w-4" /></span>
      </button>
      <Link to="/confessions" className="group rounded-xl border border-line bg-paper-deep/60 p-7 transition-colors hover:border-ink" data-testid="report-choose-confession">
        <p className="eyebrow">About your own conduct</p>
        <p className="mt-3 font-serif text-2xl font-semibold">Make a confession instead</p>
        <p className="mt-2 text-[15px] text-slate-muted">A separate path, only for describing what you yourself did.</p>
        <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-clay">Go to Confessions <ArrowRight className="h-4 w-4" /></span>
      </Link>
    </div>
    <Callout tone="sage" title="Before you begin">
      <ul className="list-disc space-y-1 pl-5">
        <li>Describe what happened, not what you think someone's motives were. Do not exaggerate.</li>
        <li>“I don't know” and approximate answers are welcome.</li>
        <li>Please do not confront anyone, retaliate, investigate on your own, or post accusations publicly.</li>
        <li>You can stay anonymous, but that may limit follow-up. Anonymity may not be absolute if the law requires disclosure.</li>
      </ul>
    </Callout>
  </Container>
);

const EvidencePicker = ({ files, setFiles }) => {
  const add = (list) => {
    const next = [...files];
    for (const f of list) {
      if (next.length >= 5) { toast.error("Up to 5 files per report."); break; }
      if (f.size > 10 * 1024 * 1024) { toast.error(`${f.name} is over 10 MB.`); continue; }
      next.push(f);
    }
    setFiles(next);
  };
  return (
    <div className="space-y-3">
      <label htmlFor="evidence-input" className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-line bg-white/40 px-6 py-8 text-center hover:border-clay">
        <Upload className="h-6 w-6 text-clay" />
        <span className="text-[15px] font-medium">Choose files to attach</span>
        <span className="text-sm text-slate-muted">JPG, PNG, WEBP, PDF or TXT · up to 10 MB each · max 5 files</span>
        <input id="evidence-input" type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => { add(Array.from(e.target.files || [])); e.target.value = ""; }} data-testid="report-evidence-input" />
      </label>
      {files.length > 0 && (
        <ul className="space-y-2" data-testid="report-evidence-list">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md border border-line bg-white/60 px-3 py-2 text-sm">
              <span className="truncate">{f.name} <span className="text-slate-muted">({Math.ceil(f.size / 1024)} KB)</span></span>
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} data-testid={`report-evidence-remove-${i}`}><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default function ReportPage() {
  const [step, setStep] = useState("start");
  const [form, setForm] = useState(INITIAL);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [missing, setMissing] = useState([]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v) => set(k)(form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v]);

  const submit = (e) => {
    e.preventDefault();
    if (!hasAnything(form, files)) { setError("Please share at least something before submitting."); return; }
    const m = MISSING_CHECKS.filter(([, , empty]) => empty(form));
    if (m.length) { setError(""); setMissing(m); return; }
    send();
  };

  const goBack = () => {
    const first = missing[0]?.[0];
    setMissing([]);
    if (first) setTimeout(() => document.getElementById(`sec-${first}`)?.scrollIntoView({ behavior: "smooth" }), 150);
  };

  const send = async () => {
    setMissing([]);
    setError(""); setBusy(true);
    try {
      const { data } = await api.post("/public/reports", { ...form, has_attachments: files.length > 0 });
      const results = [];
      for (const f of files) {
        const fd = new FormData();
        fd.append("access_code", data.access_code);
        fd.append("file", f);
        try { await api.post(`/public/cases/${data.case_id}/evidence`, fd); results.push({ name: f.name, ok: true }); }
        catch (err) { results.push({ name: f.name, ok: false, error: formatError(err) }); }
      }
      setUploads(results); setReceipt(data); setStep("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(formatError(err));
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow="Submit a report" title={step === "done" ? "Thank you for telling us." : "Share what you know, as you know it."}
        intro={step === "done" ? null : "This form is for concerns about other people: crime, abuse, unwanted contact, or serious misconduct. A trained person reads every report."} testid="report-page-title" />
      {step === "start" && <Start onContinue={() => setStep("form")} />}
      {step === "done" && <Container className="max-w-4xl"><CaseReceipt receipt={receipt} kind="report" uploads={uploads} /></Container>}
      {step === "form" && (
        <Container className="max-w-5xl">
          <form onSubmit={submit} noValidate data-testid="report-form">
            <p className="pb-6 text-[15px] text-slate-muted" data-testid="report-optional-note">Every question is optional. Share whatever you know; missing information will not stop your report.</p>
            <FormSection id="sec-category" number="01" title="What kind of concern?" description="This only helps us route your report. It is not a legal conclusion.">
              <ChoiceGroup legend="Category" name="category" options={CATEGORIES} value={form.category} onChange={set("category")} columns={2} testid="report-category" />
            </FormSection>
            <FormSection id="sec-source" number="02" title="How do you know?" description="Choose every one that applies.">
              <fieldset className="space-y-2" data-testid="report-source-labels">
                <legend className="text-[15px] font-medium">Source of your information</legend>
                {SOURCE_LABELS.map((s) => (
                  <CheckRow key={s.value} id={`src-${s.value}`} checked={form.source_labels.includes(s.value)} onChange={() => toggle("source_labels", s.value)} testid={`report-source-${s.value}`}>
                    {s.label} <span className="text-slate-muted">· {s.hint}</span>
                  </CheckRow>
                ))}
              </fieldset>
            </FormSection>
            <FormSection id="sec-observation" number="03" title="How did you observe or witness it?" description="Natural sight, spiritual sight, in your body, or another way. Choose every one that applies.">
              <fieldset className="space-y-2" data-testid="report-observation-methods">
                <legend className="text-[15px] font-medium">Type of observation</legend>
                {OBSERVATION_METHODS.map((o) => (
                  <CheckRow key={o.value} id={`obs-${o.value}`} checked={form.observation_methods.includes(o.value)} onChange={() => toggle("observation_methods", o.value)} testid={`report-observation-${o.value}`}>
                    {o.label}
                  </CheckRow>
                ))}
              </fieldset>
              <Field label="Describe how you observed or witnessed it" htmlFor="obs-details" hint="For example: what you saw spiritually, what you felt in your body or smelled, and whether you were there or away from them.">
                <textarea id="obs-details" rows={4} className="field-input" value={form.observation_details} onChange={(e) => set("observation_details")(e.target.value)} data-testid="report-observation-details-textarea" />
              </Field>
            </FormSection>
            <FormSection id="sec-account" number="04" title="What happened?" description="What you saw, heard, were told, or experienced yourself.">
              <TruthReminder />
              <Field label="Your account" htmlFor="account" hint="Describe actions and words, not guesses about motives. Say which parts you are unsure about.">
                <textarea id="account" rows={8} className="field-input" aria-describedby="account-hint" value={form.account} onChange={(e) => set("account")(e.target.value)} data-testid="report-account-textarea" />
              </Field>
            </FormSection>
            <FormSection id="sec-when-where" number="05" title="When and where?" description="Approximate is fine.">
              <Field label="Approximate date or time period" htmlFor="approx-date">
                <input id="approx-date" className="field-input" placeholder="e.g. early March 2026, or 'several times last year'" disabled={form.date_unknown} value={form.approx_date} onChange={(e) => set("approx_date")(e.target.value)} data-testid="report-date-input" />
              </Field>
              <CheckRow id="date-unknown" checked={form.date_unknown} onChange={set("date_unknown")} testid="report-date-unknown-checkbox">I don't know when</CheckRow>
              <Field label="Approximate location" htmlFor="location" hint="City and type of place is enough, for example a school, workplace, home, or online.">
                <input id="location" className="field-input" disabled={form.location_unknown} value={form.location} onChange={(e) => set("location")(e.target.value)} data-testid="report-location-input" />
              </Field>
              <CheckRow id="loc-unknown" checked={form.location_unknown} onChange={set("location_unknown")} testid="report-location-unknown-checkbox">I don't know where</CheckRow>
            </FormSection>
            <FormSection id="sec-people" number="06" title="Who was involved?" description="Only if known. You do not need to know anyone personally.">
              <Field label="People involved" htmlFor="people" optional hint="Names or descriptions and their role (for example teacher, neighbor, coach). Write 'unknown' if you don't know.">
                <textarea id="people" rows={4} className="field-input" value={form.people_involved} onChange={(e) => set("people_involved")(e.target.value)} data-testid="report-people-textarea" />
              </Field>
            </FormSection>
            <FormSection id="sec-safety" number="07" title="Safety right now">
              <ChoiceGroup legend="Is a child or young person (under 18) involved?" name="minor" options={YNU} value={form.minor_involved} onChange={set("minor_involved")} columns={3} testid="report-minor" />
              <ChoiceGroup legend="Is anyone in immediate danger?" name="danger" options={YNU} value={form.immediate_danger} onChange={set("immediate_danger")} columns={3} testid="report-danger" />
              {form.immediate_danger === "yes" && (
                <Callout tone="clay" testid="report-danger-alert" title="Please call 911 now.">
                  This form will be reviewed as urgent, but it cannot send help. Call 911, then finish this report if it is safe to do so.
                </Callout>
              )}
            </FormSection>
            <FormSection id="sec-evidence" number="08" title="Evidence" description="Optional. Only attach things you already have and lawfully possess.">
              <p className="text-sm text-slate-muted">Please do not go looking for evidence, record people unlawfully, or put yourself at risk. Files are stored privately and only authorized staff can open them.</p>
              <EvidencePicker files={files} setFiles={setFiles} />
            </FormSection>
            <FormSection id="sec-about-you" number="09" title="About you" description="Your contact details are kept separately from your report.">
              <ChoiceGroup legend="Do you want to be contacted?" name="anon" value={form.anonymous ? "anon" : "named"} onChange={(v) => set("anonymous")(v === "anon")} testid="report-identity"
                options={[{ value: "anon", label: "Stay anonymous", hint: "We may not be able to ask follow-up questions." }, { value: "named", label: "Give a safe way to contact me", hint: "Only reviewers can see it." }]} columns={2} />
              {!form.anonymous && (
                <div className="space-y-5" data-testid="report-contact-fields">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Name to use" htmlFor="c-name" optional><input id="c-name" className="field-input" value={form.contact_name} onChange={(e) => set("contact_name")(e.target.value)} data-testid="report-contact-name-input" /></Field>
                    <Field label="Contact method" htmlFor="c-method">
                      <select id="c-method" className="field-input" value={form.contact_method} onChange={(e) => set("contact_method")(e.target.value)} data-testid="report-contact-method-select">
                        <option value="email">Email</option><option value="phone">Phone</option><option value="other">Other</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Email, phone or other contact" htmlFor="c-value"><input id="c-value" className="field-input" value={form.contact_value} onChange={(e) => set("contact_value")(e.target.value)} data-testid="report-contact-value-input" /></Field>
                  <Field label="When or how is it safe to contact you?" htmlFor="c-safe" optional><input id="c-safe" className="field-input" placeholder="e.g. weekdays after 5pm, do not leave voicemail" value={form.contact_safety_notes} onChange={(e) => set("contact_safety_notes")(e.target.value)} data-testid="report-contact-safety-input" /></Field>
                </div>
              )}
              <AssistanceFields value={form.assistance} onChange={set("assistance")} />
            </FormSection>
            <FormSection id="sec-confirm" number="10" title="Confirm and send">
              <CheckRow id="ack" checked={form.accuracy_ack} onChange={set("accuracy_ack")} testid="report-accuracy-checkbox">
                I have described only what I know, and marked what I am unsure about. I understand this report is not proof, will be reviewed by people, and may be referred as the law requires.
              </CheckRow>
              {error && <p role="alert" className="rounded-md bg-clay-light px-4 py-3 text-[15px] text-clay-dark" data-testid="report-form-error">{error}</p>}
              <div className="flex flex-wrap items-center gap-4">
                <Button type="submit" size="lg" disabled={busy} className="rounded-full px-8" data-testid="report-submit-button">{busy ? "Sending securely…" : "Submit report"}</Button>
                <button type="button" onClick={() => setStep("start")} className="text-sm text-slate-muted underline" data-testid="report-back-button">Back</button>
              </div>
            </FormSection>
          </form>
          <MissingDialog missing={missing} onBack={goBack} onClose={() => setMissing([])} onSubmitAnyway={send} />
        </Container>
      )}
    </>
  );
}
