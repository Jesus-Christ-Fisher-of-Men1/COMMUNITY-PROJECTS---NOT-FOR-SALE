import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

const CopyLine = ({ label, value, testid }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      setCopied(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 border-t border-paper/15 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/60">{label}</p>
        <p className="mt-1 font-mono text-xl tracking-wider text-paper sm:text-2xl" data-testid={testid}>{value}</p>
      </div>
      <button onClick={copy} className="flex items-center gap-1.5 self-start rounded-full border border-paper/30 px-3 py-1.5 text-xs text-paper hover:bg-paper/10" data-testid={`${testid}-copy`}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
};

export const CaseReceipt = ({ receipt, kind, uploads = [] }) => (
  <div className="fade-up space-y-8" data-testid="case-receipt">
    <div className="grain overflow-hidden rounded-xl bg-ink p-6 text-paper sm:p-10">
      <p className="eyebrow !text-[#e9b6a5]">Receipt · {kind}</p>
      <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Your {kind} has been received securely.</h2>
      <p className="mt-3 max-w-xl text-paper/80">A trained person will review it. Save the two items below now. They will not be shown again and we cannot recover them.</p>
      <div className="mt-6">
        <CopyLine label="Case ID" value={receipt.case_id} testid="receipt-case-id" />
        <CopyLine label="Secret access code" value={receipt.access_code} testid="receipt-access-code" />
      </div>
    </div>
    {uploads.length > 0 && (
      <ul className="space-y-1 text-sm" data-testid="receipt-upload-results">
        {uploads.map((u) => (
          <li key={u.name} className={u.ok ? "text-sage" : "text-clay"}>
            {u.ok ? "Attached" : "Not attached"}: {u.name} {u.error ? `— ${u.error}` : ""}
          </li>
        ))}
      </ul>
    )}
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h3 className="font-sans text-base font-semibold">What happens next</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-ink/90">
          <li>A trained reviewer looks at it. Nothing is decided automatically.</li>
          <li>Safeguarding review, referral, or reporting required by law may follow.</li>
          <li>You can check a basic status, or add information, using your case ID and access code.</li>
        </ol>
      </div>
      <div className="flex gap-3 rounded-lg border border-line bg-white/50 p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
        <p className="text-[15px] leading-relaxed">
          Sending this online does not replace calling <strong>911</strong>, child-protection services, or the police when someone needs help now.
          Keep your access code private. Anyone with it can see the basic status.
        </p>
      </div>
    </div>
    <div className="flex flex-wrap gap-3">
      <Button asChild className="rounded-full px-6" data-testid="receipt-status-button"><Link to="/status">Check status or add information</Link></Button>
      <Button asChild variant="outline" className="rounded-full px-6" data-testid="receipt-home-button"><Link to="/">Return home</Link></Button>
    </div>
  </div>
);
