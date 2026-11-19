import { STATUS_LABELS, URGENCY_LABELS, FLAG_LABELS } from "@/lib/labels";

const URG = { urgent: "bg-clay text-white", priority: "bg-[#e7c9a2] text-ink", standard: "bg-sage-light text-ink" };
const STA = { received: "border-ink/30", in_review: "border-sage text-sage", escalated: "border-clay text-clay", referred: "border-ink text-ink", closed: "border-line text-slate-muted" };

export const UrgencyBadge = ({ value }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${URG[value] || ""}`} data-testid={`urgency-badge-${value}`}>{URGENCY_LABELS[value] || value}</span>
);

export const StatusBadge = ({ value }) => (
  <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${STA[value] || ""}`}>{STATUS_LABELS[value] || value}</span>
);

export const FlagChips = ({ flags = [], conflict, escalated }) => (
  <div className="flex flex-wrap gap-1.5">
    {conflict && <span className="rounded bg-ink px-2 py-0.5 text-[11px] text-paper">Independent handling</span>}
    {escalated && <span className="rounded bg-clay-light px-2 py-0.5 text-[11px] text-clay-dark">Safeguarding escalated</span>}
    {flags.map((f) => <span key={f} className="rounded bg-paper-deep px-2 py-0.5 text-[11px] text-ink/80">{FLAG_LABELS[f] || f}</span>)}
  </div>
);
