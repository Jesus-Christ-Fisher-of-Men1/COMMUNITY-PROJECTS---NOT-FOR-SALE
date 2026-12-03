import { PageHeader, Container, Callout } from "@/components/site/Layout";
import { ORG_NAME } from "@/lib/labels";
import { PURPOSE } from "@/pages/Home";

const PRINCIPLES = [
  ["People review, not machines", "No report is rejected or judged by a computer. Staff send concerns to the proper authority, which decides what action to take."],
  ["A submission is not proof", "We never decide guilt, cause an arrest, or present a concern as established fact."],
  ["Nothing is published", "Names and allegations are never made public. Any referral or disclosure follows documented policy and the law."],
  ["Independent handling", "Concerns about staff, clergy, or anyone connected to the organization are handled by people without a conflict of interest."],
  ["Separate records", "Reports, staff notes and agency contacts are kept as different records. Corrections are added, never overwritten."],
  ["Volunteer ministry", "This is a free, nonprofit service. No money changes hands, and accounts are never sold or used for publicity, films, fundraising or advertising."],
  ["Protected by design", "Sensitive details are encrypted, contact details are stored separately, and every staff action is written to a tamper-evident log."],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About · Why this program exists" title={ORG_NAME} intro={PURPOSE} testid="about-page-title" />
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
          This is a Florida pilot serving Southwest Florida. Staffed reporting opens only when staff hours, recipients, record-keeping
          and routing are in place. The direct reporting routes are always available.
        </Callout>
      </Container>
    </>
  );
}
