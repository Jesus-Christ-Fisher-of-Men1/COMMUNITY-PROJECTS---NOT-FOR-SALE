import { PageHeader, Container, Callout } from "@/components/site/Layout";

const ITEMS = [
  ["Keyboard", "Every page works with a keyboard. Press Tab to move, Enter or Space to choose. A “Skip to main content” link appears first."],
  ["Screen readers", "Form fields have labels and hints, and errors are announced. The scripture panel can be paused and moved through by hand."],
  ["Reduced motion", "If your device asks for reduced motion, animations are turned off and the scripture panel starts paused."],
  ["Plain language", "We use short, direct instructions. “I don't know” is always an acceptable answer."],
  ["Filing with help", "If someone cannot use a computer on their own, a helper can file for them. The form records the helper's name, relationship and the person's consent, and marks it “filed with assistance”."],
  ["Languages", "This version is in English. More languages are planned."],
];

export default function AccessibilityPage() {
  return (
    <>
      <PageHeader eyebrow="Accessibility help" title="Everyone should be able to ask for help." intro="We aim to meet WCAG 2.2 AA. If anything gets in your way, there is another route." testid="accessibility-page-title" />
      <Container className="max-w-5xl space-y-12">
        <dl className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {ITEMS.map(([t, b]) => (
            <div key={t} className="border-t border-line pt-4">
              <dt className="font-sans text-base font-semibold">{t}</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-slate-muted">{b}</dd>
            </div>
          ))}
        </dl>
        <Callout tone="sage" title="Non-digital assistance" testid="accessibility-offline-route">
          Assistance phone line: <strong>[to be added once approved]</strong>. Mailing address: <strong>[to be added once approved]</strong>. If you need help now, call 911, or call or text 988.
        </Callout>
      </Container>
    </>
  );
}
