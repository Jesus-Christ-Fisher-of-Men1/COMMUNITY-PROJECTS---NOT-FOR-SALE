import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/site/Layout";
import { ScripturePanel } from "@/components/site/ScripturePanel";
import { RoutesPanel } from "@/components/site/RoutesPanel";

export const PURPOSE = "Our purpose is to honor GOD by helping victims, witnesses, and concerned community members tell the proper authorities about suspected crimes and find support. Tell what you experienced, what you saw, or what someone told you. It is okay to say ‘I don’t know.’ The receiving authority decides what action to take. You may contact an agency directly, without opening an account or seeking permission from us or an attorney.";

const PATHS = [
  { n: "01", to: "/report", id: "report", title: "Report a concern about someone else", body: "Something you saw, heard, were told, or experienced. You can stay anonymous." },
  { n: "02", to: "/confessions", id: "confession", title: "Confession and repentance", body: "Turn to JESUS CHRIST in prayer, privately. Nothing is typed or sent." },
  { n: "03", to: "/prayer", id: "prayer", title: "Ask for prayer", body: "A private request, read by a moderator. Never shown publicly." },
  { n: "04", to: "/resources", id: "resources", title: "Learn and find help", body: "Respect and boundaries, when to report, and support for everyone, faith-based or not." },
];

const IS = ["A place to raise concerns safely", "Read by trained people, not algorithms", "Routed by safeguarding policy and the law", "Private: nothing is published"];
const ISNT = ["An emergency service or dispatcher", "A court, a verdict, or proof of guilt", "A law-enforcement agency", "A public board for naming people"];

const STEPS = [
  ["Receipt", "You get a case ID and a secret access code right away."],
  ["Human triage", "A trained reviewer reads what you shared. Nothing is decided automatically."],
  ["Safeguarding review", "Concerns about children or danger are escalated quickly."],
  ["Referral where required", "Referrals follow documented policy and the law."],
];

const Hero = () => (
  <section className="relative overflow-hidden">
    <div className="absolute inset-0">
      <img src="/images/lake-boat.jpg" alt="" className="h-full w-full object-cover object-[50%_70%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/90 to-paper/20" />
    </div>
    <Container className="relative grid gap-12 py-20 md:py-28 lg:grid-cols-[1.25fr_1fr] lg:items-end">
      <div className="fade-up">
        <p className="eyebrow">Community concerns · Support · Responsible response</p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.06] sm:text-5xl lg:text-6xl" data-testid="home-hero-title">
          A safer way to raise a concern, seek help, and be heard <em className="font-normal text-clay">responsibly.</em>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/80 md:text-lg">
          Share what you know, honestly and calmly. Trained people review every submission. Nothing is published, and
          nobody is judged by a computer.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-full px-7" data-testid="home-report-cta"><Link to="/report">Submit a report <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          <Button asChild size="lg" variant="outline" className="rounded-full border-ink/30 bg-transparent px-7" data-testid="home-emergency-cta"><Link to="/emergency">Get emergency help</Link></Button>
        </div>
      </div>
      <div className="fade-up [animation-delay:150ms]"><ScripturePanel /></div>
    </Container>
  </section>
);

const Paths = () => (
  <Container className="py-20">
    <div className="grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div>
        <p className="eyebrow">Choose your path</p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight">Each path is kept separate, on purpose.</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-muted">Reports about others and confessions about yourself are handled by different people under different rules.</p>
      </div>
      <ul className="rule-list border-y border-line">
        {PATHS.map((p) => (
          <li key={p.n}>
            <Link to={p.to} className="group grid grid-cols-[56px_minmax(0,1fr)_32px] items-start gap-4 py-7 transition-colors hover:bg-paper-deep/60 sm:px-4" data-testid={`home-path-${p.id}`}>
              <span className="font-serif text-2xl text-clay/80">{p.n}</span>
              <span>
                <span className="block font-serif text-xl font-semibold sm:text-2xl group-hover:text-clay">{p.title}</span>
                <span className="mt-1 block text-[15px] text-slate-muted">{p.body}</span>
              </span>
              <ArrowUpRight className="mt-1 h-5 w-5 text-ink/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </Container>
);

const IsIsnt = () => (
  <section className="bg-ink text-paper grain">
    <Container className="grid gap-12 py-20 md:grid-cols-2">
      {[["What this service is", IS, "text-[#b9cdbf]"], ["What it is not", ISNT, "text-[#e9b6a5]"]].map(([t, items, c]) => (
        <div key={t}>
          <h2 className="text-3xl font-semibold">{t}</h2>
          <ul className="mt-6 space-y-3">
            {items.map((x) => <li key={x} className={`border-t border-paper/15 pt-3 text-lg ${c}`}><span className="text-paper/90">{x}</span></li>)}
          </ul>
        </div>
      ))}
    </Container>
  </section>
);

const Steps = () => (
  <Container className="py-20">
    <p className="eyebrow">After you submit</p>
    <h2 className="mt-3 max-w-2xl text-3xl font-semibold">What happens to what you share</h2>
    <ol className="mt-10 grid gap-8 md:grid-cols-4">
      {STEPS.map(([t, b], i) => (
        <li key={t} className="border-t-2 border-clay pt-5">
          <span className="text-xs font-semibold text-clay">STEP {i + 1}</span>
          <h3 className="mt-2 font-sans text-base font-semibold md:text-lg">{t}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-muted">{b}</p>
        </li>
      ))}
    </ol>
    <p className="mt-12 text-sm text-slate-muted">
      Already filed? <Link to="/status" className="font-medium text-clay underline underline-offset-2" data-testid="home-status-link">Check a case status</Link>
    </p>
  </Container>
);

const Purpose = () => (
  <section className="bg-paper-deep">
    <Container className="grid gap-6 py-16 lg:grid-cols-[320px_minmax(0,1fr)]">
      <p className="eyebrow">Why this program exists</p>
      <p className="font-serif text-xl leading-relaxed sm:text-2xl" data-testid="home-purpose-copy">{PURPOSE}</p>
    </Container>
  </section>
);

export default function Home() {
  return (
    <>
      <Hero />
      <Container className="py-16"><RoutesPanel /></Container>
      <Purpose />
      <Paths />
      <IsIsnt />
      <Steps />
    </>
  );
}
