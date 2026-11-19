import { Phone, MessageSquare, Globe } from "lucide-react";
import { PageHeader, Container, Callout } from "@/components/site/Layout";
import { quickExit } from "@/components/site/SafetyBar";

const CONTACTS = [
  { id: "911", name: "Emergency services", detail: "Immediate danger to anyone, a crime in progress, or a medical emergency.", call: "911", tel: "911", big: true },
  { id: "988", name: "988 Suicide & Crisis Lifeline", detail: "Call or text, 24/7, for anyone in emotional crisis.", call: "988", tel: "988", text: "Text 988" },
  { id: "childhelp", name: "Childhelp National Child Abuse Hotline", detail: "Suspected child abuse or neglect, 24/7. Can connect you to your state's child-protection agency.", call: "1-800-422-4453", tel: "18004224453" },
  { id: "rainn", name: "RAINN National Sexual Assault Hotline", detail: "Confidential support after sexual violence.", call: "1-800-656-4673", tel: "18006564673", web: "https://rainn.org" },
  { id: "dv", name: "National Domestic Violence Hotline", detail: "Support and safety planning.", call: "1-800-799-7233", tel: "18007997233", text: "Text START to 88788" },
  { id: "ncmec", name: "NCMEC CyberTipline", detail: "Online exploitation of children.", call: "1-800-843-5678", tel: "18008435678", web: "https://report.cybertip.org" },
  { id: "fbi", name: "FBI tips", detail: "Report suspected federal crimes.", web: "https://tips.fbi.gov" },
];

const Contact = ({ c }) => (
  <li className={`rounded-xl border p-6 ${c.big ? "border-clay bg-clay text-white md:col-span-2" : "border-line bg-white/60"}`} data-testid={`emergency-contact-${c.id}`}>
    <p className={`font-serif ${c.big ? "text-3xl" : "text-xl"} font-semibold`}>{c.name}</p>
    <p className={`mt-1 text-[15px] ${c.big ? "text-white/90" : "text-slate-muted"}`}>{c.detail}</p>
    <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
      {c.call && <a href={`tel:${c.tel}`} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 ${c.big ? "bg-white text-clay-dark" : "bg-ink text-paper"}`}><Phone className="h-4 w-4" /> {c.call}</a>}
      {c.text && <span className="inline-flex items-center gap-1.5 rounded-full border border-current px-4 py-2"><MessageSquare className="h-4 w-4" /> {c.text}</span>}
      {c.web && <a href={c.web} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-current px-4 py-2"><Globe className="h-4 w-4" /> {c.web.replace("https://", "")}</a>}
    </div>
  </li>
);

export default function EmergencyPage() {
  return (
    <>
      <PageHeader eyebrow="Emergency help · United States" title="If someone is in danger, call 911 now." intro="This website cannot send help, give legal advice, or promise a response time. These national services can." testid="emergency-page-title" />
      <Container className="max-w-5xl space-y-16">
        <ul className="grid gap-4 md:grid-cols-2">{CONTACTS.map((c) => <Contact key={c.id} c={c} />)}</ul>
        <p className="text-sm text-slate-muted" data-testid="emergency-local-note">National contacts are listed. Verified local contacts for your area will be added once the organization has approved them.</p>
        <section id="leave-safely" className="scroll-mt-28 grid gap-8 border-t border-line pt-12 md:grid-cols-[260px_minmax(0,1fr)]">
          <h2 className="text-3xl font-semibold">Leaving this site safely</h2>
          <div className="space-y-4">
            <Callout tone="ink">
              <p>Press <button onClick={quickExit} className="font-semibold text-clay underline" data-testid="emergency-quick-exit-button">Quick exit</button> (top right of every page) to leave straight away for a weather site.</p>
            </Callout>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed">
              <li>On a shared device, use a private or incognito window.</li>
              <li>Afterwards, clear your browser history for this site.</li>
              <li>If you think your device is being monitored, use a library, school or friend's device, or call a hotline instead.</li>
              <li>Don't save your case ID and access code anywhere another person could find them.</li>
            </ul>
          </div>
        </section>
      </Container>
    </>
  );
}
