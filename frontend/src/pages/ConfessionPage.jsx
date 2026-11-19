import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageHeader, Container, Field, FormSection, Callout } from "@/components/site/Layout";
import { ChoiceGroup, CheckRow } from "@/components/site/Choice";
import { EmergencyNotice, TruthReminder } from "@/components/site/Notices";
import { CaseReceipt } from "@/components/site/CaseReceipt";
import { AssistanceFields, EMPTY_ASSISTANCE } from "@/components/site/AssistanceFields";
import { api, formatError } from "@/lib/api";
import { YNU } from "@/lib/labels";

const INITIAL = { name: "", name_type: "legal", statement: "", acknowledgement: "", prayer_text: "", others_at_risk: "", own_conduct_ack: false, review_ack: false, assistance: EMPTY_ASSISTANCE };

const Intro = ({ onContinue }) => (
  <Container className="max-w-4xl space-y-8 pb-6">
    <EmergencyNotice testid="confession-emergency-notice" />
    <Callout tone="ink" title="Please read before you continue" testid="confession-policy-notice">
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Confessions are <strong>only about your own conduct</strong>. If you want to tell us about what someone else did, please use <Link to="/report" className="font-semibold text-clay underline" data-testid="confession-redirect-report-link">Submit a Report</Link>.</li>
        <li>We cannot promise immunity, forgiveness, legal protection, or any particular outcome.</li>
        <li>A confession <strong>may lead to safeguarding review, investigation, referral, or reporting required by law</strong>, especially where a child or another person may be at risk.</li>
        <li>Confessions are encrypted and only safeguarding leads can read them. They are kept under the organization's published retention policy.</li>
        <li>Faith and repentance do not replace medical, professional, safeguarding or legal help. If you think you might hurt someone, call <a href="tel:988" className="font-semibold underline">988</a> or <a href="tel:911" className="font-semibold underline">911</a>.</li>
      </ul>
    </Callout>
    <Button size="lg" onClick={onContinue} className="rounded-full px-8" data-testid="confession-continue-button">I understand, continue</Button>
  </Container>
);

export default function ConfessionPage() {
  const [step, setStep] = useState("intro");
  const [form, setForm] = useState(INITIAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please give the name you are submitting under.");
    if (form.statement.trim().length < 10) return setError("Please describe your conduct in at least a sentence.");
    if (!form.others_at_risk) return setError("Please answer the safety question (“I don't know” is fine).");
    if (!form.own_conduct_ack || !form.review_ack) return setError("Please confirm both statements before submitting.");
    setError(""); setBusy(true);
    try {
      const { data } = await api.post("/public/confessions", form);
      setReceipt(data); setStep("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { setError(formatError(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow="Confessions · a separate path" title={step === "done" ? "Your confession was received." : "Tell the truth about your own conduct."}
        intro={step === "done" ? null : "Describe what you did, in your own words. A safeguarding lead will review what you share."} testid="confession-page-title" />
      {step === "intro" && <Intro onContinue={() => setStep("form")} />}
      {step === "done" && <Container className="max-w-4xl"><CaseReceipt receipt={receipt} kind="confession" /></Container>}
      {step === "form" && (
        <Container className="max-w-5xl">
          <form onSubmit={submit} noValidate data-testid="confession-form">
            <FormSection number="01" title="Your name" description="A name you give is not proof of identity. Staff may need to verify it before acting on your confession.">
              <ChoiceGroup legend="Which name are you using?" name="name_type" value={form.name_type} onChange={set("name_type")} columns={2} testid="confession-name-type"
                options={[{ value: "legal", label: "My legal name" }, { value: "chosen", label: "A chosen name", hint: "Only where policy allows" }]} />
              <Field label="Name" htmlFor="cf-name"><input id="cf-name" className="field-input" value={form.name} onChange={(e) => set("name")(e.target.value)} data-testid="confession-name-input" /></Field>
            </FormSection>
            <FormSection number="02" title="What you did" description="Only your own actions. Please don't describe what other people did.">
              <TruthReminder />
              <Field label="Your statement" htmlFor="cf-statement"><textarea id="cf-statement" rows={8} className="field-input" value={form.statement} onChange={(e) => set("statement")(e.target.value)} data-testid="confession-statement-textarea" /></Field>
              <Field label="In your own words, what do you acknowledge was wrong?" htmlFor="cf-ack" optional><textarea id="cf-ack" rows={4} className="field-input" value={form.acknowledgement} onChange={(e) => set("acknowledgement")(e.target.value)} data-testid="confession-acknowledgement-textarea" /></Field>
              <Field label="Prayer or words of repentance" htmlFor="cf-prayer" optional><textarea id="cf-prayer" rows={3} className="field-input" value={form.prayer_text} onChange={(e) => set("prayer_text")(e.target.value)} data-testid="confession-prayer-textarea" /></Field>
            </FormSection>
            <FormSection number="03" title="Safety">
              <ChoiceGroup legend="Could anyone, especially a child, still be at risk?" name="risk" options={YNU} value={form.others_at_risk} onChange={set("others_at_risk")} columns={3} testid="confession-risk" />
              {form.others_at_risk === "yes" && <Callout tone="clay" testid="confession-risk-alert" title="If anyone is in danger now, call 911.">This will be treated as urgent and may be referred to the authorities.</Callout>}
              <AssistanceFields value={form.assistance} onChange={set("assistance")} />
            </FormSection>
            <FormSection number="04" title="Confirm and send">
              <CheckRow id="cf-own" checked={form.own_conduct_ack} onChange={set("own_conduct_ack")} testid="confession-own-conduct-checkbox">This describes my own conduct, truthfully as I understand it.</CheckRow>
              <CheckRow id="cf-review" checked={form.review_ack} onChange={set("review_ack")} testid="confession-review-checkbox">I understand this may lead to safeguarding review, investigation, referral or legally required reporting, and that no immunity or particular outcome is promised.</CheckRow>
              {error && <p role="alert" className="rounded-md bg-clay-light px-4 py-3 text-[15px] text-clay-dark" data-testid="confession-form-error">{error}</p>}
              <Button type="submit" size="lg" disabled={busy} className="rounded-full px-8" data-testid="confession-submit-button">{busy ? "Sending securely…" : "Submit confession"}</Button>
            </FormSection>
          </form>
        </Container>
      )}
    </>
  );
}
