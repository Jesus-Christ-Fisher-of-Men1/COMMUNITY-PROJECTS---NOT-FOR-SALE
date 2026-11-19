import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader, Container } from "@/components/site/Layout";

const SECTIONS = [
  {
    id: "boundaries", title: "Behavior, respect & boundaries",
    body: [
      "Everyone has a right to personal space. When someone says stop, or pulls away, stop. You do not need a reason to say no, and you should not need to say it twice.",
      "Consent is a clear, freely given yes. It cannot be given by a child to an adult, by someone who is afraid, or by someone who is not able to understand.",
      "When you want to help someone, offer in words first (“Do you want a hand?”) before touching them, whenever you can.",
      "It is normal to have feelings, crushes, disagreements, or to dislike someone. Those are not reportable on their own. What matters is behavior: unwanted touching, repeated advances after a no, threats, or abuse of trust.",
    ],
  },
  {
    id: "when", title: "When to report",
    body: [
      "Report when you saw, heard, were told about, or experienced something that may be a crime, abuse, neglect, unwanted sexual contact, or serious misconduct, even if the person is someone you don't know.",
      "Describe the conduct honestly. Say what you know and what you don't. Please don't label a person a criminal, or call something a crime or a sin, when you can't be sure.",
      "If someone is in danger right now, call 911 first. If a child may be abused, you can also call Childhelp at 1-800-422-4453 or your state child-protection agency.",
    ],
  },
  {
    id: "schools", title: "For schools: students, teachers, parents and staff",
    body: [
      "Adults must keep professional boundaries with students: no secret messages, no private gifts or letters, no unnecessary physical contact, and no one-on-one situations that break school policy.",
      "Students can report unwanted contact, repeated advances, letters, or messages from anyone, including another student.",
      "If a student behaves inappropriately, it should be handled through safeguarding and proportionate support, not public shaming or assuming the worst about the child's intent.",
      "Teachers and staff who feel a concern was not handled properly at school can use this service as another channel. It does not replace any legal duty you have to report directly.",
    ],
  },
  {
    id: "community", title: "For families, neighbors and communities",
    body: [
      "If a family member or neighbor tells you about abuse, listen calmly, don't press for details, and don't promise to keep it secret. Write down only what they told you.",
      "Concerns about clergy, celebrities or public figures are treated the same way as any other. There are no special rules about who is believed, in either direction.",
      "Never confront the person yourself or post about it online. That can put people at risk and harm any investigation.",
    ],
  },
  {
    id: "self-control", title: "Self-control and getting help early",
    body: [
      "If you notice urges or thoughts about harming someone, or crossing a line, reaching out early is a responsible step. Call or text 988 (Suicide & Crisis Lifeline) to talk to someone now.",
      "Stop It Now (1-888-773-8368) gives confidential help to people worried about their own or someone else's sexual thoughts or behavior toward children.",
      "Remove yourself from risky situations, tell a trusted person, and seek licensed professional help. Faith can be a support alongside this, not instead of it.",
    ],
  },
  {
    id: "pathways", title: "Help pathways for everyone",
    body: [
      "Emergency: 911 · Crisis: call or text 988 · Child abuse: Childhelp 1-800-422-4453 · Sexual assault: RAINN 1-800-656-4673 · Domestic violence: 1-800-799-7233 or text START to 88788 · Online child exploitation: NCMEC CyberTipline, 1-800-843-5678.",
      "These services are free, available to anyone of any faith or none, and are not run by this organization.",
    ],
  },
];

export default function ResourcesPage() {
  return (
    <>
      <PageHeader eyebrow="Resources" title="Respect, boundaries, and where to turn." intro="Plain guidance for students, families, staff, and anyone who wants to do the right thing." testid="resources-page-title" />
      <Container className="grid max-w-6xl gap-12 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Resource topics" className="hidden lg:block">
          <ul className="sticky top-36 space-y-2 text-sm">
            {SECTIONS.map((s, i) => <li key={s.id}><a href={`#res-${s.id}`} className="text-slate-muted hover:text-clay">{String(i + 1).padStart(2, "0")} · {s.title}</a></li>)}
          </ul>
        </nav>
        <Accordion type="multiple" defaultValue={["boundaries", "when"]} className="border-t border-line" data-testid="resources-accordion">
          {SECTIONS.map((s) => (
            <AccordionItem key={s.id} value={s.id} id={`res-${s.id}`} className="border-line">
              <AccordionTrigger className="py-6 text-left font-serif text-xl font-semibold hover:no-underline sm:text-2xl" data-testid={`resources-${s.id}-trigger`}>{s.title}</AccordionTrigger>
              <AccordionContent className="prose-brief pb-8 text-base">
                {s.body.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
      <Container className="mt-16 max-w-6xl">
        <p className="text-sm text-slate-muted">Ready to share a concern? <Link to="/report" className="font-medium text-clay underline" data-testid="resources-report-link">Submit a report</Link></p>
      </Container>
    </>
  );
}
