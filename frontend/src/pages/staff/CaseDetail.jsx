import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import { api, fmtDate, formatError } from "@/lib/api";
import { CATEGORIES, SOURCE_LABELS, OBSERVATION_METHODS, labelOf } from "@/lib/labels";
import { UrgencyBadge, StatusBadge, FlagChips } from "@/components/staff/Badges";
import { CaseActions } from "@/pages/staff/CaseActions";
import { CaseRecords } from "@/pages/staff/CaseRecords";

const Row = ({ k, v, testid }) => (
  <div className="grid gap-1 border-t border-line py-3 sm:grid-cols-[180px_minmax(0,1fr)]">
    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-muted">{k}</dt>
    <dd className="whitespace-pre-wrap text-[15px]" data-testid={testid}>{v || <span className="text-slate-muted">—</span>}</dd>
  </div>
);

const Assistance = ({ a }) => a?.filed_with_assistance ? (
  <Row k="Filed with assistance" testid="case-assistance" v={`${a.helper_name} (${a.helper_relationship}) · consent: ${a.person_consented ? "yes" : "not given"}${a.scope ? ` · scope: ${a.scope}` : ""}`} />
) : null;

const ReportView = ({ s, contact }) => (
  <>
    <dl>
      {s.missing_fields?.length > 0 && <Row k="Left blank by reporter" v={s.missing_fields.join(", ")} testid="case-missing-fields" />}
      <Row k="Source" v={s.source_labels.map((x) => labelOf(SOURCE_LABELS, x)).join("; ")} />
      <Row k="How observed" v={(s.observation_methods || []).map((x) => labelOf(OBSERVATION_METHODS, x)).join("; ")} testid="case-observation-methods" />
      <Row k="Observation details" v={s.observation_details} testid="case-observation-details" />
      <Row k="Original account" v={s.account} testid="case-original-account" />
      <Row k="Approx. date" v={s.date_unknown ? "Reporter does not know" : s.approx_date} />
      <Row k="Location" v={s.location_unknown ? "Reporter does not know" : s.location} />
      <Row k="People involved" v={s.people_involved} />
      <Row k="Minor involved" v={s.minor_involved} />
      <Row k="Immediate danger" v={s.immediate_danger} />
      <Assistance a={s.assistance} />
    </dl>
    <div className="mt-8 rounded-lg border border-line bg-paper-deep/50 p-5" data-testid="case-contact-panel">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-muted">Reporter contact (stored separately)</p>
      {contact.anonymous ? <p className="mt-2 text-[15px]">Anonymous: no contact details given.</p> : (
        <p className="mt-2 text-[15px]">{contact.name || "(no name)"} · {contact.method}: <strong>{contact.value}</strong>{contact.safety_notes && <span className="block text-sm text-slate-muted">Safe contact: {contact.safety_notes}</span>}</p>
      )}
    </div>
  </>
);

const ConfessionView = ({ s }) => (
  <dl>
    <Row k="Name given" v={`${s.name} (${s.name_type} name, not verified)`} testid="case-confession-name" />
    <Row k="Statement" v={s.statement} testid="case-original-account" />
    <Row k="Acknowledgement" v={s.acknowledgement} />
    <Row k="Prayer / repentance" v={s.prayer_text} />
    <Row k="Others at risk" v={s.others_at_risk} />
    <Assistance a={s.assistance} />
  </dl>
);

const Evidence = ({ items }) => {
  const download = async (ev) => {
    try {
      const res = await api.get(`/staff/evidence/${ev.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url; a.download = ev.original_filename; a.click();
      URL.revokeObjectURL(url);
      toast.success(res.headers["x-integrity-ok"] === "true" ? "Downloaded · integrity check passed" : "Downloaded · INTEGRITY CHECK FAILED");
    } catch (e) { toast.error(formatError(e)); }
  };
  if (!items.length) return <p className="text-sm text-slate-muted">No attachments.</p>;
  return (
    <ul className="space-y-2" data-testid="case-evidence-list">
      {items.map((ev) => (
        <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white/60 px-4 py-3 text-sm">
          <span><strong>{ev.original_filename}</strong> · {Math.ceil(ev.size / 1024)} KB<span className="block font-mono text-xs text-slate-muted">sha256 {ev.sha256.slice(0, 24)}… · {ev.custody.length} custody events</span></span>
          <button onClick={() => download(ev)} className="flex items-center gap-1.5 rounded-full border border-ink/30 px-3 py-1.5 hover:bg-paper-deep" data-testid={`evidence-download-${ev.id}`}><Download className="h-4 w-4" /> Download</button>
        </li>
      ))}
    </ul>
  );
};

export default function CaseDetail() {
  const { caseId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api.get(`/staff/cases/${caseId}`).then((r) => setData(r.data)).catch((e) => setError(formatError(e)));
  }, [caseId]);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="space-y-4"><Link to="/staff" className="text-sm underline">Back to queue</Link><p className="text-clay" data-testid="case-detail-error">{error}</p></div>;
  if (!data) return <p className="text-slate-muted">Loading case…</p>;
  const c = data.case;

  return (
    <div className="space-y-10">
      <div>
        <Link to="/staff" className="inline-flex items-center gap-1 text-sm text-slate-muted hover:text-clay" data-testid="case-back-link"><ArrowLeft className="h-4 w-4" /> Case queue</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-3xl font-semibold" data-testid="case-detail-id">{c.case_id}</h1>
          <UrgencyBadge value={c.urgency} /><StatusBadge value={c.status} />
        </div>
        <p className="mt-2 text-sm text-slate-muted"><span className="capitalize">{c.intake_type}</span> · {c.intake_type === "confession" ? "Own conduct" : labelOf(CATEGORIES, c.category)} · received {fmtDate(c.created_at)} · {c.jurisdiction}</p>
        <div className="mt-3"><FlagChips flags={c.flags} conflict={c.conflict_flag} escalated={c.safeguarding_escalated} /></div>
      </div>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        <div className="space-y-10">
          <section>
            <h2 className="font-sans text-base font-semibold md:text-lg">Original submission <span className="text-sm font-normal text-slate-muted">(read-only, never edited)</span></h2>
            <div className="mt-3">{c.intake_type === "report" ? <ReportView s={data.submission} contact={data.contact} /> : <ConfessionView s={data.submission} />}</div>
          </section>
          {c.intake_type === "report" && <section><h2 className="mb-3 font-sans text-base font-semibold md:text-lg">Evidence</h2><Evidence items={data.evidence} /></section>}
          <CaseRecords data={data} caseId={c.case_id} onChange={load} />
        </div>
        <CaseActions c={c} onChange={load} />
      </div>
    </div>
  );
}
