import { PageHeader, Container, Callout } from "@/components/site/Layout";
import { ORG_NAME } from "@/lib/labels";

const PRINCIPLES = [
  ["People review, not machines", "No report is rejected or judged by an algorithm. Flags such as possible duplicates only prompt a closer human look."],
  ["A submission is not proof", "We never decide guilt, cause an arrest, or present a concern as established fact."],
  ["Nothing is published", "Names and allegations are never made public. Any referral or disclosure follows documented policy and the law."],
  ["Independent handling", "Concerns about staff, clergy, or anyone connected to the organization are handled by people without a conflict of interest."],
  ["Separate records", "Reports, confessions, reviewer findings and referrals are kept as different records. Corrections are added, never overwritten."],
  ["Protected by design", "Sensitive details are encrypted, contact details are stored separately, and every staff action is written to a tamper-evident log."],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="An intake and safeguarding service, offered with care." intro={`${ORG_NAME} offers a respectful place to receive concerns, offer support, and pass them to qualified people for review.`} testid="about-page-title" />
      <Container className="max-w-6xl space-y-16">
        <ul className="grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map(([t, b], i) => (
            <li key={t} className="border-t border-line pt-5">
              <span className="font-serif text-2xl text-clay/80">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="mt-2 font-sans text-base font-semibold md:text-lg">{t}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-muted">{b}</p>
            </li>
          ))}
        </ul>
        <Callout tone="clay" title="Pre-launch status" testid="about-prelaunch-notice">
          This service is being prepared for the United States. It is reviewed by legal counsel and safeguarding professionals
          before it fully opens. Reporting duties, retention, identity checks and referral agreements are set by that review.
        </Callout>
      </Container>
    </>
  );
}
