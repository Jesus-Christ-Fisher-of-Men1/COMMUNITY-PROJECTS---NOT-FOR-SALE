import { Link } from "react-router-dom";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Container, Callout } from "@/components/site/Layout";
import { ScripturePanel } from "@/components/site/ScripturePanel";

const STEPS = [
  "Stop and Pray, calling on JESUS CHRIST.",
  "Tell HIM honestly, in your own words, what you did.",
  "Ask for HIS help to turn away from it and to make things right where you can.",
  "Take responsibility for your actions, including any steps that protect others.",
];

export default function ConfessionInfoPage() {
  return (
    <>
      <PageHeader eyebrow="Confession and repentance" title="Turn to JESUS CHRIST in prayer." testid="confession-page-title" />
      <Container className="grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <p className="font-serif text-xl leading-relaxed sm:text-2xl" data-testid="confession-intro-copy">
            If you want to acknowledge your own wrongdoing, you may turn to JESUS CHRIST in prayer, seek HIS help, and take responsibility for your actions.
            You can pray privately without typing or sending anything. If someone needs protection, use the reporting links now.
          </p>
          <div>
            <h2 className="font-sans text-base font-semibold md:text-lg">Praying privately</h2>
            <ol className="mt-4 space-y-3" data-testid="confession-prayer-steps">
              {STEPS.map((s, i) => (
                <li key={s} className="grid grid-cols-[36px_minmax(0,1fr)] border-t border-line pt-3 text-[16px] leading-relaxed">
                  <span className="font-serif text-xl text-clay/80">{i + 1}</span><span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-slate-muted">Nothing on this page is recorded or sent. This website does not accept written confessions.</p>
          </div>
          <Callout tone="clay" title="If someone needs protection" testid="confession-protection-links">
            <div className="mt-2 flex flex-wrap gap-2">
              <a href="tel:911" className="inline-flex items-center gap-1.5 rounded-full bg-clay px-4 py-2 text-sm font-semibold text-white" data-testid="confession-call-911"><Phone className="h-4 w-4" /> Call 911</a>
              <a href="tel:18009622873" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper" data-testid="confession-call-dcf"><Phone className="h-4 w-4" /> Florida Abuse Hotline 1-800-962-2873</a>
              <Button asChild variant="outline" className="rounded-full" data-testid="confession-report-link"><Link to="/report">All reporting routes</Link></Button>
            </div>
          </Callout>
        </div>
        <ScripturePanel />
      </Container>
    </>
  );
}
